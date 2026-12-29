import LRUCache from "lru-cache";
import crypto from "crypto";

// E-Tag is a hash of the response, so it never responds 304 to old data / acts as versioning
export type CacheEntry = { body: unknown; tags: string[]; etag: string; size: number };

export class TaggedResponseCache {
    private entries: LRUCache<string, CacheEntry>;
    private keysByTag = new Map<string, Set<string>>();
    private invalidatedAt = new Map<string, number>();
    private sequence = 0;

    constructor(maxSize: number) {
        this.entries = new LRUCache<string, CacheEntry>({
            maxSize,
            sizeCalculation: (entry) => entry.size,
            dispose: (entry, key) => this.unindex(key, entry.tags),
        });
    }

    get(key: string): CacheEntry | undefined {
        return this.entries.get(key);
    }

    secondsLeft(key: string): number {
        return Math.max(0, Math.floor(this.entries.getRemainingTTL(key) / 1000));
    }

    set(key: string, body: unknown, tags: string[], ttlSeconds: number): CacheEntry | undefined {
        let json = JSON.stringify(body);
        let etag = `"${crypto.createHash("sha1").update(json).digest("base64url")}"`;
        let entry = { body, tags, etag, size: Math.max(1, Buffer.byteLength(json)) };
        this.entries.set(key, entry, { ttl: ttlSeconds * 1000 });
        if (!this.entries.has(key)) return undefined;
        for (let tag of tags) {
            let keys = this.keysByTag.get(tag) ?? new Set<string>();
            keys.add(key);
            this.keysByTag.set(tag, keys);
        }
        return entry;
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
