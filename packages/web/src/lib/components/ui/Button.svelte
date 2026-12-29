<script lang="ts">
    import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
    import Fa from "$lib/components/ui/Fa.svelte";
    import type { MouseEventHandler } from "svelte/elements";

    interface Props {
        icon?: IconDefinition | null;
        style?: string;
        fw?: boolean;
        disabled?: string | null;
        title?: string;
        children?: import("svelte").Snippet;
        onclick?: MouseEventHandler<HTMLButtonElement> | undefined;
    }

    let {
        icon = null,
        style = "",
        fw = false,
        disabled = null,
        title = "",
        children,
        onclick,
    }: Props = $props();
</script>

<button {onclick} {style} disabled={!!disabled} title={disabled ?? title}>
    {#if icon}
        <Fa {icon} {fw} />
    {/if}
    {@render children?.()}
</button>

<style>
    button {
        font-size: inherit;
        font-family: inherit;
        color: inherit;

        background: var(--form-bg-color);

        padding: calc(var(--md-pad) * 0.9) calc(var(--md-pad) * 2);

        border: none;
        border: 1px solid var(--sep-color);
        border-radius: var(--pill-border-radius);

        white-space: nowrap;
        cursor: pointer;
    }

    button:hover:not(:disabled) {
        background: var(--form-hover-bg-color);
    }

    button:active:not(:disabled) {
        background: var(--form-click-bg-color);
    }

    button:disabled {
        opacity: var(--form-disabled-opacity);
        cursor: not-allowed;
    }
</style>
