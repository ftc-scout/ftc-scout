<script lang="ts">
    import type { MouseEventHandler } from "svelte/elements";

    interface Props {
        checked?: boolean;
        disabled?: boolean;
        onclick?: MouseEventHandler<HTMLInputElement> | undefined;
    }

    let { checked = $bindable(false), disabled = false, onclick }: Props = $props();
</script>

<input type="checkbox" bind:checked {onclick} {disabled} />

<style>
    input {
        width: 1.2em;
        height: 1.2em;
    }
</style>
