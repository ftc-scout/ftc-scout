import cluster from "cluster";

export const tag = {
    team: (number: number) => `team:${number}`,
    event: (season: number, code: string) => `event:${season}:${code}`,
    seasonStats: (season: number) => `season:${season}`,
    allTeams: "teams",
    allEvents: "events",
};

export interface Stamp {
    generation: number;
    versions: Record<string, number>;
}

const versions = new Map<string, number>();
let generation = 0;
let invalidations = 0;

const version = (tag: string) => versions.get(tag) ?? 0;

export function stamp(tags: Iterable<string>): Stamp {
    return { generation, versions: Object.fromEntries([...tags].map((t) => [t, version(t)])) };
}

export function isCurrent(stamp: Stamp): boolean {
    return (
        stamp.generation == generation &&
        Object.entries(stamp.versions).every(([tag, v]) => version(tag) == v)
    );
}

/** Goes up with every invalidation, so a request can tell if one happened while it ran. */
export function invalidationCount(): number {
    return invalidations;
}

function apply(tags: string[] | "all") {
    invalidations++;
    if (tags == "all") generation++;
    else tags.forEach((t) => versions.set(t, version(t) + 1));
}

const MESSAGE_KEY = "ftcscoutInvalidate";

export function invalidate(tags: string[] | "all") {
    if (tags != "all" && tags.length == 0) return;
    apply(tags);
    if (cluster.isWorker) process.send?.({ [MESSAGE_KEY]: tags });
}

export function relayInvalidations() {
    cluster.on("message", (from, message) => {
        if (!message?.[MESSAGE_KEY]) return;
        for (let worker of Object.values(cluster.workers ?? {})) {
            if (worker && worker != from && worker.isConnected()) worker.send(message);
        }
    });
}

export function receiveInvalidations() {
    process.on("message", (message: any) => {
        if (message?.[MESSAGE_KEY]) apply(message[MESSAGE_KEY]);
    });
}

export function wasWritten(entity: object): boolean {
    return "updatedAt" in entity;
}
