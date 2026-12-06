import { invalidateCacheTags } from "./invalidate";

export function eventCacheTag(season: number, code: string): string {
    return `event:${season}:${code.toLowerCase()}`;
}

export function invalidateEvents(season: number, codes: Iterable<string>) {
    invalidateCacheTags([...new Set(codes)].map((code) => eventCacheTag(season, code)));
}
