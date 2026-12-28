<script generics="T" lang="ts">
    import Modal from "../../Modal.svelte";
    import { emptyFiler, trimFilterGroup, type FilterGroup, type StatSet } from "@ftc-scout/common";
    import ShowFilterGroup from "./ShowFilterGroup.svelte";

    interface Props {
        stats: StatSet<T>;
        shown?: boolean;
        root: FilterGroup | null;
        onnewfilter?: ((filter: FilterGroup | null) => void) | undefined;
    }

    let { stats, shown = $bindable(false), root, onnewfilter }: Props = $props();

    // Deep state, so the groups and conditions below can change it in place. Opening the dialog
    // starts again from the filter in use (which the edits don't touch).
    let editable: FilterGroup = $state(emptyFiler());
    $effect.pre(() => {
        if (shown) editable = root ?? emptyFiler();
    });

    function close() {
        shown = false;
        onnewfilter?.(trimFilterGroup($state.snapshot(editable)));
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
