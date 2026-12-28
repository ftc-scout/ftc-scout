<script lang="ts">
    import { run } from 'svelte/legacy';

    import { browser } from "$app/environment";
    import { page } from "$app/stores";
    import { UNREACHABLE } from "$lib/constants";
    import { kept } from "$lib/pwa/kept";
    import { online } from "$lib/pwa/online";
    import { keptLine } from "$lib/pwa/shown";

    let line = $derived(keptLine($kept, browser && !$online, UNREACHABLE, new Date()));
    let shown = $derived(!!line && !$page.error);

    // Other things fixed to the bottom (FocusedTeam) move up by this much
    let height = $state(0);
    run(() => {
        if (browser) {
            document.documentElement.style.setProperty(
                "--offline-notice-height",
                shown ? `${height}px` : "0px"
            );
        }
    });
</script>

{#if shown}
    <div class="offline" role="status" bind:offsetHeight={height}>{line}</div>
{/if}

<style>
    .offline {
        position: fixed;
        left: 0;
        right: 0;
        bottom: 0;
        z-index: 50;

        padding: var(--md-pad);
        padding-bottom: calc(var(--md-pad) + var(--safe-bottom));
        padding-left: max(var(--md-pad), var(--safe-left));
        padding-right: max(var(--md-pad), var(--safe-right));

        background: var(--theme-color);
        color: var(--theme-text-color);
        font-size: var(--md-font-size);
        text-align: center;
    }
</style>
