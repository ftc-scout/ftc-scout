<script lang="ts">
    import { run, createBubbler } from 'svelte/legacy';

    const bubble = createBubbler();
    import { dateFromStr, dateToStr } from "../../../util/date";


    const i = (x: Date | null) => (dateStr = x ? dateToStr(x) : null);
    const o = (x: string | null) => (date = x ? dateFromStr(x) : null);

    let dateStr: string | null = $state();


    interface Props {
        date: Date | null;
        id?: string | null;
        name?: string | null;
        min: Date;
        max: Date;
    }

    let {
        date = $bindable(),
        id = null,
        name = null,
        min,
        max
    }: Props = $props();

    run(() => {
        i(date);
    });
    run(() => {
        o(dateStr);
    });
    let minStr = $derived(dateToStr(min));
    let maxStr = $derived(dateToStr(max));
</script>

<input type="date" {id} {name} min={minStr} max={maxStr} bind:value={dateStr} onchange={bubble('change')} />

<style>
    input {
        flex-grow: 1;
    }
</style>
