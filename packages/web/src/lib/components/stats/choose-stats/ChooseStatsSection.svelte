<script generics="T" lang="ts">
    import type { StatSet, StatSetSection } from "@ftc-scout/common";
    import ChooseStatsRow from "./ChooseStatsRow.svelte";
    import ChooseStatsSectionHeader from "./ChooseStatsSectionHeader.svelte";

    interface Props {
        selectedStats: string[];
        stats: StatSet<T>;
        section: StatSetSection;
        onchoosestat?: ((id: string) => void) | undefined;
    }

    let { selectedStats, stats, section, onchoosestat }: Props = $props();

    let colCount = $derived(section.columns.length);
    let maxLen = $derived(Math.max(...section.rows.map((c) => c.val.name.length)));
    let noChildren = $derived(section.rows.every((r) => r.children.length == 0));
</script>

<table
    style:--col-count={colCount}
    style:--name-min-len="{maxLen}ch"
    style:--data-max={colCount == 1 ? "var(--data-percent)" : "0"}
    class={{ "no-children": noChildren }}
>
    <ChooseStatsSectionHeader {section} />
    <tbody>
        {#each section.rows as row}
            <ChooseStatsRow {selectedStats} {stats} {section} {row} {onchoosestat} />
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
