<script lang="ts">
    import type { StatColumn, StatData } from "@ftc-scout/common";
    import AdvancementStatCell from "$lib/components/stats/advancement/AdvancementStatCell.svelte";

    type T = $$Generic;

    export let data: StatData<T>;
    export let stats: StatColumn<T>[];
    export let focusedTeam: number | null;
    export let rankStat: StatColumn<T> | null;
    export let isEligible: boolean = true;
    export let fcmpSlots: number = 0;
    export let onrowclick: ((data: StatData<T>) => void) | undefined = undefined;
</script>

<tr class:not-eligible={!isEligible} onclick={() => onrowclick?.(data)}>
    {#if rankStat}
        <AdvancementStatCell {data} stat={rankStat} {focusedTeam} {fcmpSlots} />
    {/if}

    {#each stats as stat}
        <AdvancementStatCell {data} {stat} {focusedTeam} {fcmpSlots} />
    {/each}
</tr>

<style>
    tr {
        outline: transparent 2px solid;
        outline-offset: -2px;
        transition: outline 0.12s ease 0s;

        cursor: pointer;
    }

    :global(tr.not-eligible) {
        color: var(--grayed-out-text-color);
        /*font-style: italic;*/
        /*text-decoration: line-through;*/
    }

    @supports selector(tr:has(td)) {
        tr:hover:not(:has(td.inner-hover:hover)) {
            outline: 2px solid var(--neutral-team-color);
            z-index: var(--focused-row-zi);
        }
    }

    @supports not selector(tr:has(td)) {
        tr:hover {
            outline: 2px solid var(--neutral-team-color);
            z-index: var(--focused-row-zi);
        }
    }
</style>
