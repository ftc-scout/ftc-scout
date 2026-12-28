<script lang="ts">
    import { DESCRIPTORS, type Season } from "@ftc-scout/common";
    import DateInput from "./DateInput.svelte";


    interface Props {
        id?: string | null;
        start: Date | null;
        end: Date | null;
        season: Season;
    }

    let {
        id = null,
        start = $bindable(),
        end = $bindable(),
        season
    }: Props = $props();

    let min = $derived(DESCRIPTORS[season].firstDate);
    let max = $derived(DESCRIPTORS[season].lastDate);
</script>

<div>
    <DateInput
        bind:date={start}
        {min}
        {max}
        id={id ? `start-${id}` : null}
        name="start"
        on:change
    />
    to
    <DateInput bind:date={end} {min} {max} id={id ? `end-${id}` : null} name="end" on:change />
</div>

<style>
    div {
        display: flex;
        align-items: center;
        justify-content: center;
        gap: var(--md-gap);

        width: 100%;
    }
</style>
