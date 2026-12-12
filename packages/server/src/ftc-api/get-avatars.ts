import { Season } from "@ftc-scout/common";

export type ListedAvatar = { uuid: string; url: string };

// example from css xxx_uuid (season 2026 = the 2027 stylesheet):
// .team-7 {
//   background-image: url("/ftc/2027/avatars/composed/7_050f2636-ea41-43e1-9626-ce5a32934ccf");
// }
const TEAM_RULE_RE = /\.team-(\d+)\s*\{([^}]*)\}/g;
const CSS_URL_RE = /url\(\s*(["']?)(.+?)\1\s*\)/;
// The uuid ends up in R2 keys and urls, so only allow url-safe characters.
const UUID_RE = /^[\w.-]+$/;

function parseTeamRule(team: number, body: string, cssUrl: string): ListedAvatar | null {
    let src = body.match(CSS_URL_RE)?.[2];
    if (!src) return null;

    let url: URL;
    try {
        url = new URL(src, cssUrl);
    } catch {
        return null;
    }

    let file = url.pathname.split("/").pop()!;
    let uuid = file.startsWith(`${team}_`) ? file.slice(`${team}_`.length) : null;
    return uuid && UUID_RE.test(uuid) ? { uuid, url: url.href } : null;
}

// A team maps to null when the stylesheet lists it, but its rule couldn't be read.
export async function getAvatars(season: Season): Promise<Map<number, ListedAvatar | null> | null> {
    let cssUrl = `https://event-portal.firstinspires.org/ftc/${season + 1}/avatars/composed.css`;
    let avatars = new Map<number, ListedAvatar | null>();

    console.info(`Making a request to ${cssUrl}`);

    let css: string;
    try {
        let response = await fetch(cssUrl);
        if (!response.ok) {
            console.info(`No avatars available for season ${season} (status ${response.status}).`);
            return avatars;
        }
        css = await response.text();
    } catch (e) {
        console.error(`Failure while making a request to ${cssUrl}. Received error ${e}.`);
        return null;
    }

    let rules = 0;
    let read = 0;
    for (let [, team, body] of css.matchAll(TEAM_RULE_RE)) {
        rules++;
        let avatar = parseTeamRule(+team, body, cssUrl);
        if (avatar) read++;
        avatars.set(+team, avatar);
    }

    if (read < rules) {
        console.warn(
            `Could only read ${read} of the ${rules} team avatars in ${cssUrl}. ` +
                `FIRST may have changed the stylesheet format.`
        );
    }

    return avatars;
}
