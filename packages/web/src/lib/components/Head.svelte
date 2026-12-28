<script lang="ts">
    import { page } from "$app/stores";
    import { IS_DEV } from "$lib/constants";

    interface Props {
        title: string;
        description?: string;
        image?: string;
        url?: string | null;
        canonical?: string | null; // import { env } from "$env/dynamic/public";
        children?: import('svelte').Snippet;
    }

    let {
        title,
        description = "FTCScout is a new way to track and scout FIRST Tech Challenge, providing advanced statistics and data on all aspects of FTC.",
        image = "/head/banner.png",
        url = null,
        canonical = null,
        children
    }: Props = $props();

    
    // const endpoint = `http${IS_DEV ? "" : "s"}://${env.PUBLIC_SERVER_ORIGIN}`;
</script>

<svelte:head>
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" />
    <link
        href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700;900&display=swap"
        rel="stylesheet"
    />

    <link rel="apple-touch-icon" sizes="180x180" href="/head/apple-touch-icon.png" />
    <link rel="icon" type="image/png" sizes="32x32" href="/head/favicon-32x32.png" />
    <link rel="icon" type="image/png" sizes="16x16" href="/head/favicon-16x16.png" />
    <link rel="manifest" href="/head/site.webmanifest" />
    <link rel="mask-icon" href="/head/safari-pinned-tab.svg" color="#2c666e" />
    <meta name="msapplication-TileColor" content="#2c666e" />
    <meta property="og:site_name" content="FTCScout" />

    <title>{IS_DEV ? "*" : ""}{title}</title>
    <meta name="description" content={description} />
    <meta property="og:title" content={title} />
    <meta property="og:image" content={image} />
    <meta property="og:description" content={description} />

    <meta name="twitter:card" content="summary_large_image" />
    <meta name="theme-color" content="#2c666e" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="620" />
    <meta property="og:image:type" content="image/png" />
    <meta property="og:type" content="website" />
    <meta property="og:url" content={url ?? $page.url.toString()} />

    {#if canonical}
        <link rel="canonical" href={"https://ftcscout.org" + canonical} />
    {/if}

    {@render children?.()}
</svelte:head>
