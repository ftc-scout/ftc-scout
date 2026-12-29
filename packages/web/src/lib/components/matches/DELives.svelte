<script lang="ts">
    import {
        faHeart,
        faHeartBroken,
        type IconDefinition as IconDefinitionSolid,
    } from "@fortawesome/free-solid-svg-icons";
    import {
        faHeart as faHeartOutline,
        type IconDefinition as IconDefinitionOutline,
    } from "@fortawesome/free-regular-svg-icons";
    import { Alliance } from "@ftc-scout/common";
    import Fa from "$lib/components/ui/Fa.svelte";
    import { cellHeaders } from "./headers";

    interface Props {
        alliance: Alliance;
        alreadyLost: boolean;
        lostThis: boolean;
    }

    let { alliance, alreadyLost, lostThis }: Props = $props();

    const headers = cellHeaders();

    function compute(
        i: number,
        alreadyLost: boolean,
        lostThis: boolean
    ): IconDefinitionSolid | IconDefinitionOutline | null {
        if (i == 1 && alreadyLost) return faHeartOutline;

        if (i == +alreadyLost + 1 && lostThis) return faHeartBroken;

        return faHeart;
    }

    let a = $derived(compute(1, alreadyLost, lostThis));
    let b = $derived(compute(2, alreadyLost, lostThis));

    function computeTitle(alreadyLost: boolean, lostThis: boolean) {
        let title = "";

        if (alreadyLost) {
            title += "Had Lost once";
        } else if (!lostThis) {
            title += "Undefeated";
        } else {
            title += "Was undefeated";
        }
        title += " · ";

        title += lostThis ? "Lost this match" : "Won this match";

        if (alreadyLost && lostThis) {
            title += " · Eliminated";
        }

        return title;
    }

    let title = $derived(computeTitle(alreadyLost, lostThis));
</script>

<td
    class={["hearts", { red: alliance == Alliance.Red, blue: alliance == Alliance.Blue }]}
    {title}
    headers={headers(alliance == Alliance.Red ? "red" : "blue")}
>
    {#if a}
        <Fa icon={a} class="heart {a == faHeartBroken || a == faHeartOutline ? 'broken' : ''}" />
    {/if}
    {#if b}
        <Fa icon={b} class="heart {b == faHeartBroken || b == faHeartOutline ? 'broken' : ''}" />
    {/if}
</td>

<style>
    td {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;

        padding-left: var(--md-gap);
        padding-right: var(--sm-gap);
        gap: var(--sm-gap);
    }

    @media (max-width: 1000px) {
        td {
            flex-direction: row;
            padding-left: var(--sm-gap);
        }
    }

    td.red :global(.heart) {
        color: var(--red-team-text-color);
    }

    td.blue :global(.heart) {
        color: var(--blue-team-text-color);
    }

    td :global(.heart.broken) {
        color: var(--grayed-out-text-color);
    }

    .red {
        background: var(--red-team-bg-color);
    }

    .blue {
        background: var(--blue-team-bg-color);
    }
</style>
