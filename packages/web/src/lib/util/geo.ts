import { browser } from "$app/environment";
import { readable } from "svelte/store";

export type Geo = {
    latitude: number;
    longitude: number;
    city: string | null;
    region: string | null;
    country: string | null;
};

/**
 * Set by a Cloudflare response header transform rule, so the location arrives with the
 * (cacheable) page itself: "<lat>,<lon>,<country>,<base64url city>,<base64url region>".
 *
 * concat("ftcscout_geo=", ip.src.lat, ",", ip.src.lon, ",", ip.src.country, ",", encode_base64(ip.src.city, "u"), ",", encode_base64(ip.src.region, "u"), "; Path=/; Max-Age=86400; SameSite=Lax")
 */
export const GEO_COOKIE_NAME = "ftcscout_geo";

/** UTF-8 shipped in base64 so it is url safe */
function decodeBase64Url(value: string | undefined): string | null {
    if (!value) return null;
    try {
        let binary = atob(value.replace(/-/g, "+").replace(/_/g, "/"));
        let bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
        return new TextDecoder().decode(bytes) || null;
    } catch {
        return null;
    }
}

function geoFromCookie(): Geo | null {
    let value = document.cookie
        .split("; ")
        .find((c) => c.startsWith(`${GEO_COOKIE_NAME}=`))
        ?.slice(GEO_COOKIE_NAME.length + 1);
    let [lat, lon, country, city, region] = (value ?? "").split(",");
    let latitude = Number.parseFloat(lat);
    let longitude = Number.parseFloat(lon);
    if (!Number.isFinite(latitude) || Math.abs(latitude) > 90) return null;
    if (!Number.isFinite(longitude) || Math.abs(longitude) > 180) return null;

    return {
        latitude,
        longitude,
        city: decodeBase64Url(city),
        region: decodeBase64Url(region),
        country: country || null,
    };
}

export const visitorGeo = readable<Geo | null>(null, (set) => {
    if (!browser) return;
    let geo = geoFromCookie();
    if (!geo) return;
    // Wait for after hydration actually finished so cpu is free
    if ("requestIdleCallback" in window) requestIdleCallback(() => set(geo), { timeout: 1500 });
    else setTimeout(() => set(geo), 300);
});
