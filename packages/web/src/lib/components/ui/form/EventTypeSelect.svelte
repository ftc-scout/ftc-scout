<script lang="ts">
    import { createBubbler } from 'svelte/legacy';

    const bubble = createBubbler();
    import type { EventTypeOption } from "@ftc-scout/common";
    import { getContext } from "svelte";
    import { FORM_ID } from "./Form.svelte";
    import { COMP_EVENT_TY_GROUPS, EVENT_TY_GROUPS, eventTyNames } from "../../../util/event-type";

    interface Props {
        eventType: EventTypeOption;
        name?: string | null;
        id?: string | null;
        competitionOnly?: boolean;
        style?: string;
    }

    let {
        eventType = $bindable(),
        name = null,
        id = null,
        competitionOnly = false,
        style = ""
    }: Props = $props();

    let form = getContext(FORM_ID) as string | null;

    let all = $derived(competitionOnly ? COMP_EVENT_TY_GROUPS : EVENT_TY_GROUPS);
</script>

<select bind:value={eventType} {form} {name} {id} onchange={bubble('change')} {style}>
    {#each all as group}
        <optgroup>
            {#each group as e}
                <option selected={eventType == e} value={e}
                    >{eventTyNames(e, competitionOnly)}</option
                >
            {/each}
        </optgroup>
    {/each}
</select>

<style>
    select {
        width: 100%;
    }
</style>
