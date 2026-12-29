import { DateTime } from "luxon";
import { GraphQLSchema, isObjectType } from "graphql";
import { tag } from "./tags";
import { GQL_SCHEMA } from "../graphql/schema";

/** Tags, optionally with when the value expires. */
export type Deps = string[] | { tags: string[]; until: number | undefined };
const expiresAt = (until: number | undefined, tags: string[] = []): Deps => ({ tags, until });

// The tags a response gets from each query, based on its arguments
export const QUERY_RULES: Record<string, (args: any) => Deps> = {
    teamByNumber: ({ number }) => [tag.team(number)],
    eventByCode: ({ season, code }) => [tag.event(season, code)],
    teamByName: () => [tag.allTeams],

    teamsSearch: () => [tag.allTeams],
    eventsSearch: ({ season, hasMatches }) =>
        hasMatches == null ? [tag.allEvents] : [tag.allEvents, tag.seasonStats(season)],

    // Without a date: today in each event's time zone, which changes every quarter hour somewhere.
    eventsOnDate: ({ date }) =>
        date ? [tag.allEvents] : expiresAt(nextQuarterHour(), [tag.allEvents]),

    activeTeamsCount: ({ season }) => [tag.seasonStats(season)],
    matchesPlayedCount: ({ season }) => [tag.seasonStats(season)],
    tepRecords: ({ season }) => [tag.seasonStats(season), tag.allEvents],
    matchRecords: ({ season }) => [tag.seasonStats(season), tag.allEvents],
    tradWorldRecord: ({ season }) => [tag.seasonStats(season), tag.allEvents],
    tradWorldRecordWithPenalties: ({ season }) => [tag.seasonStats(season), tag.allEvents],
};

// If these queries only list the ROW_FIELDS below, don't add tags for each team/event
const LIST_QUERIES = new Set(["eventsSearch", "teamsSearch", "eventsOnDate"]);

// Fields with their own resolver that only read the event's or team's row. Exception: Event.hasMatches
// reads the matches and may lag by the TTL in lists
const ROW_FIELDS = new Set([
    "Event.location",
    "Event.livestreamsByDay",
    "Event.started",
    "Event.ongoing",
    "Event.finished",
    "Event.hasMatches",
    "Team.location",
]);

// Fields with their own resolver ("Event.matches"); the others are columns of the row. Read when
// this module loads: once Apollo starts, it wraps every field's resolver for its plugins.
const FIELDS_WITH_RESOLVERS = fieldsWithResolvers(GQL_SCHEMA);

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
    "Event.started": (e) => expiresAt(firstFuture(start(e))),
    "Event.ongoing": (e) => expiresAt(firstFuture(start(e), end(e))),
    "Event.finished": (e) => expiresAt(firstFuture(end(e))),
    "Event.relatedEvents": () => [tag.allEvents],
    // Recomputed league rankings invalidate the league (see invalidateLeagues)
    "Event.leagueRankings": (e) =>
        e.leagueCode ? [tag.league(e.season, e.regionCode ?? null, e.leagueCode)] : [],
    // Only returned (not null) for events that aren't published.
    "Event.previewStats": (e) => (e.published ? [] : [tag.seasonStats(e.season), tag.allEvents]),
    // Ranks: the teams that played are invalidated after the quick stats refresh
    // (load-all-matches.ts), other teams' ranks may lag by the Team TTL.
    "Team.quickStats": () => [],
};

/** What a response depends on, collected while its fields resolve. */
export class CacheTagCollector {
    tags = new Set<string>();
    until = Infinity;
    /** False when a query has no rule, or a rule failed. */
    cacheable = true;
    /**
     * The Query field behind each top-level key of the response; a key is an alias when the query
     * renames the field (thisYear: eventsSearch(...)). https://graphql.org/learn/queries/#aliases
     */
    private queries = new Map<string | number, string>();

    field(type: string, field: string, source: any, args: any, path: ResponsePath) {
        if (!this.cacheable) return;
        try {
            if (type == "Query") {
                let rule = QUERY_RULES[field];
                if (rule) this.add(rule(args));
                else this.cacheable = false;
                this.queries.set(path.key, field);
                return;
            }

            // List items only add their own tags for fields that read more than their row (e.g.
            // matches); the site's EventsSearch only asks row fields
            let key = `${type}.${field}`;
            let rowOnly = !FIELDS_WITH_RESOLVERS.has(key) || ROW_FIELDS.has(key);
            let objectRule = rowOnly && this.isListItem(path) ? undefined : OBJECT_RULES[type];
            if (objectRule) this.add(objectRule(source));

            let fieldRule = FIELD_RULES[key];
            if (fieldRule) this.add(fieldRule(source, args));
        } catch (e) {
            console.error(`[CACHE] Rule for ${type}.${field}:`, e);
            this.cacheable = false;
        }
    }

    private isListItem(path: ResponsePath): boolean {
        let index = path.prev;
        let root = index?.prev;
        return (
            typeof index?.key == "number" &&
            !!root &&
            !root.prev &&
            LIST_QUERIES.has(this.queries.get(root.key) ?? "")
        );
    }

    private add(deps: Deps) {
        let list = Array.isArray(deps) ? deps : deps.tags;
        list.forEach((t) => this.tags.add(t));
        if (!Array.isArray(deps) && deps.until) this.until = Math.min(this.until, deps.until);
    }
}

function fieldsWithResolvers(schema: GraphQLSchema): Set<string> {
    let fields = new Set<string>();
    for (let type of Object.values(schema.getTypeMap())) {
        if (!isObjectType(type)) continue;
        for (let [name, field] of Object.entries(type.getFields())) {
            if (field.resolve) fields.add(`${type.name}.${name}`);
        }
    }
    return fields;
}

/** Where a field is in the response (GraphQL's info.path). */
type ResponsePath = { key: string | number; prev: ResponsePath | undefined };

function nextQuarterHour(): number {
    let quarter = 15 * 60 * 1000;
    return (Math.floor(Date.now() / quarter) + 1) * quarter;
}

/** The first of these moments still to come. */
function firstFuture(...times: number[]): number | undefined {
    let future = times.filter((t) => t > Date.now());
    return future.length ? Math.min(...future) : undefined;
}
