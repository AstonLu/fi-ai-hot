// Re-scores recent analyzed articles under the current selection prompt and thresholds, as the admin
// "rerun analyze" does for one article: each is queued for the worker, which makes a new paid model call.
// A prompt or threshold change otherwise applies only to articles analyzed after it.
// node --env-file=.env scripts/rescore.ts --days 3          (lists what would be re-scored)
// node --env-file=.env scripts/rescore.ts --days 3 --apply  (queues them)
// --ids a,b,c takes just these articles, whatever their age: after a small prompt change, the few it is about,
// since scoring everything again also moves good reports near the threshold by chance.
// --group with --ids decides their event and duplicates again instead ("rerun group"); the scores stay.
import { closeDb, sql } from "@aihot/backend/db";
import { stopBoss } from "@aihot/backend/jobs/queue";
import { rerun } from "@aihot/backend/admin/content";

const apply = process.argv.includes("--apply");
const step = process.argv.includes("--group") ? "group" : "analyze";
const idsAt = process.argv.indexOf("--ids");
const ids = idsAt > 0 ? (process.argv[idsAt + 1] ?? "").split(",").filter(Boolean) : null;
if (ids && !ids.length) throw new Error("--ids takes article ids separated by commas");
if (step === "group" && !ids) throw new Error("--group needs --ids");
const at = process.argv.indexOf("--days");
const days = at > 0 ? Number(process.argv[at + 1]) : 3;
if (!Number.isFinite(days) || days <= 0 || days > 14) throw new Error("--days takes 1 to 14");
// A key per run, to the minute: a second run on the same day re-queues the articles instead of matching the first run's jobs.
const stamp = new Date().toISOString().slice(0, 16).replace(/[-:T]/g, "");
try {
  // Oldest first with ids: each report then meets the cards that came before it.
  const rows = await sql<{ id: string; title: string }[]>`
    SELECT id, title FROM articles
    WHERE processing_state = 'analyzed' AND ${ids ? sql`id = ANY(${ids})` : sql`discovered_at > now() - make_interval(days => ${days})`}
    ORDER BY ${ids ? sql`discovered_at` : sql`discovered_at DESC`}`;
  const scope = ids ? `${ids.length} named` : `from the last ${days} days`;
  let queued = 0;
  for (const r of rows) {
    if (apply) {
      const result = await rerun(r.id, step, `rescore-${stamp}-${r.id}`.slice(0, 80), "cli:rescore");
      if (result) queued++;
    } else console.log(`${r.id}  ${r.title.slice(0, 60)}`);
  }
  console.log(apply ? `queued ${queued} of ${rows.length} articles (${scope}, ${step})` : `${rows.length} articles (${scope}, ${step}; dry run, add --apply)`);
} finally {
  await stopBoss();
  await closeDb();
}
