<script lang="ts">
    import { page } from "$app/stores";
    import { EMAIL } from "../constants";
    import Card from "./Card.svelte";
    import Head from "./Head.svelte";
    import WidthProvider from "./WidthProvider.svelte";

    export let status: number | null = null;
    export let message: string | null = null;

    $: computedStatus = status ?? $page.status;
    $: computedMessage = message ?? $page?.error?.message;
    $: retryAfter = $page?.error?.retryAfter;
</script>

<Head title="FTCScout" />

<WidthProvider width="800px">
    <Card vis={false}>
        <div class="inner">
            {#if computedStatus == 404 && computedMessage == "Not Found"}
                <a href="/teams/404"><h1>{computedStatus}</h1></a>
                <p class="top">Not Found: {$page.url.pathname}</p>
                <p class="bottom">
                    The page you are looking for doesn't exist. If we linked you here, reach out at
                    <a href="mailto:{EMAIL}">{EMAIL}</a>.
                </p>
            {:else if computedStatus == 429 || computedStatus == 503}
                <h1>{computedStatus}</h1>
                <p class="top">
                    {computedStatus == 429 ? "Too many requests" : "FTCScout is busy right now"}
                </p>
                <p class="bottom">
                    {computedStatus == 429
                        ? "You've loaded a lot of pages in a short time."
                        : "A lot of people are using FTCScout at the moment."}
                    Please try again {retryAfter ? `in ${retryAfter} seconds` : "in a moment"}.
                </p>
                <p class="bottom">
                    <a class="retry" href={$page.url.href} data-sveltekit-reload>Try again</a>
                </p>
            {:else if computedStatus == 404}
                <h1>{computedStatus}</h1>
                <p class="top">{computedMessage}</p>
            {:else}
                <h1>{computedStatus}</h1>
                <p class="top">{computedMessage}</p>
                <p class="bottom">
                    There appears to be an error. If the issue persists, reach out at
                    <a href="mailto:{EMAIL}">{EMAIL}</a>.
                </p>
            {/if}

            <p class="help"><slot /></p>
        </div>
    </Card>
</WidthProvider>

<style>
    a {
        text-decoration: none;
        color: inherit;
    }

    .retry {
        color: var(--theme-color);
        font-weight: 600;
    }

    h1 {
        font-weight: 600;
        font-size: calc(var(--xl-font-size) * 5);
    }

    p {
        text-align: center;
    }

    .top {
        font-size: calc(var(--xl-font-size));
        margin-bottom: var(--vl-gap);
        font-weight: 600;
    }

    .bottom {
        font-size: var(--lg-font-size);
        color: var(--secondary-text-color);
        margin-bottom: var(--vl-gap);
    }

    .help {
        font-size: var(--lg-font-size);
        color: var(--secondary-text-color);
    }

    .inner {
        display: flex;
        justify-content: center;
        align-items: center;
        flex-direction: column;
        margin-top: 10vh;
    }
</style>
