// Corrects the title, summary or reason of single articles, as the admin's field correction would: audited, sent to
// every public exit, and kept when the article is analysed again. For wording only (another script, a typo): nothing is
// judged anew and the event's digest stands. A wrong fact is corrected in the admin, which has the digest written again.
// FIX_COPY_B64 is a base64 JSON list of { id, title?, summary?, reason? }; the Deploy workflow's fix-copy task sets it.
// node --env-file=.env scripts/fix-copy.ts          (shows what would change)
// node --env-file=.env scripts/fix-copy.ts --apply  (saves it)
import { overrideFields } from "@aihot/backend/admin/content";
import { closeDb, sql } from "@aihot/backend/db";
import { wordingProblems } from "@aihot/backend/editorial/wording";
import { stopBoss } from "@aihot/backend/jobs/queue";

const FIELDS = ["title", "summary", "reason"] as const;
type Fix = { id: string } & Partial<Record<(typeof FIELDS)[number], string>>;

const apply = process.argv.includes("--apply");
const fixes = JSON.parse(Buffer.from(process.env.FIX_COPY_B64 ?? "", "base64").toString("utf8")) as Fix[];
try {
  // Everything is checked before anything is saved.
  const ready = [];
  for (const { id, ...given } of fixes) {
    const fields = Object.fromEntries(FIELDS.flatMap((k) => (given[k]?.trim() ? [[k, given[k].trim()]] : []))) as Omit<Fix, "id">;
    if (!Object.keys(fields).length) throw new Error(`${id}: give a title, summary or reason`);
    const [now] = await sql<{ title: string; summary: string | null; reason: string | null; version: number }[]>`
      SELECT p.title, p.summary, p.reason, coalesce(o.version, 0) AS version
      FROM publications p LEFT JOIN editorial_overrides o ON o.article_id = p.article_id WHERE p.article_id = ${id}`;
    if (!now) throw new Error(`no published article with id ${id}`);
    const next = { ...now, ...fields };
    const problems = wordingProblems({ titleZh: next.title, summaryZh: next.summary ?? "", reasonZh: next.reason });
    if (problems.length) throw new Error(`${id} would still break the copy rules: ${problems.join("; ")}`);
    for (const k of FIELDS) if (fields[k]) console.log(`${id} ${k}\n  - ${now[k] ?? ""}\n  + ${fields[k]}`);
    ready.push({ id, fields, version: now.version });
  }
  if (apply) for (const { id, ...fix } of ready) await overrideFields(id, { ...fix, reason: "fix-copy" }, "cli:fix-copy", { wordsOnly: true });
  console.log(`${apply ? "corrected" : "would correct"} ${fixes.length} articles`);
} finally {
  await stopBoss();
  await closeDb();
}
