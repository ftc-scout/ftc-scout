<script lang="ts" module>
    type TradAllianceScore = Extract<FullMatchScoresFragment, { red: any }>["red"];
    type RemoteAllianceScore = Exclude<FullMatchScoresFragment, { red: any }>;
    export type AllianceScore = TradAllianceScore | RemoteAllianceScore;
</script>

<script lang="ts">
    import type { FullMatchScoresFragment } from "$lib/graphql/generated/graphql-operations";
    import { DESCRIPTORS, SortDir, type Season, getMatchStatSet } from "@ftc-scout/common";
    import LocalStatTableControls from "$lib/components/stats/LocalStatTableControls.svelte";

    interface Props {
        season: Season;
        remote: boolean;
        eventName: string;
        data: AllianceScore[];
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
    let stats = $derived(getMatchStatSet(season, remote));
    let totalPoints = $derived(descriptor.pensSubtract || remote ? "totalPointsThis" : "totalPointsNpThis");
    let defaultStats = $derived([
        totalPoints,
        "autoPointsThis",
        "dcPointsThis",
        ...(descriptor.hasEndgame ? ["egPointsThis"] : []),
        ...descriptor.getMatchInsightCols(remote).map((c) => c + "This"),
        "team1This",
        ...(remote ? [] : ["team2This"]),
        "matchNum",
        ...(remote ? [] : ["alliance"]),
    ]);

    let saveId = $derived(`eventPageMs${season}${remote ? "Remote" : "Trad"}`);

    let underscoreEventName = $derived(eventName.replace(" ", "_"));
    let filename = $derived(`${season}_${underscoreEventName}_Match_Stats`);
    let title = $derived(`${season} ${eventName} Match Stats`);
    let csv = $derived({ filename, title });
</script>

<LocalStatTableControls
    {saveId}
    {data}
    {focusedTeam}
    {stats}
    {defaultStats}
    defaultSort={{ id: totalPoints, dir: SortDir.Desc }}
    {csv}
/>
