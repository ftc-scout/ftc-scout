<script lang="ts">
    import { createBubbler } from 'svelte/legacy';

    const bubble = createBubbler();
    import { faCaretRight } from "@fortawesome/free-solid-svg-icons";
    import Fa from "$lib/components/ui/Fa.svelte";


    interface Props {
        style?: string;
        open?: boolean;
    }

    let { style = "", open = false }: Props = $props();
    let rotation = $derived(open ? 90 : 0);
</script>

<button {style} onclick={bubble('click')}>
    <Fa
        icon={faCaretRight}
        style={`transform: rotate(${rotation}deg); transition-duration: 0.25s; transition-property: transform;`}
    />
</button>

<style>
    button {
        background: none;
        color: inherit;
        padding: 0;
        margin: 0;
        border: none;
        cursor: pointer;
        font-size: inherit;
    }
</style>
