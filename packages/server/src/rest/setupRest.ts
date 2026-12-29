import type { Express, Request, Response } from "express";
import { Team } from "../db/entities/Team";
import { TeamEventParticipation } from "../db/entities/dyn/team-event-participation";
import {
    ALL_SEASONS,
    CURRENT_SEASON,
    EventTypeOption,
    RegionOption,
    Season,
    fuzzySearch,
    getEventTypes,
    getRegionCodes,
    DESCRIPTORS,
} from "@ftc-scout/common";
import { Award } from "../db/entities/Award";
import { TeamMatchParticipation } from "../db/entities/TeamMatchParticipation";
import { Event } from "../db/entities/Event";
import { DateTime } from "luxon";
import { Match } from "../db/entities/Match";
import { DATA_SOURCE } from "../db/data-source";
import { frontendMSFromDB } from "../graphql/dyn/match-score";
import { FindOptionsWhere, In } from "typeorm";
import { getQuickStats, getQuickStatsOfTeams } from "../graphql/resolvers/Team";
import { AdvancementScore } from "../db/entities/AdvancementScore";
import { League } from "../db/entities/League";
import { LeagueTeam } from "../db/entities/LeagueTeam";
import { LeagueRanking, firstSeasonLeagueRankings } from "../db/entities/dyn/league-ranking";
import { addTypename } from "../graphql/dyn/tep";

const pre = "/rest/v1/";

function isSeason(season: number): season is Season {
    return (ALL_SEASONS as readonly number[]).indexOf(season) != -1;
}

function isRegion(region: string): region is RegionOption {
    return !!(RegionOption as any)[region];
}

function isEventType(type: string): type is EventTypeOption {
    return !!(EventTypeOption as any)[type];
}

function isNumber(num: string) {
    return !Number.isNaN(+num);
}

function isDate(date: string): boolean {
    return !!new Date(date);
}

export function setupRest(app: Express) {
    app.get(pre + "teams/:number(\\d+)", teamByNumber);
    app.get(pre + "teams/:number(\\d+)/events/:season(\\d+)", teamEvents);
    app.get(pre + "teams/:number(\\d+)/awards", teamAwards);
    app.get(pre + "teams/:number(\\d+)/matches", teamMatches);
    app.get(pre + "teams/:number(\\d+)/quick-stats", teamQuickStats);
    app.get(pre + "teams/search", teamSearch);

    app.get(pre + "events/:season(\\d+)/:code", eventByCode);
    app.get(pre + "events/:season(\\d+)/:code/matches", eventMatches);
    app.get(pre + "events/:season(\\d+)/:code/awards", eventAwards);
    app.get(pre + "events/:season(\\d+)/:code/teams", eventTeams);
    app.get(pre + "events/:season(\\d+)/:code/advancement", eventAdvancement);
    app.get(pre + "events/:season(\\d+)/:code/preview", eventPreview);
    app.get(pre + "events/:season(\\d+)/:code/quick-stats", eventQuickStats);
    app.get(pre + "events/search/:season(\\d+)", eventSearch);

    app.get(pre + "leagues/:season(\\d+)", leagueSearch);
    app.get(pre + "leagues/:season(\\d+)/:regionCode/:code", leagueByCode);
    app.get(pre + "leagues/:season(\\d+)/:regionCode/:code/teams", leagueTeams);

    app.get(pre + "teams/:number(\\d+)/leagues", teamLeagues);
}

async function teamByNumber(req: Request<{ number: string }>, res: Response) {
    let number = +req.params.number;
    let team = await Team.findOneBy({ number });

    if (!team) {
        res.status(404).send(`No team with number ${number}.`);
        return;
    }

    let { avatarUrl, ...rest } = team;
    res.send({ ...rest, avatar: avatarUrl ?? null });
}

async function getTeps(
    season: Season,
    findOptions: FindOptionsWhere<TeamEventParticipation>
): Promise<any> {
    let participations = await TeamEventParticipation[season].findBy(findOptions);
    let results = [];

    for (let p of participations) {
        if (p.hasStats) {
            results.push({
                season: p.season,
                eventCode: p.eventCode,
                teamNumber: p.teamNumber,
                isRemote: p.isRemote,
                stats: {
                    rank: p.rank,
                    rp: p.rp,
                    tb1: p.tb1,
                    ...("tb2" in p ? { tb2: p.tb2 } : {}),
                    ...("wins" in p ? { wins: p.wins } : {}),
                    ...("losses" in p ? { losses: p.losses } : {}),
                    ...("ties" in p ? { ties: p.ties } : {}),
                    ...("dqs" in p ? { dqs: p.dqs } : {}),
                    qualMatchesPlayed: p.qualMatchesPlayed,
                    tot: p.tot,
                    avg: p.avg,
                    opr: p.opr,
                    min: p.min,
                    max: p.max,
                    dev: p.dev,
                },
                createdAt: p.createdAt,
                updatedAt: p.updatedAt,
            });
        } else {
            results.push({
                season: p.season,
                eventCode: p.eventCode,
                teamNumber: p.teamNumber,
                isRemote: p.isRemote,
                stats: null,
                createdAt: p.createdAt,
                updatedAt: p.updatedAt,
            });
        }
    }

    return results;
}

async function teamEvents(req: Request<{ number: string; season: string }>, res: Response) {
    let teamNumber = +req.params.number;
    let season = +req.params.season;

    if (!isSeason(season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    res.send(await getTeps(season, { teamNumber }));
}

async function teamAwards(req: Request<{ number: string }>, res: Response) {
    let teamNumber = +req.params.number;
    let season = req.query.season as string | undefined;
    let eventCode = req.query.eventCode as string | undefined;

    if (season && !isSeason(+season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    let awards = await Award.findBy({
        teamNumber,
        ...(season ? { season: +season as Season } : {}),
        ...(eventCode ? { eventCode } : {}),
    });

    res.send(awards);
}

async function teamMatches(req: Request<{ number: string }>, res: Response) {
    let teamNumber = +req.params.number;
    let season = req.query.season as string | undefined;
    let eventCode = req.query.eventCode as string | undefined;

    if (season && !isSeason(+season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    let tmps = await TeamMatchParticipation.findBy({
        teamNumber,
        ...(season ? { season: +season as Season } : {}),
        ...(eventCode ? { eventCode } : {}),
    });

    res.send(tmps);
}

async function teamQuickStats(req: Request<{ number: string }>, res: Response) {
    let teamNumber = +req.params.number;
    let season = +((req.query.season as string | undefined) ?? CURRENT_SEASON);
    let region = req.query.region as RegionOption | undefined;

    if (!isSeason(season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    if (region && !isRegion(region)) {
        res.status(400).send(`Invalid region ${region}.`);
        return;
    }

    let stats = await getQuickStats(teamNumber, season, region ?? null);

    if (!stats) {
        res.status(404).send(`Team ${teamNumber} has no stats for ${season}.`);
    } else {
        res.send(stats);
    }
}

async function teamSearch(req: Request, res: Response) {
    let region = req.query.region as RegionOption | undefined;
    let limit = req.query.limit as string | undefined;
    let searchText = req.query.searchText as string | undefined;

    if (region && !isRegion(region)) {
        res.status(400).send(`Invalid region ${region}.`);
        return;
    }

    if (limit && !isNumber(limit)) {
        res.status(400).send(`Invalid limit ${limit}.`);
        return;
    }

    let q = DATA_SOURCE.getRepository(Team).createQueryBuilder("t").distinctOn(["number"]);

    if (region && region != RegionOption.All) {
        q.leftJoin(TeamMatchParticipation, "m", "t.number = m.team_number")
            .leftJoin(Event, "e", "e.season = m.season AND e.code = m.event_code")
            .andWhere("e.region_code IN (:...regions)", {
                regions: getRegionCodes(region),
            });
    }

    if (limit && (!searchText || searchText.trim() == "")) {
        q.limit(+limit);
    }

    let entities = await q.getMany();

    if (searchText) searchText = searchText.trim();
    if (searchText && searchText != "") {
        if (searchText.match(/^\d+$/)) {
            entities = entities
                .filter((e) => (e.number + "").startsWith(searchText!))
                .sort((a, b) => a.number - b.number);
        } else {
            let res = fuzzySearch(
                entities,
                searchText,
                limit != undefined ? +limit : undefined,
                "name",
                true
            );
            entities = res.map((d) => d.document);
        }
    }

    res.send(
        entities.map((e) => {
            let { avatarUrl, ...rest } = e;
            return { ...rest, avatar: avatarUrl ?? null };
        })
    );
}

async function eventByCode(req: Request<{ season: string; code: string }>, res: Response) {
    let season = +req.params.season;
    let code = req.params.code;

    if (!isSeason(season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    let event = await Event.findOneBy({ season, code });

    if (!event) {
        res.status(404).send(`No event in season ${season} with code ${code}.`);
        return;
    }

    res.send({
        ...event,
        started: DateTime.fromISO(event.start as any, { zone: event.timezone }) < DateTime.now(),
        ongoing:
            DateTime.fromISO(event.start as any, { zone: event.timezone }) < DateTime.now() &&
            DateTime.now() < DateTime.fromISO(event.end as any, { zone: event.timezone }),
        finished: DateTime.fromISO(event.end as any, { zone: event.timezone }) < DateTime.now(),
    });
}

async function eventMatches(req: Request<{ season: string; code: string }>, res: Response) {
    let season = +req.params.season;
    let code = req.params.code;

    if (!isSeason(season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    let event = await Event.findOneBy({ season, code });

    if (!event) {
        res.status(404).send(`No event in season ${season} with code ${code}.`);
        return;
    }

    let matches = await DATA_SOURCE.getRepository(Match)
        .createQueryBuilder("m")
        .where("m.event_season = :season", { season })
        .andWhere("m.event_code = :code", { code })
        .leftJoinAndMapMany(
            "m.scores",
            `match_score_${season}`,
            "ms",
            "m.event_season = ms.season AND m.event_code = ms.event_code AND m.id = ms.match_id"
        )
        .leftJoinAndMapMany(
            "m.teams",
            "team_match_participation",
            "tmp",
            "m.event_season = tmp.season AND m.event_code = tmp.event_code AND m.id = tmp.match_id"
        )
        .getMany();

    for (let m of matches) {
        (m as any).scores = frontendMSFromDB(m.scores);
        if (m.scores) (m as any).scores.__typename = undefined;
    }

    res.send(matches);
}

async function eventAwards(req: Request<{ season: string; code: string }>, res: Response) {
    let season = +req.params.season;
    let eventCode = req.params.code;

    if (!isSeason(season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    let awards = await Award.findBy({ season, eventCode });

    res.send(awards);
}

async function eventTeams(req: Request<{ season: string; code: string }>, res: Response) {
    let season = +req.params.season;
    let eventCode = req.params.code;

    if (!isSeason(season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    res.send(await getTeps(season, { eventCode }));
}

async function eventSearch(req: Request<{ season: string }>, res: Response) {
    let season = +req.params.season;

    if (!isSeason(season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    let region = req.query.region as RegionOption | undefined;
    let type = req.query.type as EventTypeOption | undefined;
    let hasMatches = req.query.hasMatches;
    let start = req.query.start as string;
    let end = req.query.start as string;
    let limit = req.query.limit as string | undefined;
    let searchText = req.query.searchText as string | undefined;

    if (region && !isRegion(region)) {
        res.status(400).send(`Invalid region ${region}.`);
        return;
    }

    if (type && !isEventType(type)) {
        res.status(400).send(`Invalid event type ${type}.`);
        return;
    }

    if (hasMatches != undefined && hasMatches != "true" && hasMatches != "false") {
        res.status(400).send(`Invalid boolean ${hasMatches} for hasMatches.`);
        return;
    }

    if (start && !isDate(start)) {
        res.status(400).send(`Invalid start date ${start}.`);
        return;
    }

    if (end && !isDate(end)) {
        res.status(400).send(`Invalid end date ${end}.`);
        return;
    }

    if (limit && !isNumber(limit)) {
        res.status(400).send(`Invalid limit ${limit}.`);
        return;
    }

    let q = DATA_SOURCE.getRepository(Event)
        .createQueryBuilder("e")
        .distinctOn(["code"])
        .addSelect("coalesce(m.has_been_played, false)", "has_matches")
        .where("season = :season", { season });

    if (region && region != RegionOption.All) {
        q.andWhere("region_code IN (:...regions)", { regions: getRegionCodes(region) });
    }

    if (type && type != EventTypeOption.All) {
        q.andWhere("type IN (:...types)", { types: getEventTypes(type) });
    }

    if (start) {
        let s = new Date(start);
        q.andWhere('"start" >= :start', { start: s.toISOString().split("T")[0] });
    }

    if (end) {
        let e = new Date(end);
        q.andWhere('"end" <= :end', { end: e.toISOString().split("T")[0] });
    }

    if (limit && (!searchText || searchText.trim() == "")) {
        q.limit(+limit);
    }

    let { entities, raw } = await q
        .leftJoin(Match, "m", "e.season = m.event_season AND e.code = m.event_code")
        .getRawAndEntities();

    for (let i = 0; i < entities.length; i++) {
        (entities[i] as any).hasMatches = raw[i].has_matches;
    }

    if (hasMatches != null) {
        entities = entities.filter((e) => (e as any).hasMatches == (hasMatches == "true"));
    }

    if (searchText && searchText.trim() != "") {
        let res = fuzzySearch(
            entities,
            searchText,
            limit != undefined ? +limit : undefined,
            "name",
            true
        );
        entities = res.map((d) => d.document);
    }

    res.send(entities);
}

async function teamLeagues(req: Request<{ number: string }>, res: Response) {
    let teamNumber = +req.params.number;
    let season = req.query.season as string | undefined;

    if (season && !isSeason(+season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    let memberships = await LeagueTeam.findBy({
        teamNumber,
        ...(season ? { season: +season as Season } : {}),
    });

    res.send(memberships);
}

async function leagueSearch(req: Request<{ season: string }>, res: Response) {
    let season = +req.params.season;

    if (!isSeason(season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    let regionCode = req.query.regionCode as string | undefined;
    let limit = req.query.limit as string | undefined;
    let searchText = req.query.searchText as string | undefined;

    if (limit && !isNumber(limit)) {
        res.status(400).send(`Invalid limit ${limit}.`);
        return;
    }

    let leagues = await League.findBy({
        season,
        ...(regionCode ? { regionCode } : {}),
    });

    if (searchText && searchText.trim() != "") {
        let results = fuzzySearch(
            leagues,
            searchText.trim(),
            limit ? +limit : undefined,
            "name",
            true
        );
        leagues = results.map((d) => d.document);
    } else if (limit) {
        leagues = leagues.slice(0, +limit);
    }

    res.send(leagues);
}

async function getLeagueRankings(
    season: Season,
    leagueCode: string,
    regionCode: string
): Promise<any[]> {
    if (season < firstSeasonLeagueRankings) return [];

    let rankings = await LeagueRanking[season].find({
        where: { leagueCode, regionCode },
        order: { rank: "ASC" },
    });
    let results = [];

    for (let r of rankings) {
        if (r.hasStats) {
            results.push({
                season: r.season,
                leagueCode: r.leagueCode,
                regionCode: r.regionCode,
                teamNumber: r.teamNumber,
                isRemote: r.isRemote,
                stats: {
                    rank: r.rank,
                    avgRp: r.avgRp,
                    rp: r.rp,
                    tb1: r.tb1,
                    tb2: r.tb2,
                    wins: r.wins,
                    losses: r.losses,
                    ties: r.ties,
                    dqs: r.dqs,
                    qualMatchesPlayed: r.qualMatchesPlayed,
                    tot: r.tot,
                    avg: r.avg,
                    opr: r.opr,
                    min: r.min,
                    max: r.max,
                    dev: r.dev,
                },
                createdAt: r.createdAt,
                updatedAt: r.updatedAt,
            });
        } else {
            results.push({
                season: r.season,
                leagueCode: r.leagueCode,
                regionCode: r.regionCode,
                teamNumber: r.teamNumber,
                isRemote: r.isRemote,
                stats: null,
                createdAt: r.createdAt,
                updatedAt: r.updatedAt,
            });
        }
    }

    return results;
}

async function leagueByCode(
    req: Request<{ season: string; regionCode: string; code: string }>,
    res: Response
) {
    let season = +req.params.season;
    let { regionCode, code } = req.params;

    if (!isSeason(season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    let league = await League.findOneBy({ season, code, regionCode });

    if (!league) {
        res.status(404).send(
            `No league in season ${season} with code ${code} and region ${regionCode}.`
        );
        return;
    }

    res.send(league);
}

async function leagueTeams(
    req: Request<{ season: string; regionCode: string; code: string }>,
    res: Response
) {
    let season = +req.params.season;
    let { regionCode, code: leagueCode } = req.params;

    if (!isSeason(season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    res.send(await getLeagueRankings(season, leagueCode, regionCode));
}

async function eventAdvancement(req: Request<{ season: string; code: string }>, res: Response) {
    let season = +req.params.season;
    let eventCode = req.params.code;

    if (!isSeason(season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    let event = await Event.findOneBy({ season, code: eventCode });

    if (!event) {
        res.status(404).send(`No event in season ${season} with code ${eventCode}.`);
        return;
    }

    let advancement = await AdvancementScore.find({
        where: { season, eventCode },
        order: { rank: "ASC" },
    });

    res.send(advancement);
}

async function eventPreview(req: Request<{ season: string; code: string }>, res: Response) {
    let season = +req.params.season;
    let code = req.params.code;

    if (!isSeason(season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    let event = await Event.findOneBy({ season, code });

    if (!event) {
        res.status(404).send(`No event in season ${season} with code ${code}.`);
        return;
    }

    if (event.published) {
        res.status(204).send(`Event ${code} in season ${season} has already finished.`);
        return;
    }

    let roster = await TeamEventParticipation[event.season].find({
        where: { season: event.season, eventCode: event.code },
        select: ["teamNumber"],
    });
    let teamNumbers = roster.map((r) => r.teamNumber);
    if (!teamNumbers.length) {
        res.status(404).send(`No teams found for event ${event.code} in season ${event.season}.`);
        return;
    }

    let descriptor = DESCRIPTORS[event.season];
    let getQuickOpr = (t: TeamEventParticipation) => {
        let val = descriptor.pensSubtract
            ? (t.opr?.totalPoints ?? null)
            : (t.opr?.totalPointsNp ?? t.opr?.totalPoints ?? null);
        return val == null ? null : +val;
    };

    let candidateStats = await TeamEventParticipation[event.season]
        .createQueryBuilder("t")
        .innerJoin(Event, "e", "e.season = t.season AND e.code = t.eventCode")
        .where("t.teamNumber IN (:...teamNumbers)", { teamNumbers })
        .andWhere("NOT t.isRemote")
        .andWhere("t.hasStats")
        .andWhere("NOT e.modified_rules")
        .getMany();

    let bestStats = new Map<
        number,
        { row: TeamEventParticipation; quick: number | null; eventCode: string }
    >();
    for (let row of candidateStats) {
        let quick = getQuickOpr(row);
        let eventCode = row.eventCode;
        let existing = bestStats.get(row.teamNumber);
        if (!existing) {
            bestStats.set(row.teamNumber, { row, quick, eventCode });
            continue;
        }

        let existingValue = existing.quick ?? Number.NEGATIVE_INFINITY;
        let currentValue = quick ?? Number.NEGATIVE_INFINITY;
        if (currentValue > existingValue) {
            bestStats.set(row.teamNumber, { row, quick, eventCode });
        }
    }

    let eventCodes = new Set(candidateStats.map((r) => r.eventCode));
    let events = await Event.findBy({
        season: event.season,
        code: In([...eventCodes]),
    });
    let eventMap = new Map(events.map((e) => [e.code, e]));

    res.send(
        teamNumbers.map((teamNumber) => {
            let entry = bestStats.get(teamNumber);
            return {
                teamNumber,
                npOpr: entry?.quick ?? null,
                stats: entry ? addTypename(entry.row) : null,
                event: eventMap.get(entry?.eventCode ?? "") ?? null,
            };
        })
    );
}

async function eventQuickStats(req: Request<{ season: string; code: string }>, res: Response) {
    let season = +req.params.season;
    let code = req.params.code;
    let region = req.query.region as RegionOption | undefined;

    if (!isSeason(season)) {
        res.status(400).send(`Invalid season ${season}.`);
        return;
    }

    if (region && !isRegion(region)) {
        res.status(400).send(`Invalid region ${region}.`);
        return;
    }

    let event = await Event.findOneBy({ season, code });

    if (!event) {
        res.status(404).send(`No event in season ${season} with code ${code}.`);
        return;
    }

    let roster = await TeamEventParticipation[season].find({
        where: { season, eventCode: event.code },
        select: ["teamNumber"],
    });

    res.send(
        await getQuickStatsOfTeams(
            roster.map((r) => r.teamNumber),
            season,
            region ?? null
        )
    );
}
