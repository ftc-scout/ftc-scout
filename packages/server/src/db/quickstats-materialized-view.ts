import { DESCRIPTORS_LIST, Season } from "@ftc-scout/common";
import { DATA_SOURCE } from "./data-source";

function getQuickStatsMvName(season: Season) {
    return `quickstats_${season}`;
}

function getEgColumn(season: Season) {
    if (season == Season.IntoTheDeep) return "opr_dc_park_points";
    if (season == Season.Decode) return "opr_dc_base_points";
    if (season == Season.BioBuzz) return "opr_dc_park_points";
    return "opr_eg_points";
}

function getTotalColumn(season: Season) {
    let descriptor = DESCRIPTORS_LIST.find((d) => d.season == season);
    return descriptor?.pensSubtract ? "opr_total_points" : "opr_total_points_np";
}

async function relationExists(name: string) {
    let rows = await DATA_SOURCE.query(`SELECT to_regclass($1) IS NOT NULL AS exists`, [name]);
    return rows[0]?.exists === true;
}

export async function dropQuickStatsMaterializedViews() {
    for (let descriptor of DESCRIPTORS_LIST) {
        await DATA_SOURCE.query(
            `DROP MATERIALIZED VIEW IF EXISTS ${getQuickStatsMvName(descriptor.season)} CASCADE`
        );
    }
}

export async function rebuildQuickStatsMaterializedViews() {
    for (let descriptor of DESCRIPTORS_LIST) {
        let season = descriptor.season;
        if (!(await relationExists(`tep_${season}`))) continue;

        let viewName = getQuickStatsMvName(season);
        let totalColumn = getTotalColumn(season);
        let egColumn = getEgColumn(season);

        await DATA_SOURCE.query(`DROP MATERIALIZED VIEW IF EXISTS ${viewName} CASCADE`);

        await DATA_SOURCE.query(`
            CREATE MATERIALIZED VIEW ${viewName} AS
            WITH maxes AS (
                SELECT
                    t.team_number,
                    max(t.${totalColumn}) AS tot,
                    max(t.opr_auto_points) AS auto,
                    max(t.opr_dc_points) AS dc,
                    max(t.${egColumn}) AS eg
                FROM tep_${season} t
                JOIN event e
                  ON e.season = t.season
                 AND e.code = t.event_code
                WHERE NOT t.is_remote
                  AND t.has_stats
                  AND NOT e.modified_rules
                GROUP BY t.team_number
            )
            SELECT
                team_number,
                tot,
                auto,
                dc,
                eg,
                rank() OVER (ORDER BY tot DESC NULLS LAST) AS tot_rank,
                rank() OVER (ORDER BY auto DESC NULLS LAST) AS auto_rank,
                rank() OVER (ORDER BY dc DESC NULLS LAST) AS dc_rank,
                rank() OVER (ORDER BY eg DESC NULLS LAST) AS eg_rank,
                count(*) OVER () AS team_count
            FROM maxes
        `);

        await DATA_SOURCE.query(
            `CREATE UNIQUE INDEX ${viewName}_team_number_uq ON ${viewName} (team_number)`
        );
    }
}

export async function refreshQuickStatsMaterializedView(season: Season, concurrent = true) {
    let viewName = getQuickStatsMvName(season);
    if (!(await relationExists(viewName))) return;
    if (concurrent) {
        await DATA_SOURCE.query(`REFRESH MATERIALIZED VIEW CONCURRENTLY ${viewName}`);
    } else {
        await DATA_SOURCE.query(`REFRESH MATERIALIZED VIEW ${viewName}`);
    }
}

let existingViews = new Set<Season>();

export async function quickStatsViewExists(season: Season) {
    if (existingViews.has(season)) return true;
    let exists = await relationExists(getQuickStatsMvName(season));
    if (exists) existingViews.add(season);
    return exists;
}

export function getQuickStatsViewName(season: Season) {
    return getQuickStatsMvName(season);
}
