<script lang="ts" module>
    type OpenMap = Writable<Record<string, boolean>>;
    export const SM_OPEN_SECTIONS = {} as Record<Season, OpenMap>;
    for (let season of ALL_SEASONS) {
        SM_OPEN_SECTIONS[season] = writable({});
    }
</script>

<script lang="ts">
    import { createEventDispatcher } from "svelte";
    import type { FullMatchFragment } from "../../../graphql/generated/graphql-operations";
    import Modal from "../../Modal.svelte";
    import type { RemoteScoresTy, TradScoresTy } from "../MatchScore.svelte";
    import RemoteScores from "./RemoteScores.svelte";
    import TradScores from "./TradScores.svelte";
    import { writable, type Writable } from "svelte/store";
    import { ALL_SEASONS, type Season } from "@ftc-scout/common";

    interface Props {
        shown?: boolean;
        match?: FullMatchFragment | null;
    }

    let { shown = $bindable(false), match = null }: Props = $props();

    let scores = $derived(match?.scores);
    let matchDescription = $derived(match?.description);
    let level = $derived(match?.tournamentLevel);

    let trad = $derived(scores != null && "red" in scores ? (scores as TradScoresTy) : null);
    let remote = $derived(scores != null && !("red" in scores) ? (scores as RemoteScoresTy) : null);

    let dispatch = createEventDispatcher();
</script>

{#if match && scores && matchDescription}
    <Modal
        bind:shown
        titleText="Match {match.description}"
        close={() => {
            shown = false;
            dispatch("close");
        }}
    >
        {#if trad}
            <TradScores scores={trad} {matchDescription} teams={match.teams} {level} />
        {:else if remote}
            <RemoteScores
                scores={remote}
                {matchDescription}
                teams={match.teams}
                teamNumber={match.teams[0].teamNumber}
            />
        {/if}
    </Modal>
{/if}
