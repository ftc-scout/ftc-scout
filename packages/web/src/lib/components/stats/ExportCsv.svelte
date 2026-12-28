<script lang="ts">
    import type { NonRankStatColumn, StatData } from "@ftc-scout/common";
    import { exportCSV } from "./csv";
    import { faFileDownload } from "@fortawesome/free-solid-svg-icons";
    import Button from "../ui/Button.svelte";

    type T = $$Generic;

    interface Props {
        data: StatData<T>[];
        shownStats: NonRankStatColumn<T>[];
        csv: { filename: string; title: string };
    }

    let { data, shownStats, csv }: Props = $props();
</script>

<Button
    icon={faFileDownload}
    disabled={shownStats.length == 0
        ? "Select statistics to export csv."
        : data.length == 0
          ? "Select data to export csv."
          : null}
    on:click={() => exportCSV(data, shownStats, csv.filename, csv.title)}
>
    Export CSV
</Button>
