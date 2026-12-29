<script lang="ts" module>
    export function seasonFromUrl(url: URL): Season {
        let seasonName = url.searchParams.get("season");
        return ALL_SEASONS.find((s) => "" + s == seasonName) ?? CURRENT_SEASON;
    }
</script>

<script lang="ts">
    import WidthProvider from "$lib/components/WidthProvider.svelte";
    import Card from "$lib/components/Card.svelte";
    import Loading from "$lib/components/Loading.svelte";
    import ErrorPage from "$lib/components/ErrorPage.svelte";
    import { page } from "$app/stores";
    import InfoIconRow from "$lib/components/InfoIconRow.svelte";
    import {
        faCakeCandles,
        faCalendarAlt,
        faHeart,
        faLink,
        faLocationDot,
        faMedal,
        faSchool,
    } from "@fortawesome/free-solid-svg-icons";
    import { prettyPrintURL } from "$lib/printers/url";
    import Location from "$lib/components/Location.svelte";
    import DataFromFirst from "$lib/components/DataFromFirst.svelte";
    import { eventSorter } from "$lib/util/sorters";
    import { prettyPrintDateRangeString } from "$lib/printers/dateRange";
    import TeamEventStats from "./TeamEventStats.svelte";
    import { ALL_SEASONS, CURRENT_SEASON, DESCRIPTORS, type Season } from "@ftc-scout/common";
    import Award from "$lib/components/Award.svelte";
    import MatchTable from "$lib/components/matches/MatchTable.svelte";
    import SeasonSelect from "$lib/components/ui/form/SeasonSelect.svelte";
    import Form from "$lib/components/ui/form/Form.svelte";
    import type { Writable } from "svelte/store";
    import { queryParam } from "$lib/util/search-params/search-params";
    import Head from "$lib/components/Head.svelte";
    import { setContext } from "svelte";
    import { SHOW_REMOTE_FOCUS_CTX } from "$lib/components/matches/MatchTeam.svelte";
    import QuickStats from "./QuickStats.svelte";

    const toSeason = (n: number) => n as Season;

    let { data } = $props();

    let teamStore = $derived(data.team);
    let team = $derived($teamStore?.data?.teamByNumber!);
    let activeSeasons = $derived(team?.activeSeasons ?? []);
    let inactiveSeasons = $derived(ALL_SEASONS.filter((s) => !activeSeasons.includes(s)));

    let sortedEvents = $derived([...(team?.events ?? [])].sort(eventSorter));

    let season: Writable<Season> = queryParam("season", {
        encode: (val) => (val == CURRENT_SEASON ? null : "" + val),
        decode: (val) => ALL_SEASONS.find((s) => "" + s == val) ?? CURRENT_SEASON,
        pushState: true,
        killHash: true,
    });

    setContext(SHOW_REMOTE_FOCUS_CTX, false);
</script>

<Head
    title={!!team ? `${team.number} ${team.name} | FTCScout` : "Team Page | FtcScout"}
    description={!!team
        ? `Information and matches for team ${team.number} ${team.name}.`
        : `Information and matches for team ${$page.params.number}`}
    image="https://api.ftcscout.org/banners/teams/{$page.params.number}"
    canonical={`/teams/${$page.params.number}`}
/>

<WidthProvider>
    <Loading store={$teamStore} checkExists={(t) => !!t.teamByNumber}>
        {#snippet error()}
            <ErrorPage status={404} message="No team with number {$page.params.number}">
                (Try searching for teams on <a href="/teams">the teams page</a>)
            </ErrorPage>
        {/snippet}

        <Card>
            <div class="title-row">
                {#if team.avatar}
                    <img src={team.avatar} alt="" class="avatar" />
                {/if}
                <h1>{team.number} - {team.name}</h1>
            </div>

            <InfoIconRow icon={faSchool}>{team.schoolName}</InfoIconRow>

            {#if team.sponsors.length}
                <InfoIconRow icon={faHeart}>{team.sponsors.join(", ")}</InfoIconRow>
            {/if}

            {#if team.website}
                <InfoIconRow icon={faLink}>
                    <a href={team.website} target="_blank" rel="noreferrer" class="norm-link">
                        {prettyPrintURL(team.website)}
                    </a>
                </InfoIconRow>
            {/if}

            <InfoIconRow icon={faLocationDot}>
                <Location {...team.location} />
            </InfoIconRow>

            <InfoIconRow icon={faCakeCandles}>Rookie Year: {team.rookieYear}</InfoIconRow>

            <DataFromFirst />
        </Card>

        <Card vis={false}>
            <Form id="season" noscriptSubmit>
                <SeasonSelect
                    bind:season={$season}
                    nonForm
                    disabledValues={inactiveSeasons}
                    label="Season"
                />
            </Form>
        </Card>

        {#if team.quickStats}
            <QuickStats stats={team.quickStats} season={$season} />
        {/if}

        {#each sortedEvents as tep}
            {const event = $derived(tep.event)}
            {const href = $derived(`/events/${event.season}/${event.code}/matches`)}
            <Card>
                <h2 id={event.code}><a {href}>{event.name}</a></h2>

                <InfoIconRow icon={faCalendarAlt}>
                    {prettyPrintDateRangeString(event.start, event.end)}
                </InfoIconRow>

                <InfoIconRow icon={faLocationDot}>
                    <Location {...event.location} />
                </InfoIconRow>

                <TeamEventStats
                    stats={tep.stats}
                    season={toSeason(event.season)}
                    remote={event.remote}
                />

                {#if tep.awards.length}
                    <InfoIconRow icon={faMedal}>
                        {#each tep.awards as award, i}
                            <Award
                                {award}
                                comma={i != tep.awards.length - 1}
                                season={event.season}
                            />
                        {/each}
                    </InfoIconRow>
                {/if}

                <MatchTable
                    matches={tep.matches.map((m) => m.match)}
                    {event}
                    focusedTeam={team.number}
                />
            </Card>
        {:else}
            <Card>
                <div class="no-events">
                    <b>
                        {team.name}
                        {$season == CURRENT_SEASON ? "has not yet played" : "did not compete"} in any
                        {DESCRIPTORS[$season].seasonName} events.
                    </b>
                    <p>Try choosing a different season from the dropdown menu.</p>
                </div>
            </Card>
        {/each}
    </Loading>
</WidthProvider>

<style>
    h1,
    h2 {
        margin-top: var(--sm-gap);
        margin-bottom: var(--lg-gap);
    }

    h2 a {
        color: inherit;
    }

    .no-events {
        display: flex;
        flex-direction: column;
        align-items: center;
        gap: var(--md-gap);
        text-align: center;
    }

    .avatar {
        object-fit: contain;
        image-rendering: pixelated;
        border-radius: 4px;
        flex-shrink: 0;
    }

    .title-row {
        display: flex;
        align-items: center;
        gap: var(--lg-gap);
        margin-bottom: var(--lg-gap);
    }

    .title-row .avatar {
        width: 40px;
        height: 40px;
    }

    .title-row h1 {
        margin: 0;
    }
</style>
