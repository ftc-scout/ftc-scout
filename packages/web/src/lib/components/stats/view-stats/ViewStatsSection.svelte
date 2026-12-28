<script lang="ts">
    import type { StatSet, StatSetSection } from "@ftc-scout/common";
    import ViewStatSectionHeader from "./ViewStatSectionHeader.svelte";
    import ViewStatsRow from "./ViewStatsRow.svelte";

    type T = $$Generic;

    interface Props {
        data: T;
        stats: StatSet<T>;
        section: StatSetSection;
    }

    let { data, stats, section }: Props = $props();

    let colCount = $derived(section.columns.length);
    let maxLen = $derived(Math.max(...section.rows.map((c) => c.val.name.length)));
    let noChildren = $derived(section.rows.every((r) => r.children.length == 0));
</script>

<table
    style:--col-count={colCount}
    style:--name-min-len="{maxLen}ch"
    style:--data-max={colCount == 1 ? "var(--data-percent)" : "0"}
    class={{ 'no-children': noChildren }}
>
    <ViewStatSectionHeader {section} />
    <tbody>
        {#each section.rows as row}
            <ViewStatsRow {data} {stats} {section} {row} />
        {/each}
    </tbody>
</table>

<style>
    table {
        width: 100%;
        --data-percent: 40%;
        --col-width: 75px;
        /* Make table itself scroll horizontally when bigger than dialog (i.e. mobile), instead of the whole dialog */
        display: grid;
        overflow-x: auto;
    }

    @media (max-width: 700px) {
        table {
            --data-percent: 50%;
            --col-width: 50px;
        }
    }

    table:not(:last-child) {
        margin-bottom: var(--vl-gap);
    }
</style>
