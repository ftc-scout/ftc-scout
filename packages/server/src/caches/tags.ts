import { eventCacheTag } from "./event";
import { teamCacheTag } from "./team";

export const tag = {
    team: teamCacheTag,
    event: eventCacheTag,
    seasonStats: (season: number) => `season:${season}`,
    allTeams: "teams",
    allEvents: "events",
};
