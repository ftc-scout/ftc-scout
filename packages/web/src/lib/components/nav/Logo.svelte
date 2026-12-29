<script lang="ts">
    import { faBinoculars } from "@fortawesome/free-solid-svg-icons";
    import Fa from "$lib/components/ui/Fa.svelte";
</script>

<a href="/" aria-label="FTCScout home">
    <Fa icon={faBinoculars} fw style="font-size: 24px; transform: translateX(-0.15em)" />
    <span> FTC<em>Scout</em> </span>
</a>

<style>
    a {
        display: flex;
        align-items: center;
        gap: var(--sm-gap);
        padding: var(--md-pad);
        font-size: 22px;
        background-color: var(--theme-color);
        color: var(--theme-text-color);
        font-weight: bold;
        user-select: none;
    }

    a:hover {
        text-decoration: none;
    }
</style>
