import type { Handle } from "@sveltejs/kit";
import { THEME_COOKIE_NAME } from "./lib/constants";

export const handle: Handle = async ({ event, resolve }) => {
    let theme = "system";
    let cookieVal = event.cookies.get(THEME_COOKIE_NAME);
    try {
        theme = JSON.parse(cookieVal ?? "").preference ?? "system";
    } catch {}

    let response = await resolve(event, {
        filterSerializedResponseHeaders: (name) => ["content-type"].indexOf(name) != -1,
        transformPageChunk: ({ html }) => html.replace("%theme%", `class="${theme}"`),
    });

    if (
        event.request.method == "GET" &&
        response.status == 200 &&
        cookieVal === undefined &&
        response.headers.get("content-type")?.startsWith("text/html") &&
        !response.headers.has("cache-control")
    ) {
        response.headers.set("cloudflare-cdn-cache-control", "public, max-age=60, stale-while-revalidate=60");
    }

    return response;
};
