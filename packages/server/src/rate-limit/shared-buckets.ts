import cluster from "cluster";
import {
    RateLimiterCluster,
    RateLimiterClusterMaster,
    RateLimiterMemory,
    RateLimiterRes,
} from "rate-limiter-flexible";
import { RATE_LIMIT_UNCACHED_PER_MINUTE } from "../constants";
import type { ClientBuckets } from "./limiter";

const OPTIONS = { keyPrefix: "uncached", points: RATE_LIMIT_UNCACHED_PER_MINUTE, duration: 60 };
const PRIMARY_TIMEOUT_MS = 1000;

/** Needs to be in the primary and not a worker */
export function serveClientBuckets() {
    if (RATE_LIMIT_UNCACHED_PER_MINUTE > 0) new RateLimiterClusterMaster();
}

export function clientBuckets(): ClientBuckets | null {
    if (RATE_LIMIT_UNCACHED_PER_MINUTE <= 0) return null;

    let limiter = cluster.isWorker
        ? new RateLimiterCluster({ ...OPTIONS, timeoutMs: PRIMARY_TIMEOUT_MS })
        : new RateLimiterMemory(OPTIONS);
    let warnedTimeout = false;

    return {
        async take(key) {
            try {
                await limiter.consume(key);
                return 0;
            } catch (e) {
                if (e instanceof RateLimiterRes) {
                    return Math.max(1, Math.ceil(e.msBeforeNext / 1000));
                }
                // No answer from the primary: let it through, the concurrency limit still applies.
                if (!warnedTimeout) {
                    warnedTimeout = true;
                    console.warn("Rate limit: the primary didn't answer, not limiting per client.");
                }
                return 0;
            }
        },
        refund(key) {
            limiter.reward(key).catch(() => {});
        },
    };
}
