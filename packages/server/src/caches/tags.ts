import { eventCacheTag } from "./event";
import { leagueCacheTag } from "./league";
import { teamCacheTag } from "./team";

export function collectCacheTags(
    typeName: string,
    fieldName: string,
    source: any,
    tags: Set<string>
) {
    if (!source || typeof source != "object") return;

    // Dont add the tag if it isnt requested
    if (
        typeName == "Event" &&
        fieldName == "leagueRankings" &&
        typeof source.season == "number" &&
        typeof source.leagueCode == "string"
    ) {
        tags.add(leagueCacheTag(source.season, source.regionCode ?? null, source.leagueCode));
    }

    if (typeof source.teamNumber == "number") tags.add(teamCacheTag(source.teamNumber));
    if (typeName == "Team" && typeof source.number == "number") {
        tags.add(teamCacheTag(source.number));
    }

    let season = source.season ?? source.eventSeason;
    let code = source.eventCode ?? (typeName == "Event" ? source.code : undefined);
    if (typeof season == "number" && typeof code == "string") {
        tags.add(eventCacheTag(season, code));
    }
}
