<script lang="ts">
    import { run } from 'svelte/legacy';

    import { CURRENT_SEASON, DESCRIPTORS, Season } from "@ftc-scout/common";
    import type { EventPageQuery } from "$lib/graphql/generated/graphql-operations";
    import Fa from "$lib/components/ui/Fa.svelte";
    import { faAngleRight } from "@fortawesome/free-solid-svg-icons";
    import { preloadData } from "$app/navigation";
    import { fly } from "svelte/transition";
    import { prettyPrintFloat, prettyPrintOrdinal } from "$lib/printers/number";

    type Team = Omit<NonNullable<EventPageQuery["eventByCode"]>["teams"][number], "__typename">;

    interface Props {
        team: Pick<Team, "stats" | "season"> & { eventCode?: string | undefined } & {
        team: { name: string; number: number; avatar?: string | null };
    };
        remote: boolean;
    }

    let { team, remote }: Props = $props();

    let season = $derived(team.season as Season);
    let code = $derived(team.eventCode);
    let number = $derived(team.team.number);
    let name = $derived(team.team.name);
    let avatar = $derived(team.team.avatar ?? null);

    let seasonPart = $derived(season == CURRENT_SEASON ? "" : `?season=${season}`);
    let codePart = $derived(code ? "#" + code : "");
    let href = $derived(`/teams/${number}${seasonPart}${codePart}`);
    run(() => {
        preloadData(href);
    });

    let stats = $derived(team.stats);
    let useNp = $derived(!(DESCRIPTORS[season].pensSubtract || remote));
    let np = $derived(useNp ? "np" : "");
    let npStat = $derived(useNp ? ("totalPointsNp" as const) : ("totalPoints" as const));
</script>

<a {href} transition:fly={{ y: 100, duration: 300 }}>
    {#if avatar}
        <div class="avatar-container">
            <img src={avatar} alt="" class="avatar" width="50" height="50" loading="lazy" />
        </div>
    {/if}
    <div class="content">
        <div class="top-row">
            <b class="name"> {number} - <em> {name} </em> </b>
            <span class="view-team"> View Team <Fa icon={faAngleRight} /></span>
        </div>

        {#if stats}
            <div class="stats">
                <b>{prettyPrintOrdinal(stats.rank)}</b> place ·
                {#if "wins" in stats}
                    <b>{stats.wins}-{stats.losses}-{stats.ties}</b> W-L-T ·
                {/if}
                <b>{prettyPrintFloat(stats.opr[npStat])}</b>
                {np}OPR ·
                <b>{prettyPrintFloat(stats.avg[npStat])}</b>
                {np}AVG
            </div>
        {/if}
    </div>
</a>

<style>
    a {
        display: flex;
        align-items: stretch;
        gap: var(--md-pad);

        text-decoration: none;

        position: fixed;
        /* The offline notice already pads for the safe area */
        bottom: max(var(--safe-bottom), var(--offline-notice-height, 0px));
        margin: var(--md-gap);
        --team-bar-width: 350px;
        --team-bar-ss: var(--sidebar-size);
        left: max(0px, calc(50% + var(--team-bar-ss) / 2 - var(--team-bar-width)));
        right: max(0px, calc(50% + var(--team-bar-ss) / 2 + var(--team-bar-width)));
        width: min(
            calc(var(--team-bar-width) * 2),
            calc(100% - var(--md-gap) * 2 - var(--team-bar-ss))
        );

        background: var(--inverse-bg-color);
        color: var(--inverse-text-color);
        font-size: var(--lg-font-size);

        padding: var(--md-pad);
        border-radius: 5px;

        z-index: var(--focused-team-zi);

        outline-color: var(--inverse-text-color);
    }

    .avatar {
        flex-shrink: 0;

        width: 50px;
        height: 50px;
        object-fit: contain;
        border-radius: 5px;
    }

    .avatar-container {
        display: flex;
        justify-content: center; /* Centers horizontally */
        align-items: center;
    }

    .content {
        min-width: 0;
        flex: 1 1 auto;
    }

    @media (max-width: 1500px) {
        a {
            --team-bar-ss: 0px;
        }
    }

    .top-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
    }

    .name {
        white-space: nowrap;
        text-overflow: ellipsis;
        overflow: hidden;

        padding-right: var(--lg-gap);
    }

    .view-team {
        white-space: nowrap;
        font-size: var(--md-font-size);
    }

    .stats {
        font-size: var(--md-font-size);
        color: var(--inverse-secondary-text-color);

        margin-top: var(--md-gap);
    }
</style>
