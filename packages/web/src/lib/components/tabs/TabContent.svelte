<script lang="ts">
    import { getContext } from "svelte";
    import type { Readable } from "svelte/store";
    import { TAB_CONTEXT } from "./TabbedCard.svelte";

    interface Props {
        name: string;
        children?: import('svelte').Snippet;
    }

    let { name, children }: Props = $props();

    let selectedTabStore: Readable<string> = getContext(TAB_CONTEXT);
    let shouldRender = $derived($selectedTabStore.toLowerCase() == name.toLowerCase());
</script>

{#if shouldRender}
    {@render children?.()}
{/if}
