<script lang="ts" module>
    export function cycleSortDir(dir: SortDir | null): SortDir | null {
        switch (dir) {
            case null:
                return SortDir.Desc;
            case "Desc":
                return SortDir.Asc;
            case "Asc":
                return null;
        }
    }

    export function cycleSortDirNoNull(dir: SortDir | null): SortDir {
        switch (dir) {
            case null:
                return SortDir.Desc;
            case "Desc":
                return SortDir.Asc;
            case "Asc":
                return SortDir.Desc;
        }
    }
</script>

<script lang="ts">
    import { createBubbler } from 'svelte/legacy';

    const bubble = createBubbler();
    import { faSort, faSortAsc, faSortDesc } from "@fortawesome/free-solid-svg-icons";
    import { SortDir } from "@ftc-scout/common";
    import Fa from "$lib/components/ui/Fa.svelte";

    interface Props {
        sort?: SortDir | null;
        name: string;
    }

    let { sort = null, name }: Props = $props();

    let icon = $derived(sort == null ? faSort : sort == SortDir.Desc ? faSortDesc : faSortAsc);
</script>

<button onclick={bubble('click')} aria-label="Sort by {name}">
    <Fa {icon} />
</button>

<style>
    button {
        border: none;
        background: none;
        color: inherit;

        cursor: pointer;

        font-size: inherit;
    }
</style>
