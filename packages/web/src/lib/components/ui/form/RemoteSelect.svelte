<script lang="ts">
    import { RemoteOption } from "@ftc-scout/common";
    import Select from "./Select.svelte";
    import type { ChangeEventHandler } from "svelte/elements";

    interface Props {
        remote: RemoteOption;
        nonForm?: boolean;
        id?: string | null;
        onchange?: ChangeEventHandler<HTMLSelectElement> | undefined;
    }

    let { remote = $bindable(), nonForm = false, id = null, onchange }: Props = $props();
</script>

<Select
    bind:value={remote}
    name={"remote"}
    options={[
        { value: RemoteOption.All, name: "All" },
        { value: RemoteOption.Trad, name: "Traditional Only" },
        { value: RemoteOption.Remote, name: "Remote Only" },
    ]}
    {nonForm}
    {id}
    {onchange}
/>
