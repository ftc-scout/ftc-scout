import LRUCache from "lru-cache";

type Entry = { body: unknown; tags: string[] };

export class TaggedResponseCache {
    private entries: LRUCache<string, Entry>;
    private keysByTag = new Map<string, Set<string>>();
    private invalidatedAt = new Map<string, number>();
    private sequence = 0;

    constructor(maxSize: number) {
        this.entries = new LRUCache<string, Entry>({
            maxSize,
            sizeCalculation: (entry) => Math.max(1, Buffer.byteLength(JSON.stringify(entry.body))),
            dispose: (entry, key) => this.unindex(key, entry.tags),
        });
    }

    get(key: string): unknown {
        return this.entries.get(key)?.body;
    }

    set(key: string, body: unknown, tags: string[], ttlSeconds: number) {
        this.entries.set(key, { body, tags }, { ttl: ttlSeconds * 1000 });
        if (!this.entries.has(key)) return;
        for (let tag of tags) {
            let keys = this.keysByTag.get(tag) ?? new Set<string>();
            keys.add(key);
            this.keysByTag.set(tag, keys);
        }
    }

    now(): number {
        return this.sequence;
    }

    changedSince(tags: Iterable<string>, since: number): boolean {
        for (let tag of tags) {
            if ((this.invalidatedAt.get(tag) ?? 0) > since) return true;
        }
        return false;
    }

    invalidate(tags: string[]) {
        let at = ++this.sequence;
        for (let tag of tags) {
            this.invalidatedAt.set(tag, at);
            for (let key of [...(this.keysByTag.get(tag) ?? [])]) this.entries.delete(key);
        }
    }

    indexedTagCount(): number {
        return this.keysByTag.size;
    }

    private unindex(key: string, tags: string[]) {
        for (let tag of tags) {
            let keys = this.keysByTag.get(tag);
            if (!keys) continue;
            keys.delete(key);
            if (!keys.size) this.keysByTag.delete(tag);
        }
    }
}
