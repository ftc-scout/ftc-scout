import { DATA_SOURCE } from "../data-source";
import { Event } from "../../db/entities/Event";
import { Season, notEmpty } from "@ftc-scout/common";
import { DataHasBeenLoaded } from "../entities/DataHasBeenLoaded";
import { getAllEvents } from "../../ftc-api/get-events";
import { removeStaleEvents } from "./remove-stale-events";
import { invalidateEvents } from "../../caches/event";
import { invalidateTeams } from "../../caches/team";
import { invalidateCacheTags } from "../../caches/invalidate";
import { tag } from "../../caches/tags";

export async function loadAllEvents(season: Season) {
    console.info(`Loading events for season ${season}.`);

    let apiEvents = await getAllEvents(season);

    console.info(`Fetched events.`);

    let dbEvents = apiEvents.map((api) => Event.fromApi(api, season)).filter(notEmpty);

    console.info(`Adding events to database.`);

    // Stale team registrations are removed by the future events and matches loads, which fetch the
    // events' team lists anyway.
    let stale = await DATA_SOURCE.transaction(async (em) => {
        await em.save(dbEvents, { chunk: 100 });
        let stale = await removeStaleEvents(em, season, new Set(apiEvents.map((e) => e.code!)));
        await em.save(DataHasBeenLoaded.create({ season, events: true }));
        return stale;
    });

    if (stale.codes.length) {
        invalidateEvents(season, stale.codes);
        invalidateTeams(stale.teams);
    }

    let changed = dbEvents.filter((e) => "updatedAt" in e).map((e) => e.code);
    if (changed.length) {
        invalidateEvents(season, changed);
        invalidateCacheTags([tag.allEvents]);
    }

    console.info(`Finished loading events.`);
}
