<script lang="ts">
    import { run } from 'svelte/legacy';

    import Modal from "../../Modal.svelte";
    import { emptyFiler, trimFilterGroup, type FilterGroup, type StatSet } from "@ftc-scout/common";
    import ShowFilterGroup from "./ShowFilterGroup.svelte";
    import { createEventDispatcher } from "svelte";

    type T = $$Generic;

    interface Props {
        stats: StatSet<T>;
        shown?: boolean;
        root: FilterGroup | null;
    }

    let { stats, shown = $bindable(false), root }: Props = $props();

    let editable = $derived(root ?? emptyFiler());
    run(() => {
        if (shown) editable = root ?? emptyFiler();
    });

    let dispatch = createEventDispatcher();
    function close() {
        shown = false;
        dispatch("new-filter", trimFilterGroup(editable));
    }
</script>

<Modal bind:shown titleText="Edit Filters" closeText="Save" {close}>
    <div>
        <ShowFilterGroup {stats} bind:group={editable} />
    </div>
</Modal>

<style>
    div {
        min-width: 50ch;
    }

    @media (max-width: 800px) {
        div {
            min-width: 40ch;
        }
    }
</style>
