<script lang="ts" module>
    export let FORM_ID = {};
</script>

<script lang="ts">
    import { run, createBubbler, preventDefault } from 'svelte/legacy';

    const bubble = createBubbler();
    import { setContext } from "svelte";

    interface Props {
        noscriptSubmit?: boolean;
        style?: "row" | "col";
        id: string | null;
        children?: import('svelte').Snippet;
    }

    let {
        noscriptSubmit = false,
        style = "row",
        id,
        children
    }: Props = $props();

    run(() => {
        setContext(FORM_ID, id);
    });
</script>

<form class={{ row: style == "row", col: style == "col" }} {id} onsubmit={preventDefault(bubble('submit'))}>
    {@render children?.()}

    {#if noscriptSubmit}
        <noscript> <input type="submit" /> </noscript>
    {/if}
</form>

<style>
    .row {
        display: flex;
        flex-direction: row;
        gap: var(--md-gap);
    }

    .col {
        display: flex;
        flex-direction: column;
        gap: var(--md-gap);
    }
</style>
