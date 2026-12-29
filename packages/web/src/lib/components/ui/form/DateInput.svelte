<script lang="ts">
    import { dateFromStr, dateToStr } from "../../../util/date";
    import type { ChangeEventHandler } from "svelte/elements";

    interface Props {
        date: Date | null;
        id?: string | null;
        name?: string | null;
        label?: string | null;
        min: Date;
        max: Date;
        onchange?: ChangeEventHandler<HTMLInputElement> | undefined;
    }

    let {
        date = $bindable(),
        id = null,
        name = null,
        label = null,
        min,
        max,
        onchange,
    }: Props = $props();

    // The input's text follows the date, and what's typed sets the date.
    let dateStr = $derived(date ? dateToStr(date) : null);
    const setDate = (s: string | null) => (date = s ? dateFromStr(s) : null);
    let minStr = $derived(dateToStr(min));
    let maxStr = $derived(dateToStr(max));
</script>

<input
    type="date"
    {id}
    {name}
    aria-label={label}
    min={minStr}
    max={maxStr}
    bind:value={() => dateStr, setDate}
    {onchange}
/>

<style>
    input {
        flex-grow: 1;
    }
</style>
