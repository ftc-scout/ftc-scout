import type { ApolloServerPlugin, GraphQLRequestContext } from "@apollo/server";
import { HeaderMap } from "@apollo/server";
import crypto from "crypto";
import { publishToAllWorkers, pubsub } from "../resolvers/pubsub";
import { TaggedResponseCache } from "./tagged-cache";

interface CacheControlHint {
    maxAge?: number;
    edgeMaxAge?: number;
    scope?: "PUBLIC" | "PRIVATE";
    tagged?: boolean;
}

export function teamCacheTag(number: number): string {
    return `team:${number}`;
}

export function eventCacheTag(season: number, code: string): string {
    return `event:${season}:${code.toLowerCase()}`;
}

// Operations that should be cached with their TTL in seconds, lowercase keys for case-insensitive matching
const CACHE_CONFIG: Record<string, CacheControlHint> = {
    homepage: { maxAge: 120, scope: "PUBLIC" }, // 1 minute
    teprecords: { maxAge: 600, scope: "PUBLIC" }, // 10 minutes
    matchrecords: { maxAge: 600, scope: "PUBLIC" },
    eventbycode: { maxAge: 300, scope: "PUBLIC" }, // 5 minutes
    eventssearch: { maxAge: 3600, scope: "PUBLIC" },
    activeteamscount: { maxAge: 600, scope: "PUBLIC" }, // 10 minutes
    teamsregionsearch: { maxAge: 3600, scope: "PUBLIC" }, // 1 hour
    combinedsearch: { maxAge: 3600, scope: "PUBLIC" },
    teamssearch: { maxAge: 3600, scope: "PUBLIC" },
    team: { maxAge: 600, edgeMaxAge: 30, scope: "PUBLIC", tagged: true },
    eventpage: { maxAge: 600, edgeMaxAge: 30, scope: "PUBLIC", tagged: true },
};

const MAX_TAGS_PER_RESPONSE = 2000;
const CACHE_INVALIDATION_KEY = "RESPONSE_CACHE_INVALIDATE";

export function invalidateResponseCache(tags: string[]) {
    if (tags.length) publishToAllWorkers(CACHE_INVALIDATION_KEY, { tags });
}

export function collectCacheTags(typeName: string, source: any, tags: Set<string>) {
    if (!source || typeof source != "object") return;

    if (typeof source.teamNumber == "number") tags.add(teamCacheTag(source.teamNumber));
    if (typeName == "Team" && typeof source.number == "number") {
        tags.add(teamCacheTag(source.number));
    }

    let season = source.season ?? source.eventSeason;
    let code = source.eventCode ?? (typeName == "Event" ? source.code : undefined);
    if (typeof season == "number" && typeof code == "string") {
        tags.add(eventCacheTag(season, code));
    }
}

function generateCacheKey(
    operationName: string,
    query: string,
    variables: Record<string, any>
): string {
    const hash = crypto.createHash("sha256");
    hash.update(operationName);
    hash.update(query);
    hash.update(JSON.stringify(variables));
    return `gql:${operationName}:${hash.digest("hex")}`;
}

export function responseCachePlugin(cache: TaggedResponseCache): ApolloServerPlugin {
    pubsub.subscribe(CACHE_INVALIDATION_KEY, ({ tags }: { tags: string[] }) =>
        cache.invalidate(tags)
    );

    console.log(
        "[RESPONSE CACHE PLUGIN] Initialized with cache config:",
        Object.keys(CACHE_CONFIG)
    );

    return {
        async requestDidStart() {
            let cacheKey: string | null = null;
            let operationName: string | null = null;
            let shouldCache = false;
            let tagged = false;
            let ttl = 0;
            let edgeTtl = 0;
            let startedAt = 0;
            let tags = new Set<string>();
            let cachedResponse: any = null;

            return {
                async didResolveOperation(requestContext: GraphQLRequestContext<any>) {
                    operationName = requestContext.operationName || null;

                    if (!operationName) {
                        return;
                    }

                    // Check cache config using lowercase for case-insensitive matching
                    const config = CACHE_CONFIG[operationName.toLowerCase()];
                    if (!config) {
                        return;
                    }

                    ttl = config.maxAge || 0;
                    edgeTtl = Math.min(config.edgeMaxAge ?? ttl, ttl);
                    shouldCache = ttl > 0;
                    tagged = !!config.tagged;

                    if (!shouldCache) {
                        return;
                    }

                    cacheKey = generateCacheKey(
                        operationName,
                        requestContext.request.query || "",
                        requestContext.request.variables || {}
                    );
                    startedAt = cache.now();

                    // Try to get cached response
                    try {
                        const cached = cache.get(cacheKey);
                        if (cached) {
                            cachedResponse = cached;
                        }
                    } catch (error) {
                        console.error(`[CACHE ERROR] ${operationName}:`, error);
                    }
                },

                async responseForOperation() {
                    if (cachedResponse) {
                        const headers = new HeaderMap();
                        headers.set("cache-control", `public, max-age=${edgeTtl}`);
                        headers.set("x-cache", "HIT");

                        return {
                            body: {
                                kind: "single" as const,
                                singleResult: cachedResponse,
                            },
                            http: {
                                headers,
                            },
                        };
                    }
                    return null;
                },

                async executionDidStart() {
                    if (!shouldCache || !tagged) return;
                    return {
                        willResolveField({ source, info }) {
                            collectCacheTags(info.parentType.name, source, tags);
                        },
                    };
                },

                async willSendResponse(requestContext: GraphQLRequestContext<any>) {
                    if (!shouldCache || !cacheKey || !operationName || cachedResponse) {
                        return;
                    }

                    // Don't cache errors
                    if (
                        requestContext.response?.body?.kind === "single" &&
                        requestContext.response.body.singleResult.errors
                    ) {
                        return;
                    }

                    if (tags.size > MAX_TAGS_PER_RESPONSE || cache.changedSince(tags, startedAt)) {
                        return;
                    }

                    // Cache the successful response
                    try {
                        const responseBody =
                            requestContext.response?.body?.kind === "single"
                                ? requestContext.response.body.singleResult
                                : null;

                        if (responseBody) {
                            cache.set(cacheKey, responseBody, [...tags], ttl);

                            // Add cache headers
                            if (requestContext.response.http?.headers) {
                                requestContext.response.http.headers.set(
                                    "cache-control",
                                    `public, max-age=${edgeTtl}`
                                );
                                requestContext.response.http.headers.set("x-cache", "MISS");
                            }
                        }
                    } catch (error) {
                        console.error(`[CACHE SET ERROR] ${operationName}:`, error);
                    }
                },
            };
        },
    };
}
