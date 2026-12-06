import { DateTime } from "luxon";
import { CURRENT_SEASON, RegionOption } from "@ftc-scout/common";
import { tag } from "../../cache";

/** Tags, optionally with a moment (ms since epoch) when the value changes with time. */
export type Deps = string[] | { tags: string[]; until: number | undefined };

/** The response expires at this moment (if any), besides being dropped with these tags. */
const expiresAt = (until: number | undefined, tags: string[] = []): Deps => ({ tags, until });

// The tags it should invalidate on per query
export const QUERY_RULES: Record<string, (args: any) => Deps> = {
    // One team or event, by key.
    teamByNumber: ({ number }) => [tag.team(number)],
    eventByCode: ({ season, code }) => [tag.event(season, code)],
    // Any team could be renamed to this name.
    teamByName: () => [tag.allTeams],

    // Searches. The region filter goes through the teams' matches, which only change this season.
    teamsSearch: ({ region }) =>
        region && region != RegionOption.All
            ? [tag.allTeams, tag.seasonStats(CURRENT_SEASON)]
            : [tag.allTeams],
    // With hasMatches, an event joins the list when its first match is played.
    eventsSearch: ({ season, hasMatches }) =>
        hasMatches == null ? [tag.allEvents] : [tag.allEvents, tag.seasonStats(season)],
    // Without a date: today in each event's time zone, which changes every quarter hour somewhere.
    eventsOnDate: ({ date }) =>
        date ? [tag.allEvents] : expiresAt(nextQuarterHour(), [tag.allEvents]),

    // Totals and rankings over a whole season: any new match or stat can change them. Records and
    // world records also filter on event attributes (type, region, remote, modified rules).
    activeTeamsCount: ({ season }) => [tag.seasonStats(season)],
    matchesPlayedCount: ({ season }) => [tag.seasonStats(season)],
    tepRecords: ({ season }) => [tag.seasonStats(season), tag.allEvents],
    matchRecords: ({ season }) => [tag.seasonStats(season), tag.allEvents],
    tradWorldRecord: ({ season }) => [tag.seasonStats(season), tag.allEvents],
    tradWorldRecordWithPenalties: ({ season }) => [tag.seasonStats(season), tag.allEvents],
};

export const OBJECT_RULES: Record<string, (source: any) => string[]> = {
    Event: (e) => [tag.event(e.season, e.code)],
    Team: (t) => [tag.team(t.number)],
    Match: (m) => [tag.event(m.eventSeason, m.eventCode)],
    TeamEventParticipation: (t) => [tag.event(t.season, t.eventCode), tag.team(t.teamNumber)],
    TeamMatchParticipation: (t) => [tag.event(t.season, t.eventCode), tag.team(t.teamNumber)],
    Award: (a) => [tag.event(a.season, a.eventCode), tag.team(a.teamNumber)],
};

const start = (e: any) => DateTime.fromISO(e.start, { zone: e.timezone }).toMillis();
const end = (e: any) => DateTime.fromISO(e.end, { zone: e.timezone }).endOf("day").toMillis();

export const FIELD_RULES: Record<string, (source: any, args: any) => Deps> = {
    // Computed from the current time: expire when the event starts or ends.
    "Event.started": (e) => expiresAt(firstFuture(start(e))),
    "Event.ongoing": (e) => expiresAt(firstFuture(start(e), end(e))),
    "Event.finished": (e) => expiresAt(firstFuture(end(e))),
    // Found through other events' division codes.
    "Event.relatedEvents": () => [tag.allEvents],
    // The roster's best stats at other events of the season (returned as stats, not tagged rows).
    "Event.previewStats": (e) => [tag.seasonStats(e.season), tag.allEvents],
    // Ranks the team against every team of the season.
    "Team.quickStats": (_, { season }) => [tag.seasonStats(season), tag.allEvents],
};


export const COVERED_FIELDS = new Set([
    "Event.location",
    "Event.livestreamsByDay",
    "Event.awards",
    "Event.teams",
    "Event.teamMatches",
    "Event.hasMatches",
    "Event.matches",
    "Team.location",
    "Team.activeSeasons",
    "Team.awards",
    "Team.matches",
    "Team.events",
    "Match.season",
    "Match.scores",
    "Match.event",
    "TeamMatchParticipation.team",
    "TeamMatchParticipation.match",
    "TeamMatchParticipation.event",
    "TeamEventParticipation.stats",
    "TeamEventParticipation.event",
    "TeamEventParticipation.team",
    "TeamEventParticipation.awards",
    "TeamEventParticipation.matches",
    "Award.event",
]);

/** The first of these moments still to come. */
function firstFuture(...times: number[]): number | undefined {
    let future = times.filter((t) => t > Date.now());
    return future.length ? Math.min(...future) : undefined;
}

function nextQuarterHour(): number {
    let quarter = 15 * 60 * 1000;
    return (Math.floor(Date.now() / quarter) + 1) * quarter;
}
