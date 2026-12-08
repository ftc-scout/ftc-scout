<script lang="ts">
    import { browser } from "$app/environment";
    import { page } from "$app/stores";
    import { UNREACHABLE } from "$lib/constants";
    import { kept } from "$lib/pwa/kept";
    import { online } from "$lib/pwa/online";
    import { keptLine } from "$lib/pwa/shown";

    $: line = keptLine($kept, browser && !$online, UNREACHABLE, new Date());
</script>

{#if line && !$page.error}
    <div class="offline" role="status">{line}</div>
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
