// Caches query responses until the data they were made from changes (see cache.ts). The tags of a
// response are collected while its fields resolve (cache-rules.ts).

import type { ApolloServerPlugin } from "@apollo/server";
import type { KeyValueCache } from "@apollo/utils.keyvaluecache";
import { HeaderMap } from "@apollo/server";
import crypto from "crypto";
import { Stamp, invalidationCount, isCurrent, stamp } from "../../cache";
import { CACHE_MAX_TTL } from "../../constants";
import { Deps, FIELD_RULES, OBJECT_RULES, QUERY_RULES } from "./cache-rules";

interface Entry {
    body: any;
    stamp: Stamp;
}

export function responseCachePlugin(cache: KeyValueCache): ApolloServerPlugin {
    return {
        async requestDidStart() {
            // Before anything is read: if data changes while this request runs, don't store it.
            let invalidationsAtStart = invalidationCount();
            let key: string | null = null;
            let hit: Entry | null = null;
            let tags = new Set<string>();
            let until = Infinity;
            let cacheable = true;

            let add = (deps: Deps) => {
                let list = Array.isArray(deps) ? deps : deps.tags;
                list.forEach((t) => tags.add(t));
                if (!Array.isArray(deps) && deps.until) until = Math.min(until, deps.until);
            };

            return {
                async didResolveOperation(ctx) {
                    if (ctx.operation?.operation != "query") return;
                    let hash = crypto.createHash("sha256");
                    hash.update(ctx.queryHash ?? "");
                    hash.update(JSON.stringify(ctx.request.variables ?? {}));
                    key = `gql:${hash.digest("hex")}`;
                    let stored = await cache.get(key);
                    let entry: Entry | null = stored ? JSON.parse(stored) : null;
                    if (entry && isCurrent(entry.stamp)) hit = entry;
                },

                async responseForOperation() {
                    if (!hit) return null;
                    let headers = new HeaderMap([["x-cache", "HIT"]]);
                    return { body: { kind: "single", singleResult: hit.body }, http: { headers } };
                },

                async executionDidStart() {
                    if (!key) return;
                    return {
                        willResolveField({ source, args, info }) {
                            if (!cacheable) return;
                            let type = info.parentType.name;
                            try {
                                if (type == "Query") {
                                    let rule = QUERY_RULES[info.fieldName];
                                    if (rule) add(rule(args));
                                    else cacheable = false;
                                    return;
                                }
                                let objectRule = OBJECT_RULES[type];
                                if (objectRule) add(objectRule(source));
                                let fieldRule = FIELD_RULES[`${type}.${info.fieldName}`];
                                if (fieldRule) add(fieldRule(source, args));
                            } catch (e) {
                                console.error(`[cache] Rule for ${type}.${info.fieldName}:`, e);
                                cacheable = false;
                            }
                        },
                    };
                },

                async willSendResponse(ctx) {
                    if (!key || hit || !cacheable) return;
                    let body = ctx.response.body;
                    if (body.kind != "single" || body.singleResult.errors) return;
                    if (invalidationCount() != invalidationsAtStart) return;

                    let ttl = Math.min(CACHE_MAX_TTL, Math.floor((until - Date.now()) / 1000));
                    if (ttl <= 0) return;
                    let entry: Entry = { body: body.singleResult, stamp: stamp(tags) };
                    await cache.set(key, JSON.stringify(entry), { ttl });
                    ctx.response.http.headers.set("x-cache", "MISS");
                },
            };
        },
    };
}
