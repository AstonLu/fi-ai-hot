// Turns one live source on or off, as the admin page's switch would: audited, and a source turned off shows as paused.
// industry/sources.json decides a source's switch only when it is first imported; this changes it on a running site.
// node --env-file=.env scripts/set-source-enabled.ts rss-fsc-news false
import { closeDb, sql } from "@aihot/backend/db";
import { stopBoss } from "@aihot/backend/jobs/queue";
import { updateSource } from "@aihot/backend/admin/sources";

const [id, value] = process.argv.slice(2);
if (!id || (value !== "true" && value !== "false")) {
  console.error("usage: set-source-enabled.ts <source id> <true|false>");
  process.exit(1);
}
const enabled = value === "true";
try {
  const [row] = await sql<{ enabled: boolean; health: string; updated_at: Date }[]>`SELECT enabled, health, updated_at FROM sources WHERE id = ${id}`;
  if (!row) throw new Error(`no source with id ${id}`);
  console.log(`${id}: before enabled=${row.enabled} health=${row.health}`);
  if (row.enabled !== enabled) {
    const after = await updateSource(id, { patch: { enabled }, version: new Date(row.updated_at).toISOString(), reason: "set-source-enabled" }, "set-source-enabled");
    console.log(`${id}: after enabled=${after?.enabled} health=${after?.health}`);
  } else console.log(`${id}: already ${enabled ? "on" : "off"}, nothing changed`);
} finally {
  await stopBoss();
  await closeDb();
}
