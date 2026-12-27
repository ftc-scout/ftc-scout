import { browser } from "$app/environment";
import { NetworkStatus } from "@apollo/client/core";
import { getOperationName } from "@apollo/client/utilities";
import type {
    ApolloClient,
    ApolloQueryResult,
    NormalizedCacheObject,
    OperationVariables,
} from "@apollo/client";
import type { TypedDocumentNode } from "@graphql-typed-document-node/core";
import type { DocumentNode } from "graphql";
import { writable, type Readable, readable, get } from "svelte/store";
import { whileShown } from "$lib/pwa/kept";
import { error } from "@sveltejs/kit";

let cache: Record<string, ApolloQueryResult<any>> = {};

function rethrowLimitError(e: unknown): never {
    let networkError = (e as { networkError?: { statusCode?: number; result?: any } } | null)
        ?.networkError;
    let status = networkError?.statusCode;
    if (status == 429 || status == 503) {
        let first =
            typeof networkError?.result == "object" ? networkError.result?.errors?.[0] : null;
        let retryAfter = first?.extensions?.retryAfter;
        throw error(status, {
            message:
                first?.message ?? (status == 429 ? "Too many requests." : "The server is busy."),
            retryAfter: typeof retryAfter == "number" ? retryAfter : undefined,
        });
    }
    throw e;
}

const WAIT_MS = 300;

let traversing = false;
export function historyTraversal(on: boolean) {
    traversing = on;
}

function load<Data, Variables extends OperationVariables>(
    client: ApolloClient<NormalizedCacheObject>,
    query: DocumentNode | TypedDocumentNode<Data, Variables>,
    variables: Variables,
    bypassCacheKey: string | null,
    noCache: boolean
) {
    let key = bypassCacheKey + "-" + JSON.stringify(variables);

    let apolloCache = browser && !bypassCacheKey && !noCache;
    let earlier: ApolloQueryResult<Data> | null = !browser
        ? null
        : bypassCacheKey
        ? cache[key] ?? null
        : apolloCache
        ? fromApolloCache(client, query, variables)
        : null;

    let result = writable<ApolloQueryResult<Data> | null>(null);
    let queryResult = client.query({
        query,
        variables,
        fetchPolicy: apolloCache ? "network-only" : "no-cache",
    });
    queryResult.then(
        (r) => {
            let shown = get(result);
            if (!(shown && shown == earlier && sameData(shown, r))) result.set(r);
            if (browser && bypassCacheKey) cache[key] = r;
        },
        () => {}
    );
    return { result, queryResult, earlier };
}

function sameData(a: ApolloQueryResult<unknown>, b: ApolloQueryResult<unknown>): boolean {
    return !a.errors && !b.errors && JSON.stringify(a.data) == JSON.stringify(b.data);
}

function fromApolloCache<Data, Variables extends OperationVariables>(
    client: ApolloClient<NormalizedCacheObject>,
    query: DocumentNode | TypedDocumentNode<Data, Variables>,
    variables: Variables
): ApolloQueryResult<Data> | null {
    try {
        let data = client.readQuery({ query, variables });
        return data ? { data, loading: false, networkStatus: NetworkStatus.ready } : null;
    } catch {
        return null;
    }
}

export async function getData<Data = any, Variables extends OperationVariables = object>(
    client: ApolloClient<NormalizedCacheObject>,
    query: DocumentNode | TypedDocumentNode<Data, Variables>,
    variables: Variables,
    bypassCacheKey: string | null = null,
    noCache: boolean = false
): Promise<Readable<ApolloQueryResult<Data> | null>> {
    let { result, queryResult, earlier } = load(client, query, variables, bypassCacheKey, noCache);

    if (!browser) {
        // We are doing SSR so we must have the data.
        await queryResult.catch(rethrowLimitError);
    } else if (!(earlier && traversing)) {
        await Promise.race([
            queryResult.catch((e) => {
                if (!earlier) rethrowLimitError(e);
            }),
            new Promise((r) => setTimeout(r, WAIT_MS)),
        ]);
    }
    if (browser && earlier && get(result) == null) result.set(earlier);

    let operationName = getOperationName(query) ?? "";
    return whileShown(result, { operationName, variables: variables as Record<string, unknown> });
}

export function getDataSync<Data = any, Variables extends OperationVariables = object>(
    client: ApolloClient<NormalizedCacheObject> | null,
    query: DocumentNode | TypedDocumentNode<Data, Variables>,
    variables: Variables,
    bypassCacheKey: string | null = null
): Readable<ApolloQueryResult<Data> | null> {
    if (!client) return readable(null);

    let { result, earlier } = load(client, query, variables, bypassCacheKey, false);
    // Shown until the API answers.
    if (earlier) result.set(earlier);
    return result;
}
