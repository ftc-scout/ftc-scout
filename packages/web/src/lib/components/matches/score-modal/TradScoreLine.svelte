<script lang="ts">
    import TradScoreLine from './TradScoreLine.svelte';
    import type { ScoreModalComponent } from "@ftc-scout/common";
    import type { TradScoresTy } from "../MatchScore.svelte";
    import ExpandButton from "../../ExpandButton.svelte";
    import { slide } from "svelte/transition";
    import { SM_OPEN_SECTIONS } from "./ScoreModal.svelte";
    import type { Season } from "@ftc-scout/common";

    interface Props {
        scores: TradScoresTy;
        prop: ScoreModalComponent;
        children?: ScoreModalComponent[];
        heading?: boolean;
        sub?: boolean;
    }

    let {
        scores,
        prop,
        children = [],
        heading = false,
        sub = false
    }: Props = $props();

    let red = $derived(prop.getValue(scores.red));
    let blue = $derived(prop.getValue(scores.blue));

    let p = $derived(sub ? "+" : "");

    let id = $derived(prop.id);
    let openSections = $derived(SM_OPEN_SECTIONS[scores.season as Season]);
    let shownList = $derived($openSections[id] ? (children ?? []) : []);
</script>

<tr
    class={{ heading, sub, 'has-subs': children.length }}
    onclick={() => ($openSections[id] = !$openSections[id])}
    transition:slide={{ duration: 250 }}
>
    <td class="name">
        {#if children.length}
            <ExpandButton open={$openSections[id]} style="position:absolute; left: var(--md-gap)" />
        {/if}
        {prop.displayName}
    </td>
    <td class={['data red', { zero: red == 0 }]} title={prop.getTitle(scores.red)}> {p}{red} </td>
    <td class={['data blue', { zero: blue == 0 }]} title={prop.getTitle(scores.blue)}> {p}{blue} </td>
</tr>

{#each shownList as sub}
    <TradScoreLine {scores} prop={sub} sub />
{/each}

<style>
    tr {
        transition-property: margin;
        transition-property: 250ms;
    }

    .has-subs {
        cursor: pointer;
    }

    td {
        display: block;
        padding: var(--md-pad);
    }

    .heading {
        background: var(--zebra-stripe-color);
    }

    .name {
        padding-left: var(--md-gap);
        padding-right: calc(var(--md-gap) * 2);
        position: relative;
        display: flex;
        align-items: center;
    }

    :not(.sub) .name {
        padding-left: calc(var(--md-gap) * 3);
    }

    .sub .name {
        padding-left: calc(var(--md-gap) * 6);
    }

    .heading .name {
        padding-left: var(--md-gap);
        font-weight: 700;
    }

    .data {
        font-weight: bold;
        text-align: center;
    }

    .red {
        background: var(--red-team-bg-color);
        color: var(--red-team-text-color);
    }
    .blue {
        background: var(--blue-team-bg-color);
        color: var(--blue-team-text-color);
    }

    .zero {
        color: var(--grayed-out-text-color);
        font-weight: normal;
    }

    .heading .data {
        font-weight: bold;
    }

    .sub .data {
        font-weight: normal;
    }
</style>
