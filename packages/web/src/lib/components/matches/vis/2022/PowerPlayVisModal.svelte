<script lang="ts" module>
    export type Scores2022 = Extract<
        FullMatchFragment["scores"],
        { __typename: "MatchScores2022" }
    >;
</script>

<script lang="ts">
    import { run, createBubbler, preventDefault } from 'svelte/legacy';

    const bubble = createBubbler();
    import type { FullMatchFragment } from "../../../../graphql/generated/graphql-operations";
    import Modal from "../../../Modal.svelte";
    import type { SimpleTeamMatchParticipation } from "./HoverInfo.svelte";

    interface Props {
        shown?: boolean;
        matchDescription: string;
        scores: Scores2022;
        teams: SimpleTeamMatchParticipation[];
    }

    let {
        shown = $bindable(false),
        matchDescription,
        scores,
        teams
    }: Props = $props();

    let PowerPlayVis: any = $state();

    async function load() {
        PowerPlayVis = (await import("./PowerPlayVis.svelte")).default;
    }

    run(() => {
        shown && PowerPlayVis == undefined && load();
    });

    let cones: "All Cones" | "Auto Cones" = $state("All Cones");
    let layout = $derived(cones == "All Cones" ? scores.dcConeLayout : scores.autoConeLayout);
</script>

<Modal bind:shown titleText="Match {matchDescription} Cones">
    <form onsubmit={preventDefault(bubble('submit'))}>
        <span>
            <input type="radio" bind:group={cones} id="auto" name="cones" value="Auto Cones" />
            <label for="auto">Auto Cones</label>
        </span>
        <span>
            <input type="radio" bind:group={cones} id="all" name="cones" value="All Cones" />
            <label for="all">All Cones</label>
        </span>
    </form>

    {#if PowerPlayVis}
        <PowerPlayVis {layout} {teams} />
    {:else}
        <div></div>
    {/if}
</Modal>

<style>
    form {
        display: flex;
        justify-content: center;
        gap: var(--xl-gap);
        align-items: center;
    }
    div {
        width: 1200px;
        max-width: calc(100vw - var(--lg-gap) * 4);
        max-height: calc(100vh - var(--lg-gap) * 20);
        aspect-ratio: 16 / 9;
        margin: auto;
        position: relative;
    }
</style>
