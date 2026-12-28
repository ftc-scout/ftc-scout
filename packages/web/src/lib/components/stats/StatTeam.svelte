<script lang="ts">
    import { browser } from "$app/environment";
    import { getContext } from "svelte";
    import { TEAM_CLICK_ACTION_CTX } from "../matches/MatchTeam.svelte";
    import type { StatValue } from "@ftc-scout/common";

    interface Props {
        val: Extract<StatValue, { ty: "team" }>;
        eventCode?: string | null;
        focusedTeam: number | null;
    }

    let { val, eventCode = null, focusedTeam }: Props = $props();
    let number = $derived(val.number);
    let name = $derived(val.name);
    let avatar = $derived(val.avatar ?? null);
    let href = $derived(`/teams/${number}`);

    let clickAction = getContext(TEAM_CLICK_ACTION_CTX) as
        ((num: number, name: string, eventCode: string | null) => void) | undefined;
</script>

<td
    class={["inner-hover", { focused: number == focusedTeam }]}
    title="{number} {name}"
    onclick={(e) => {
        if (clickAction) {
            e.preventDefault();
            e.stopPropagation();
            clickAction(number, name, eventCode);
        }
    }}
>
    <a class="wrap" {href} role={browser && clickAction ? "button" : "link"}>
        <div class="text">
            <span> {number} </span>
            <em class="name">{name}</em>
        </div>
        {#if avatar}
            <img src={avatar} alt="" class="avatar" width="40" height="40" loading="lazy" />
        {/if}
    </a>
</td>

<style>
    td {
        outline: transparent 2px solid;
        outline-offset: -2px;
        transition: outline 0.12s ease 0s;
    }

    td:hover {
        outline: 2px solid var(--neutral-team-color);
        z-index: var(--focused-row-zi);
    }

    a {
        display: flex;
        flex-direction: row;
        align-items: center;
        gap: var(--sm-gap);

        text-decoration: none;
        color: inherit;

        padding: var(--sm-pad);
    }

    .text {
        display: flex;
        flex-direction: column;
        align-items: flex-start;

        min-width: 0;
        flex: 1 1 auto;
    }

    .text * {
        display: block;
        min-width: 100%;
        width: 20ch;
        max-width: 100%;

        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
        padding-right: calc(1px); /* don't cut italics */
    }

    .avatar {
        width: 40px;
        height: 40px;
        object-fit: contain;
        border-radius: 2px;
        flex-shrink: 0;
    }

    @media (max-width: 600px) {
        a {
            padding: var(--sm-pad);
        }

        .text * {
            width: 14ch;
        }

        .avatar {
            display: none;
        }
    }

    .focused {
        color: var(--team-text-color);
        background-color: var(--neutral-team-color);
    }
</style>
