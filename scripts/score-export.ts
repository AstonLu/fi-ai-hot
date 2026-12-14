// Read-only export of recent scoring, for recalibrating the thresholds in industry/selection.ts (docs/selection.md).
// One tab-separated line per scored article, with each article's latest analysis, its source's tier and class,
// and whether it shows in the selected feed now. Nothing is written.
// node --env-file=.env scripts/score-export.ts --days 14
import { closeDb, sql } from "@aihot/backend/db";
import { stopBoss } from "@aihot/backend/jobs/queue";

const at = process.argv.indexOf("--days");
const days = at > 0 ? Number(process.argv[at + 1]) : 14;
if (!Number.isInteger(days) || days <= 0 || days > 30) throw new Error("--days takes 1 to 30");
const clean = (s: string | null) => (s ?? "").replace(/\s+/g, " ").slice(0, 80);
try {
  const rows = await sql<{
    id: string; day: string; source_id: string; tier: string; selection_class: string | null; relevance: string | null; category: string | null;
    score: string | null; analysis_selected: boolean | null; shown: boolean | null; title: string | null;
  }[]>`
    SELECT a.id, to_char(a.discovered_at AT TIME ZONE 'Asia/Taipei', 'YYYY-MM-DD') AS day, a.source_id, s.tier, s.selection_class,
           an.relevance, an.category, an.score::text AS score, an.selected AS analysis_selected,
           (p.selected AND p.visibility = 'public') AS shown, coalesce(an.title_zh, a.title) AS title
    FROM articles a
    JOIN sources s ON s.id = a.source_id
    JOIN LATERAL (SELECT * FROM analyses x WHERE x.article_id = a.id ORDER BY x.id DESC LIMIT 1) an ON true
    LEFT JOIN publications p ON p.article_id = a.id
    WHERE a.discovered_at > now() - make_interval(days => ${days})
    ORDER BY a.discovered_at`;
  console.log(["ROW", "day", "source", "tier", "class", "relevance", "category", "score", "selected", "shown", "id", "title"].join("\t"));
  for (const r of rows) {
    console.log(["ROW", r.day, r.source_id, r.tier, r.selection_class ?? "", r.relevance ?? "", r.category ?? "", r.score ?? "",
      r.analysis_selected ? 1 : 0, r.shown ? 1 : 0, r.id, clean(r.title)].join("\t"));
  }
  console.log(`exported ${rows.length} analyzed articles from the last ${days} days`);
} finally {
  await stopBoss();
  await closeDb();
}
