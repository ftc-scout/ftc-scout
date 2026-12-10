import { publishToAllWorkers, pubsub } from "../graphql/resolvers/pubsub";

const CACHE_INVALIDATION_KEY = "RESPONSE_CACHE_INVALIDATE";

export function invalidateCacheTags(tags: string[]) {
    if (tags.length) publishToAllWorkers(CACHE_INVALIDATION_KEY, { tags });
}

export function onCacheInvalidation(handler: (tags: string[]) => void) {
    pubsub.subscribe(CACHE_INVALIDATION_KEY, ({ tags }: { tags: string[] }) => handler(tags));
}
