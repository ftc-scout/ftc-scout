import { Season, calculateTeamEventStats } from "@ftc-scout/common";
import { Event } from "../entities/Event";
import { MoreThan } from "typeorm";
import { getTeams } from "../../ftc-api/get-teams";
import { DATA_SOURCE } from "../data-source";
import { removeStaleEventTeps } from "./remove-stale-teps";
import { invalidateEvents } from "../../caches/event";
import { invalidateTeams } from "../../caches/team";
import { invalidateCacheTags } from "../../caches/invalidate";
import { tag } from "../../caches/tags";

export async function loadFutureEvents(season: Season) {
    console.info(`Loading future events for season ${season}.`);

    let events = await Event.find({
        where: { start: MoreThan(new Date()) },
        select: { code: true, remote: true },
    });

    console.info(`${events.length} future events to load.`);

    for (let { code, remote } of events) {
        let apiTeamNumbers = (await getTeams(season, code)).map((t) => t.teamNumber);

        let removed = await removeStaleEventTeps(
            DATA_SOURCE.manager,
            season,
            code,
            new Set(apiTeamNumbers)
        );
        if (removed.length) {
            invalidateEvents(season, [code]);
            invalidateTeams(removed);
        }

        let dbTeps = calculateTeamEventStats(season, code, remote, [], apiTeamNumbers);
        let res = await DATA_SOURCE.createQueryBuilder()
            .insert()
            .into(`tep_${season}`)
            .values(dbTeps)
            .orIgnore()
            .returning("team_number") // Only the rows that were inserted.
            .execute();
        let inserted: number[] = (res.raw ?? []).map((r: { team_number: number }) => r.team_number);
        if (inserted.length) {
            invalidateEvents(season, [code]);
            invalidateTeams(inserted);
            invalidateCacheTags([tag.seasonStats(season)]);
        }
    }

    console.info(`Finished loading future events.`);
}
