<script lang="ts">
    import { faBinoculars } from "@fortawesome/free-solid-svg-icons";
    import type { FullMatchFragment } from "../../../graphql/generated/graphql-operations";
    import Button from "../../ui/Button.svelte";
    import { Season } from "@ftc-scout/common";
    import PowerPlayVisModal from "./2022/PowerPlayVisModal.svelte";
    import BioBuzzFlowers from "./2026/BioBuzzFlowers.svelte";
    import type { SimpleTeamMatchParticipation } from "./2022/HoverInfo.svelte";

    interface Props {
        scores: FullMatchFragment["scores"];
        teams: SimpleTeamMatchParticipation[];
        matchDescription: string;
    }

    let { scores, teams, matchDescription }: Props = $props();

    let shown2022 = $state(false);
</script>

{#if scores && scores.__typename == "MatchScores2022"}
    <PowerPlayVisModal bind:shown={shown2022} {matchDescription} {scores} {teams} />
{/if}

<!-- // HELP: Season Specific -->
{#if scores && scores.season == Season.PowerPlay}
    <div>
        <Button icon={faBinoculars} on:click={() => (shown2022 = true)}>View Cone Layout</Button>
    </div>
{/if}

{#if scores && scores.__typename == "MatchScores2026"}
    <BioBuzzFlowers {scores} />
{/if}

<style>
    div {
        display: flex;
        align-items: center;
        justify-content: center;
        margin-top: var(--lg-gap);
    }
</style>
