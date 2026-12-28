import { getClient } from "$lib/graphql/client";
import { HomePageDocument } from "$lib/graphql/generated/graphql-operations";
import { getData } from "$lib/graphql/getData";
import { CURRENT_SEASON } from "@ftc-scout/common";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
    let home = await getData(getClient(fetch), HomePageDocument, { season: CURRENT_SEASON });
    return { home };
};
