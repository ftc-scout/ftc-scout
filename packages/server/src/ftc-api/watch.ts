import { CURRENT_SEASON, PAST_SEASONS } from "@ftc-scout/common";
import { DataHasBeenLoaded } from "../db/entities/DataHasBeenLoaded";
import { loadAllTeams } from "../db/loaders/load-all-teams";
import { loadAllEvents } from "../db/loaders/load-all-events";
import { loadAllMatches } from "../db/loaders/load-all-matches";
import { loadAllAwards } from "../db/loaders/load-all-awards";
import { loadFutureEvents } from "../db/loaders/load-future-events";
import { loadAllAvatars } from "../db/loaders/load-all-avatars";

export const LoadType = {
    Full: "Full",
    Partial: "Partial",
};
export type LoadType = (typeof LoadType)[keyof typeof LoadType];

export async function fetchPriorSeasons() {
    let step = async (name: string, loaded: () => Promise<boolean>, load: () => Promise<void>) => {
        try {
            if (await loaded()) {
                console.info(`${name} already loaded.`);
            } else {
                await load();
            }
        } catch (e) {
            console.error(
                `!!! ERROR LOADING ${name.toUpperCase()}, skipped until the next start !!!`
            );
            console.error(e);
        }
    };

    for (let season of PAST_SEASONS) {
        console.info(`Checking load of season ${season}.`);
        await step(
            `Teams (${season})`,
            () => DataHasBeenLoaded.teamsHaveBeenLoaded(season),
            () => loadAllTeams(season)
        );
        await step(
            `Events (${season})`,
            () => DataHasBeenLoaded.eventsHaveBeenLoaded(season),
            () => loadAllEvents(season)
        );
        await step(
            `Matches (${season})`,
            () => DataHasBeenLoaded.matchesHaveBeenLoaded(season),
            () => loadAllMatches(season, LoadType.Full)
        );
        await step(
            `Awards (${season})`,
            () => DataHasBeenLoaded.awardsHaveBeenLoaded(season),
            () => loadAllAwards(season, LoadType.Full)
        );
    }

    // So cheap we dont need a flag imo
    await loadAllAvatars();
}

export async function watchApi() {
    let cycleCount = 0;

    const runJob = async (fn: Function, interval: number) => {
        if (cycleCount % interval == 0) {
            try {
                await fn();
            } catch (e) {
                console.error("!!! ERROR LOADING DATA !!!");
                console.error(e);
            }
        }
    };

    const MS_PER_MIN = 60 * 1000;
    const MINS_PER_HOUR = 60;
    const MINS_PER_DAY = MINS_PER_HOUR * 24;

    const run = async () => {
        console.info(`Syncing. (Cycle ${cycleCount})`);
        await runJob(async () => await loadAllTeams(CURRENT_SEASON), MINS_PER_DAY);
        await runJob(async () => await loadAllEvents(CURRENT_SEASON), MINS_PER_HOUR);
        await runJob(async () => await loadAllMatches(CURRENT_SEASON, LoadType.Partial), 1);
        await runJob(async () => await loadAllMatches(CURRENT_SEASON, LoadType.Full), MINS_PER_DAY);
        await runJob(async () => await loadAllAwards(CURRENT_SEASON, LoadType.Partial), 5);
        await runJob(async () => await loadAllAwards(CURRENT_SEASON, LoadType.Full), MINS_PER_HOUR);
        await runJob(async () => await loadFutureEvents(CURRENT_SEASON), MINS_PER_DAY / 2);
        await runJob(async () => await loadAllAvatars(), MINS_PER_HOUR * 12);

        cycleCount += 1;
        setTimeout(run, MS_PER_MIN);
    };

    run();
}
