import { InMemoryLRUCache, type KeyValueCache } from "@apollo/utils.keyvaluecache";
import { publishToAllWorkers, pubsub } from "../graphql/resolvers/pubsub";

const PERSISTED_QUERY_LEARNED = "PERSISTED_QUERY_LEARNED";

export class SharedPersistedQueryCache implements KeyValueCache<string> {
    private local: InMemoryLRUCache<string>;

    constructor(maxSize: number) {
        this.local = new InMemoryLRUCache<string>({ maxSize });
        pubsub.subscribe(
            PERSISTED_QUERY_LEARNED,
            ({ key, value }: { key: string; value: string }) => this.local.set(key, value)
        );
    }

    get(key: string) {
        return this.local.get(key);
    }

    async set(key: string, value: string) {
        if ((await this.local.get(key)) === value) return;
        await this.local.set(key, value);
        publishToAllWorkers(PERSISTED_QUERY_LEARNED, { key, value });
    }

    delete(key: string) {
        return this.local.delete(key);
    }
}
