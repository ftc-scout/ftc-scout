import { writable } from "svelte/store";

const STORAGE_KEY = "ftc-scout:blog-seen";

export const seenBlogPost = writable<string | null | undefined>(undefined);

export function loadSeenBlogPost() {
    try {
        seenBlogPost.set(localStorage.getItem(STORAGE_KEY));
    } catch {
        seenBlogPost.set(null);
    }
}

export function markBlogPostSeen(slug: string) {
    try {
        localStorage.setItem(STORAGE_KEY, slug);
    } catch {}
    seenBlogPost.set(slug);
}
