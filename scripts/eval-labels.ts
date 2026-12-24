// Checks the prompts against the labels in industry/labels/, on the articles as the site stores them.
// The label files hold article ids, public titles and the decision, never article text, so they can live in
// the repository; the material is read from the database. Nothing about an article changes: only paid
// receipts are written, and an identical request made before (by the site or an earlier run) is reused.
//   selection   the prefilter and the two scores of each article (editorial/analyze.ts), against select / reject / either
//   duplicates  the card comparison of each pair (events/cards.ts): the pair prompt both ways round, against same / different
// Every case is printed as one tab-separated line, then a summary line with the tokens used.
// node --env-file=.env scripts/eval-labels.ts --what selection|duplicates [--split development|holdout|all]
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";
import { z } from "zod";
import { REPO_ROOT } from "@aihot/backend/config";
import { closeDb, sql } from "@aihot/backend/db";
import { runSelectionPrefilter, runSelectionScores, scoresSelect, shownScore, type AnalysisRun } from "@aihot/backend/editorial/analyze";
import { loadAnalyzeInput } from "@aihot/backend/editorial/input";
import { modelRoute } from "@aihot/backend/editorial/models";
import { PAIR_SYSTEM, PairSchema, RELATE_PROMPT_VERSION, STORY_REVIEW_MIN_CONFIDENCE, TIE_MIN_CONFIDENCE, pairUser, type ReportView } from "@aihot/backend/events/relate";
import { chatJson } from "@aihot/backend/providers/llm";
import { completeReceipt } from "@aihot/backend/providers/receipts";
import { binaryMetrics, nonEmpty, pmap, usageFor } from "./eval-tools.ts";

const SelectionLabel = z.object({ id: nonEmpty, title: nonEmpty, decision: z.enum(["select", "reject", "either"]), stratum: nonEmpty, split: nonEmpty });
const DuplicateLabel = z.object({ a: nonEmpty, b: nonEmpty, aTitle: nonEmpty, bTitle: nonEmpty, relation: z.enum(["same", "different"]), stratum: nonEmpty, split: nonEmpty });

const { values } = parseArgs({ options: { what: { type: "string" }, split: { type: "string", default: "all" } } });
const dir = path.join(REPO_ROOT, "industry/labels");

/** The labels of every file named <what>-*.jsonl, of one split or all of them. */
function labels<S extends z.ZodType<{ split: string }>>(what: string, schema: S): z.infer<S>[] {
  const rows = readdirSync(dir).filter((name) => name.startsWith(`${what}-`) && name.endsWith(".jsonl")).sort()
    .flatMap((name) => readFileSync(path.join(dir, name), "utf8").split("\n").filter((line) => line.trim()).map((line) => schema.parse(JSON.parse(line)) as z.infer<S>))
    .filter((row) => values.split === "all" || row.split === values.split);
  if (!rows.length) throw new Error(`no ${what} labels for split ${values.split}`);
  return rows;
}

const line = (...cells: Array<string | number | null>) => console.log(["CASE", ...cells.map((cell) => String(cell ?? "").replace(/\s+/g, " "))].join("\t"));

async function selection() {
  const rows = labels("selection", SelectionLabel);
  const receipts: number[] = [];
  const results = await pmap(rows, 4, async (row) => {
    try {
      const input = await loadAnalyzeInput(row.id);
      if (!input) return { row, error: "article not found" };
      const prefilter = await runSelectionPrefilter(input, {}, (id) => receipts.push(id));
      const scores: AnalysisRun["scores"] = prefilter.label === "BLOCK" ? null : await runSelectionScores(input, {}, (id) => receipts.push(id));
      return { row, label: prefilter.label, scores, selected: prefilter.label === "PASS" && scoresSelect(scores), error: null };
    } catch (error) {
      return { row, error: String(error).slice(0, 160) };
    }
  });
  line("gold", "decision", "score", "values", "prefilter", "stratum", "split", "id", "title", "error");
  for (const r of results) {
    line(r.row.decision, r.error === null ? (r.selected ? "select" : "reject") : "failed", r.error === null ? shownScore(r.scores) : null,
      r.error === null ? r.scores?.values.join("+") ?? null : null, r.error === null ? r.label : null, r.row.stratum, r.row.split, r.row.id, r.row.title, r.error);
  }
  const decisive = results.filter((r) => r.row.decision !== "either");
  const metrics = binaryMetrics(decisive.flatMap((r) => (r.error === null ? [{ gold: r.row.decision === "select", predicted: r.selected }] : [])), decisive.length);
  console.log(`SUMMARY ${JSON.stringify({ what: "selection", split: values.split, ...metrics, ...await usageFor(receipts) })}`);
}

async function reportViews(ids: string[]): Promise<Map<string, ReportView>> {
  const rows = await sql<{ id: string; title: string; summary: string | null; source: string; firstParty: boolean; at: Date | null; publicationTime: string | null }[]>`
    SELECT p.article_id AS id, p.title, p.summary, s.name AS source, (s.tier = 'T1') AS "firstParty", p.published_at AS at, a.publication_time AS "publicationTime"
    FROM publications p JOIN articles a ON a.id = p.article_id JOIN sources s ON s.id = p.source_id WHERE p.article_id = ANY(${ids})`;
  return new Map(rows.map(({ id, ...view }) => [id, view]));
}

async function duplicates() {
  const rows = labels("duplicates", DuplicateLabel);
  const views = await reportViews([...new Set(rows.flatMap((row) => [row.a, row.b]))]);
  const receipts: number[] = [];
  const judge = async (capability: "group" | "groupReview", row: z.infer<typeof DuplicateLabel>, a: ReportView, b: ReportView) => {
    const res = await chatJson({
      ...await modelRoute(capability), purpose: "eval_relation_pair", subject: `label:${row.a}:${row.b}:${capability}`, promptVersion: RELATE_PROMPT_VERSION,
      system: PAIR_SYSTEM, user: pairUser(a, b), schema: PairSchema, temperature: 0, maxTokens: 400,
    });
    receipts.push(res.receiptId);
    await completeReceipt(sql, res.receiptId);
    return res.data;
  };
  const results = await pmap(rows, 4, async (row) => {
    const a = views.get(row.a), b = views.get(row.b);
    if (!a || !b) return { row, error: "report not found" };
    try {
      // The same two questions and bars as events/cards.ts sameNews: the second only when the first says yes.
      const first = await judge("group", row, a, b);
      const yes = first.relation === "SAME_OCCURRENCE" && first.confidence >= TIE_MIN_CONFIDENCE;
      const second = yes ? await judge("groupReview", row, b, a) : null;
      const same = !!second && second.relation === "SAME_OCCURRENCE" && second.confidence >= STORY_REVIEW_MIN_CONFIDENCE;
      return { row, first, second, same, error: null };
    } catch (error) {
      return { row, error: String(error).slice(0, 160) };
    }
  });
  line("gold", "decision", "first", "second", "stratum", "split", "a", "b", "difference", "error");
  for (const r of results) {
    const said = (x: { relation: string; confidence: number } | null | undefined) => (x ? `${x.relation} ${x.confidence}` : null);
    line(r.row.relation, r.error === null ? (r.same ? "same" : "different") : "failed", r.error === null ? said(r.first) : null, r.error === null ? said(r.second) : null,
      r.row.stratum, r.row.split, r.row.aTitle, r.row.bTitle, r.error === null ? r.second?.difference || r.first.difference : null, r.error);
  }
  const metrics = binaryMetrics(results.flatMap((r) => (r.error === null ? [{ gold: r.row.relation === "same", predicted: r.same }] : [])), results.length);
  console.log(`SUMMARY ${JSON.stringify({ what: "duplicates", split: values.split, ...metrics, ...await usageFor(receipts) })}`);
}

try {
  if (values.what === "selection") await selection();
  else if (values.what === "duplicates") await duplicates();
  else throw new Error("--what takes selection or duplicates");
} finally {
  await closeDb();
}
