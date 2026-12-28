<script lang="ts">
    import { page } from "$app/stores";
    import { readable } from "svelte/store";
    import { DESCRIPTORS, SortDir, type Season, getMatchStatSet } from "@ftc-scout/common";
    import ServerStatTableControls from "$lib/components/stats/ServerStatTableControls.svelte";
    import type { PageData } from "./$types";
    import SkeletonRow from "$lib/components/skeleton/SkeletonRow.svelte";
    import { PAGE_SIZE } from "./+page.svelte";
    import { getMatchScoresForAlliance } from "../../../../lib/components/stats/getMatchScores";

    let season = $derived(+$page.params.season! as Season);
    interface Props {
        matchData: PageData["matchData"];
        focusedTeam: number | null;
    }

    let { matchData, focusedTeam }: Props = $props();

    // Undefined while the other tab is shown.
    let matchStore = $derived(matchData ?? (readable(null) as NonNullable<typeof matchData>));
    let info = $derived($matchStore?.data.matchRecords);
    let data = $derived(
        info?.data?.map((d) => ({
            data: getMatchScoresForAlliance(d.data.match, d.data.alliance),
            filterRank: d.filterRank,
            filterSkipRank: d.filterSkipRank,
            noFilterRank: d.noFilterRank,
            noFilterSkipRank: d.noFilterSkipRank,
        }))
    );

    let descriptor = $derived(DESCRIPTORS[season]);
    let stats = $derived(getMatchStatSet(season, false));
    let totalPoints = $derived(descriptor.pensSubtract ? "totalPointsThis" : "totalPointsNpThis");
    let defaultStats = $derived([
        totalPoints,
        "autoPointsThis",
        "dcPointsThis",
        ...(descriptor.hasEndgame ? ["egPointsThis"] : []),
        ...descriptor.getMatchInsightCols(false).map((c) => c + "This"),
        "team1This",
        "team2This",
        "event",
        "matchNum",
        "alliance",
    ]);
    let defaultSort = $derived({ id: totalPoints, dir: SortDir.Desc });

    let filename = $derived(`${season}_Match_Records`);
    let title = $derived(`${season} Match Records`);
    let csv = $derived({ filename, title });
</script>

{#if info && data}
    <ServerStatTableControls
        {data}
        {stats}
        {defaultSort}
        {defaultStats}
        pageCount={Math.ceil(info.count / PAGE_SIZE)}
        {focusedTeam}
        {csv}
        includeSkipRankTys={false}
    />
{:else}
    <SkeletonRow card={false} rows={PAGE_SIZE} />
{/if}
