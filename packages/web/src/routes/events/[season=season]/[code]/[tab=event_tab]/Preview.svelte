<script lang="ts">
    import { run } from 'svelte/legacy';

    import LocalStatTableControls from "$lib/components/stats/LocalStatTableControls.svelte";
    import {
        DESCRIPTORS,
        SortDir,
        StatSet,
        getTepStatSet,
        NonRankStatColumn,
        type Season,
    } from "@ftc-scout/common";
    import type { EventPageQuery } from "$lib/graphql/generated/graphql-operations";

    type PreviewTeam = NonNullable<EventPageQuery["eventByCode"]>["teams"][number] & {
        quickOpr: number | null;
    };

    interface Props {
        teams: PreviewTeam[];
        focusedTeam: number | null;
        eventName: string;
        eventCode: string;
        season: Season;
        remote: boolean;
    }

    let {
        teams,
        focusedTeam,
        eventName,
        eventCode,
        season,
        remote
    }: Props = $props();

    let baseStatSet = $derived(getTepStatSet(season, remote) as StatSet<PreviewTeam>);

    function wrapColumn(column: NonRankStatColumn<any>): NonRankStatColumn<PreviewTeam> {
        return new NonRankStatColumn<PreviewTeam>({
            id: column.id,
            columnName: column.columnName,
            dialogName: column.dialogName,
            titleName: column.titleName,
            sqlExpr: column.sqlExpr,
            color: column.color,
            ty: column.ty,
            getNonRankValue: (team) => {
                try {
                    return column.getNonRankValue(team as any);
                } catch (err) {
                    return null;
                }
            },
        });
    }

    let statSet = $derived(new StatSet<PreviewTeam>(
        baseStatSet.id,
        baseStatSet.allStats.map(wrapColumn),
        baseStatSet.sections
    ));

    let defaultStats: string[] = $state(["team"]);
    let defaultSort = $state({ id: "team", dir: SortDir.Desc });
    let descriptor = $derived(DESCRIPTORS[season]);
    let totalPointsKey = $derived(descriptor.pensSubtract || remote ? "totalPoints" : "totalPointsNp");
    let defaultStatId = $derived(`${totalPointsKey}Opr`);
    run(() => {
        defaultStats = [
            "team",
            defaultStatId,
            "autoPointsOpr",
            "dcPointsOpr",
            ...(descriptor.hasEndgame ? ["endgamePointsOpr"] : []),
        ];
    });
    run(() => {
        defaultSort = { id: defaultStatId, dir: SortDir.Desc };
    });

    let safeEventName = $derived(eventName ?? "Event");
    let underscoreEventName = $derived(safeEventName.replace(/\s+/g, "_"));
    let csv = $derived({
        filename: `${season}_${eventCode}_${underscoreEventName}_Preview`,
        title: `${season} ${safeEventName} Preview`,
    });
    let saveId = $derived(`eventPreview${season}_${eventCode}`);
</script>

<LocalStatTableControls
    data={[...teams]}
    stats={statSet}
    {focusedTeam}
    {defaultStats}
    {defaultSort}
    {csv}
    {saveId}
    hideRankStats={[]}
/>
