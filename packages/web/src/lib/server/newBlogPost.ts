const NEW_POST_DAYS = 14;

export type BlogPostInfo = { slug: string; title: string; date: number };

const sources = import.meta.glob("/src/routes/blog/posts/*.svelte", { as: "raw", eager: true });

function slot(source: string, name: string): string | null {
    let match = source.match(new RegExp(`slot="${name}">([\\s\\S]*?)</svelte:fragment>`));
    return match
        ? match[1]
              .replace(/<[^>]+>/g, "")
              .replace(/\s+/g, " ")
              .trim()
        : null;
}

const posts: BlogPostInfo[] = Object.values(sources)
    .map((source) => {
        let slug = source.match(/<BlogTemplate slug="([^"]+)"/)?.[1];
        let title = slot(source, "title");
        let date = Date.parse(slot(source, "date") ?? "");
        return slug && title && !isNaN(date) ? { slug, title, date } : null;
    })
    .filter((post): post is BlogPostInfo => post != null)
    .sort((a, b) => b.date - a.date);

export function getNewBlogPost(now = Date.now()): BlogPostInfo | null {
    let latest = posts[0];
    if (!latest || now - latest.date > NEW_POST_DAYS * 24 * 60 * 60 * 1000) return null;
    return latest;
}
