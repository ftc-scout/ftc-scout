<script lang="ts">
    import { DESCRIPTORS_LIST, type Season } from "@ftc-scout/common";
    import Select from "./Select.svelte";
    import type { ChangeEventHandler } from "svelte/elements";

    interface Props {
        season: Season;
        nonForm?: boolean;
        id?: string | null;
        label?: string | null;
        disabledValues?: Season[];
        onchange?: ChangeEventHandler<HTMLSelectElement> | undefined;
    }

    let {
        season = $bindable(),
        nonForm = false,
        id = null,
        label = null,
        disabledValues = [],
        onchange,
    }: Props = $props();
</script>

<Select
    bind:value={() => "" + season, (s) => (season = +s as Season)}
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
    {label}
    {onchange}
/>
