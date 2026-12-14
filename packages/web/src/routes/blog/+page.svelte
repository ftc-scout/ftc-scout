<script lang="ts" context="module">
    export type BlogMatchImport = { matches: FullMatchFragment[]; event: BasicEventInfoFragment };
</script>

<script lang="ts">
    import WidthProvider from "$lib/components/WidthProvider.svelte";
    import { Season } from "@ftc-scout/common";
    import SeasonMarker from "./SeasonMarker.svelte";
    import WorstSurrogacy from "./posts/WorstSurrogacy.svelte";
    import type {
        BasicEventInfoFragment,
        FullMatchFragment,
    } from "$lib/graphql/generated/graphql-operations";
    import Head from "$lib/components/Head.svelte";
    import MidMidMid from "./posts/MidMidMid.svelte";
    import MakingUpStats from "./posts/MakingUpStats.svelte";
    import WhatsUpWithPowerPlay from "./posts/WhatsUpWithPowerPlay.svelte";
    import TieATie from "./posts/TieATie.svelte";
    import CircuitousCircuits from "./posts/CircuitousCircuits.svelte";
    import Season2ChangeLog from "./posts/Season2ChangeLog.svelte";
    import MakingFTCScoutFaster from "./posts/MakingFTCScoutFaster.svelte";
    import { page } from "$app/stores";
    import { onMount } from "svelte";
    import { markBlogPostsSeen } from "$lib/blogSeen";

    onMount(() =>
        markBlogPostsSeen(($page.data.newPosts as { slug: string }[]).map((post) => post.slug))
    );
</script>

<Head
    title="The Scouting Report | FTCScout"
    description="The Scouting Report, FTCScout's blog highlighting interesting facts and statistics about FIRST Tech Challenge."
/>

<WidthProvider width="90ch">
    <MakingFTCScoutFaster />
    <Season2ChangeLog />
    <SeasonMarker season={Season.PowerPlay} />
    <CircuitousCircuits />
    <TieATie />
    <WhatsUpWithPowerPlay />
    <SeasonMarker season={Season.FreightFrenzy} />
    <MakingUpStats />
    <MidMidMid />
    <WorstSurrogacy />
</WidthProvider>
