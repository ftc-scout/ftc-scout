<script lang="ts">
    import { page } from "$app/stores";
    import type { IconDefinition } from "@fortawesome/free-solid-svg-icons";
    import Fa from "svelte-fa";
    import { sidebarOpen } from "./Sidebar.svelte";

    export let icon: IconDefinition;
    export let name: string;
    export let link: string;
    export let strict = false;
    export let internal = true;
    export let newTab: boolean | null = null;
    export let badge: string | null = null;

    $: activePath = "/" + link.split("/")[1];
    $: active = strict
        ? $page.url.pathname == activePath && internal
        : $page.url.pathname.startsWith(activePath) && internal;
</script>

<a
    href={link}
    class:active
    target={newTab ? "_blank" : null}
    rel={newTab ? "noreferrer" : null}
    on:click={() => ($sidebarOpen = false)}
>
    <span class="icon">
        <Fa {icon} fw size="1.25x" />
        {#if badge}
            <span class="badge">{badge}</span>
        {/if}
    </span>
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

    .icon {
        position: relative;
        display: flex;
    }

    .badge {
        position: absolute;
        top: -12px;
        right: -7px;
        width: 20px;
        height: 20px;
        border-radius: 50%;
        background: var(--theme-color);
        color: var(--theme-text-color);
        font-size: 12px;
        font-weight: bold;
        line-height: 20px;
        text-align: center;
    }

    a.active .badge {
        background: var(--theme-text-color);
        color: var(--theme-color);
    }
</style>
