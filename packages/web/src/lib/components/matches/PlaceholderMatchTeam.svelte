<script lang="ts">
    import { Alliance } from "@ftc-scout/common";
    import { cellHeaders } from "./headers";

    interface Props {
        alliance: "Red" | "Blue";
        span: number;
    }

    let { alliance, span }: Props = $props();

    const headers = cellHeaders();
</script>

<td
    class={{ red: alliance == Alliance.Red, blue: alliance == Alliance.Blue }}
    style:--span={span}
    headers={headers(alliance == Alliance.Red ? "red" : "blue")}
></td>

<style>
    td {
        display: block;
        grid-column: span var(--span);
    }
</style>
