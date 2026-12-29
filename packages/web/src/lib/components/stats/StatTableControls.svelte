<script generics="T" lang="ts">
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
    import FilterModal from "./filter/FilterModal.svelte";
    import Select from "../ui/form/Select.svelte";
    import ExportCsv from "./ExportCsv.svelte";

    interface Props {
        data: StatData<T>[];
        stats: StatSet<T>;
        focusedTeam: number | null;
        rankTy: RankTy;
        showRank: boolean;
        includeSkipRankTys?: boolean;
        hideFiltersAndStats?: boolean;
        shownStats: NonRankStatColumn<T>[];
        currentSort: { id: string; dir: SortDir };
        filter: FilterGroup | null;
        isDefaultStats: boolean;
        csv: { filename: string; title: string };
        viewStats?: StatSet<T> | null;
        onchangesort?: ((id: string) => void) | undefined;
        onmovecolumn?: ((move: { oldPos: number; newPos: number }) => void) | undefined;
        ontoggleshowstat?: ((id: string) => void) | undefined;
        onresetstats?: (() => void) | undefined;
        onnewfilter?: ((filter: FilterGroup | null) => void) | undefined;
    }

    let {
        data,
        stats,
        focusedTeam,
        rankTy = $bindable(),
        showRank,
        includeSkipRankTys = false,
        hideFiltersAndStats = false,
        shownStats,
        currentSort,
        filter,
        isDefaultStats,
        csv,
        viewStats = null,
        onchangesort,
        onmovecolumn,
        ontoggleshowstat,
        onresetstats,
        onnewfilter,
    }: Props = $props();

    let detailStats = $derived(viewStats ?? stats);

    let viewStatsModalShown = $state(false);
    let viewStatsData: StatData<T> | undefined = $state();

    function rowClick(row: StatData<T>) {
        viewStatsModalShown = true;
        viewStatsData = row;
    }

    let chooseStatsModalShown = $state(false);
    let filtersShown = $state(false);

    // The rank selects show the parts of rankTy, and choosing one sets rankTy.
    let skip: "skip" | "keep" = $derived(
        rankTy == RankTy.FilterSkip || rankTy == RankTy.NoFilterSkip ? "skip" : "keep"
    );
    let rankAfterFilters: "yes" | "no" = $derived(
        rankTy == RankTy.Filter || rankTy == RankTy.FilterSkip ? "yes" : "no"
    );

    function setRankTy(s: "skip" | "keep", f: "yes" | "no") {
        if (f == "yes") {
            rankTy = s == "skip" ? RankTy.FilterSkip : RankTy.Filter;
        } else {
            rankTy = s == "skip" ? RankTy.NoFilterSkip : RankTy.NoFilter;
        }
    }
</script>

<ViewStatsModal bind:shown={viewStatsModalShown} stats={detailStats} data={viewStatsData?.data} />
<ChooseStatsModal
    bind:shown={chooseStatsModalShown}
    selectedStats={shownStats.map((s) => s.id)}
    {stats}
    onchoosestat={ontoggleshowstat}
/>
<FilterModal bind:shown={filtersShown} root={filter} {stats} {onnewfilter} />

{#if !hideFiltersAndStats}
    <div class={["controls", { extras: !isDefaultStats || filter != null }]}>
        <Button icon={faEdit} onclick={() => (chooseStatsModalShown = true)}>Statistics</Button>
        {#if !isDefaultStats}
            <Button icon={faXmark} onclick={() => onresetstats?.()}>Reset Stats</Button>
        {/if}

        <Button icon={faFilter} onclick={() => (filtersShown = true)}>Filters</Button>

        {#if filter != null}
            <Button icon={faXmark} onclick={() => onnewfilter?.(null)}>Clear Filters</Button>
            <Select
                bind:value={() => rankAfterFilters, (v) => setRankTy(skip, v as "yes" | "no")}
                options={[
                    { value: "no", name: "Pre Filter Rank" },
                    { value: "yes", name: "Post Filter Rank" },
                ]}
            />
        {/if}
        {#if includeSkipRankTys}
            <Select
                bind:value={() => skip, (v) => setRankTy(v as "skip" | "keep", rankAfterFilters)}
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
{/if}

<StatTable
    {data}
    stats={shownStats}
    {currentSort}
    {focusedTeam}
    rankStat={showRank ? RANK_STATS[rankTy] : null}
    {onchangesort}
    {onmovecolumn}
    onrowclick={rowClick}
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
