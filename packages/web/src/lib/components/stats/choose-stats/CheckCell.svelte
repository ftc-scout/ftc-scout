<script lang="ts">
    import { createEventDispatcher } from "svelte";
    import Checkbox from "../../ui/Checkbox.svelte";
    import type { StatSectionColumn } from "@ftc-scout/common";

    type T = $$Generic;

    interface Props {
        column: StatSectionColumn;
        selectedStats: string[];
        id: string;
    }

    let { column, selectedStats, id }: Props = $props();

    let dispatch = createEventDispatcher();

    function onClick(e: MouseEvent) {
        e.stopPropagation();
        // e.preventDefault();
        dispatch("choose-stat", id);
    }
</script>

<td class={column.color}>
    <div>
        <Checkbox on:click={onClick} checked={selectedStats.some((s) => s == id)} />
    </div>
</td>

<style>
    td {
        padding: var(--md-pad);
        min-width: 75px;
    }

    @media (max-width: 700px) {
        td {
            min-width: 50px;
        }
    }

    div {
        display: flex;
        align-items: center;
        justify-content: center;
        text-align: center;
    }

    .red {
        background: var(--red-stat-bg-color);
    }
    .blue {
        background: var(--blue-stat-bg-color);
    }
    .light-blue {
        background: var(--light-blue-stat-bg-color);
    }
    .purple {
        background: var(--purple-stat-bg-color);
    }
    .green {
        background: var(--green-stat-bg-color);
    }
</style>
