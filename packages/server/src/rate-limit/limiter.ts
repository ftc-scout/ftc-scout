export class LimitError extends Error {
    constructor(
        message: string,
        readonly status: 429 | 503,
        /** The GraphQL error code (e.g. SERVER_BUSY for a 503) */
        readonly code: string,
        readonly retryAfterSeconds: number
    ) {
        super(message);
    }
}

/** The per-client limit (see shared-buckets.ts). */
export interface ClientBuckets {
    take(key: string): Promise<number>;
    refund(key: string): void;
}

type Waiter = { grant: () => void; timer: ReturnType<typeof setTimeout> };

export class ConcurrencyGate {
    private active = 0;
    private queue: Waiter[] = [];

    constructor(
        private maxActive: number,
        private maxQueue: number,
        private queueTimeoutMs: number
    ) {}

    acquire(): Promise<() => void> {
        if (this.active < this.maxActive) {
            this.active++;
            return Promise.resolve(this.releaser());
        }

        if (this.queue.length >= this.maxQueue) {
            return Promise.reject(this.busy());
        }

        return new Promise((resolve, reject) => {
            let waiter: Waiter = {
                grant: () => {
                    clearTimeout(waiter.timer);
                    resolve(this.releaser());
                },
                timer: setTimeout(() => {
                    let i = this.queue.indexOf(waiter);
                    if (i != -1) this.queue.splice(i, 1);
                    reject(this.busy());
                }, this.queueTimeoutMs),
            };
            this.queue.push(waiter);
        });
    }

    private releaser(): () => void {
        let released = false;
        return () => {
            if (released) return;
            released = true;
            let next = this.queue.shift();
            // The slot passes straight to the next in line, so `active` stays the same.
            if (next) next.grant();
            else this.active--;
        };
    }

    private busy() {
        return new LimitError(
            "The server is busy. Please try again in a few seconds.",
            503,
            "SERVER_BUSY",
            Math.max(1, Math.ceil(this.queueTimeoutMs / 1000))
        );
    }

    get stats() {
        return { active: this.active, queued: this.queue.length };
    }
}

export type UncachedLimitsConfig = {
    clientBuckets: ClientBuckets | null;
    maxConcurrent: number;
    maxQueue: number;
    queueTimeoutMs: number;
};

export class UncachedLimits {
    readonly buckets: ClientBuckets | null;
    readonly gate: ConcurrencyGate | null;

    constructor(config: UncachedLimitsConfig) {
        this.buckets = config.clientBuckets;
        this.gate =
            config.maxConcurrent > 0
                ? new ConcurrencyGate(
                      config.maxConcurrent,
                      Math.max(0, config.maxQueue),
                      config.queueTimeoutMs
                  )
                : null;
    }

    get enabled() {
        return !!(this.buckets || this.gate);
    }

    /**
     * The actual function the middleware calls (after cache, so it cached responses always answer)
     * `clientKey` is null for clients that are exempt from the per-client limit.
     */
    async admit(clientKey: string | null): Promise<() => void> {
        if (this.buckets && clientKey != null) {
            let wait = await this.buckets.take(clientKey);
            if (wait > 0) {
                throw new LimitError(
                    `Too many requests. Please try again in ${wait} seconds.`,
                    429,
                    "RATE_LIMITED",
                    wait
                );
            }
        }

        if (!this.gate) return () => {};
        try {
            return await this.gate.acquire();
        } catch (e) {
            // Dont count a request that didn't pass through
            if (this.buckets && clientKey != null) this.buckets.refund(clientKey);
            throw e;
        }
    }
}
