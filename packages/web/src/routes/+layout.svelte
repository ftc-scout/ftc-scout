<script lang="ts">
    import Navbar from "$lib/components/nav/Navbar.svelte";
    import { browser } from "$app/environment";
    import Sidebar from "$lib/components/nav/Sidebar.svelte";
    import OfflineNotice from "$lib/components/nav/OfflineNotice.svelte";
    import PullToRefresh from "$lib/components/nav/PullToRefresh.svelte";
    import { afterNavigate, beforeNavigate } from "$app/navigation";
    import { historyTraversal } from "$lib/graphql/getData";
    import { sendAnalyticsRequest } from "./analytics";
    import "../../static/css/global.css";
    import "../../static/css/form-reset.css";
    interface Props {
        children?: import("svelte").Snippet;
    }

    let { children }: Props = $props();

    if (browser) {
        // Svelte uses window.scrollTo to emulate the scroll resetting when navigation. However we
        // have overflow hidden on the body (so the scrollbar is under the navbar). Therefore
        // instead of scrolling the window we scroll the content div.
        // This is pretty hacky but seems to work.
        window.scrollTo = (x: any, y?: any) => {
            document.getElementById("content")?.scrollTo(x, y);
        };
        // Similarly sveltekit uses these props to figure out the current scroll of the document.
        Object.defineProperties(window, {
            pageXOffset: { get: () => document.getElementById("content")?.scrollLeft },
            pageYOffset: { get: () => document.getElementById("content")?.scrollTop },
        });
    }

    afterNavigate(sendAnalyticsRequest);

    beforeNavigate((nav) => historyTraversal(nav.type == "popstate"));
    afterNavigate(() => historyTraversal(false));
</script>

<svelte:head>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" />
    <link
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap"
        rel="stylesheet"
    />
</svelte:head>

<Navbar />
<Sidebar />

<!-- Autofocus allows the document to be scrolled immediately without having to click. -->
<!-- svelte-ignore a11y_autofocus -->
<div id="content" tabindex="-1" autofocus>
    {@render children?.()}
</div>

<OfflineNotice />
<PullToRefresh />

<style>
    #content {
        position: relative;

        margin-top: var(--navbar-size);
        margin-left: var(--sidebar-size);
        padding: var(--md-pad);
        padding-left: calc(var(--md-pad) + var(--safe-left));
        padding-right: calc(var(--md-pad) + var(--safe-right));
        padding-bottom: calc(80px + var(--safe-bottom));

        overflow: auto;
        overscroll-behavior-y: contain;
        max-height: calc(100vh - var(--navbar-size));
        scrollbar-gutter: stable both-edges;

        scroll-padding-top: var(--lg-gap);
    }

    @media (max-width: 1500px) {
        #content {
            margin-left: 0;
        }
    }

    @media (max-width: 550px) {
        #content {
            padding-left: var(--safe-left);
            padding-right: var(--safe-right);
            scrollbar-gutter: initial;
        }
    }

    #content:focus,
    #content:focus-visible {
        outline: none;
    }

    :global(body) {
        top: 0;
        left: 0;
        right: 0;
        bottom: 0;
        position: fixed;
        overflow: hidden;

        background: var(--bg-color);
    }
</style>
