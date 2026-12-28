<script lang="ts">
    import { onMount } from "svelte";
    import { env } from "$env/dynamic/public";
    import {
        faClock,
        faDatabase,
        faDownload,
        faFileDownload,
        faLink,
    } from "@fortawesome/free-solid-svg-icons";
    import { IS_DEV } from "$lib/constants";
    import Fa from "$lib/components/ui/Fa.svelte";
    import InfoIconRow from "$lib/components/InfoIconRow.svelte";

    type Backup = { name: string; size: number; lastModified: string; url: string };

    const SHOWN = 10;
    const origin = `http${IS_DEV ? "" : "s"}://${env.PUBLIC_SERVER_ORIGIN}`;
    const shownOrigin = origin.replace(/^https?:\/\//, "");

    const DATE_FORMAT = Intl.DateTimeFormat(undefined, {
        day: "numeric",
        month: "long",
        year: "numeric",
    });
    const TIME_FORMAT = Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });

    let backups: Backup[] = $state([]);
    let latest = $derived(backups[0]);

    onMount(async () => {
        try {
            let res = await fetch(`${origin}/backups`);
            if (res.ok) backups = ((await res.json()) as Backup[]).slice(0, SHOWN);
        } catch {
            // No section without backups.
        }
    });

    function formatSize(bytes: number): string {
        let units = ["B", "KB", "MB", "GB"];
        let i = 0;
        while (bytes >= 1000 && i < units.length - 1) {
            bytes /= 1000;
            i++;
        }
        return `${bytes.toFixed(i == 0 ? 0 : 1)} ${units[i]}`;
    }
</script>

{#if latest}
    <h2>Database Dumps</h2>
    <p>
        Need all of the data at once? Download a copy of the FTC<em>Scout</em> database and load it into
        your own PostgreSQL server.
    </p>

    <div class="info">
        <InfoIconRow icon={faClock}>A new dump is made a few times a day.</InfoIconRow>
        <InfoIconRow icon={faDatabase}>
            PostgreSQL custom format, load it with
            <code>pg_restore --no-owner --no-acl -d &lt;database&gt; &lt;file&gt;</code>
        </InfoIconRow>
        <InfoIconRow icon={faLink}>
            <a href="{origin}/backups/latest">{shownOrigin}/backups/latest</a> always gives the
            newest dump, and <a href="{origin}/backups">{shownOrigin}/backups</a> lists them all.
        </InfoIconRow>
    </div>

    <a class="download-latest" href={latest.url}>
        <Fa icon={faFileDownload} />
        Download Latest
        <span class="size">{formatSize(latest.size)}</span>
    </a>

    <table>
        <thead>
            <tr>
                <th class="made">Made</th>
                <th>Size</th>
                <th></th>
            </tr>
        </thead>
        <tbody>
            {#each backups as backup (backup.name)}
                <tr>
                    <td class="made">
                        <span class="date">
                            {DATE_FORMAT.format(new Date(backup.lastModified))}
                        </span>
                        <em>{TIME_FORMAT.format(new Date(backup.lastModified))} · {backup.name}</em>
                    </td>
                    <td class="size">{formatSize(backup.size)}</td>
                    <td class="download">
                        <a href={backup.url} title="Download {backup.name}">
                            <Fa icon={faDownload} />
                            <span>Download</span>
                        </a>
                    </td>
                </tr>
            {/each}
        </tbody>
    </table>
{/if}

<style>
    h2 {
        font-size: var(--lg-font-size);
        margin: var(--lg-gap) 0 var(--sm-gap) 0;
    }

    p {
        line-height: 1.75;
    }

    .info {
        margin: var(--md-gap) 0 var(--lg-gap) 0;
        line-height: 1.5;
    }

    .info :global(span) {
        min-width: 0;
    }

    code {
        background: var(--hover-color);
        border-radius: 4px;
        padding: 1px 6px;
        white-space: nowrap;
    }

    .download-latest {
        display: inline-flex;
        align-items: center;
        gap: var(--sm-gap);

        background: var(--theme-color);
        color: var(--theme-text-color);
        font-weight: bold;

        padding: calc(var(--md-pad) * 0.9) calc(var(--md-pad) * 2);
        border-radius: var(--pill-border-radius);
        margin-bottom: var(--lg-gap);
    }

    .download-latest:hover {
        text-decoration: none;
        filter: brightness(1.1);
    }

    .download-latest .size {
        font-weight: normal;
        opacity: 0.8;
    }

    table {
        width: 100%;
        border-spacing: 0;
        border: 1px solid var(--sep-color);
        border-radius: 8px;
        overflow: hidden;
        margin-bottom: var(--lg-gap);
    }

    th {
        padding: var(--md-pad) var(--lg-pad);
        font-weight: bold;
        text-align: center;
        white-space: nowrap;
        border-bottom: 1px solid var(--sep-color);
    }

    td {
        padding: var(--md-pad) var(--lg-pad);
        text-align: center;
    }

    tbody tr:nth-child(even) {
        background-color: var(--zebra-stripe-opacity);
    }

    .made {
        text-align: left;
        width: 100%;
    }

    .made .date {
        display: block;
    }

    .made em {
        color: var(--secondary-text-color);
    }

    td.size {
        white-space: nowrap;
        font-variant-numeric: tabular-nums;
    }

    .download a {
        display: inline-flex;
        align-items: center;
        gap: var(--sm-gap);
        white-space: nowrap;

        padding: var(--sm-pad) var(--md-pad);
        border: 1px solid var(--sep-color);
        border-radius: var(--pill-border-radius);
        background: var(--form-bg-color);
        color: inherit;
    }

    .download a:hover {
        text-decoration: none;
        background: var(--form-hover-bg-color);
    }

    @media (max-width: 600px) {
        /* The command stays on one line, so let it scroll instead. */
        code {
            display: block;
            max-width: 100%;
            overflow-x: auto;
            margin-top: 2px;
        }

        th,
        td {
            padding: var(--md-pad) var(--sm-pad);
        }

        .download a span {
            display: none;
        }
    }
</style>
