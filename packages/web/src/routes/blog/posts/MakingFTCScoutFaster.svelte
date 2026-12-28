<script lang="ts">
    import BlogTemplate from "../BlogTemplate.svelte";
</script>

<BlogTemplate slug="making-ftcscout-faster">
    {#snippet title()}
        Making FTC<em>Scout</em> Faster
    {/snippet}
    {#snippet author()}
        Aaron Wu
    {/snippet}
    {#snippet date()}
        December 13, 2026
    {/snippet}

    <p>
        Welcome back (finally after 3 years) to a new FTC<em>Scout</em> Scouting Report. It has sure been
        a while since the last one. I'm Aaron (a.k.a. awdev), and I'm a fairly new contributor to FTCScout.
        If you were on the site during a competition weekend, you probably noticed it was really slow,
        or just straight up dead. These unfortunately were optimization issues from us, and we've been
        working on them.
    </p>

    <p>Here's what we did within the past 2 weeks:</p>

    <ul>
        <li>
            <b>Team pages:</b> Every time you opened a team page, the site was digging through every single
            match to find that team's matches. Now with some database "magic" we can find them right away
            and send them to you with speed! (The "magic" is just a Postgres index on team_number in the
            match, award, and stats tables, so Postgres stops scanning the whole table on every request.)
        </li>
        <li>
            <b>Quick Stats:</b> These used to get recalculated for every team, every time anyone opened
            a team page. Now the rankings live in a Postgres materialized view that gets refreshed (concurrently,
            so pages don't have to wait for it) only when new matches come in.
        </li>
        <li>
            <b>Caching caching caching:</b> Some things were already cached, but now team pages, event
            pages, search, and records all get saved for a little while instead of being rebuilt for every
            person, and new matches still show up right away. On the server side, the API keeps GraphQL
            responses in an in-memory LRU cache. Each response is tagged with the teams and events it
            contains, and when the sync saves new matches or awards, it clears those entries.
        </li>
        <li>
            <b>Properly using the whole server:</b> Postgres was already using every core, but our
            Node.js backend ran on just one. Using Node.js clustering, the backend can now use the
            full power of the CPU given to us by Contabo. It runs one worker per core, only one of
            them talks to the FIRST API, and live match updates get passed between workers.
            <figure>
                <img
                    src="/img/neofetch.png"
                    alt="neofetch output from the FTCScout server showing Ubuntu 24.04, a 6 core AMD EPYC CPU, and about 12 GB of memory."
                />
                <figcaption>Screenshot courtesy of Liv (Contabo Cloud VPS 20)</figcaption>
            </figure>
        </li>
        <li>
            <b>Cloudflare:</b> The site was already caching the frontend and our API queries on
            Cloudflare (using
            <a
                class="norm-link"
                href="https://www.apollographql.com/docs/apollo-server/performance/apq"
            >
                APQ
            </a>, which turns GraphQL queries into short GET requests that Cloudflare can cache),
            and we added some more caching rules on top, so even more requests get answered by a
            Cloudflare server close to you (through Cloudflare's Anycast Network) instead of making
            the trip to ours on the West Coast. This took a big chunk of load off the server. The
            API was already sending cache-control headers for the heavy queries, and now team pages,
            event pages, and the REST API send them too, so Cloudflare knows how long it can hold
            each response. We also turned off gzip on our end since Cloudflare already compresses
            everything, and compressing responses cost us a lot of performance.
        </li>
        <li>
            <b>Nuking runaway queries:</b> When we initially looked into the server, certain database
            queries were running for hours and hogging every core. Postgres now (hopefully) cancels anything
            that takes longer than 30 seconds.
        </li>
        <li>
            <b>API rate limits:</b> Our API is free and doesn't need an account, but every request
            still costs our server some work, and a few heavy users can slow the site down for
            everyone else. So effective immediately, Cloudflare will limit each IP to 2.5 requests
            per second. If you're building something on top of FTC<em>Scout</em>, please stay around
            1 to 2 requests per second and check out our
            <a class="norm-link" href="/api/terms">API terms</a>.
        </li>
        <li>
            <b>Fixing the path to our server:</b> Even after all of this, production was still
            choking at around 57 requests per second reaching our server, while our test copy of the
            site, running the same code, handled way more. Two settings were throttling it:
            <ul>
                <li>
                    nginx's default request buffer was too small, so it was writing request bodies
                    to disk. Setting client_body_buffer_size 1m and proxy_buffering off cut load
                    times at 50 requests per second from about 5.2 seconds to 1.1.
                </li>
                <li>
                    Cloudflare's <a
                        class="norm-link"
                        href="https://developers.cloudflare.com/speed/optimization/protocol/http2-to-origin/"
                    >
                        "HTTP/2 to Origin"
                    </a> setting was on. Turning it off roughly doubled what our server could take (about
                    112 requests per second hitting our server directly). With Cloudflare's cache in front,
                    the site stayed up all the way to 2000 requests per second in our tests.
                </li>
            </ul>
        </li>
    </ul>

    <p>To see if it actually helped, we threw a big wave of fake traffic at the live site:</p>

    <ul>
        <li>
            We had 2,000 fake users click around the site for 3 minutes and (thankfully) nothing
            broke.
        </li>
        <li>
            We even tried 3,000 fake users at once, and the server was only about a quarter busy.
            Across all our waves of fake users on the live site, only 3 out of about 26,000 requests
            timed out.
        </li>
    </ul>

    <p>Here are the numbers side by side:</p>

    <table>
        <thead>
            <tr>
                <th>Test</th>
                <th>Before</th>
                <th>After</th>
            </tr>
        </thead>
        <tbody>
            <tr>
                <td>Waiting for the server to respond (busy times)</td>
                <td>3-19 seconds</td>
                <td>under 0.1 seconds</td>
            </tr>
            <tr>
                <td>Loading the search bar</td>
                <td>about 1.5 seconds</td>
                <td>under 0.1 seconds</td>
            </tr>
            <tr>
                <td>Loading a page with 80 people using the website at once</td>
                <td>3-6 seconds (with some crashes)</td>
                <td>about 0.1 seconds</td>
            </tr>
            <tr>
                <td>Requests per second it can handle (test copy)</td>
                <td>about 97</td>
                <td>over 2000</td>
            </tr>
            <tr>
                <td>2,000 people browsing at once</td>
                <td>site crash </td>
                <td>no errors</td>
            </tr>
        </tbody>
    </table>

    <p>
        Big thanks to Liv and Mathijs for helping out and reviewing all of this. If anything still
        feels slow, let us know on Discord! See you soon!
    </p>
</BlogTemplate>

<style>
    figure {
        display: flex;
        flex-direction: column;
        align-items: center;
        margin: var(--md-gap) 0;
    }

    img {
        width: 100%;
        max-width: 480px;
        border-radius: 8px;
    }

    figcaption {
        color: var(--secondary-text-color);
        font-style: italic;
    }

    ul {
        line-height: 1.75;
        margin-left: var(--vl-gap);
    }

    table {
        border-collapse: collapse;
        margin: var(--md-gap) 0;
    }

    th,
    td {
        border: 1px solid var(--sep-color);
        padding: var(--sm-gap) var(--md-gap);
        text-align: left;
    }
</style>
