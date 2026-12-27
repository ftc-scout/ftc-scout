import type { IncomingMessage } from "http";
import { BlockList, isIP, isIPv6 } from "net";
import { CloudflareRanges, watchCloudflareRanges } from "@ftc-scout/common";
import { ipKeyGenerator } from "express-rate-limit";
import { timingSafeEqual } from "crypto";

export type ClientIdentityConfig = {
    /** cf-connecting-ip if behind Cloudflare */
    ipHeader: string;
    /** Only use ipHeader on connections from Cloudflare's IPs. */
    ipHeaderCloudflareOnly: boolean;
    ssrSecret: string;
    bypassTokens: string[];
    exemptIps: string[];
};

// Web forwards ip using these headers, use x-ssr-secret header to verify it was web
export const SSR_SECRET_HEADER = "x-ssr-secret";
export const SSR_CLIENT_IP_HEADER = "x-ssr-client-ip";
export const BYPASS_HEADER = "x-rate-limit-bypass";

function header(req: IncomingMessage, name: string): string | undefined {
    let value = req.headers[name.toLowerCase()];
    return Array.isArray(value) ? value[0] : value;
}

function compareSecretKeyTimingSafe(given: string | undefined, secret: string): boolean {
    if (!secret || !given) return false;
    let a = Buffer.from(given);
    let b = Buffer.from(secret);
    return a.length == b.length && timingSafeEqual(a, b);
}

/**
 * Use express-rate-limit's ipKeyGenerator because within ipv6 you get an entire subnet to chose you ip from
 */
export function addressKey(raw: string): string | null {
    let ip = raw.trim();
    return isIP(ip) ? ipKeyGenerator(ip) : null;
}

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

// Started on first use, so nothing is fetched unless the Cloudflare check is on.
let cloudflare: BlockList | null = null;

/** Whether `ip` is one of Cloudflare's. Also matches IPv4-mapped IPv6 (::ffff:1.2.3.4). */
export function isCloudflareIp(ip: string): boolean {
    if (!cloudflare) watchCloudflareRanges((ranges) => (cloudflare = toBlockList(ranges)));
    if (!isIP(ip)) return false;
    return cloudflare!.check(ip, isIPv6(ip) ? "ipv6" : "ipv4");
}

export class ClientIdentifier {
    private exempt: Set<string>;

    constructor(private config: ClientIdentityConfig) {
        this.exempt = new Set(
            config.exemptIps.map((ip) => addressKey(ip)).filter((k): k is string => !!k)
        );
    }

    private address(req: IncomingMessage): string {
        let socket = req.socket.remoteAddress ?? "";
        let trustHeader =
            this.config.ipHeader && (!this.config.ipHeaderCloudflareOnly || isCloudflareIp(socket));
        if (trustHeader) {
            // A proxy header can carry a list ("client, proxy1, ..."): the first is the client.
            let fromProxy = header(req, this.config.ipHeader)?.split(",")[0];
            if (fromProxy) return fromProxy;
        }
        return socket;
    }

    key(req: IncomingMessage): string | null {
        let bypass = header(req, BYPASS_HEADER);
        if (this.config.bypassTokens.some((token) => compareSecretKeyTimingSafe(bypass, token)))
            return null;

        if (compareSecretKeyTimingSafe(header(req, SSR_SECRET_HEADER), this.config.ssrSecret)) {
            let visitor = header(req, SSR_CLIENT_IP_HEADER);
            let key = visitor ? addressKey(visitor) : null;
            return key && !this.exempt.has(key) ? key : null;
        }

        let key = addressKey(this.address(req)) ?? "unknown";
        return this.exempt.has(key) ? null : key;
    }
}
