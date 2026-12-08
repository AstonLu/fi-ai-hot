// Brings the live sources' site full text and selection class in line with industry/sources.json, as an admin edit would:
// a source whose full text changed is re-derived by the worker, so its existing articles show (or stop showing) the body;
// a new class changes the threshold for reports scored from then on. A source the pack gives no selection_class keeps its own.
// The seed only adds missing sources and never edits existing ones; this is the deliberate way to apply the pack's choice.
// node --env-file=.env scripts/sync-fulltext.ts          (lists what would change)
// node --env-file=.env scripts/sync-fulltext.ts --apply  (applies it)
import { readFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "@aihot/backend/config";
import { closeDb, sql } from "@aihot/backend/db";
import { stopBoss } from "@aihot/backend/jobs/queue";
import { updateSource } from "@aihot/backend/admin/sources";

const apply = process.argv.includes("--apply");
const { sources } = JSON.parse(readFileSync(path.join(REPO_ROOT, "industry/sources.json"), "utf8")) as { sources: { id: string; site_fulltext?: boolean; selection_class?: string | null }[] };
try {
  const live = await sql<{ id: string; site_fulltext: boolean; selection_class: string | null; updated_at: Date }[]>`SELECT id, site_fulltext, selection_class, updated_at FROM sources`;
  const byId = new Map(live.map((r) => [r.id, r]));
  for (const s of sources) {
    const row = byId.get(s.id);
    if (!row) continue;
    const patch: { site_fulltext?: boolean; selection_class?: string | null } = {};
    if (row.site_fulltext !== (s.site_fulltext ?? false)) patch.site_fulltext = s.site_fulltext ?? false;
    if (s.selection_class !== undefined && row.selection_class !== s.selection_class) patch.selection_class = s.selection_class;
    if (!Object.keys(patch).length) continue;
    if (apply) await updateSource(s.id, { patch, version: new Date(row.updated_at).toISOString(), reason: "industry/sources.json" }, "sync-fulltext");
    for (const [field, want] of Object.entries(patch)) console.log(`${s.id}: ${field} ${row[field as keyof typeof patch]} -> ${want}${apply ? "" : " (dry run)"}`);
  }
} finally {
  await stopBoss();
  await closeDb();
}
