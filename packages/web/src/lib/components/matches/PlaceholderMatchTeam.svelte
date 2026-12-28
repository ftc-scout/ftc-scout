<script lang="ts">
    import { Alliance } from "@ftc-scout/common";

    interface Props {
        alliance: "Red" | "Blue";
        span: number;
    }

    let { alliance, span }: Props = $props();
</script>

<td
    class={{ red: alliance == Alliance.Red, blue: alliance == Alliance.Blue }}
    style:--span={span}
></td>

<style>
    td {
        display: block;
        grid-column: span var(--span);
    }
</style>
