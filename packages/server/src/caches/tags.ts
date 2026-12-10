import { eventCacheTag } from "./event";
import { teamCacheTag } from "./team";

export function collectCacheTags(typeName: string, source: any, tags: Set<string>) {
    if (!source || typeof source != "object") return;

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
