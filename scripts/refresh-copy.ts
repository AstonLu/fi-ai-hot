// Brings recent articles' cards up to the current copy rules without judging them again: copy that uses a word
// the site keeps from readers (industry/wording.ts), and selected reports of the pack's staged category
// (industry/taxonomy.ts STAGES) that have no stage. Each goes back through the analysis under its own earlier
// requests, so what was answered then is reused (scores stay) and only the changed steps are paid: the structure
// step, which decides category, tags and event anew along with the stage, the wording fix, and for reports
// outside the selection a new summary.
// An article whose other prompts have changed since it was analysed would be judged anew: keep --days short.
// node --env-file=.env scripts/refresh-copy.ts --days 7          (lists what would be refreshed)
// node --env-file=.env scripts/refresh-copy.ts --days 7 --apply  (queues them)
import { closeDb, sql } from "@aihot/backend/db";
import { stopBoss } from "@aihot/backend/jobs/queue";
import { queueProcessing } from "@aihot/backend/jobs/content";
import { audit } from "@aihot/backend/audit";
import { wordingProblems } from "@aihot/backend/editorial/wording";
import { stageOf } from "@aihot/contracts/taxonomy";
import { STAGES } from "@aihot/industry/taxonomy";

const apply = process.argv.includes("--apply");
const at = process.argv.indexOf("--days");
const days = at > 0 ? Number(process.argv[at + 1]) : 7;
if (!Number.isFinite(days) || days <= 0 || days > 14) throw new Error("--days takes 1 to 14");
try {
  const rows = await sql<{ id: string; title: string; summary: string | null; reason: string | null; category: string | null; tags: string[]; selected: boolean }[]>`
    SELECT a.id, p.title, p.summary, p.reason, p.category, p.tags, p.selected FROM articles a JOIN publications p ON p.article_id = a.id
    WHERE a.processing_state = 'analyzed' AND p.visibility = 'public' AND a.discovered_at > now() - make_interval(days => ${days})
    ORDER BY a.discovered_at DESC`;
  const counts = { wording: 0, stage: 0 };
  for (const r of rows) {
    const why = wordingProblems({ titleZh: r.title, summaryZh: r.summary ?? "", reasonZh: r.reason }).length ? "wording"
      : STAGES && r.selected && r.category === STAGES.category && !stageOf(r) ? "stage" : null;
    if (!why) continue;
    counts[why]++;
    console.log(`${why}  ${r.id}  ${r.title.slice(0, 60)}`);
    if (!apply) continue;
    await sql.begin(async (tx) => {
      await tx`UPDATE articles SET processing_state = 'new', processing_error = NULL, processing_attempts = 0, processing_retry_at = NULL WHERE id = ${r.id}`;
      const jobId = await queueProcessing(r.id, { step: "analyze", db: tx });
      await audit("cli:refresh-copy", "content.refresh-copy", `content:${r.id}`, why, null, { jobId }, { db: tx });
    });
  }
  console.log(`${apply ? "queued" : "would queue"} ${counts.wording} for wording and ${counts.stage} for a stage, of ${rows.length} articles from the last ${days} days`);
} finally {
  await stopBoss();
  await closeDb();
}
