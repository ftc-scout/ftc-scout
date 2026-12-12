import type { ApolloServerPlugin, GraphQLRequestContext } from "@apollo/server";
import { HeaderMap } from "@apollo/server";
import crypto from "crypto";
import { parse } from "url";
import type { NextFunction, Request, Response } from "express";
import LRUCache from "lru-cache";
import { CacheEntry, TaggedResponseCache } from "./tagged-cache";
import { onCacheInvalidation } from "./invalidate";
import { CacheTagCollector } from "./rules";

interface CacheControlHint {
    maxAge: number;
    clientMaxAge: number;
    scope?: "PUBLIC" | "PRIVATE";
}

// Operations to cache. Lowercase keys for case-insensitive matching.
// - maxAge: longest the server keeps a response (upper bounds, see QUERY_RULES for tag rules)
// - clientMaxAge: longest a browser (or CDN) keeps it. We can't invalidate them and can be
//      revalidated with a 304, so doesnt take much resources
// General rules:
// - 10 minutes (600) for pages that change often and have tags
//      + 1 minute (60) for CDN, when fast updates are not as important
//      + .5 minutes (30) for CDN, when fast updates are more important
// - 1 hour (3600) for large queries that not change often (also have tags) + 5 minute (300) CDN because low prio
const CACHE_CONFIG: Record<string, CacheControlHint> = {
    homepage: { maxAge: 600, clientMaxAge: 60, scope: "PUBLIC" },
    teprecords: { maxAge: 600, clientMaxAge: 60, scope: "PUBLIC" },
    matchrecords: { maxAge: 600, clientMaxAge: 60, scope: "PUBLIC" },

    // Lists only change through the hourly events / daily teams loads.
    eventssearch: { maxAge: 3600, clientMaxAge: 300, scope: "PUBLIC" },
    teamsregionsearch: { maxAge: 3600, clientMaxAge: 300, scope: "PUBLIC" },
    combinedsearch: { maxAge: 3600, clientMaxAge: 300, scope: "PUBLIC" },
    teamssearch: { maxAge: 3600, clientMaxAge: 300, scope: "PUBLIC" },

    team: { maxAge: 600, clientMaxAge: 30, scope: "PUBLIC" },
    eventpage: { maxAge: 600, clientMaxAge: 30, scope: "PUBLIC" },
};

const MAX_TAGS_PER_RESPONSE = 2000;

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

function maxAgeFor(clientMaxAge: number, secondsLeft: number): number {
    return Math.min(clientMaxAge, secondsLeft);
}

/** Shared type for Apollo and express */
type Headers = { set(name: string, value: string): unknown };

function setCacheHeaders(headers: Headers, entry: CacheEntry, maxAge: number) {
    headers.set("etag", entry.etag);
    headers.set("cache-control", `public, max-age=${maxAge}`);
}

// What the cacheKey is for a query before APOLLO parses it
// Capped by size too, the downside of a long query not being saved is that the normal cache would handle it,
// but would still return 304 if ETag matches the normal cache. Not a big problem and it is meant for persistent queries
const MAX_URL_LENGTH = 2048;
const cachedUrls = new LRUCache<string, { cacheKey: string; clientMaxAge: number }>({
    max: 50_000,
    maxSize: 10_000_000, // characters of URLs and keys
    sizeCalculation: (value, search) => search.length + value.cacheKey.length,
});

function rememberUrl(search: string | null, cacheKey: string, clientMaxAge: number) {
    if (search == null || search.length > MAX_URL_LENGTH) return;
    cachedUrls.set(search, { cacheKey, clientMaxAge });
}

/**
 * Check if the cached response (if available) is the same as the CDN has,
 * when it is the same respond with 304
 */
export function notModifiedMiddleware(cache: TaggedResponseCache) {
    return (req: Request, res: Response, next: NextFunction) => {
        let ifNoneMatch = req.headers["if-none-match"];
        if (req.method != "GET" || !ifNoneMatch) return next();

        // Find the cacheKey from cachedUrls
        let url = cachedUrls.get(parse(req.url).search ?? "");
        let entry = url && cache.get(url.cacheKey);
        if (!url || !entry || !etagMatches(ifNoneMatch, entry.etag)) return next();

        setCacheHeaders(res, entry, maxAgeFor(url.clientMaxAge, cache.secondsLeft(url.cacheKey)));
        res.setHeader("x-cache", "HIT");
        res.status(304).end();
    };
}

/** If-None-Match compares weakly: a CDN marks ETags weak (W/) when it compresses. */
function etagMatches(ifNoneMatch: string, etag: string): boolean {
    let strip = (tag: string) => tag.trim().replace(/^W\//, "");
    return ifNoneMatch.split(",").some((tag) => tag.trim() == "*" || strip(tag) == strip(etag));
}

export function responseCachePlugin(cache: TaggedResponseCache): ApolloServerPlugin {
    onCacheInvalidation((tags) => cache.invalidate(tags));

    console.log(
        "[RESPONSE CACHE PLUGIN] Initialized with cache config:",
        Object.keys(CACHE_CONFIG)
    );

    return {
        async requestDidStart() {
            let cacheKey: string | null = null;
            let operationName: string | null = null;
            let shouldCache = false;
            let ttl = 0;
            let clientMaxAge = 0;
            let getSearch: string | null = null;
            let startedAt = 0;
            let deps = new CacheTagCollector();
            let cachedResponse: CacheEntry | null = null;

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
                    clientMaxAge = config.clientMaxAge;
                    let http = requestContext.request.http;
                    getSearch = http?.method == "GET" ? http.search : null;
                    shouldCache = ttl > 0;

                    if (!shouldCache) {
                        return;
                    }

                    cacheKey = generateCacheKey(
                        operationName,
                        requestContext.source ?? requestContext.request.query ?? "",
                        requestContext.request.variables || {}
                    );
                    startedAt = cache.now();

                    // Try to get cached response
                    try {
                        cachedResponse = cache.get(cacheKey) ?? null;
                    } catch (error) {
                        console.error(`[CACHE ERROR] ${operationName}:`, error);
                    }
                },

                async responseForOperation() {
                    if (cachedResponse && cacheKey) {
                        const headers = new HeaderMap();
                        let maxAge = maxAgeFor(clientMaxAge, cache.secondsLeft(cacheKey));
                        setCacheHeaders(headers, cachedResponse, maxAge);
                        headers.set("x-cache", "HIT");
                        rememberUrl(getSearch, cacheKey, clientMaxAge);

                        return {
                            body: {
                                kind: "single" as const,
                                singleResult: cachedResponse.body as any,
                            },
                            http: {
                                headers,
                            },
                        };
                    }
                    return null;
                },

                async executionDidStart() {
                    if (!shouldCache) return;
                    return {
                        willResolveField({ source, args, info }) {
                            deps.field(
                                info.parentType.name,
                                info.fieldName,
                                source,
                                args,
                                info.path
                            );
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

                    let tags = deps.tags;
                    if (
                        !deps.cacheable ||
                        tags.size > MAX_TAGS_PER_RESPONSE ||
                        cache.changedSince(tags, startedAt)
                    ) {
                        return;
                    }
                    // Values that change with time (an event starting) expire then.
                    let storeFor = Math.min(ttl, Math.floor((deps.until - Date.now()) / 1000));
                    if (storeFor <= 0) return;

                    // Cache the successful response
                    try {
                        const responseBody =
                            requestContext.response?.body?.kind === "single"
                                ? requestContext.response.body.singleResult
                                : null;

                        let entry =
                            responseBody && cache.set(cacheKey, responseBody, [...tags], storeFor);
                        let headers = requestContext.response.http?.headers;
                        if (entry && headers) {
                            setCacheHeaders(headers, entry, maxAgeFor(clientMaxAge, storeFor));
                            headers.set("x-cache", "MISS");
                            rememberUrl(getSearch, cacheKey, clientMaxAge);
                        }
                    } catch (error) {
                        console.error(`[CACHE SET ERROR] ${operationName}:`, error);
                    }
                },
            };
        },
    };
}
