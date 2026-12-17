import { browser } from "$app/environment";
import type {
    ApolloClient,
    ApolloQueryResult,
    NormalizedCacheObject,
    OperationVariables,
} from "@apollo/client";
import type { TypedDocumentNode } from "@graphql-typed-document-node/core";
import type { DocumentNode } from "graphql";
import { writable, type Readable, type Writable, readable } from "svelte/store";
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

export async function getData<Data = any, Variables extends OperationVariables = object>(
    client: ApolloClient<NormalizedCacheObject>,
    query: DocumentNode | TypedDocumentNode<Data, Variables>,
    variables: Variables,
    bypassCacheKey: string | null = null,
    noCache: boolean = false
): Promise<Readable<ApolloQueryResult<Data> | null>> {
    let keyWithVars = bypassCacheKey + "-" + JSON.stringify(variables);
    if (bypassCacheKey && cache[keyWithVars]) {
        return readable(cache[keyWithVars]);
    }

    let queryResult = client.query({
        query,
        variables,
        // No caching if on server or if bypassing apollo cache
        fetchPolicy: browser && !bypassCacheKey && !noCache ? "cache-first" : "no-cache",
    });

    let result: Writable<ApolloQueryResult<Data> | null> = writable(null);

    queryResult.then(
        (r) => {
            result.set(r);
            if (bypassCacheKey) cache[keyWithVars] = r;
        },
        // An error with SSR would crash the web server
        () => {}
    );

    if (!browser) {
        // We are doing SSR so we must have the data.
        await queryResult.catch(rethrowLimitError);
    } else {
        // wait up to 300ms
        await Promise.race([
            queryResult.catch(rethrowLimitError),
            new Promise((r) => setTimeout(r, 300)),
        ]);
    }

    return result;
}

export function getDataSync<Data = any, Variables extends OperationVariables = object>(
    client: ApolloClient<NormalizedCacheObject> | null,
    query: DocumentNode | TypedDocumentNode<Data, Variables>,
    variables: Variables,
    bypassCacheKey: string | null = null
): Readable<ApolloQueryResult<Data> | null> {
    let keyWithVars = bypassCacheKey + "-" + JSON.stringify(variables);
    if (bypassCacheKey && cache[keyWithVars]) {
        return readable(cache[keyWithVars]);
    }

    if (!client) return readable(null);

    let queryResult = client.query({
        query,
        variables,
        // No caching if on server or if bypassing apollo cache
        fetchPolicy: browser && !bypassCacheKey ? "cache-first" : "no-cache",
    });

    let result: Writable<ApolloQueryResult<Data> | null> = writable(null);

    queryResult.then(
        (r) => {
            result.set(r);
            if (bypassCacheKey) cache[keyWithVars] = r;
        },
        // A failed query leaves the result null. Without this handler the failure is an
        // unhandled rejection, which ends the whole server when rendering on it (SSR).
        () => {}
    );

    return result;
}
