<script lang="ts">
    import { run } from 'svelte/legacy';

    import {
        NonRankStatColumn,
        RankTy,
        type StatData,
        StatSet,
        RANK_STATS,
        SortDir,
        type FilterGroup,
    } from "@ftc-scout/common";
    import { faEdit, faFilter, faXmark } from "@fortawesome/free-solid-svg-icons";
    import ViewStatsModal from "./view-stats/ViewStatsModal.svelte";
    import ChooseStatsModal from "./choose-stats/ChooseStatsModal.svelte";
    import StatTable from "./StatTable.svelte";
    import Button from "../ui/Button.svelte";
    import { createEventDispatcher } from "svelte";
    import FilterModal from "./filter/FilterModal.svelte";
    import Select from "../ui/form/Select.svelte";
    import ExportCsv from "./ExportCsv.svelte";

    type T = $$Generic;




    interface Props {
        data: StatData<T>[];
        stats: StatSet<T>;
        focusedTeam: number | null;
        rankTy: RankTy;
        showRank: boolean;
        includeSkipRankTys?: boolean;
        shownStats: NonRankStatColumn<T>[];
        currentSort: { id: string; dir: SortDir };
        filter: FilterGroup | null;
        isDefaultStats: boolean;
        csv: { filename: string; title: string };
    }

    let {
        data,
        stats,
        focusedTeam,
        rankTy = $bindable(),
        showRank,
        includeSkipRankTys = false,
        shownStats,
        currentSort,
        filter,
        isDefaultStats,
        csv
    }: Props = $props();

    let dispatch = createEventDispatcher();

    let viewStatsModalShown = $state(false);
    let viewStatsData: StatData<T> = $state();

    function rowClick(e: CustomEvent) {
        viewStatsModalShown = true;
        viewStatsData = e.detail;
    }

    let chooseStatsModalShown = $state(false);
    let filtersShown = $state(false);

    let skip: "skip" | "keep" = $state();
    let rankAfterFilters: "yes" | "no" = $state();

    function updateRankComponents(t: RankTy) {
        skip = t == RankTy.FilterSkip || t == RankTy.NoFilterSkip ? "skip" : "keep";
        rankAfterFilters = t == RankTy.Filter || t == RankTy.FilterSkip ? "yes" : "no";
    }

    function computeRankTy(s: "skip" | "keep", f: "yes" | "no") {
        if (f == "yes") {
            rankTy = s == "skip" ? RankTy.FilterSkip : RankTy.Filter;
        } else {
            rankTy = s == "skip" ? RankTy.NoFilterSkip : RankTy.NoFilter;
        }
    }

    run(() => {
        updateRankComponents(rankTy);
    });
    run(() => {
        computeRankTy(skip, rankAfterFilters);
    });
</script>

<ViewStatsModal bind:shown={viewStatsModalShown} {stats} data={viewStatsData?.data} />
<ChooseStatsModal
    bind:shown={chooseStatsModalShown}
    selectedStats={shownStats.map((s) => s.id)}
    {stats}
    on:choose-stat={(e) => dispatch("toggle-show-stat", e.detail)}
/>
<FilterModal bind:shown={filtersShown} root={filter} {stats} on:new-filter />

<div class={['controls', { extras: !isDefaultStats || filter != null }]}>
    <Button icon={faEdit} on:click={() => (chooseStatsModalShown = true)}>Statistics</Button>
    {#if !isDefaultStats}
        <Button icon={faXmark} on:click={() => dispatch("reset-stats")}>Reset Stats</Button>
    {/if}

    <Button icon={faFilter} on:click={() => (filtersShown = true)}>Filters</Button>

    {#if filter != null}
        <Button icon={faXmark} on:click={() => dispatch("new-filter", null)}>Clear Filters</Button>
        <Select
            bind:value={rankAfterFilters}
            options={[
                { value: "no", name: "Pre Filter Rank" },
                { value: "yes", name: "Post Filter Rank" },
            ]}
        />
    {/if}
    {#if includeSkipRankTys}
        <Select
            bind:value={skip}
            options={[
                { value: "skip", name: "Rank Best Results" },
                { value: "keep", name: "Rank All Results" },
            ]}
        />
    {/if}
    <div>
        <ExportCsv {data} {shownStats} {csv} />
    </div>
</div>

<StatTable
    {data}
    stats={shownStats}
    {currentSort}
    {focusedTeam}
    rankStat={showRank ? RANK_STATS[rankTy] : null}
    on:change_sort
    on:move_column
    on:row_click={rowClick}
/>

<style>
    .controls {
        display: flex;
        align-items: center;
        justify-content: left;
        flex-wrap: wrap;
        gap: var(--md-gap);

        margin-bottom: var(--lg-gap);
    }

    .controls :last-child {
        margin-left: auto;
    }

    @media (max-width: 600px) {
        .controls.extras :last-child {
            margin-left: 0;
        }
    }

    .controls :global(select) {
        width: min-content;
        padding-top: calc(var(--md-pad) * 0.9);
        padding-bottom: calc(var(--md-pad) * 0.9);
        background-color: var(--form-bg-color);
    }

    .controls :global(select:hover) {
        background-color: var(--form-hover-bg-color);
    }
</style>
