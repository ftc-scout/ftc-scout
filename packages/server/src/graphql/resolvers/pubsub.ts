import cluster from "cluster";
import { Season } from "@ftc-scout/common";
import { PubSub } from "graphql-subscriptions";

export const pubsub = new PubSub();

export const PUBSUB_RELAY = "pubsub-relay";

type RelayMessage = { type: typeof PUBSUB_RELAY; key: string; payload: unknown };

function isRelayMessage(msg: any): msg is RelayMessage {
    return msg?.type === PUBSUB_RELAY && typeof msg.key == "string";
}

if (cluster.isWorker) {
    process.on("message", (msg) => {
        if (isRelayMessage(msg)) pubsub.publish(msg.key, msg.payload);
    });
}

export function publishToAllWorkers(key: string, payload: unknown) {
    if (cluster.isWorker && process.send) {
        let msg: RelayMessage = { type: PUBSUB_RELAY, key, payload };
        process.send(msg);
    } else {
        pubsub.publish(key, payload);
    }
}

export function newMatchesKey(season: Season, code: string): string {
    return `NEW_MATCHES-${season}-${code}`;
}
