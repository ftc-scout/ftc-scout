<script lang="ts">
    import Card from "$lib/components/Card.svelte";
    import Location from "$lib/components/Location.svelte";
    import WidthProvider from "$lib/components/WidthProvider.svelte";
    import MatchTable from "$lib/components/matches/MatchTable.svelte";
    import SkeletonRow from "$lib/components/skeleton/SkeletonRow.svelte";
    import { prettyPrintDateRange } from "$lib/printers/dateRange";
    import { faBolt, faHashtag, faQuestionCircle } from "@fortawesome/free-solid-svg-icons";
    import Fa from "$lib/components/ui/Fa.svelte";
    import { CURRENT_SEASON } from "@ftc-scout/common";
    import Head from "$lib/components/Head.svelte";
    import { createTippy } from "svelte-tippy";
    import { fromAction } from "svelte/attachments";
    import { tippyTheme } from "$lib/components/nav/DarkModeToggle.svelte";
    import Sponsor from "$lib/components/nav/Sponsor.svelte";
    import Select from "$lib/components/ui/form/Select.svelte";

    interface Props {
        // import AlertBar from "$lib/components/nav/AlertBar.svelte";
        data: any;
    }

    let { data }: Props = $props();
    let homeStore = $derived(data.home);

    let activeTeamsCount = $derived($homeStore?.data?.activeTeamsCount);
    let matchesPlayedCount = $derived($homeStore?.data?.matchesPlayedCount);
    let events = $derived($homeStore?.data?.eventsOnDate);

    let wr = $derived($homeStore?.data.tradWorldRecord);
    let wrWithPens = $derived($homeStore?.data.tradWorldRecordWithPenalties);

    let tippy = createTippy({});

    let wrMode = $state("wo-penalties");
</script>

<Head title="FTCScout" />

<!-- <AlertBar
    message="Watch the FTC World Championships live on YouTube!"
    link="https://www.youtube.com/watch?v=abjNLBFk1N8"
/> -->

<WidthProvider>
    <Card vis={false}>
        <div class="title">
            <h1>FTC<em>Scout</em></h1>
            <p>A new way to track and scout <em>FIRST</em> Tech Challenge</p>
        </div>

        <div class="infos">
            <a class="info-box" href="/teams">
                <div class="icon"><Fa icon={faHashtag} /></div>
                <b class="count">{activeTeamsCount ?? "..."}</b>
                <p class="name">Active Teams</p>
            </a>
            <a class="info-box" href="/events/{CURRENT_SEASON}">
                <div class="icon"><Fa icon={faBolt} /></div>
                <b class="count">{matchesPlayedCount ?? "..."}</b>
                <p class="name">Matches Played</p>
            </a>
        </div>

        <div class="events">
            <div class="head">
                <h2>Today's Events</h2>
                <p>{prettyPrintDateRange(new Date(), new Date())}</p>
            </div>

            <hr />

            {#if events && events.length}
                <ul>
                    {#each events as e}
                        <li>
                            <a href="/events/{e.season}/{e.code}/matches">
                                <span>{e.name}</span>
                                <em class="loc"><Location {...e.location} link={false} /></em>
                            </a>
                        </li>
                    {/each}
                </ul>
            {:else if events}
                <p class="no-events">There are no events scheduled for today.</p>
            {:else}
                <SkeletonRow header={false} card={false} rows={10} />
            {/if}
        </div>

        <div class="wr wr-merged">
            <div class="wr-section">
                <h2>
                    <Select
                        bind:value={wrMode}
                        options={[
                            { value: "wo-penalties", name: "World Record" },
                            {
                                value: "w-penalties",
                                name: "World Record (including penalty points)",
                            },
                        ]}
                        nonForm
                        style="font-size: inherit; font-weight: 600; max-width: max-content;"
                    />
                    <span
                        class="help"
                        {@attach fromAction(tippy, () => ({
                            content: `Top score in a FIRST-sponsored event. The "true world record" does not include penalty points, but you can view the penalty-inclusive WR using the dropdown menu.`,
                            theme: $tippyTheme,
                        }))}
                    >
                        <Fa icon={faQuestionCircle} />
                    </span>
                </h2>
                <hr />

                {#if wr && wrMode == "wo-penalties"}
                    <a href="/events/{wr.event.season}/{wr.event.code}/matches">{wr.event.name}</a>
                    <MatchTable
                        matches={[wr]}
                        event={wr.event}
                        showNonPenaltyScores
                        showHeartLegend={false}
                    />
                {:else if wrWithPens && wrMode == "w-penalties"}
                    <a href="/events/{wrWithPens.event.season}/{wrWithPens.event.code}/matches">
                        {wrWithPens.event.name}
                    </a>
                    <MatchTable
                        matches={[wrWithPens]}
                        event={wrWithPens.event}
                        showHeartLegend={false}
                    />
                {:else if !$homeStore}
                    <SkeletonRow header card={false} rows={2} />
                {:else}
                    <p class="no-events">No world record yet for this season.</p>
                {/if}
            </div>
        </div>
    </Card>

    <Card vis={false}>
        <div class="sponsor">
            <Sponsor />
        </div>
    </Card>
</WidthProvider>

<style>
    .title {
        display: flex;
        flex-direction: column;
        align-items: center;

        margin-bottom: var(--xl-gap);
    }

    h1 {
        font-weight: 600;
        font-size: calc(var(--xl-font-size) * 1.5);
        margin: var(--md-gap);
    }

    .title p {
        margin: 0;
        font-size: var(--vl-font-size);
        font-style: normal;

        text-align: center;
    }

    .infos {
        display: grid;
        grid-template-columns: 1fr 1fr;
        gap: var(--lg-gap);

        margin-bottom: var(--vl-gap);
    }

    .info-box {
        display: grid;
        grid-template-columns: min-content auto;
        grid-template-rows: auto auto;
        gap: var(--sm-gap) var(--lg-gap);

        background: var(--fg-color);
        border-radius: 8px;
        border: 1px solid var(--sep-color);
        padding: var(--lg-pad);
        font-size: var(--lg-font-size);

        color: inherit;
    }

    .info-box:hover {
        text-decoration: none;
        background: var(--hover-color);
    }

    .info-box .icon {
        background: var(--theme-color);
        color: var(--theme-text-color);
        border-radius: var(--pill-border-radius);
        padding: var(--lg-pad);
        font-size: var(--vl-font-size);

        display: flex;
        align-items: center;
        justify-content: center;
        grid-row: span 2;
        width: calc(var(--lg-font-size) * 3);
        height: calc(var(--lg-font-size) * 3);
    }

    @media (max-width: 800px) {
        .info-box {
            font-size: calc(var(--md-font-size) * 1.1);
        }

        .info-box .icon {
            font-size: var(--lg-font-size);
            width: calc(var(--md-font-size) * 3);
            height: calc(var(--md-font-size) * 3);
        }
    }

    .info-box .count {
        display: flex;
        align-items: end;
    }

    .info-box .name {
        display: flex;
        align-items: start;
        color: var(--secondary-text-color);
    }

    h2 {
        font-size: var(--lg-font-size);
    }

    .events {
        padding: var(--lg-pad);
        border-radius: 8px;
        border: 1px solid var(--sep-color);
        background: var(--fg-color);

        margin-bottom: var(--vl-gap);
    }

    .events .head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        margin-bottom: var(--md-gap);
    }

    .events hr {
        margin-bottom: var(--md-gap);
    }

    .no-events {
        display: flex;
        align-items: center;
        justify-content: center;
        padding: var(--md-pad);
        color: var(--secondary-text-color);
    }

    .events ul {
        list-style: none;
    }

    .events ul a {
        color: inherit;
        display: flex;
        flex-direction: column;
        gap: var(--sm-gap);
        padding: var(--md-pad);
        border-radius: 8px;
    }

    .events ul a:hover {
        text-decoration: none;
        background: var(--hover-color);
    }

    .events ul a .loc {
        color: var(--secondary-text-color);
    }

    .wr {
        background: var(--fg-color);
        border-radius: 8px;
        border: 1px solid var(--sep-color);
        padding: var(--lg-pad);
    }

    .wr-merged {
        display: flex;
        flex-direction: column;
    }

    .wr h2 {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: var(--lg-pad);
        margin-bottom: var(--lg-pad);
    }

    .wr hr {
        margin-bottom: var(--lg-gap);
    }

    .wr a {
        color: inherit;
        font-weight: bold;
        display: block;
        margin-bottom: var(--md-gap);
    }

    .help {
        margin: var(--md-pad);
    }

    .sponsor {
        display: none;
    }

    @media (max-width: 1500px) {
        .sponsor {
            display: block;
        }
    }
</style>
