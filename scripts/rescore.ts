// Re-scores recent analyzed articles under the current selection prompt and thresholds, as the admin
// "rerun analyze" does for one article: each is queued for the worker, which makes a new paid model call.
// A prompt or threshold change otherwise applies only to articles analyzed after it.
// node --env-file=.env scripts/rescore.ts --days 3          (lists what would be re-scored)
// node --env-file=.env scripts/rescore.ts --days 3 --apply  (queues them)
// --shown limits it to the articles in 精選 now: enough after a change that only takes things out, at a fraction of the cost.
import { closeDb, sql } from "@aihot/backend/db";
import { stopBoss } from "@aihot/backend/jobs/queue";
import { rerun } from "@aihot/backend/admin/content";

const apply = process.argv.includes("--apply");
const shownOnly = process.argv.includes("--shown");
const at = process.argv.indexOf("--days");
const days = at > 0 ? Number(process.argv[at + 1]) : 3;
if (!Number.isFinite(days) || days <= 0 || days > 14) throw new Error("--days takes 1 to 14");
// A key per run, to the minute: a second run on the same day re-queues the articles instead of matching the first run's jobs.
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
try {
  const rows = await sql<{ id: string; title: string }[]>`
    SELECT id, title FROM articles
    WHERE processing_state = 'analyzed' AND discovered_at > now() - make_interval(days => ${days})
      AND (${!shownOnly} OR EXISTS (SELECT 1 FROM publications p WHERE p.article_id = articles.id AND p.selected AND p.visibility = 'public'))
    ORDER BY discovered_at DESC`;
  let queued = 0;
  for (const r of rows) {
    if (apply) {
      const result = await rerun(r.id, "analyze", `rescore-${stamp}-${r.id}`.slice(0, 80), "cli:rescore");
      if (result) queued++;
    } else console.log(`${r.id}  ${r.title.slice(0, 60)}`);
  }
  console.log(apply ? `queued ${queued} of ${rows.length} articles from the last ${days} days` : `${rows.length} articles from the last ${days} days (dry run; add --apply)`);
} finally {
  await stopBoss();
  await closeDb();
}
