<script lang="ts" module>
    export const TAB_CONTEXT = {};
</script>

<script lang="ts">
    import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
    import { setContext, untrack } from "svelte";
    import { toStore } from "svelte/store";
    import Card from "../Card.svelte";
    import Fa from "$lib/components/ui/Fa.svelte";

    interface Props {
        tabs: [icon: IconDefinition, name: string, id: string, shown: boolean][];
        selectedTab: string;
        children?: import("svelte").Snippet;
        empty?: import("svelte").Snippet;
    }

    let { tabs, selectedTab = $bindable(), children, empty }: Props = $props();

    let tabsWidth = $state(0);
    let cardWidth = $state(0);
    let shownTabs = $derived(tabs.filter((n) => n[3]));

    // A tab that isn't shown can't stay selected: the first shown tab is, instead.
    let validTab = $derived(
        !shownTabs.some((t) => t[2] == selectedTab) && shownTabs.length
            ? shownTabs[0][2]
            : selectedTab
    );
    function selectValidTab() {
        if (selectedTab != validTab) selectedTab = validTab;
    }
    untrack(selectValidTab); // also while rendering on the server
    $effect.pre(selectValidTab);

    setContext(
        TAB_CONTEXT,
        toStore(() => validTab)
    );
</script>

{#if shownTabs.length}
    <Card vis={false}>
        <div class="tabs" bind:offsetWidth={tabsWidth}>
            {#each shownTabs as [icon, name, id]}
                <a
                    class={["tab", { selected: id == validTab }]}
                    onclick={(e) => {
                        e.preventDefault();
                        selectedTab = id;
                    }}
                    href={id}
                >
                    <Fa {icon} />
                    <span class="maybe-hide"> {name} </span>
                </a>
            {/each}
        </div>

        <div
            class={[
                "card",
                { "flat-top": shownTabs[0][2] == selectedTab && cardWidth <= tabsWidth },
            ]}
            bind:offsetWidth={cardWidth}
        >
            {@render children?.()}
        </div>
    </Card>
{:else}
    {@render empty?.()}
{/if}

<style>
    .tabs {
        display: flex;
        gap: var(--md-gap);
        align-items: center;
        justify-content: left;

        /* Make sure tabs don't move when switching to tab with contents wider than requested size */
        max-width: var(--requested-width);
        margin: 0 auto;
        /* Avoid border weirdness if last tab is up against right side */
        padding-right: 8px;
    }

    .tab {
        font-size: var(--vl-font-size);
        font-weight: 600;
        color: inherit;

        padding: var(--md-pad);

        border-top-left-radius: 8px;
        border-top-right-radius: 8px;
        border: 1px solid transparent;
        border-bottom: none !important;

        transform: translate(0, 1px);

        cursor: pointer;

        overflow: hidden;
        text-overflow: ellipsis;
        white-space: nowrap;
    }

    .tab:hover {
        text-decoration: none;
        background: var(--tab-hover-color);
    }

    /* Far left tab shows "under" the card where the border radius is, so extend hover color down */
    .tabs:has(:global(.tab:first-child:hover:not(.selected))):after {
        position: absolute;
        content: "";
        background: var(--tab-hover-color);
        top: 100%;
        height: 20px;
        left: 0px;
        width: 20px;
    }

    .tab.selected {
        background: var(--fg-color);

        border: 1px solid var(--sep-color);
        z-index: 1; /* Stack selected tab above card, so top border of card in selected tab's area is hidden behind selected tab */
    }

    .tab :global(svg) {
        transform: scale(0.75);
    }

    .card {
        background-color: var(--fg-color);
        border: 1px solid var(--sep-color);
        border-radius: 8px;

        padding: var(--lg-pad);

        /* Stack card over non-selected tabs, so tab hover background is behind card */
        position: relative;
    }

    .flat-top {
        border-top-left-radius: 0;
    }

    @media (max-width: 825px) {
        .tab:not(.selected) .maybe-hide {
            display: none;
        }
    }
</style>
