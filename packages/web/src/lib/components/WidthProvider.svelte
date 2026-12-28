<script lang="ts" module>
    export const REQUESTED_WIDTH = {};
</script>

<script lang="ts">
    import { run } from 'svelte/legacy';

    import { setContext } from "svelte";
    import { writable } from "svelte/store";

    interface Props {
        width?: string;
        children?: import('svelte').Snippet;
    }

    let { width = "1000px", children }: Props = $props();

    let requestedWidth = writable(width);
    run(() => {
        $requestedWidth = width;
    });
    setContext(REQUESTED_WIDTH, requestedWidth);
</script>

{@render children?.()}
