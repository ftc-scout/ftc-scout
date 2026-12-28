import { writable } from "svelte/store";

const STORAGE_KEY = "ftc-scout:blog-seen";

export const seenBlogPosts = writable<string[] | undefined>(undefined);

function read(): string[] {
    try {
        let parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
        return Array.isArray(parsed) ? parsed.filter((s) => typeof s == "string") : [];
    } catch {
        return [];
    }
}

export function loadSeenBlogPosts() {
    seenBlogPosts.set(read());
}

export function markBlogPostsSeen(slugs: string[]) {
    let seen = [...new Set([...read(), ...slugs])];
    try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seen));
    } catch {}
    seenBlogPosts.set(seen);
}
