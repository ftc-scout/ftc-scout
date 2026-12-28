<script lang="ts">
    import { highlight, type FuzzyResult } from "@ftc-scout/common";
    import type {
        EventsSearchEventFragment,
        TeamsSearchTeamFragment,
    } from "../../../graphql/generated/graphql-operations";
    import { faCalendarAlt, faHashtag } from "@fortawesome/free-solid-svg-icons";
    import Fa from "$lib/components/ui/Fa.svelte";
    import { prettyPrintDateRangeString } from "../../../printers/dateRange";
    import { watchForFocus } from "../../../util/directives";
    import type { Writable } from "svelte/store";
    import type { KeyboardEventHandler, MouseEventHandler } from "svelte/elements";

    interface Props {
        res: FuzzyResult<EventsSearchEventFragment | TeamsSearchTeamFragment>;
        searchText: string;
        focusNum: Writable<number>;
        index: number;
        onkeydown?: KeyboardEventHandler<HTMLAnchorElement> | undefined;
        onclick?: MouseEventHandler<HTMLAnchorElement> | undefined;
    }

    let { res, searchText, focusNum, index, onkeydown, onclick }: Props = $props();

    let doc = $derived(res.document);
    let href = $derived(
        doc.__typename == "Event"
            ? `/events/${doc.season}/${doc.code}/matches`
            : `/teams/${doc.number}`
    );
    let title = $derived(doc.__typename == "Event" ? doc.name : `${doc.number} - ${doc.name}`);
    let icon = $derived(doc.__typename == "Event" ? faCalendarAlt : faHashtag);
</script>

<a {href} {title} {@attach watchForFocus({ store: focusNum, myNum: index })} {onkeydown} {onclick}>
    <span class="icon">
        {#if doc.__typename == "Team" && doc.avatar}
            <img src={doc.avatar} alt="" class="avatar" />
        {:else}
            <Fa {icon} />
        {/if}
    </span>

    <span class="info">
        {#if doc.__typename == "Event"}
            <span class="name">{@html highlight(doc.name, res.highlights)}</span>
            <i class="extra">{prettyPrintDateRangeString(doc.start, doc.end, true)}</i>
        {:else}
            {const name = $derived(highlight(doc.name, res.highlights))}
            {const topLoc = $derived(
                doc.location.country == "USA" ? doc.location.state : doc.location.country
            )}

            <span class="name">
                {#if (doc.number + "").startsWith(searchText)}
                    <b>{searchText}</b>{(doc.number + "").slice(searchText.length)}
                {:else}
                    {doc.number}
                {/if}
                - <em>{@html name}</em>
            </span>
            <i class="extra">{doc.location.city}, {topLoc}</i>
        {/if}
    </span>
</a>

<style>
    a {
        color: inherit;

        display: grid;
        grid-template-columns: auto 1fr;
        gap: var(--lg-gap);

        padding: var(--md-pad);
        border-radius: 4px;
    }

    a:focus {
        outline: 2px solid var(--text-color);
    }

    a:hover {
        text-decoration: none;
        background: var(--hover-color);
    }

    .info {
        max-width: 100%;
        display: grid;
        grid-template-columns: 1fr auto;
        gap: var(--md-gap);
    }

    .name {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }

    .extra {
        color: var(--secondary-text-color);
    }

    .icon {
        display: flex;
        align-items: center;
        justify-content: center;
        width: 20px;
    }

    .avatar {
        width: 20px;
        height: 20px;
        object-fit: contain;
        border-radius: 2px;
    }
</style>
