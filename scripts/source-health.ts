// Read-only health of the live sources: whether each one fetches, when it last worked, its last error, and how many
// articles it brought in the last 7 days. Nothing is written.
// node --env-file=.env scripts/source-health.ts            (every source)
// node --env-file=.env scripts/source-health.ts rsshub-     (ids that start with a prefix)
import { closeDb, sql } from "@aihot/backend/db";
import { stopBoss } from "@aihot/backend/jobs/queue";

const prefix = process.argv[2] ?? "";
try {
  const rows = await sql<{ id: string; enabled: boolean; health: string; fail_count: number; last_ok_at: Date | null; last_error: string | null; week: number }[]>`
    SELECT s.id, s.enabled, s.health, s.fail_count, s.last_ok_at, s.last_error,
           (SELECT count(*)::int FROM articles a WHERE a.source_id = s.id AND a.discovered_at > now() - interval '7 days') AS week
    FROM sources s
    WHERE s.id LIKE ${prefix + "%"}
    ORDER BY s.enabled DESC, s.health, s.id`;
  console.log(["ROW", "id", "enabled", "health", "fails", "last_ok", "7d", "last_error"].join("\t"));
  for (const r of rows) {
    console.log(["ROW", r.id, r.enabled ? 1 : 0, r.health, r.fail_count, r.last_ok_at?.toISOString().slice(0, 16) ?? "", r.week,
      (r.last_error ?? "").replace(/\s+/g, " ").slice(0, 160)].join("\t"));
  }
} finally {
  await stopBoss();
  await closeDb();
}
