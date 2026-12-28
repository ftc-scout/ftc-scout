<script lang="ts">
    import { faTrophy } from "@fortawesome/free-solid-svg-icons";
    import InfoIconRow from "$lib/components/InfoIconRow.svelte";
    import type { TeamQuery } from "$lib/graphql/generated/graphql-operations";
    import { prettyPrintFloat, prettyPrintOrdinal } from "$lib/printers/number";
    import { DESCRIPTORS, type Season } from "@ftc-scout/common";

    type Stats = NonNullable<TeamQuery["teamByNumber"]>["events"][number]["stats"];

    interface Props {
        season: Season;
        remote: boolean;
        stats: Stats | undefined;
    }

    let { season, remote, stats }: Props = $props();

    const rpFormat = prettyPrintFloat;
    let hasOpr = $derived(stats && "opr" in stats);
    let hasAvg = $derived(stats && "avg" in stats);
    let np = $derived(DESCRIPTORS[season].pensSubtract || remote ? "" : "np");
</script>

{#if stats}
    <InfoIconRow icon={faTrophy}>
        <b>{prettyPrintOrdinal(stats.rank)}</b> place (quals)
    </InfoIconRow>

    {#if "wins" in stats}
        <InfoIconRow>
            W-L-T: <b>{stats.wins}-{stats.losses}-{stats.ties}</b>
        </InfoIconRow>
    {/if}

    <InfoIconRow>
        {#if "rp" in stats}
            <b>{rpFormat(stats.rp)}</b> RP {hasOpr || hasAvg ? " · " : ""}
        {/if}
        {#if "opr" in stats}
            {const opr = $derived(
                "totalPoints" in stats.opr ? stats.opr.totalPoints : stats.opr.totalPointsNp
            )}
            <b>{prettyPrintFloat(opr)}</b>
            {np}OPR {hasAvg ? " · " : ""}
        {/if}
        {#if "avg" in stats}
            {const avg = $derived(
                "totalPoints" in stats.avg ? stats.avg.totalPoints : stats.avg.totalPointsNp
            )}
            <b>{prettyPrintFloat(avg)}</b>
            {np}AVG
        {/if}
    </InfoIconRow>
{/if}
