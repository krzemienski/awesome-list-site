import { sql, type SQL } from 'drizzle-orm';
import { db } from '../db';

// Same two complete UTC fortnights across traffic and conversions. Each
// request anchors its range once; the UI won't pair mismatched cutoffs.
export function reportEnd() {
  return new Date().toISOString().slice(0, 10);
}

export async function trafficComparison(end: string) {
  const result = await db.execute(sql`
    WITH days AS (
      SELECT (hour AT TIME ZONE 'UTC')::date AS day, class, status_class, count
      FROM traffic_hourly WHERE hour >= (${end}::date - 28)::timestamp AT TIME ZONE 'UTC'
        AND hour < ${end}::timestamp AT TIME ZONE 'UTC'
    )
    SELECT day >= ${end}::date - 14 AS recent, class <> 'human' AS automated,
      sum(count)::int AS documents,
      coalesce(sum(count) FILTER (WHERE status_class IN ('4xx', '5xx')), 0)::int AS errors,
      count(DISTINCT day)::int AS days
    FROM days GROUP BY 1, 2`);
  return { end, rows: result.rows };
}

export async function conversionComparison(end: string, test: SQL) {
  const result = await db.execute(sql`
    WITH events AS (
      SELECT u.created_at AS happened, ${test} AS automated, 'signup' AS kind
        FROM users u WHERE u.created_at >= ${end}::date - 28
      UNION ALL
      SELECT r.created_at, ${test}, 'submission'
        FROM resources r JOIN users u ON u.id = r.submitted_by WHERE r.created_at >= ${end}::date - 28
    )
    SELECT happened >= ${end}::date - 14 AS recent, automated,
      count(*) FILTER (WHERE kind = 'signup')::int AS signups,
      count(*) FILTER (WHERE kind = 'submission')::int AS submissions
    FROM events WHERE happened < ${end}::date GROUP BY 1, 2`);
  return { end, rows: result.rows };
}
