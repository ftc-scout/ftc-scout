<script lang="ts">
    import { createBubbler } from 'svelte/legacy';

    const bubble = createBubbler();
    interface Props {
        checked?: boolean;
        disabled?: boolean;
    }

    let { checked = $bindable(false), disabled = false }: Props = $props();
</script>

<input type="checkbox" bind:checked onclick={bubble('click')} {disabled} />

<style>
    input {
        width: 1.2em;
        height: 1.2em;
    }
</style>
