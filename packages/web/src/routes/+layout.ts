import type { LayoutLoad } from "./$types";
import { getClient } from "$lib/graphql/client";

export const ssr = true;

export const load: LayoutLoad = async ({ fetch, data }) => {
    getClient(fetch);
    return data;
};
