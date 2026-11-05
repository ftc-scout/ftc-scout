import {
    Alliance,
    DESCRIPTORS,
    Descriptor,
    EventType,
    Season,
    TournamentLevel,
    TeamEventStatsOptions,
    calculateLeagueTeamEventStats,
    type LeagueFrontendMatch,
    FrontendMatch,
    determineWinner,
    hasAllianceScores,
    calculateTiebreakersFromScores,
    computeRankingPoints as computeRankingPointsShared,
} from "@ftc-scout/common";
import { DATA_SOURCE } from "../data-source";
import { League } from "../entities/League";
import { LeagueTeam } from "../entities/LeagueTeam";
import { Event } from "../entities/Event";
import { Match } from "../entities/Match";
import { LeagueRankingSchemas } from "../entities/dyn/league-ranking";
import { FindOptionsWhere, In, IsNull, Not } from "typeorm";
import { exit } from "process";
import { IS_DEV } from "../../constants";
import { invalidateEvents } from "../../caches/event";

/*This seems to be a mistake in the ftc-events logic, where league meets
 * not in the league were/are being counted towards league rankings, even though they shouldn't be.
 *
 * Temporarily adding all league meets in the region to the rankings calculation until we can confirm whether this is intentional or not, and fix if it's not.
 *
 * Well this is a feature now, since this is normal in Romania and allowed somehow
 * */
const COUNT_NON_LEAGUE_LEAGUE_MEETS = true;

type MatchContribution = {
    matchId: number;
    matchKey: string;
    rp: number;
    tb1: number;
    tb2: number;
};

export type LeagueIdentifier = {
    code: string;
    regionCode: string | null;
};

/**
 * Finds the leagues whose rankings can change when these teams play at an event of the given
 * league. Rankings count every league meet in the region, so besides the event's own league that's
 * every league one of the teams is a member of (parent leagues list the members of their children).
 */
export async function leaguesAffectedByEvent(
    season: Season,
    leagueCode: string,
    regionCode: string | null,
    teamNumbers: number[]
): Promise<LeagueIdentifier[]> {
    let leagues: LeagueIdentifier[] = [{ code: leagueCode, regionCode }];
    if (regionCode != null && teamNumbers.length) {
        let memberships = await LeagueTeam.find({
            where: { season, regionCode, teamNumber: In(teamNumbers) },
            select: ["leagueCode", "regionCode"],
        });
        leagues.push(...memberships.map((m) => ({ code: m.leagueCode, regionCode: m.regionCode })));
    }
    return dedupeLeagues(leagues);
}

/**
 * Recomputes the rankings of each league. Failures are logged instead of thrown so one league can't
 * stop the others, or the loader that changed them, from finishing.
 */
export async function recomputeLeagues(season: Season, leagues: LeagueIdentifier[]) {
    leagues = dedupeLeagues(leagues);
    if (!leagues.length) return;

    console.info(`Recomputing rankings for ${leagues.length} leagues.`);
    for (let { code, regionCode } of leagues) {
        try {
            await recomputeLeagueRankings(season, code, regionCode);
        } catch (e) {
            console.error(`!!! ERROR recomputing league rankings for ${code} (${regionCode}) !!!`);
            console.error(e);

            if (IS_DEV) {
                exit(1);
            }
        }
    }

    // Every event of a league shows its rankings, and their pages are cached.
    let events = await Event.find({
        where: leagues.map(({ code, regionCode }) => ({
            season,
            leagueCode: code,
            ...(regionCode != null ? { regionCode } : {}),
        })),
        select: { code: true },
    });
    invalidateEvents(
        season,
        events.map((e) => e.code)
    );
}

export type LeagueSelection = {
    league: League;
    // Every played qualification match the ranking can use, empty if there are none yet.
    matches: LeagueFrontendMatch[];
    // The teams the ranking is calculated for, and the ones it ranks (null to rank all of them).
    teamNumbers: number[];
    rankedTeams: Set<number> | null;
    // The keys of the matches that count for each team, padded with filler matches.
    selections: Map<number, Set<string>>;
};

/**
 * Loads the matches a league's ranking is based on and picks the ones that count for each team:
 * its best 10 league meet matches, padded to 10 with empty ones, and all its league tournament
 * matches. Returns null if the league doesn't exist.
 */
export async function loadLeagueSelection(
    season: Season,
    leagueCode: string,
    regionCode: string | null
): Promise<LeagueSelection | null> {
    let where: FindOptionsWhere<League>[] =
        regionCode == null
            ? [{ season, code: leagueCode }]
            : [{ season, code: leagueCode, regionCode }];
    let league = await League.findOne({ where });
    if (!league) return null;
    let leagueRegion = league.regionCode;

    let { leagueMeetCodes, tournamentCodes, ownTournamentCodes, includedLeagues } =
        await eventsForLeague(season, league);
    let allEventCodes = [...new Set([...leagueMeetCodes, ...tournamentCodes])];
    let allEventCodesLeague = [...new Set([...leagueMeetCodes, ...tournamentCodes])];

    let empty = { league, matches: [], teamNumbers: [], rankedTeams: null, selections: new Map() };
    if (!allEventCodes.length) return empty;

    if (COUNT_NON_LEAGUE_LEAGUE_MEETS) {
        let allLeaugeMeetsInRegion = await Event.find({
            where: {
                season,
                type: EventType.LeagueMeet,
                code: Not(In(leagueMeetCodes.length ? leagueMeetCodes : [""])),
                regionCode: regionCondition(leagueRegion),
            },
        });
        let allLeagueMeetCodesInRegion = allLeaugeMeetsInRegion.map((e) => e.code);
        allEventCodes = allEventCodes.concat(allLeagueMeetCodesInRegion);
    }

    let strictTeamNumbers = new Set(
        (
            await LeagueTeam.find({
                where: {
                    season,
                    leagueCode: league.code,
                    regionCode: regionCondition(league.regionCode),
                },
            })
        ).map((t) => t.teamNumber)
    );

    let matches = await DATA_SOURCE.getRepository(Match)
        .createQueryBuilder("m")
        .where("m.event_season = :season", { season })
        .andWhere("m.event_code IN (:...codes)", { codes: allEventCodes })
        .andWhere("m.has_been_played")
        .andWhere("m.tournament_level = :tournamentLevel", {
            tournamentLevel: TournamentLevel.Quals,
        })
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

    if (!matches.length) return empty;

    let allFrontendMatches = matches.map(
        (m) =>
            ({
                id: m.id,
                ...m.toFrontend(),
                eventCode: m.eventCode,
            } as LeagueFrontendMatch)
    );

    let leagueTeamWhere: FindOptionsWhere<LeagueTeam>[] = includedLeagues.map((l) => ({
        season,
        leagueCode: l.code,
        regionCode: regionCondition(l.regionCode),
    }));
    let leagueTeams = leagueTeamWhere.length
        ? await LeagueTeam.find({
              where: leagueTeamWhere,
          })
        : [];
    let eventTeamNumbers = allFrontendMatches
        .filter((m) => allEventCodesLeague.includes(m.eventCode))
        .flatMap((m) => m.teams.map((t) => t.teamNumber))
        .filter((n): n is number => n != null);

    // FIRST also ranks teams that aren't members but played at one of the league's tournaments.
    let tournamentTeams = allFrontendMatches
        .filter((m) => ownTournamentCodes.includes(m.eventCode))
        .flatMap((m) => m.teams.filter((t) => !t.surrogate).map((t) => t.teamNumber));

    // Parent leagues list the members of their children, so teams can appear more than once.
    let teamNumbers = [
        ...new Set(
            leagueTeams.length
                ? [...leagueTeams.map((t) => t.teamNumber), ...tournamentTeams]
                : eventTeamNumbers
        ),
    ];
    let isLeagueTeam = new Set(teamNumbers);

    let descriptor = DESCRIPTORS[season];
    let selections = buildMatchSelections(
        allFrontendMatches,
        descriptor,
        new Set(tournamentCodes),
        teamNumbers
    );

    selections = new Map(
        [...selections.entries()].filter(([teamNumber]) => isLeagueTeam.has(teamNumber))
    );

    return {
        league,
        matches: allFrontendMatches,
        teamNumbers,
        rankedTeams: strictTeamNumbers.size
            ? new Set([...strictTeamNumbers, ...tournamentTeams])
            : null,
        selections,
    };
}

/**
 * The matches that count for a team's league ranking, and the number of empty matches that pad
 * them to 10.
 */
export function countedLeagueMatches(selection: LeagueSelection, teamNumber: number) {
    let keys = selection.selections.get(teamNumber) ?? new Set<string>();
    return {
        matches: selection.matches.filter((m) => keys.has(makeMatchKey(m))),
        fillers: [...keys].filter((k) => k.startsWith("filler:")).length,
    };
}

export async function recomputeLeagueRankings(
    season: Season,
    leagueCode: string,
    regionCode: string | null
) {
    // Only recompute leagues for Season.PowerPlay (2022) and newer.
    if (!Number.isFinite(season) || season < Season.PowerPlay) {
        console.info(
            `Skipping league ranking recompute for ${leagueCode} (${season}) — leagues are only supported for ${Season.PowerPlay} and up.`
        );
        return;
    }

    let selection = await loadLeagueSelection(season, leagueCode, regionCode);
    if (!selection) return;
    let { league, matches: allFrontendMatches, teamNumbers, rankedTeams, selections } = selection;
    let leagueRegion = league.regionCode;

    console.info(
        `Recomputing league rankings for ${leagueCode} (${season}, region: ${leagueRegion})`
    );

    if (!allFrontendMatches.length) {
        await clearLeagueRankings(season, leagueCode, leagueRegion);
        return;
    }

    let isLeagueTeam = new Set(teamNumbers);

    const includeMatch: TeamEventStatsOptions["includeMatch"] = (teamNumber, match) => {
        let matchesForTeam = selections.get(teamNumber);
        if (!matchesForTeam) return false;
        return matchesForTeam.has(makeMatchKey(match));
    };

    let stats = calculateLeagueTeamEventStats(
        season,
        leagueCode,
        league.remote,
        allFrontendMatches,
        teamNumbers,
        {
            includeMatch,
            forceAverageOpr: true,
        }
    );

    let allMatchStats = calculateLeagueTeamEventStats(
        season,
        leagueCode,
        league.remote,
        allFrontendMatches,
        teamNumbers,
        {
            includeMatch: (teamNumber, match) =>
                isLeagueTeam.has(teamNumber) && match.eventCode != "filler",
        }
    );

    stats = stats
        .filter((s) => rankedTeams == null || rankedTeams.has(s.teamNumber))
        .sort((a, b) => a.rank - b.rank)
        .map((s, i) => ({ ...s, rank: i + 1 }));
    let totalsByTeam = new Map(allMatchStats.map((s) => [s.teamNumber, s]));
    stats = stats.map((s) => {
        let totals = totalsByTeam.get(s.teamNumber);
        if (totals) {
            s.qualMatchesPlayed = totals.qualMatchesPlayed;
            s.avgRp = totals.rp;
            s.tot = totals.tot;
            s.avg = totals.avg;
            s.min = totals.min;
            s.max = totals.max;
            s.dev = totals.dev;
            s.opr = totals.opr;
        }
        return s;
    });

    let repo = DATA_SOURCE.getRepository(LeagueRankingSchemas[season]);
    await repo
        .createQueryBuilder()
        .delete()
        .where("season = :season AND league_code = :leagueCode AND region_code = :regionCode", {
            season,
            leagueCode,
            regionCode: leagueRegion,
        })
        .execute();

    let rows = stats
        .filter((s) => s.hasStats)
        .map((s) => ({
            season: s.season,
            leagueCode,
            regionCode: leagueRegion,
            teamNumber: s.teamNumber,
            isRemote: s.isRemote,
            rank: s.rank,
            rp: s.rp,
            avgRp: s.avgRp,
            tb1: s.tb1,
            tb2: s.tb2,
            wins: s.wins,
            losses: s.losses,
            ties: s.ties,
            dqs: s.dqs,
            qualMatchesPlayed: s.qualMatchesPlayed,
            hasStats: s.hasStats,
            tot: s.tot,
            avg: s.avg,
            min: s.min,
            max: s.max,
            dev: s.dev,
            opr: s.opr,
        }));

    if (rows.length) {
        await repo.save(rows, { chunk: 200 });
    }
}

async function clearLeagueRankings(season: Season, leagueCode: string, regionCode: string) {
    let repo = DATA_SOURCE.getRepository(LeagueRankingSchemas[season]);
    await repo
        .createQueryBuilder()
        .delete()
        .where("season = :season AND league_code = :leagueCode AND region_code = :regionCode", {
            season,
            leagueCode,
            regionCode,
        })
        .execute();
}

function buildMatchSelections(
    frontendMatches: LeagueFrontendMatch[],
    descriptor: Descriptor,
    tournamentEventCodes: Set<string>,
    teamNumbers?: number[]
) {
    let contributions = new Map<number, MatchContribution[]>();
    let autoSelections = new Map<number, Set<string>>();

    for (let teamNumber of teamNumbers ?? []) {
        autoSelections.set(teamNumber, new Set());
        contributions.set(teamNumber, []);
    }

    for (let match of frontendMatches) {
        let isTournamentEvent = tournamentEventCodes.has(match.eventCode);
        let hasScores = hasAllianceScores(match.scores);

        if (isTournamentEvent) {
            if (!hasScores) continue;
            for (let participant of match.teams) {
                if (participant.surrogate) continue;
                if (!autoSelections.has(participant.teamNumber)) {
                    autoSelections.set(participant.teamNumber, new Set());
                }
                autoSelections.get(participant.teamNumber)!.add(makeMatchKey(match));
            }
            continue;
        }

        for (let participant of match.teams) {
            if (participant.surrogate) continue;
            let metric = computeContribution(descriptor, match, participant);
            if (!metric) continue;
            if (!contributions.has(participant.teamNumber)) {
                contributions.set(participant.teamNumber, []);
            }
            contributions.get(participant.teamNumber)!.push(metric);
        }
    }

    let selections = new Map<number, Set<string>>();
    for (let [teamNumber, metrics] of contributions.entries()) {
        metrics.sort(compareContributions);
        let selected = metrics.slice(0, 10).map((m) => m.matchKey);
        for (let i = 1; i <= 10 && selected.length < 10; i++) {
            selected.push(makeMatchKey({ eventCode: "filler", id: i } as LeagueFrontendMatch));
        }
        selections.set(teamNumber, new Set(selected));
    }

    for (let [teamNumber, matches] of autoSelections.entries()) {
        if (!selections.has(teamNumber)) {
            selections.set(teamNumber, new Set());
        }
        let set = selections.get(teamNumber)!;
        matches.forEach((m) => set.add(m));
    }

    return selections;
}

function compareContributions(a: MatchContribution, b: MatchContribution) {
    if (b.rp !== a.rp) return b.rp - a.rp;
    if (b.tb1 !== a.tb1) return b.tb1 - a.tb1;
    if (b.tb2 !== a.tb2) return b.tb2 - a.tb2;
    if (a.matchId !== b.matchId) return a.matchId - b.matchId;
    return a.matchKey.localeCompare(b.matchKey);
}

function computeContribution(
    descriptor: Descriptor,
    match: LeagueFrontendMatch,
    participant: LeagueFrontendMatch["teams"][number]
): MatchContribution | null {
    if (participant.dq) {
        return {
            matchId: match.id,
            matchKey: makeMatchKey(match),
            rp: 0,
            tb1: 0,
            tb2: 0,
        };
    }

    let allianceScore = getAllianceScore(match, participant.alliance);
    if (!allianceScore) return null;
    let winningAlliance = getWinningAlliance(match);
    let rp = computeRankingPoints(descriptor, participant, allianceScore, winningAlliance);
    let { tb1, tb2 } = computeTieBreakerPoints(descriptor, match, allianceScore);

    return {
        matchId: match.id,
        matchKey: makeMatchKey(match),
        rp,
        tb1,
        tb2,
    };
}

function getAllianceScore(
    match: LeagueFrontendMatch,
    alliance: Alliance
): Record<string, any> | null {
    if (!match.scores) return null;
    if ("red" in match.scores) {
        return alliance == Alliance.Red ? match.scores.red : match.scores.blue;
    }
    return match.scores;
}

export function getWinningAlliance(match: FrontendMatch): Alliance | null {
    if (!hasAllianceScores(match.scores)) return null;
    return determineWinner(match.scores.red, match.scores.blue);
}

export function computeRankingPoints(
    descriptor: Descriptor,
    participant: FrontendMatch["teams"][number],
    allianceScore: Record<string, any>,
    winningAlliance: Alliance | null
) {
    return computeRankingPointsShared(
        descriptor,
        participant.alliance,
        allianceScore,
        winningAlliance
    );
}

function computeTieBreakerPoints(
    descriptor: Descriptor,
    match: LeagueFrontendMatch,
    allianceScore: Record<string, any>
) {
    if (descriptor.rankings.tb == "LosingScore") {
        if (!hasAllianceScores(match.scores)) {
            return { tb1: 0, tb2: 0 };
        }
        let losingScore = Math.min(
            match.scores.red.totalPointsNp ?? 0,
            match.scores.blue.totalPointsNp ?? 0
        );
        return { tb1: losingScore, tb2: 0 };
    }

    return calculateTiebreakersFromScores(descriptor, allianceScore);
}

function makeMatchKey(match: LeagueFrontendMatch) {
    return `${match.eventCode}:${match.id}`;
}

async function eventsForLeague(season: Season, league: League) {
    // The league's children, its parent and the parent's other children share league meets and
    // tournaments with it. League codes are only unique within a region.
    let where: FindOptionsWhere<League>[] = [
        { season, regionCode: league.regionCode, parentLeagueCode: league.code },
    ];
    if (league.parentLeagueCode) {
        where.push(
            { season, regionCode: league.regionCode, code: league.parentLeagueCode },
            { season, regionCode: league.regionCode, parentLeagueCode: league.parentLeagueCode }
        );
    }
    let relatedLeagues = await League.find({ where, select: ["code", "regionCode"] });

    let includedLeagues = relatedLeagues.length
        ? relatedLeagues.map<LeagueIdentifier>((l) => ({
              code: l.code,
              regionCode: l.regionCode ?? null,
          }))
        : [];

    includedLeagues.push({ code: league.code, regionCode: league.regionCode ?? null });
    includedLeagues = dedupeLeagues(includedLeagues);

    let eventWhere: FindOptionsWhere<Event>[] = includedLeagues.map((l) => ({
        season,
        leagueCode: l.code,
        regionCode: regionCondition(l.regionCode),
    }));
    let events = eventWhere.length ? await Event.find({ where: eventWhere }) : [];

    let leagueMeetCodes = events.filter((e) => e.type == EventType.LeagueMeet).map((e) => e.code);
    let tournaments = events.filter((e) => e.type == EventType.LeagueTournament);
    let tournamentCodes = tournaments.map((e) => e.code);
    let ownTournamentCodes = tournaments
        .filter((e) => e.leagueCode == league.code)
        .map((e) => e.code);

    return { leagueMeetCodes, tournamentCodes, ownTournamentCodes, includedLeagues };
}

function dedupeLeagues(leagues: LeagueIdentifier[]) {
    let map = new Map<string, LeagueIdentifier>();
    for (let league of leagues) {
        let key = `${league.code}::${league.regionCode ?? ""}`;
        if (!map.has(key)) {
            map.set(key, league);
        }
    }
    return [...map.values()];
}

function regionCondition(regionCode: string | null) {
    return regionCode == null ? IsNull() : regionCode;
}
