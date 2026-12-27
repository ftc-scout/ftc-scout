import type { Handle, HandleFetch, HandleServerError } from "@sveltejs/kit";
import { AsyncLocalStorage } from "node:async_hooks";
import { BlockList, isIP, isIPv6 } from "node:net";
import { type CloudflareRanges, watchCloudflareRanges } from "@ftc-scout/common";
import { env as privateEnv } from "$env/dynamic/private";
import { env as publicEnv } from "$env/dynamic/public";
import { THEME_COOKIE_NAME, UNREACHABLE, isUnreachable } from "./lib/constants";

const visitor = new AsyncLocalStorage<string | null>();

function subnet(range: string): [string, number] {
    let [network, prefix] = range.split("/");
    return [network, +prefix];
}

function toBlockList({ ipv4, ipv6 }: CloudflareRanges): BlockList {
    let list = new BlockList();
    for (let range of ipv4) list.addSubnet(...subnet(range), "ipv4");
    for (let range of ipv6) list.addSubnet(...subnet(range), "ipv6");
    return list;
}

// Started on first use, doesnt start it if not enabled
let cloudflare: BlockList | null = null;

function isCloudflareIp(ip: string): boolean {
    if (!cloudflare) watchCloudflareRanges((ranges) => (cloudflare = toBlockList(ranges)));
    if (!isIP(ip)) return false;
    return cloudflare!.check(ip, isIPv6(ip) ? "ipv6" : "ipv4");
}

function clientAddress(event: Parameters<Handle>[0]["event"]): string | null {
    let socket: string;
    try {
        socket = event.getClientAddress();
    } catch {
        return null;
    }

    let ipHeader = privateEnv.RATE_LIMIT_IP_HEADER;
    let cloudflareOnly = privateEnv.RATE_LIMIT_IP_HEADER_CLOUDFLARE_ONLY == "1";
    if (ipHeader && (!cloudflareOnly || isCloudflareIp(socket))) {
        // X-Forwarded-For can be a list, Cloudflare is always just 1 ip
        let fromProxy = event.request.headers.get(ipHeader)?.split(",")[0].trim();
        if (fromProxy) return fromProxy;
    }
    return socket;
}

export const handle: Handle = async ({ event, resolve }) => {
    let theme = "system";
    try {
        let cookieVal = event.cookies.get(THEME_COOKIE_NAME);
        theme = JSON.parse(cookieVal ?? "").preference ?? "system";
    } catch {}

    // Save for handleFetch, because find te IP in handleFetch and i can't declare a parameter
    let response = await visitor.run(clientAddress(event), () =>
        resolve(event, {
            filterSerializedResponseHeaders: (name) => ["content-type"].indexOf(name) != -1,
            transformPageChunk: ({ html }) => html.replace("%theme%", `class="${theme}"`),
        })
    );

    return response;
};

export const handleError: HandleServerError = ({ error }) => {
    if (isUnreachable(error)) return { message: UNREACHABLE };
    console.error(error);
    return { message: "Internal Error" };
};

export const handleFetch: HandleFetch = async ({ request, fetch }) => {
    let secret = privateEnv.RATE_LIMIT_SSR_SECRET;
    if (secret && new URL(request.url).host == publicEnv.PUBLIC_SERVER_ORIGIN) {
        request = new Request(request);
        request.headers.set("x-ssr-secret", secret);
        let address = visitor.getStore();
        if (address) request.headers.set("x-ssr-client-ip", address);
    }
    return fetch(request);
};
