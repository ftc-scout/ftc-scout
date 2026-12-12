<script lang="ts">
    import Card from "$lib/components/Card.svelte";
    import Head from "$lib/components/Head.svelte";
    import WidthProvider from "$lib/components/WidthProvider.svelte";
</script>

<Head
    title="API | FTCScout"
    description="The developer APIs for FTCScout providing access to all our statistics and data."
/>

<WidthProvider width="100ch">
    <Card>
        <h1 class="head">FTC<em>Scout</em> API Terms</h1>

        <div class="rest">
            <p>
                FTC<em>Scout</em> sources its data from the FTC Event Web API, which has the condition
                that there can be no financial gain from its use. By extension, we require that users
                of our API abide by the same rule.
            </p>
            <br />
            <p>
                Our APIs do not require any authentication, and are free. In order to keep them
                available for anyone to use, please respect a reasonable rate limit of no more than
                ~1-2 req/sec. Our CDN enforces a 2.5 req/sec limit. Excessively complex and
                recursive GraphQL queries can also put significant strain on the server. Please be
                considerate of our limited resources.
            </p>
            <br />
            <p>
                We request that you provide a descriptive User-Agent string when creating
                applications that use our API. This will help us get in contact with you, should we
                need to. This could mean including your application URL, email, or similar.
            </p>
        </div>
    </Card>
</WidthProvider>

<style>
    .head {
        background: var(--hover-color);
        border-radius: 8px;
        padding: var(--md-pad);
        margin-bottom: var(--sm-gap);
    }

    .rest {
        padding: var(--sm-pad);
    }

    h1 {
        font-size: var(--vl-font-size);
    }

    p {
        line-height: 1.75;
    }
</style>
