<script lang="ts">
    import { run } from 'svelte/legacy';

    import { DESCRIPTORS_LIST, type Season } from "@ftc-scout/common";
    import Select from "./Select.svelte";

    interface Props {
        season: Season;
        nonForm?: boolean;
        id?: string | null;
        disabledValues?: Season[];
    }

    let {
        season = $bindable(),
        nonForm = false,
        id = null,
        disabledValues = []
    }: Props = $props();

    const i = (x: Season) => (seasonStr = "" + x);
    const o = (x: string) => (season = +x as Season);

    let seasonStr: string = $state();

    run(() => {
        i(season);
    });
    run(() => {
        o(seasonStr);
    });
</script>

<Select
    bind:value={seasonStr}
    name={"season"}
    disabledValues={disabledValues.map((d) => d + "")}
    options={DESCRIPTORS_LIST.slice()
        .reverse()
        .map((d) => ({
            value: d.season + "",
            name: d.seasonNameWithYear,
        }))}
    {nonForm}
    {id}
    on:change
/>
