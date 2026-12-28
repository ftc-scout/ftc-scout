<script lang="ts">
    import { page } from "$app/stores";
    import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
    import Fa from "$lib/components/ui/Fa.svelte";
    import { sidebarOpen } from "./Sidebar.svelte";

    interface Props {
        icon: IconDefinition;
        name: string;
        link: string;
        strict?: boolean;
        internal?: boolean;
        newTab?: boolean | null;
    }

    let {
        icon,
        name,
        link,
        strict = false,
        internal = true,
        newTab = null
    }: Props = $props();

    let activePath = $derived("/" + link.split("/")[1]);
    let active = $derived(strict
        ? $page.url.pathname == activePath && internal
        : $page.url.pathname.startsWith(activePath) && internal);
</script>

<a
    href={link}
    class={{ active }}
    target={newTab ? "_blank" : null}
    rel={newTab ? "noreferrer" : null}
    onclick={() => ($sidebarOpen = false)}
>
    <Fa {icon} fw size="1.25x" />
    {name}
</a>

<style>
    a {
        margin-bottom: var(--lg-gap);
        padding: var(--lg-pad);
        font-size: 16px;

        border-radius: 8px;

        color: var(--sidebar-text-color);

        display: flex;
        flex-direction: row;
        align-items: center;
        gap: var(--lg-gap);
    }

    a:hover {
        background: var(--hover-color);
        text-decoration: none;
    }

    a.active {
        background: var(--theme-color);
        color: var(--theme-text-color);
        font-weight: bold;
    }
</style>
