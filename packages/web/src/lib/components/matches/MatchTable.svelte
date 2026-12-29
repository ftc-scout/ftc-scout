<script lang="ts" module>
    export const SHOW_MATCH_SCORE = {};
    export type ShowMatchFn = (match: FullMatchFragment) => void;
</script>

<script lang="ts">
    import { groupBy } from "@ftc-scout/common";
    import {
        TournamentLevel,
        type FullMatchFragment,
    } from "../../graphql/generated/graphql-operations";
    import { matchSorter } from "../../util/sorters";
    import RemoteMatchTableHeader from "./RemoteMatchTableHeader.svelte";
    import SectionRow from "./SectionRow.svelte";
    import TradMatchRow from "./TradMatchRow.svelte";
    import TradMatchTableHeader from "./TradMatchTableHeader.svelte";
    import RemoteMatches from "./RemoteMatches.svelte";
    import { page } from "$app/stores";
    import ScoreModal from "./score-modal/ScoreModal.svelte";
    import { setContext, untrack } from "svelte";
    import { setTableId } from "./headers";
    import { queryParam } from "../../util/search-params/search-params";
    import { faHeart, faHeartBroken } from "@fortawesome/free-solid-svg-icons";
    import { faHeart as faHeartOutline } from "@fortawesome/free-regular-svg-icons";
    import Fa from "$lib/components/ui/Fa.svelte";

    interface Props {
        matches: FullMatchFragment[];
        event: {
            season: number;
            code: string;
            started: boolean;
            published: boolean;
            timezone: string;
            remote: boolean;
        };
        focusedTeam?: number | null;
        showNonPenaltyScores?: boolean;
        showHeartLegend?: boolean;
    }

    let {
        matches,
        event,
        focusedTeam = null,
        showNonPenaltyScores = false,
        showHeartLegend = true,
    }: Props = $props();

    let timeZone = $derived(event.timezone);
    let remote = $derived(event.remote);
    let eventCode = $derived(event.code);
    let season = $derived(event.season);

    let quals = $derived(
        matches.filter((m) => m.tournamentLevel == TournamentLevel.Quals).sort(matchSorter)
    );
    let semis = $derived(matches.filter((m) => m.tournamentLevel == TournamentLevel.Semis));
    let finals = $derived(
        matches.filter((m) => m.tournamentLevel == TournamentLevel.Finals).sort(matchSorter)
    );
    let doubleElim = $derived(
        matches.filter((m) => m.tournamentLevel == TournamentLevel.DoubleElim)
    );
    let hasPlayoffs = $derived(finals.length > 0 || semis.length > 0 || doubleElim.length > 0);

    let soloMatches = $derived(groupBy(matches, (m) => m.id - (m.id % 1000)));

    let anySurrogate = $derived(matches.some((m) => m.teams.some((t) => t.surrogate)));
    let anyDq = $derived(matches.some((m) => m.teams.some((t) => t.dq)));

    let teamCount = $derived(
        new Set(matches.flatMap((m) => m.teams.map((t) => t.teamNumber))).size
    );
    function allianceCountFromTeams(teamCount: number): number {
        if (teamCount <= 0) return 0;
        if (teamCount <= 10) return 2;
        if (teamCount <= 20) return 4;
        if (teamCount <= 40) return 6;
        return 8;
    }
    let allianceCount = $derived(allianceCountFromTeams(teamCount));

    let modalShown = $state(false);
    let modalMatch: FullMatchFragment | null = $state(null);

    function show(match: FullMatchFragment) {
        modalMatch = match;
        $modalMatchId = [match.eventCode, match.id];
        modalShown = true;
    }

    setContext(SHOW_MATCH_SCORE, show);

    const tableId = setTableId(
        untrack(() => event.season),
        untrack(() => event.code)
    );

    let modalMatchId = queryParam<[string, number] | null>("scores", {
        encode: (m) => (m ? `${m[0]}-${m[1]}` : null),
        decode: (s) => {
            if (s == null) return null;
            let parts = s.split("-");
            return [parts[0], +parts[1]];
        },
        pushState: false,
    });
    // A link to a match's scores opens them once, when the page loads.
    untrack(() => {
        if ($modalMatchId?.[0] == event.code) {
            let m = matches.find((m) => $modalMatchId?.[1] == m.id);
            if (m) show(m);
        }
    });
</script>

<ScoreModal bind:shown={modalShown} match={modalMatch} onclose={() => ($modalMatchId = null)} />

<table class={{ remote }}>
    {#if remote}
        <RemoteMatchTableHeader />
    {:else}
        <TradMatchTableHeader />
    {/if}

    <tbody>
        {#if matches.some((m) => !!m.teams)}
            {#if event.remote}
                {#each Object.values(soloMatches).filter( (ms) => ms.some((m) => m.scores) ) as matches, i}
                    <RemoteMatches
                        {matches}
                        {eventCode}
                        {season}
                        {timeZone}
                        {focusedTeam}
                        zebraStripe={i % 2 == 1}
                    />
                {/each}
            {:else}
                {#if doubleElim.length}
                    <SectionRow name={"Playoffs"} id="{tableId}-playoffs" />
                {/if}
                {#each doubleElim as match, i}
                    <TradMatchRow
                        section="{tableId}-playoffs"
                        {match}
                        {eventCode}
                        {season}
                        {timeZone}
                        {focusedTeam}
                        zebraStripe={i % 2 == 1}
                        {allianceCount}
                        {showNonPenaltyScores}
                    />
                {/each}
                {#if finals.length}
                    <SectionRow name={"Finals"} id="{tableId}-finals" />
                {/if}
                {#each finals as match, i}
                    <TradMatchRow
                        section="{tableId}-finals"
                        {match}
                        {eventCode}
                        {season}
                        {timeZone}
                        {focusedTeam}
                        zebraStripe={i % 2 == 1}
                        {showNonPenaltyScores}
                    />
                {/each}
                {#if semis.length}
                    <SectionRow name={"Semifinals"} id="{tableId}-semis" />
                {/if}
                {#each semis as match, i}
                    <TradMatchRow
                        section="{tableId}-semis"
                        {match}
                        {eventCode}
                        {season}
                        {timeZone}
                        {focusedTeam}
                        zebraStripe={i % 2 == 1}
                        {showNonPenaltyScores}
                    />
                {/each}
                {#if quals.length && hasPlayoffs}
                    <SectionRow name={"Qualification Matches"} id="{tableId}-quals" />
                {/if}
                {#key hasPlayoffs}
                    {#each quals as match, i}
                        <TradMatchRow
                            section={hasPlayoffs ? `${tableId}-quals` : null}
                            {match}
                            {eventCode}
                            {season}
                            {timeZone}
                            {focusedTeam}
                            zebraStripe={i % 2 == 1}
                            {showNonPenaltyScores}
                        />
                    {/each}
                {/key}
            {/if}
        {:else if !event.started}
            <tr class="info">
                <td>This event has not yet begun.</td>
            </tr>
        {:else if event.published && $page.route.id?.startsWith("/teams")}
            <tr class="info">
                <td> This team did not play any matches at this event. </td>
            </tr>
        {:else}
            <tr class="info">
                <td> Matches have not yet been reported for this event. </td>
            </tr>
        {/if}
    </tbody>
</table>

{#if (anySurrogate || anyDq) && !event.remote}
    <div style:margin-top="var(--sm-gap)">
        {#if anySurrogate}
            <div>* Surrogate</div>
        {/if}
        {#if anyDq}
            <div style:text-decoration="line-through">Disqualified or No Show</div>
        {/if}
    </div>
{/if}

{#if showHeartLegend && doubleElim.length > 0}
    <div style:margin-top="var(--md-gap)" style="display: flex; gap: var(--vl-gap)">
        <div><Fa icon={faHeart} style="color: var(--red-team-color)" /> Elimination Remaining</div>
        <div>
            <Fa icon={faHeartBroken} style="color: var(--grayed-out-text-color)" /> Lost This Match
        </div>
        <div>
            <Fa icon={faHeartOutline} style="color: var(--grayed-out-text-color)" /> Lost Previous Match
        </div>
    </div>
{/if}

<style>
    table {
        display: block;

        border: 1px solid var(--sep-color);
        border-radius: 8px;
    }

    tbody {
        display: block;
    }

    table tbody :global(tr:last-child) {
        border-bottom-left-radius: 7px;
        border-bottom-right-radius: 7px;
    }
    table tbody :global(tr:last-child) :global(td:first-child) {
        border-bottom-left-radius: 7px;
    }
    table tbody :global(tr:last-child) :global(td:last-child) {
        border-bottom-right-radius: 7px;
    }

    .info {
        display: flex;
        align-items: center;
        justify-content: center;

        padding: var(--lg-pad);
    }

    .info td {
        display: block;
    }
</style>
