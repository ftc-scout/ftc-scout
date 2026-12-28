<script lang="ts" module>
    export let PAGE_SIZE = 50;
</script>

<script lang="ts">
    import Card from "$lib/components/Card.svelte";
    import WidthProvider from "$lib/components/WidthProvider.svelte";
    import { page } from "$app/stores";
    import TabbedCard from "$lib/components/tabs/TabbedCard.svelte";
    import { faBolt, faHashtag } from "@fortawesome/free-solid-svg-icons";
    import TabContent from "$lib/components/tabs/TabContent.svelte";
    import { browser } from "$app/environment";
    import { afterNavigate, goto } from "$app/navigation";
    import { DESCRIPTORS, type Season } from "@ftc-scout/common";
    import Tep from "./Tep.svelte";
    import type { PageData } from "./$types";
    import { TEAM_CLICK_ACTION_CTX } from "$lib/components/matches/MatchTeam.svelte";
    import { setContext, untrack } from "svelte";
    import FocusedTeam from "$lib/components/stats/FocusedTeam.svelte";
    import Form from "$lib/components/ui/form/Form.svelte";
    import SeasonSelect from "$lib/components/ui/form/SeasonSelect.svelte";
    import RegionSelect from "$lib/components/ui/form/RegionSelect.svelte";
    import {
        commitQueryParamBatch,
        queryParam,
        queryParamUrlKeeping,
        startQueryParamBatch,
    } from "$lib/util/search-params/search-params";
    import { REGION_EC_DC } from "$lib/util/search-params/region";
    import { DATE_EC_DC } from "$lib/util/search-params/date";
    import DateRange from "$lib/components/ui/form/DateRange.svelte";
    import { EVENT_TY_EC_DC, REMOTE_EC_DC } from "$lib/util/search-params/event-ty";
    import RemoteSelect from "$lib/components/ui/form/RemoteSelect.svelte";
    import { PAGE_EC_DC } from "$lib/util/search-params/int";
    import Head from "$lib/components/Head.svelte";
    import Match from "./Match.svelte";
    import EventTypeSelect from "../../../../lib/components/ui/form/EventTypeSelect.svelte";

    function go(tab: string, season: Season) {
        let tabChanged = tab != $page.params.tab!;
        let seasonChanged = season != +$page.params.season!;
        if (browser && (tabChanged || seasonChanged)) {
            let toKeep = ["region", "type", "filter"];
            if (DESCRIPTORS[season].hasRemote) toKeep.push("remote");
            if (!seasonChanged) {
                toKeep.push("start");
                toKeep.push("end");
            }
            let params = queryParamUrlKeeping(toKeep);
            goto(`/records/${season}/${selectedTab}${params}`, { replaceState: false });
        }
    }

    let season = $state(+$page.params.season! as Season);
    let selectedTab = $state($page.params.tab!);
    $effect(() => {
        let [tab, s] = [selectedTab, season];
        // Only a new tab or season navigates, not the navigation that follows.
        untrack(() => go(tab, s));
    });

    afterNavigate(() => {
        season = +$page.params.season! as Season;
        selectedTab = $page.params.tab!;
    });

    interface Props {
        data: PageData;
    }

    let { data }: Props = $props();
    let tepData = $derived(data.tepData);
    let matchData = $derived(data.matchData);

    let focusedTeam: number | null = $state(null);
    let focusedTeamName: string | null = $state(null);
    let focusedTeamEvent: string | null = $state(null);
    setContext(TEAM_CLICK_ACTION_CTX, (t: number, name: string, event?: string) => {
        if (focusedTeam == t) {
            focusedTeam = null;
            focusedTeamName = null;
            focusedTeamEvent = null;
        } else {
            focusedTeam = t;
            focusedTeamName = name;
            focusedTeamEvent = event ?? null;
        }
    });

    let region = queryParam("region", REGION_EC_DC);
    let eventType = queryParam("type", EVENT_TY_EC_DC);
    let start = queryParam("start", DATE_EC_DC);
    let end = queryParam("end", DATE_EC_DC);
    let remote = queryParam("remote", REMOTE_EC_DC);
    let pageNum = queryParam("page", PAGE_EC_DC);

    function change() {
        startQueryParamBatch();
        $region = $region;
        $eventType = $eventType;
        $start = $start;
        $end = $end;
        $remote = $remote;
        $pageNum = 1;
        commitQueryParamBatch();
    }
</script>

<Head
    title={`${season} ${$page.params.tab == "teams" ? "Team" : "Match"} Records | FTCScout`}
    description="Records and high scores for the {$page.params.season} season."
/>

{#if focusedTeam && focusedTeamName}
    <FocusedTeam
        team={{
            season,
            team: { number: focusedTeam, name: focusedTeamName },
            eventCode: focusedTeamEvent ?? undefined,
        }}
        remote={false}
    />
{/if}

<WidthProvider>
    <Card>
        <h1>{DESCRIPTORS[season].seasonName} Season Records</h1>

        <Form id="records-options" style="col">
            <div class="row">
                <label for="season-select">
                    Season
                    <SeasonSelect bind:season id="season-select" />
                </label>

                <label for="region-select">
                    Regions
                    <RegionSelect
                        bind:region={$region}
                        name="regions"
                        id="region-select"
                        onchange={change}
                    />
                </label>

                {#if DESCRIPTORS[season].hasRemote}
                    <label for="remote-select">
                        Events
                        <RemoteSelect bind:remote={$remote} id="remote-select" onchange={change} />
                    </label>
                {:else}
                    <!-- TODO: better layout -->
                    <label for="type-select">
                        Event Types
                        <EventTypeSelect
                            bind:eventType={$eventType}
                            id="type-select"
                            onchange={change}
                            competitionOnly
                        />
                    </label>
                {/if}
            </div>

            <div>
                Date Range
                <DateRange bind:start={$start} bind:end={$end} {season} onchange={change} />
            </div>

            <noscript> <input type="submit" /> </noscript>
        </Form>
    </Card>
</WidthProvider>

<WidthProvider>
    <TabbedCard
        tabs={[
            [faHashtag, "Teams", "teams", true],
            [faBolt, "Matches", "matches", true],
        ]}
        bind:selectedTab
    >
        <TabContent name="teams">
            <Tep {tepData} {focusedTeam} />
        </TabContent>

        <TabContent name="matches">
            <Match {matchData} {focusedTeam} />
        </TabContent>
    </TabbedCard>
</WidthProvider>

<style>
    h1 {
        margin-top: var(--sm-gap);
        margin-bottom: var(--lg-gap);
    }

    label,
    div {
        display: flex;
        flex-direction: column;
        gap: var(--sm-gap);
        width: 100%;
    }

    .row {
        flex-direction: row;
        gap: var(--vl-gap);
    }

    @media (max-width: 800px) {
        .row {
            flex-direction: column;
            gap: var(--md-gap);
        }
    }
</style>
