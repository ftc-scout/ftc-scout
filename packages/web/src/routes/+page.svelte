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
    import { visitorGeo } from "$lib/util/geo";
    import { slide } from "svelte/transition";
    import { cubicOut } from "svelte/easing";
    import type { PageData } from "./$types";
    // import AlertBar from "$lib/components/nav/AlertBar.svelte";

    interface Props {
        data: PageData;
    }

    let { data }: Props = $props();
    let homeStore = $derived(data.home);

    let activeTeamsCount = $derived($homeStore?.data?.activeTeamsCount);
    let matchesPlayedCount = $derived($homeStore?.data?.matchesPlayedCount);
    let events = $derived($homeStore?.data?.eventsOnDate);

    // Today's events closest to the visitor's approximate (IP) location.
    const NEARBY_MAX_KM = 150;
    const NEARBY_COUNT = 7; // Max would be worlds

    // The earth is flat right, right?
    function distanceKm(lat1: number, lon1: number, lat2: number, lon2: number): number {
        let x = (lon2 - lon1) * Math.cos((((lat1 + lat2) / 2) * Math.PI) / 180);
        let y = lat2 - lat1;
        return Math.sqrt(x * x + y * y) * 111.195;
    }

    let geo = $derived($visitorGeo);
    let nearbyEvents = $derived(
        geo && events
            ? events
                  .flatMap((e) => {
                      let { latitude, longitude } = e.location;
                      if (latitude == null || longitude == null) return [];
                      let km = distanceKm(geo!.latitude, geo!.longitude, latitude, longitude);
                      return km <= NEARBY_MAX_KM ? [{ event: e, km }] : [];
                  })
                  .sort((a, b) => a.km - b.km)
                  .slice(0, NEARBY_COUNT)
            : []
    );

    function countryName(code: string): string {
        try {
            return new Intl.DisplayNames(undefined, { type: "region" }).of(code) ?? code;
        } catch {
            return code;
        }
    }

    let geoLabel = $derived(
        geo
            ? [geo.city, geo.region, geo.country && countryName(geo.country)]
                  .filter((part, i, all) => part && part != all[i - 1])
                  .join(", ")
            : ""
    );

    // Countries that measure road distances in miles.
    const MILES_COUNTRIES = ["US", "GB", "LR", "MM"];
    let useMiles = $derived(MILES_COUNTRIES.includes(geo?.country ?? ""));

    function printDistance(km: number, miles: boolean): string {
        let unit = miles ? "mi" : "km";
        let value = Math.round(miles ? km / 1.6 : km);
        // IP locations are only accurate to about a city, so closer than that is just "nearby".
        return value < 10 ? `< 10 ${unit}` : `${value} ${unit}`;
    }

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
                <div class="icon">
                    <Fa icon={faHashtag} />
                </div>
                <b class="count">{activeTeamsCount ?? "..."}</b>
                <p class="name">Active Teams</p>
            </a>
            <a class="info-box" href="/events/{CURRENT_SEASON}">
                <div class="icon">
                    <Fa icon={faBolt} />
                </div>
                <b class="count">{matchesPlayedCount ?? "..."}</b>
                <p class="name">Matches Played</p>
            </a>
        </div>

        {#if nearbyEvents.length}
            <div class="events nearby" transition:slide={{ duration: 250, easing: cubicOut }}>
                <div class="head">
                    <h2>Events Near You</h2>
                    <p title="Based on your approximate location">{geoLabel}</p>
                </div>

                <hr />

                <ul>
                    {#each nearbyEvents as { event: e, km }}
                        <li>
                            <a href="/events/{e.season}/{e.code}/matches">
                                <span>{e.name}</span>
                                <em class="loc">
                                    <Location {...e.location} link={false} />
                                    · {printDistance(km, useMiles)}
                                </em>
                            </a>
                        </li>
                    {/each}
                </ul>
            </div>
        {/if}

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
                                <em class="loc">
                                    <Location {...e.location} link={false} />
                                </em>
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
                        label="World record type"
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

    .nearby {
        border-color: var(--theme-color);
    }

    .nearby .head p {
        color: var(--secondary-text-color);
        text-align: right;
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
