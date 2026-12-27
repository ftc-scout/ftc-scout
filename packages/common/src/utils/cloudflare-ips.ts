// Cloudflare's IP ranges, from https://www.cloudflare.com/ips/
//
// Used to prevent spoofing a Cloudflare header (cf-connecting-ip). The lists below were fetched
// 2026-12-16 and are used until the current ones are fetched (and if that fails).
// Preferably this list is kept up to date, so it is accurate even when Cloudflare endpoint fails/isn't in yet

export const CLOUDFLARE_IPV4_RANGES = [
    "173.245.48.0/20",
    "103.21.244.0/22",
    "103.22.200.0/22",
    "103.31.4.0/22",
    "141.101.64.0/18",
    "108.162.192.0/18",
    "190.93.240.0/20",
    "188.114.96.0/20",
    "197.234.240.0/22",
    "198.41.128.0/17",
    "162.158.0.0/15",
    "104.16.0.0/13",
    "104.24.0.0/14",
    "172.64.0.0/13",
    "131.0.72.0/22",
];

export const CLOUDFLARE_IPV6_RANGES = [
    "2400:cb00::/32",
    "2606:4700::/32",
    "2803:f800::/32",
    "2405:b500::/32",
    "2405:8100::/32",
    "2a06:98c0::/29",
    "2c0f:f248::/32",
];

export type CloudflareRanges = { ipv4: string[]; ipv6: string[] };

const CLOUDFLARE_IPS_URL = "https://api.cloudflare.com/client/v4/ips";
const REFRESH_MS = 24 * 60 * 60 * 1000; // Once a day, they update maybe once in 2 years

function isRangeList(list: unknown): list is string[] {
    return (
        Array.isArray(list) &&
        list.length > 0 &&
        list.every((range) => typeof range == "string" && /^[0-9a-f.:]+\/\d{1,3}$/i.test(range))
    );
}

/** Cloudflare's current ranges, or null if they can't be fetched or the answer looks weird. */
export async function fetchCloudflareRanges(): Promise<CloudflareRanges | null> {
    try {
        let response = await fetch(CLOUDFLARE_IPS_URL, { signal: AbortSignal.timeout(10_000) });
        if (!response.ok) return null;
        let { success, result } = await response.json();
        let ipv4 = result?.ipv4_cidrs;
        let ipv6 = result?.ipv6_cidrs;
        return success && isRangeList(ipv4) && isRangeList(ipv6) ? { ipv4, ipv6 } : null;
    } catch {
        return null;
    }
}

export function watchCloudflareRanges(use: (ranges: CloudflareRanges) => void) {
    use({ ipv4: CLOUDFLARE_IPV4_RANGES, ipv6: CLOUDFLARE_IPV6_RANGES });

    let refresh = async () => {
        let ranges = await fetchCloudflareRanges();

        if (!ranges) {
            console.warn("Couldn't fetch the new Cloudflare IP ranges, keeping the previous ones");
        } else {
            use(ranges);
        }
    };
    refresh();

    // unref: don't keep Node running just for this.
    let timer: any = setInterval(refresh, REFRESH_MS);
    timer.unref?.();
}
