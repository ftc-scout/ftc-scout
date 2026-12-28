<script lang="ts">
    import { getContext } from "svelte";
    import { REQUESTED_WIDTH } from "./WidthProvider.svelte";
    import type { Readable } from "svelte/store";

    interface Props {
        style?: string;
        classList?: string;
        children?: import('svelte').Snippet;
    }

    let { style = "", classList = "", children }: Props = $props();

    let requestedWidth: Readable<string> = getContext(REQUESTED_WIDTH);
</script>

<div style:--requested-width={$requestedWidth} {style} class={classList}>
    {@render children?.()}
</div>

<style>
    div {
        position: relative;
        width: min-content;
        max-width: calc(100%);
        min-width: min(var(--requested-width), 100%);
    }
</style>
