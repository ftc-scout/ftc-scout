import { DATA_SOURCE } from "../data-source";
import { Event } from "../../db/entities/Event";
import { Season, notEmpty } from "@ftc-scout/common";
import { DataHasBeenLoaded } from "../entities/DataHasBeenLoaded";
import { getAllEvents } from "../../ftc-api/get-events";
import { invalidate, tag, wasWritten } from "../../cache";

export async function loadAllEvents(season: Season) {
    console.info(`Loading events for season ${season}.`);

    let apiEvents = await getAllEvents(season);

    console.info(`Fetched events.`);

    let dbEvents = apiEvents.map((api) => Event.fromApi(api, season)).filter(notEmpty);

    console.info(`Adding events to database.`);

    await DATA_SOURCE.transaction(async (em) => {
        await em.save(dbEvents, { chunk: 100 });
        await em.save(DataHasBeenLoaded.create({ season, events: true }));
    });

    let changed = dbEvents.filter(wasWritten).map((e) => tag.event(season, e.code));
    if (changed.length) invalidate([tag.allEvents, ...changed]);

    console.info(`Finished loading events.`);
}
