<script lang="ts" module>
    import { writable, type Writable } from "svelte/store";

    type OpenMap = Writable<Record<string, boolean>>;
    let allOpenSections: Record<string, OpenMap> = {};

    function getOpenSections(id: string): OpenMap {
        if (!(id in allOpenSections)) {
            allOpenSections[id] = writable({});
        }

        return allOpenSections[id];
    }
</script>

<script generics="T" lang="ts">
    import ChooseStatsRow from "./ChooseStatsRow.svelte";
    import { slide } from "svelte/transition";
    import type { Tree } from "@ftc-scout/common";
    import type { StatSectionRow, StatSet, StatSetSection } from "@ftc-scout/common";
    import ExpandButton from "../../ExpandButton.svelte";
    import CheckCell from "./CheckCell.svelte";

    interface Props {
        selectedStats: string[];
        stats: StatSet<T>;
        section: StatSetSection;
        row: Tree<StatSectionRow>;
        shown?: boolean;
        depth?: number;
        onchoosestat?: ((id: string) => void) | undefined;
    }

    let {
        selectedStats,
        stats,
        section,
        row,
        shown = true,
        depth = 0,
        onchoosestat,
    }: Props = $props();

    let openSections = $derived(getOpenSections(stats.id));
    let id = $derived(section.getRowId(row.val.id));
</script>

{#if shown}
    <tr
        transition:slide={{ duration: 250 }}
        class={{
            header: depth == 0 && section.columns.length != 1,
            "single-col": section.columns.length == 1,
        }}
    >
        <td
            onclick={() => ($openSections[id] = !$openSections[id])}
            class={["name", { "has-children": row.children.length }]}
            style:--depth={depth}
        >
            {#if row.children.length}
                <ExpandButton
                    open={$openSections[id]}
                    style="position: absolute; top:0; bottom: 0; left: calc({depth * 2 +
                        1} * var(--md-gap))"
                />
            {/if}

            {row.val.name}
        </td>
        {#each section.columns as column}
            <CheckCell
                {selectedStats}
                id={section.getId(row.val.id, column.id)}
                {column}
                {onchoosestat}
            />
        {/each}
    </tr>
{/if}

{#each row.children as child}
    <ChooseStatsRow
        {selectedStats}
        {stats}
        {section}
        row={child}
        shown={shown && !!$openSections[id]}
        depth={depth + 1}
        {onchoosestat}
    />
{/each}

<style>
    tr {
        display: grid;
        grid-template-columns:
            minmax(var(--name-min-len), 1fr)
            repeat(var(--col-count), minmax(var(--col-width), var(--data-max)));
    }

    td {
        display: block;
        white-space: nowrap;
    }

    .name {
        position: relative;

        padding: var(--md-pad);
        padding-left: calc((var(--depth) * 2 + 3) * var(--md-gap));
    }

    :global(.no-children) .name {
        padding-left: var(--md-pad);
    }

    .single-col .name,
    .header .name {
        font-weight: bold;
    }

    .has-children {
        cursor: pointer;
    }

    tr.single-col:nth-child(odd) {
        background-color: var(--zebra-stripe-color);
    }

    .header {
        background-color: var(--zebra-stripe-color);
    }
</style>
