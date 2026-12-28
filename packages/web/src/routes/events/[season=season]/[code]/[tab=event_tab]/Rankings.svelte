<script lang="ts">
    import type { EventPageQuery } from "$lib/graphql/generated/graphql-operations";
    import { DESCRIPTORS, getTepStatSet, SortDir, type Season } from "@ftc-scout/common";
    import LocalStatTableControls from "$lib/components/stats/LocalStatTableControls.svelte";

    type DataTy = NonNullable<EventPageQuery["eventByCode"]>["teams"][number];

    interface Props {
        season: Season;
        remote: boolean;
        eventName: string;
        data: DataTy[];
        focusedTeam: number | null;
    }

    let {
        season,
        remote,
        eventName,
        data,
        focusedTeam
    }: Props = $props();

    let descriptor = $derived(DESCRIPTORS[season]);
    let stats = $derived(getTepStatSet(season, remote));
    let totalPoints = $derived(descriptor.pensSubtract || remote ? "totalPoints" : "totalPointsNp");
    let defaultStats = $derived([
        "eventRank",
        "team",
        "rankingScore",
        "tb1",
        "played",
        totalPoints + "Avg",
        ...(remote ? [] : [totalPoints + "Opr"]),
        totalPoints + "Max",
    ]);

    let saveId = $derived(`eventPageTep${season}${remote ? "Remote" : "Trad"}`);

    let underscoreEventName = $derived(eventName.replace(" ", "_"));
    let filename = $derived(`${season}_${underscoreEventName}_Team_Stats`);
    let title = $derived(`${season} ${eventName} Team Stats`);
    let csv = $derived({ filename, title });
</script>

<LocalStatTableControls
    {saveId}
    {data}
    {focusedTeam}
    {stats}
    {defaultStats}
    defaultSort={{ id: "eventRank", dir: SortDir.Asc }}
    hideRankStats={[
        "eventRank",
        "rankingScore",
        ...(descriptor.rankings.rp == "Record" ? ["record"] : ["totalPointsAvg", "totalPointsTot"]),
    ]}
    {csv}
/>
