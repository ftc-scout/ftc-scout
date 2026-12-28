<script lang="ts" module>
    export const TEAM_CLICK_ACTION_CTX = {};
    export const SHOW_REMOTE_FOCUS_CTX = {};
</script>

<script lang="ts">
    import { CURRENT_SEASON } from "@ftc-scout/common";
    import { Alliance, type FullMatchFragment } from "../../graphql/generated/graphql-operations";
    import { getContext } from "svelte";
    import { browser } from "$app/environment";
    import { cellHeaders, type Column } from "./headers";

    interface Props {
        team: FullMatchFragment["teams"][number];
        eventCode: string;
        season: number;
        focusedTeam: number | null;
        winner: boolean;
        span: number;
    }

    let { team, eventCode, season, focusedTeam, winner, span }: Props = $props();

    let number = $derived(team.team.number);
    let name = $derived(team.team.name);
    let avatar = $derived(team.team.avatar ?? null);

    let surrogate = $derived(team.surrogate);
    let dq = $derived(team.dq);
    let noShow = $derived(team.noShow);
    let onField = $derived(team.onField);

    let showRemoteFocus = $derived(getContext<boolean>(SHOW_REMOTE_FOCUS_CTX) ?? true);

    let title = $derived(
        `${number} ${name}` +
            (noShow ? " (No Show)" : "") +
            (dq && !noShow ? " (Disqualified)" : "") +
            (!onField && !dq && !noShow ? " (Not on Field)" : "") +
            (surrogate ? " (Surrogate)" : "")
    );

    const headers = cellHeaders();
    let column: Column = $derived(
        team.alliance == Alliance.Red ? "red" : team.alliance == Alliance.Blue ? "blue" : "team"
    );

    let clickAction = getContext(TEAM_CLICK_ACTION_CTX) as
        ((num: number, name: string) => void) | undefined;
</script>

<td
    style:--span={span}
    class={{
        red: team.alliance == Alliance.Red,
        blue: team.alliance == Alliance.Blue,
        solo: team.alliance == Alliance.Solo,
        "not-on-field": !onField,
        focused: focusedTeam == number && (showRemoteFocus || team.alliance != Alliance.Solo),
        winner,
    }}
    {title}
    headers={headers(column)}
>
    <a
        class="inner"
        href="/teams/{number}{season == CURRENT_SEASON ? '' : `?season=${season}`}#{eventCode}"
        role={browser && clickAction ? "button" : "link"}
        onclick={(e) => {
            if (clickAction) {
                e.preventDefault();
                clickAction(number, name);
            }
        }}
    >
        <div class="text">
            <span class="number">
                <span class={{ dq: dq || noShow }}>{number}{surrogate ? "*" : ""}</span>
                {#if avatar}
                    <img src={avatar} alt="" class="avatar" width="20" height="20" loading="lazy" />
                {/if}
            </span>
            <em class="name">{name}</em>
        </div>
    </a>
</td>

<style>
    td {
        grid-column: span var(--span);
        display: block;
        container-type: inline-size;

        height: 100%;

        outline: transparent solid 2px;
        transition: outline 0.12s ease 0s;
    }

    .inner {
        display: flex;
        flex-direction: row;
        align-items: flex-start;
        gap: var(--sm-gap);

        padding: var(--sm-pad) var(--sm-pad) var(--sm-pad) var(--md-pad);

        cursor: pointer;

        color: inherit;
        text-decoration: none;

        height: 100%;
    }

    .text {
        display: flex;
        flex-direction: column;
        justify-content: center;

        min-width: 0;
        flex: 1 1 auto;
        overflow: hidden;
    }

    .number {
        display: flex;
        align-items: center;
        gap: var(--sm-gap);
    }

    .name {
        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .avatar {
        display: block;
        width: 20px;
        height: 20px;
        object-fit: contain;
        border-radius: 2px;
        flex-shrink: 0;
    }

    :global(.hearts) + td .inner {
        padding-left: var(--sm-gap);
    }

    .red {
        background: var(--red-team-bg-color);
    }

    .blue {
        background: var(--blue-team-bg-color);
    }

    td:hover {
        z-index: 1;
    }

    .red:hover {
        outline: 2px solid var(--red-team-color);
    }

    .blue:hover {
        outline: 2px solid var(--blue-team-color);
    }

    .solo:hover {
        outline: 2px solid var(--neutral-team-color);
    }

    .focused.red {
        background: var(--red-team-color);
        color: var(--team-text-color);
    }

    .focused.blue {
        background: var(--blue-team-color);
        color: var(--team-text-color);
    }

    .focused.solo {
        background: var(--neutral-team-color);
        color: var(--team-text-color);
    }

    .winner {
        font-weight: 600;
    }

    .not-on-field {
        color: var(--grayed-out-text-color);
    }

    .dq {
        text-decoration: line-through;
    }

    @container (max-width: 84px) {
        .avatar {
            display: none;
        }
    }

    /* Not enough space once the name is hidden, and it'd bloat row height. */
    @media (max-width: 1000px) {
        .name {
            display: none;
        }

        .avatar {
            display: none;
        }

        .inner {
            align-items: center;
            justify-content: center;
        }

        .text {
            flex: 0 1 auto;
        }
    }
</style>
