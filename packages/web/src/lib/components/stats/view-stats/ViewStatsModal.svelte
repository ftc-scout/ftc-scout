<script generics="T" lang="ts">
    import ViewStatsSection from "./ViewStatsSection.svelte";
    import Modal from "../../Modal.svelte";
    import type { StatSet } from "@ftc-scout/common";

    interface Props {
        /** Nothing is shown until a row has been chosen. */
        data: T | undefined;
        stats: StatSet<T>;
        shown?: boolean;
    }

    let { data, stats, shown = $bindable(false) }: Props = $props();
</script>

<Modal bind:shown titleText="Statistics">
    {#if data !== undefined}
        {#each stats.sections as section}
            <ViewStatsSection {data} {stats} {section} />
        {/each}
    {/if}
</Modal>
