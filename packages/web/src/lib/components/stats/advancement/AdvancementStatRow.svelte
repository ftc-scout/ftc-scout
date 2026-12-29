<script generics="T" lang="ts">
    import type { StatColumn, StatData } from "@ftc-scout/common";
    import AdvancementStatCell from "$lib/components/stats/advancement/AdvancementStatCell.svelte";

    interface Props {
        data: StatData<T>;
        stats: StatColumn<T>[];
        focusedTeam: number | null;
        rankStat: StatColumn<T> | null;
        isEligible?: boolean;
        fcmpSlots?: number;
        onrowclick?: ((data: StatData<T>) => void) | undefined;
    }

    let {
        data,
        stats,
        focusedTeam,
        rankStat,
        isEligible = true,
        fcmpSlots = 0,
        onrowclick,
    }: Props = $props();
</script>

<tr class={{ "not-eligible": !isEligible }} onclick={() => onrowclick?.(data)}>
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
