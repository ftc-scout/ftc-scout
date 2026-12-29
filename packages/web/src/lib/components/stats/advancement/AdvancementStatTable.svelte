<script lang="ts">
    import type { SortDir, StatColumn, StatData } from "@ftc-scout/common";
    import StatHeader from "$lib/components/stats/StatHeader.svelte";
    import AdvancementStatRow from "./AdvancementStatRow.svelte";

    type T = $$Generic;

    export let data: StatData<T>[];
    export let focusedTeam: number | null;
    export let stats: StatColumn<T>[];
    export let currentSort: { id: string; dir: SortDir };
    export let rankStat: StatColumn<T> | null;
    export let getIsEligible: (data: T) => boolean;
    export let fcmpSlots: number;
    export let onchangesort: ((id: string) => void) | undefined = undefined;
    export let onmovecolumn: ((move: { oldPos: number; newPos: number }) => void) | undefined =
        undefined;
    export let onrowclick: ((data: StatData<T>) => void) | undefined = undefined;
</script>

<table class:no-data={stats.length == 0}>
    {#if stats.length}
        <StatHeader {stats} {currentSort} {rankStat} {onchangesort} {onmovecolumn} />
    {/if}

    {#if !stats.length}
        <tbody>
            <tr class="no-data">
                <td colspan="999"> <b>Choose statistics.</b> </td>
            </tr>
        </tbody>
    {:else if !data.length}
        <tbody>
            <tr class="no-data">
                <td colspan="999"> <b>No items match your current filters.</b> </td>
            </tr>
        </tbody>
    {:else}
        <tbody>
            {#each data as dataRow}
                <AdvancementStatRow
                    data={dataRow}
                    {stats}
                    {focusedTeam}
                    {fcmpSlots}
                    {rankStat}
                    isEligible={getIsEligible(dataRow.data)}
                    {onrowclick}
                />
            {/each}
        </tbody>
    {/if}
</table>

<style>
    table {
        border-spacing: 0;
        border: 1px solid var(--sep-color);
        border-radius: 8px;

        display: block;
        min-width: 100%;
        width: min-content;
        max-width: 100%;
        overflow-x: auto;

        position: relative;

        /* Adapted from: https://lea.verou.me/2012/04/background-attachment-local/ */
        --fade-len: 120px;
        --shadow-len: 25px;
        background:
            linear-gradient(to right, var(--fg-color) 30%, rgba(255, 255, 255, 0)),
            linear-gradient(to left, var(--fg-color), rgba(255, 255, 255, 0)) 100% 0,
            linear-gradient(to right, var(--fade-shadow), var(--fg-color)),
            linear-gradient(to left, var(--fade-shadow), var(--fg-color)) 100% 0;
        background-repeat: no-repeat;
        background-color: var(--fg-color);
        background-size:
            var(--fade-len) 100%,
            var(--fade-len) 100%,
            var(--shadow-len) 100%,
            var(--shadow-len) 100%;
        background-attachment: local, local, scroll, scroll;
    }

    table :global(thead) {
        border-top-left-radius: 8px;
        border-top-right-radius: 8px;
    }
    table :global(thead:not(.sticking) th:first-child) {
        border-top-left-radius: 7px;
    }
    table :global(thead:not(.sticking) th:last-child) {
        border-top-right-radius: 7px;
    }

    table tbody,
    table tbody :global(tr) {
        border-radius: 0;
    }
    table tbody :global(tr:last-child) {
        border-bottom-left-radius: 8px;
        border-bottom-right-radius: 8px;
    }
    table tbody :global(tr:last-child td:first-child) {
        border-bottom-left-radius: 7px;
    }
    table tbody :global(tr:last-child td:last-child) {
        border-bottom-right-radius: 7px;
    }

    tbody > :global(:nth-child(even)) {
        background-color: var(--zebra-stripe-opacity);
    }

    .no-data b {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: var(--lg-pad);
        width: 100%;
    }
</style>
