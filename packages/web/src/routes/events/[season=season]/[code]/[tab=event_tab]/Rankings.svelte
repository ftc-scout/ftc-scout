<script lang="ts">
    import type { EventPageQuery } from "$lib/graphql/generated/graphql-operations";
    import { DESCRIPTORS, getTepStatSet, SortDir, type Season } from "@ftc-scout/common";
    import LocalStatTableControls from "$lib/components/stats/LocalStatTableControls.svelte";

    type EventTeam = NonNullable<EventPageQuery["eventByCode"]>["teams"][number];
    type LeagueRankingEntry = NonNullable<
        EventPageQuery["eventByCode"]
    >["leagueRankings"][number]["teams"][number];
    type DataTy = EventTeam | LeagueRankingEntry;

    interface Props {
        season: Season;
        remote: boolean;
        eventName: string;
        data: DataTy[];
        focusedTeam: number | null;
        saveIdOverride?: string | null;
        leagueMode?: boolean;
    }

    let {
        season,
        remote,
        eventName,
        data,
        focusedTeam,
        saveIdOverride = null,
        leagueMode = false,
    }: Props = $props();

    let descriptor = $derived(DESCRIPTORS[season]);
    let stats = $derived(getTepStatSet(season, remote, leagueMode));
    let totalPoints = $derived(descriptor.pensSubtract || remote ? "totalPoints" : "totalPointsNp");
    let defaultStats = $derived([
        "eventRank",
        "team",
        "rankingScore",
        "tb1",
        ...(leagueMode ? ["avgRp"] : []),
        "played",
        ...(remote ? [] : ["eventRecord"]),
        totalPoints + "Avg",
        ...(remote ? [] : [totalPoints + "Opr"]),
        totalPoints + "Max",
    ]);

    let defaultSaveId = $derived(
        `eventPageTep${season}${remote ? "Remote" : "Trad"}${leagueMode ? "League" : ""}`
    );
    let saveId = $derived(saveIdOverride ?? defaultSaveId);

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
