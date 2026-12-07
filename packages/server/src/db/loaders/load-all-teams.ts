import { CURRENT_SEASON, Season, notEmpty } from "@ftc-scout/common";
import { getTeams } from "../../ftc-api/get-teams";
import { Team } from "../entities/Team";
import { DATA_SOURCE } from "../data-source";
import { DataHasBeenLoaded } from "../entities/DataHasBeenLoaded";
import { invalidateTeams } from "../../caches/team";
import { invalidateCacheTags } from "../../caches/invalidate";
import { tag } from "../../caches/tags";

export async function loadAllTeams(season: Season) {
    console.info(`Loading teams for season ${season}.`);

    let apiTeams = await getTeams(season);

    console.info(`Fetched teams.`);

    let dbTeams = apiTeams.map(Team.fromApi).filter(notEmpty);

    console.info(`Adding teams to database.`);

    let changed: number[] = [];
    await DATA_SOURCE.transaction(async (em) => {
        if (season == CURRENT_SEASON) {
            await em.save(dbTeams, { chunk: 100 });
            changed = dbTeams.filter((t) => "updatedAt" in t).map((t) => t.number);
        } else {
            // Don't override date from latest season with older seasons.
            const chunkSize = 1000;
            const chunks = [];

            for (let i = 0; i < dbTeams.length; i += chunkSize) {
                chunks.push(dbTeams.slice(i, i + chunkSize));
            }

            for (const chunk of chunks) {
                let res = await em
                    .createQueryBuilder()
                    .insert()
                    .into(Team)
                    .values(chunk)
                    .orIgnore()
                    .returning("number") // Only the rows that were inserted.
                    .execute();
                changed.push(...(res.raw ?? []).map((r: { number: number }) => r.number));
            }
        }
        await em.save(DataHasBeenLoaded.create({ season, teams: true }));
    });

    if (changed.length) {
        invalidateTeams(changed);
        invalidateCacheTags([tag.allTeams]);
    }

    console.info(`Finished loading teams.`);
}
