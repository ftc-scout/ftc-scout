<script lang="ts">
    import { page } from "$app/stores";
    import { readable } from "svelte/store";
    import { DESCRIPTORS, getTepStatSet, SortDir, type Season } from "@ftc-scout/common";
    import ServerStatTableControls from "$lib/components/stats/ServerStatTableControls.svelte";
    import type { PageData } from "./$types";
    import SkeletonRow from "$lib/components/skeleton/SkeletonRow.svelte";
    import { PAGE_SIZE } from "./+page.svelte";

    let season = $derived(+$page.params.season! as Season);
    interface Props {
        tepData: PageData["tepData"];
        focusedTeam: number | null;
    }

    let { tepData, focusedTeam }: Props = $props();

    // Undefined while the other tab is shown.
    let tepStore = $derived(tepData ?? (readable(null) as NonNullable<typeof tepData>));
    let info = $derived($tepStore?.data.tepRecords);
    let data = $derived(info?.data);

    let descriptor = $derived(DESCRIPTORS[season]);
    let stats = $derived(getTepStatSet(season, false));
    let totalPoints = $derived(descriptor.pensSubtract ? "totalPoints" : "totalPointsNp");
    let defaultStats = $derived([
        "team",
        totalPoints + "Opr",
        "autoPointsOpr",
        "dcPointsOpr",
        ...(descriptor.hasEndgame ? ["egPointsOpr"] : []),
        totalPoints + "Avg",
        "eventRank",
        "event",
        "eventRecord",
    ]);
    let defaultSort = $derived({ id: totalPoints + "Opr", dir: SortDir.Desc });

    let filename = $derived(`${season}_Team_Records`);
    let title = $derived(`${season} Team Records`);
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
    />
{:else}
    <SkeletonRow card={false} rows={PAGE_SIZE} />
{/if}
