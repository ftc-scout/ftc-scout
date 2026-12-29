import { ALL_SEASONS, Season } from "@ftc-scout/common";
import { In } from "typeorm";
import { ListedAvatar, getAvatars } from "../../ftc-api/get-avatars";
import { TeamAvatar } from "../entities/TeamAvatar";
import { DATA_SOURCE } from "../data-source";
import { R2_ENABLED, r2Delete, r2Put } from "../../r2";
import { invalidateTeams } from "../../caches/team";

const MIN_FRACTION_PRESENT_FOR_REMOVAL = 0.5;

const SAVE_CHUNK = 1000;
const MIRROR_CONCURRENCY = 10;
// The key contains the uuid, so an object never changes.
const AVATAR_CACHE_CONTROL = "public, max-age=31536000, immutable";

type ListedInSeason = ListedAvatar & { season: Season };

async function getCurrentAvatars(
    stored: TeamAvatar[]
): Promise<Map<number, ListedInSeason | null>> {
    let current = new Map<number, ListedInSeason | null>();

    // Oldest to newest, so a newer stylesheet overrides an older one.
    for (let season of ALL_SEASONS) {
        let listed = await getAvatars(season);
        let fromSeason = stored.filter((a) => a.season == season);

        if (!listed || (listed.size == 0 && fromSeason.length)) {
            if (listed) {
                console.warn(
                    `Found no avatars for season ${season}, but ${fromSeason.length} teams have ` +
                        `their avatar from it. FIRST may have moved or changed the avatar stylesheet.`
                );
            }
            fromSeason.forEach((a) => current.set(a.teamNumber, null));
            continue;
        }

        for (let [team, avatar] of listed) {
            current.set(team, avatar && { ...avatar, season });
        }
    }

    return current;
}

async function saveAvatars(avatars: TeamAvatar[]) {
    if (!avatars.length) return;

    console.info(`Saving ${avatars.length} new or changed avatars.`);

    for (let i = 0; i < avatars.length; i += SAVE_CHUNK) {
        await TeamAvatar.upsert(avatars.slice(i, i + SAVE_CHUNK), ["teamNumber"]);
    }
}

async function copyToR2(avatar: TeamAvatar): Promise<boolean> {
    try {
        let response = await fetch(avatar.sourceUrl);

        let contentType = response.headers.get("content-type")?.split(";")[0].trim();
        if (!response.ok || contentType != "image/png") {
            await response.body?.cancel();
            return false;
        }

        let body = new Uint8Array(await response.arrayBuffer());
        if (body.length == 0) return false;

        await r2Put(avatar.storageKey, body, "image/png", AVATAR_CACHE_CONTROL);
        return true;
    } catch (e) {
        console.error(`Failed to copy avatar ${avatar.sourceUrl} to R2: ${e}`);
        return false;
    }
}

// Failed copies keep their FIRST url and are retried next run.
async function mirrorAvatars(pending: TeamAvatar[]) {
    if (!R2_ENABLED || !pending.length) return;

    console.info(`Copying ${pending.length} avatars to R2.`);

    let copied = 0;
    for (let i = 0; i < pending.length; i += MIRROR_CONCURRENCY) {
        let chunk = pending.slice(i, i + MIRROR_CONCURRENCY);
        let results = await Promise.all(chunk.map(copyToR2));

        let done = chunk.filter((_, j) => results[j]);
        if (done.length) {
            // Match the uuid too, in case the team's avatar was replaced in the meantime.
            await DATA_SOURCE.query(
                `UPDATE team_avatar SET mirrored = true
                 FROM (SELECT unnest($1::int[]) AS team_number, unnest($2::text[]) AS uuid) AS data
                 WHERE team_avatar.team_number = data.team_number AND team_avatar.uuid = data.uuid`,
                [done.map((a) => a.teamNumber), done.map((a) => a.uuid)]
            );
            done.forEach((a) => (a.mirrored = true));
            copied += done.length;
        }
    }

    console.info(`Copied ${copied}/${pending.length} avatars to R2.`);
}

// The type of what postgress returns
type UpdatedTeams = [{ number: number }[], number];

// Returns the teams whose avatar_url changed.
async function updateTeamAvatarUrls(avatars: TeamAvatar[]): Promise<number[]> {
    let updated = await DATA_SOURCE.query(
        `UPDATE team SET avatar_url = data.url
         FROM (SELECT unnest($1::int[]) AS number, unnest($2::text[]) AS url) AS data
         WHERE team.number = data.number AND team.avatar_url IS DISTINCT FROM data.url
         RETURNING team.number`,
        [avatars.map((a) => a.teamNumber), avatars.map((a) => a.url)]
    ).then(([rows]: UpdatedTeams) => rows.map((t) => t.number));

    let cleared = await DATA_SOURCE.query(
        `UPDATE team SET avatar_url = NULL
         WHERE avatar_url IS NOT NULL
           AND NOT EXISTS (SELECT 1 FROM team_avatar a WHERE a.team_number = team.number)
         RETURNING number`
    ).then(([rows]: UpdatedTeams) => rows.map((t) => t.number));

    return [...updated, ...cleared];
}

async function deleteFromR2(avatars: TeamAvatar[]) {
    if (!R2_ENABLED) return;

    for (let avatar of avatars) {
        try {
            await r2Delete(avatar.storageKey);
        } catch (e) {
            console.error(`Failed to delete avatar ${avatar.storageKey} from R2: ${e}`);
        }
    }
}

export async function loadAllAvatars() {
    console.info(`Loading avatars.`);

    let stored = await TeamAvatar.find();
    let storedByTeam = new Map(stored.map((a) => [a.teamNumber, a]));
    let current = await getCurrentAvatars(stored);

    let changed: TeamAvatar[] = [];
    let replaced: TeamAvatar[] = [];
    for (let [team, listed] of current) {
        if (!listed) continue;

        let row = storedByTeam.get(team);
        if (row && row.uuid == listed.uuid) {
            if (row.season == listed.season && row.sourceUrl == listed.url) continue;
            row.season = listed.season;
            row.sourceUrl = listed.url;
            changed.push(row);
        } else {
            if (row) replaced.push(row);
            changed.push(TeamAvatar.fromListed(team, listed.season, listed));
        }
    }

    let present = stored.filter((a) => current.has(a.teamNumber)).length;
    let trustAbsence =
        stored.length == 0 || present / stored.length >= MIN_FRACTION_PRESENT_FOR_REMOVAL;

    if (!trustAbsence) {
        console.warn(
            `Only ${present}/${stored.length} teams with an avatar are listed by FIRST. ` +
                `Not removing the avatars of the others this run.`
        );
    }

    let absent = trustAbsence ? stored.filter((a) => !current.has(a.teamNumber)) : [];

    await saveAvatars(changed);

    if (absent.length) {
        console.info(
            `Removing the avatars of ${absent.length} teams FIRST no longer lists ` +
                `(teams: ${absent.map((a) => a.teamNumber).join(", ")}).`
        );
        await TeamAvatar.delete({ teamNumber: In(absent.map((a) => a.teamNumber)) });
    }

    let rows = await TeamAvatar.find();
    await mirrorAvatars(rows.filter((a) => !a.mirrored));
    invalidateTeams(await updateTeamAvatarUrls(rows));
    // Last, so no team points at a deleted file.
    await deleteFromR2([...replaced, ...absent].filter((a) => a.mirrored));

    console.info(`Finished loading avatars.`);
}
