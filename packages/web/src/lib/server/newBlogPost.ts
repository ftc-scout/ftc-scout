const NEW_POST_DAYS = 14;

export type BlogPostInfo = { slug: string; title: string; date: number };

const sources = import.meta.glob("/src/routes/blog/posts/*.svelte", { as: "raw", eager: true });

// The text of a post's {#snippet <name>()}...{/snippet}, without tags
function snippet(source: string, name: string): string | null {
    let match = source.match(new RegExp(`\\{#snippet ${name}\\(\\)\\}([\\s\\S]*?)\\{/snippet\\}`));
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
        let title = snippet(source, "title");
        let date = Date.parse(snippet(source, "date") ?? "");
        return slug && title && !isNaN(date) ? { slug, title, date } : null;
    })
    .filter((post): post is BlogPostInfo => post != null)
    .sort((a, b) => b.date - a.date);

export function getNewBlogPosts(now = Date.now()): BlogPostInfo[] {
    return posts.filter((post) => now - post.date <= NEW_POST_DAYS * 24 * 60 * 60 * 1000);
}
