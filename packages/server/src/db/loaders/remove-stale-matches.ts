import { Season } from "@ftc-scout/common";
import { EntityManager, In } from "typeorm";
import { Match } from "../entities/Match";
import { MatchScoreSchemas } from "../entities/dyn/match-score";
import { TeamMatchParticipation } from "../entities/TeamMatchParticipation";

export async function removeStaleMatches(
    em: EntityManager,
    season: Season,
    eventCode: string,
    apiMatchIds: Set<number>
): Promise<{ ids: number[]; teams: number[] }> {
    // An empty answer from the API is no reason to delete every match.
    if (apiMatchIds.size === 0) return { ids: [], teams: [] };

    const dbMatches = await em.find(Match, {
        where: { eventSeason: season, eventCode },
        select: { id: true, hasBeenPlayed: true },
    });
    const staleIds = dbMatches
        .filter((m) => !apiMatchIds.has(m.id) && !m.hasBeenPlayed)
        .map((m) => m.id);
    if (staleIds.length === 0) return { ids: [], teams: [] };

    const withScore = new Set(
        (
            await em.find(MatchScoreSchemas[season], {
                where: { season, eventCode, matchId: In(staleIds) },
                select: { matchId: true },
            })
        ).map((r) => r.matchId)
    );
    const ids = staleIds.filter((id) => !withScore.has(id));
    if (ids.length === 0) return { ids: [], teams: [] };

    const tmps = await em.find(TeamMatchParticipation, {
        where: { season, eventCode, matchId: In(ids) },
        select: { teamNumber: true },
    });
    // The participations reference the match, so they go first.
    await em.delete(TeamMatchParticipation, { season, eventCode, matchId: In(ids) });
    await em.delete(Match, { eventSeason: season, eventCode, id: In(ids) });
    console.info(`Deleted stale matches ${season}/${eventCode}: ${ids.join(", ")}.`);

    return { ids, teams: [...new Set(tmps.map((t) => t.teamNumber))] };
}
