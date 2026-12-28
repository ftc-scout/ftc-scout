<script lang="ts" module>
    export const REQUESTED_WIDTH = {};
</script>

<script lang="ts">
    import { setContext } from "svelte";
    import { toStore } from "svelte/store";

    interface Props {
        width?: string;
        children?: import("svelte").Snippet;
    }

    let { width = "1000px", children }: Props = $props();

    setContext(
        REQUESTED_WIDTH,
        toStore(() => width)
    );
</script>

{@render children?.()}
