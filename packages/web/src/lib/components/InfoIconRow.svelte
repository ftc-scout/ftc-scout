<script lang="ts">
    import { fa0, type IconDefinition } from "@fortawesome/free-solid-svg-icons";
    import Fa from "$lib/components/ui/Fa.svelte";

    interface Props {
        icon?: IconDefinition | null;
        children?: import('svelte').Snippet;
    }

    let { icon = null, children }: Props = $props();
    let color = $derived(icon ? "var(--inline-theme-color)" : "transparent");
</script>

<div>
    <Fa fw icon={icon ?? fa0} size="1x" {color} />
    <span>
        {@render children?.()}
    </span>
</div>

<style>
    div {
        display: flex;
        flex-direction: row;
        align-items: center;
        flex: 1 0 auto;
        gap: var(--md-gap);
        margin-bottom: var(--md-gap);
    }

    div:last-child {
        margin-bottom: 0;
    }
</style>
