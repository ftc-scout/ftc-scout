<script lang="ts">
    import { Alliance, DESCRIPTORS, Season } from "@ftc-scout/common";
    import type { RankingPointType } from "@ftc-scout/common";
    import RankingPointIcon from "./RankingPointIcon.svelte";
    import type { TradScoresTy } from "../../MatchScore.svelte";

    interface Props {
        scores: TradScoresTy;
    }

    let { scores }: Props = $props();

    let season = $derived(scores.season as Season | undefined);
    let descriptor = $derived(season ? DESCRIPTORS[season] : undefined);

    function isRpActive(alliance: Alliance, rp: RankingPointType): boolean {
        let allianceScore = scores[alliance == Alliance.Red ? "red" : "blue"];
        if (rp.id in allianceScore) {
            return allianceScore[rp.id as keyof typeof allianceScore] ? true : false;
        } else {
            return false;
        }
    }
</script>

<!-- HELP: Season Specific -->
{#if descriptor}
    {#if scores && !!descriptor.rankingPoints}
        <div style="display: flex; justify-content: space-between; margin-top: 0.5rem;">
            {#each [Alliance.Red, Alliance.Blue] as alliance}
                <div style="display: flex; justify-content: center; width: 50%;">
                    {#each descriptor.rankingPoints as rp}
                        {#if rp.id in scores[alliance == Alliance.Red ? "red" : "blue"]}
                            <RankingPointIcon {rp} active={isRpActive(alliance, rp)} {alliance} />
                        {/if}
                    {/each}
                </div>
            {/each}
        </div>
    {/if}
{/if}
