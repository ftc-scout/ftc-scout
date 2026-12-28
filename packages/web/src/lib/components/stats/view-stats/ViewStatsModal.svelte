<script lang="ts">
    import ViewStatsSection from "./ViewStatsSection.svelte";
    import Modal from "../../Modal.svelte";
    import type { StatSet } from "@ftc-scout/common";

    type T = $$Generic;

    interface Props {
        data: T;
        stats: StatSet<T>;
        shown?: boolean;
    }

    let { data, stats, shown = $bindable(false) }: Props = $props();
</script>

<Modal bind:shown titleText="Statistics">
    {#each stats.sections as section}
        <ViewStatsSection {data} {stats} {section} />
    {/each}
</Modal>
