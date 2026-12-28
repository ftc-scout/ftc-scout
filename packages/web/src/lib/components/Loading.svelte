<script lang="ts">
    import type { ApolloQueryResult } from "@apollo/client";
    import Skeleton from "./skeleton/Skeleton.svelte";

    type T = $$Generic;

    interface Props {
        store: ApolloQueryResult<T> | null;
        checkExists: (_: T) => boolean;
        loading?: import('svelte').Snippet;
        error?: import('svelte').Snippet;
        children?: import('svelte').Snippet;
    }

    let {
        store,
        checkExists,
        loading,
        error,
        children
    }: Props = $props();
</script>

{#if !store}
    {#if loading}{@render loading()}{:else}
        <Skeleton />
    {/if}
{:else if store?.data && !checkExists(store.data)}
    {@render error?.()}
{:else}
    {@render children?.()}
{/if}
