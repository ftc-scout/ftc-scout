import { Season } from "@ftc-scout/common";
import { EntityManager, In } from "typeorm";
import { Event } from "../entities/Event";
import { Match } from "../entities/Match";
import { TeamEventParticipationSchemas as TepSchemas } from "../entities/dyn/team-event-participation";

export async function removeStaleEvents(
    em: EntityManager,
    season: Season,
    apiCodes: Set<string>
): Promise<{ codes: string[]; teams: number[] }> {
    // An empty answer from the API is no reason to delete every event.
    if (apiCodes.size === 0) return { codes: [], teams: [] };

    const dbEvents = await em.find(Event, { where: { season }, select: { code: true } });
    const staleCodes = dbEvents.map((e) => e.code).filter((code) => !apiCodes.has(code));
    if (staleCodes.length === 0) return { codes: [], teams: [] };

    const withMatches = new Set(
        (
            await em.find(Match, {
                where: { eventSeason: season, eventCode: In(staleCodes) },
                select: { eventCode: true },
            })
        ).map((m) => m.eventCode)
    );
    const codes = staleCodes.filter((code) => !withMatches.has(code));
    if (codes.length === 0) return { codes: [], teams: [] };

    const tepRepo = em.getRepository(TepSchemas[season]);
    const teps = await tepRepo.find({
        where: { season, eventCode: In(codes) },
        select: { teamNumber: true },
    });
    await tepRepo.delete({ season, eventCode: In(codes) });
    await em.delete(Event, { season, code: In(codes) });
    console.info(`Deleted ${codes.length} stale events for ${season}: ${codes.join(", ")}.`);

    return { codes, teams: [...new Set(teps.map((t) => t.teamNumber))] };
}
