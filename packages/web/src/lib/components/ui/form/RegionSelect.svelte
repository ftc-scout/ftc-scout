<script lang="ts">
    import type { ChangeEventHandler } from "svelte/elements";
    import type { RegionOption } from "@ftc-scout/common";
    import { getContext } from "svelte";
    import { FORM_ID } from "./Form.svelte";
    import { REGION_GROUPS, regionName } from "../../../util/regions";

    interface Props {
        region: RegionOption;
        name?: string | null;
        id?: string | null;
        style?: string;
        onchange?: ChangeEventHandler<HTMLSelectElement> | undefined;
    }

    let { region = $bindable(), name = null, id = null, style = "", onchange }: Props = $props();

    let form = getContext(FORM_ID) as string | null;
</script>

<select bind:value={region} {form} {name} {id} {onchange} {style}>
    {#each REGION_GROUPS as group}
        <optgroup>
            {#each group as r}
                <option selected={region == r} value={r}>{regionName(r)}</option>
            {/each}
        </optgroup>
    {/each}
</select>

<style>
    select {
        width: 100%;
    }
</style>
