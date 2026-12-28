<script lang="ts">
    import ChooseStatsSection from "./ChooseStatsSection.svelte";
    import Modal from "../../Modal.svelte";
    import type { StatSet } from "@ftc-scout/common";

    type T = $$Generic;

    interface Props {
        selectedStats: string[];
        stats: StatSet<T>;
        shown?: boolean;
    }

    let { selectedStats, stats, shown = $bindable(false) }: Props = $props();
</script>

<Modal bind:shown titleText="Choose Statistics">
    {#each stats.sections as section}
        <ChooseStatsSection {selectedStats} {stats} {section} on:choose-stat />
    {/each}
</Modal>
