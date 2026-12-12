import { invalidateCacheTags } from "./invalidate";

export function teamCacheTag(number: number): string {
    return `team:${number}`;
}

export function invalidateTeams(numbers: Iterable<number>) {
    invalidateCacheTags([...new Set(numbers)].map(teamCacheTag));
}
