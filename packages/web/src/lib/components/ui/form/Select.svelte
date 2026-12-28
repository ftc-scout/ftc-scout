<script lang="ts">
    import { createBubbler } from 'svelte/legacy';

    const bubble = createBubbler();
    import { getContext } from "svelte";
    import { FORM_ID } from "./Form.svelte";


    interface Props {
        options: { value: string; name: string }[];
        value: string;
        name?: string | null;
        id?: string | null;
        style?: string;
        nonForm?: boolean;
        disabledValues?: string[];
    }

    let {
        options,
        value = $bindable(),
        name = null,
        id = null,
        style = "",
        nonForm = false,
        disabledValues = []
    }: Props = $props();

    let form = getContext(FORM_ID) as string | null;
</script>

<select bind:value {form} {name} {id} onchange={bubble('change')} {style} class={{ 'non-form': nonForm }}>
    {#each options as o}
        <option
            selected={value == o.value}
            value={o.value}
            disabled={disabledValues.some((v) => {
                return v == o.value;
            })}>{o.name}</option
        >
    {/each}
</select>

<style>
    select {
        width: 100%;
    }
</style>
