<script generics="T" lang="ts">
    import ChooseStatsSection from "./ChooseStatsSection.svelte";
    import Modal from "../../Modal.svelte";
    import type { StatSet } from "@ftc-scout/common";

    interface Props {
        selectedStats: string[];
        stats: StatSet<T>;
        shown?: boolean;
        onchoosestat?: ((id: string) => void) | undefined;
    }

    let { selectedStats, stats, shown = $bindable(false), onchoosestat }: Props = $props();
</script>

<Modal bind:shown titleText="Choose Statistics">
    {#each stats.sections as section}
        <ChooseStatsSection {selectedStats} {stats} {section} {onchoosestat} />
    {/each}
</Modal>
