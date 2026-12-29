import { invalidateCacheTags } from "./invalidate";

/**
 * Without a region the tag uses "*", which invalidateLeagues always clears too.
 */
export function leagueCacheTag(season: number, regionCode: string | null, code: string): string {
    return `league:${season}:${(regionCode ?? "*").toLowerCase()}:${code.toLowerCase()}`;
}

export function invalidateLeagues(
    season: number,
    leagues: Iterable<{ code: string; regionCode: string | null }>
) {
    let tags = new Set<string>();
    for (let { code, regionCode } of leagues) {
        tags.add(leagueCacheTag(season, regionCode, code));
        tags.add(leagueCacheTag(season, null, code));
    }
    invalidateCacheTags([...tags]);
}
