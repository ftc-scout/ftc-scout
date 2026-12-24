import { Season } from "@ftc-scout/common";
import { EntityManager, In } from "typeorm";
import { TeamMatchParticipation } from "../entities/TeamMatchParticipation";
import { TeamEventParticipationSchemas as TepSchemas } from "../entities/dyn/team-event-participation";

export async function removeStaleEventTeps(
    em: EntityManager,
    season: Season,
    eventCode: string,
    keepNumbers: Set<number>
): Promise<number[]> {
    // An empty answer from the API is no reason to delete every registration.
    if (keepNumbers.size === 0) return [];

    const tepRepo = em.getRepository(TepSchemas[season]);
    const dbRows = await tepRepo.find({
        where: { season, eventCode },
        select: { teamNumber: true },
    });
    const staleNumbers = dbRows.map((r) => r.teamNumber).filter((n) => !keepNumbers.has(n));
    if (staleNumbers.length === 0) return [];

    const teamsWithMatches = new Set(
        (
            await em.find(TeamMatchParticipation, {
                where: { season, eventCode, teamNumber: In(staleNumbers) },
                select: { teamNumber: true },
            })
        ).map((r) => r.teamNumber)
    );
    const removed = staleNumbers.filter((n) => !teamsWithMatches.has(n));
    if (removed.length === 0) return [];

    await tepRepo.delete({ season, eventCode, teamNumber: In(removed) });
    console.info(`Deleted stale TEPs ${season}/${eventCode}: ${removed.join(", ")}.`);
    return removed;
}
