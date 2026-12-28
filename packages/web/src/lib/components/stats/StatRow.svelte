<script lang="ts">
    import StatCell from "./StatCell.svelte";
    import type { StatColumn, StatData } from "@ftc-scout/common";
    import { createEventDispatcher } from "svelte";

    type T = $$Generic;

    interface Props {
        data: StatData<T>;
        stats: StatColumn<T>[];
        focusedTeam: number | null;
        rankStat: StatColumn<T> | null;
    }

    let {
        data,
        stats,
        focusedTeam,
        rankStat
    }: Props = $props();

    let dispatch = createEventDispatcher();
</script>

<tr onclick={() => dispatch("row_click", data)}>
    {#if rankStat}
        <StatCell {data} stat={rankStat} {focusedTeam} />
    {/if}

    {#each stats as stat}
        <StatCell {data} {stat} {focusedTeam} />
    {/each}
</tr>

<style>
    tr {
        outline: transparent 2px solid;
        outline-offset: -2px;
        transition: outline 0.12s ease 0s;

        cursor: pointer;
    }

    @supports selector(tr:has(:global(td))) {
        tr:hover:not(:has(td.inner-hover:hover)) {
            outline: 2px solid var(--neutral-team-color);
            z-index: var(--focused-row-zi);
        }
    }

    @supports not selector(tr:has(:global(td))) {
        tr:hover {
            outline: 2px solid var(--neutral-team-color);
            z-index: var(--focused-row-zi);
        }
    }
</style>
