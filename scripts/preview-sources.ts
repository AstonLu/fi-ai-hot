// Fetches candidate sources now, as the admin's "預覽抓取" does, and stores nothing: for sources that are not in the
// database yet (industry/source-candidates.json), so a route is checked from the server before it goes into sources.json.
// node --env-file=.env scripts/preview-sources.ts                       (every candidate)
// node --env-file=.env scripts/preview-sources.ts industry/sources.json rss-ithome   (named ids from another file)
// PREVIEW_SOURCES_B64 (a base64 JSON list of sources) takes the place of the file; the Deploy workflow's preview task sets it.
// Each source prints its first 3 items; a candidate with "previewItems": N prints N (up to 20), to find a page's article links.
import { readFileSync } from "node:fs";
import path from "node:path";
import { REPO_ROOT } from "@aihot/backend/config";
import { closeDb } from "@aihot/backend/db";
import { stopBoss } from "@aihot/backend/jobs/queue";
import { installModules } from "@aihot/backend/modules";
import { previewSource } from "@aihot/backend/admin/sources";
import type { SourceRow } from "@aihot/backend/sources/types";
import { SERVER_MODULES } from "@aihot/site/modules/server";

const [file = "industry/source-candidates.json", ...ids] = process.argv.slice(2);
type Candidate = Pick<SourceRow, "id" | "kind" | "config"> & { name?: string; previewItems?: number };
const given = process.env.PREVIEW_SOURCES_B64;
const sources: Candidate[] = given
  ? JSON.parse(Buffer.from(given, "base64").toString("utf8"))
  : JSON.parse(readFileSync(path.join(REPO_ROOT, file), "utf8")).sources;
const picked = ids.length ? sources.filter((s) => ids.includes(s.id)) : sources;
installModules(SERVER_MODULES);
try {
  for (const s of picked) {
    try {
      const { previewItems: _, ...source } = s;
      const r = await previewSource(source);
      const days = r.items.map((i) => i.publishedAt?.slice(0, 10)).filter(Boolean).sort();
      console.log(["OK", s.id, `${r.count} 則`, `${r.ms} ms`, `最新 ${days.at(-1) ?? "無日期"}`].join("\t"));
      for (const i of r.items.slice(0, Math.min(s.previewItems ?? 3, 20))) {
        console.log(`\t${i.publishedAt?.slice(0, 10) ?? "----------"}  ${i.title.slice(0, 80)}${s.previewItems ? `  ${i.url}` : ""}`);
      }
    } catch (e) {
      console.log(["FAIL", s.id, (e instanceof Error ? e.message : String(e)).replace(/\s+/g, " ").slice(0, 300)].join("\t"));
    }
  }
} finally {
  await stopBoss();
  await closeDb();
}
