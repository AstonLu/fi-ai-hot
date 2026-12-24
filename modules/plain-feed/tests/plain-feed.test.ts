// /feed/plain.xml and /feed/sharepoint.xml: an entry links to the original report, says in plain text what it is and why it was
// picked, and is dated when it was published here, newest first, so a tool that takes entries newer than
// its last check still gets one picked after its source's own date. Items not selected stay out.
import { tag } from "../../../tests/setup.ts";
import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { after, before, test } from "node:test";
import { closeDb, sql } from "@aihot/backend/db";
import { installModules } from "@aihot/backend/modules";
import { buildApp } from "../../../apps/api/src/app.ts";
import { plainFeedModule } from "../server.ts";
import { FIELDS_MARKER, inlinePicture } from "../sharepoint.ts";

const T = tag();
const SOURCE = `plain-feed-${T}`;
const now = Date.now();
const hoursAgo = (h: number) => new Date(now - h * 3600_000);
installModules([plainFeedModule]);
const app = await buildApp();

async function seed(id: string, o: { published: Date; visible: Date; selected: boolean; reason: string | null; score: number | null }) {
  const url = `https://news.example.org/${id}?a=1&b=2`;
  await sql`INSERT INTO articles (id, source_id, identity_key, url, title, discovered_at, timeline_at, published_at)
    VALUES (${id}, ${SOURCE}, ${id}, ${url}, ${`${T} ${id}`}, ${o.published}, ${o.published}, ${o.published})`;
  await sql`INSERT INTO publications (article_id, title, summary, reason, score, source_id, channel, url, discovered_at, timeline_at, published_at, sort_at,
      eligible, selected, visible_after, visibility, tags, category, search_text)
    VALUES (${id}, ${`${T} ${id}`}, ${`${id} 的摘要 <b>`}, ${o.reason}, ${o.score}, ${SOURCE}, 'news', ${url}, ${o.published}, ${o.published}, ${o.published}, ${o.published},
      true, ${o.selected}, ${o.visible}, 'public', ${[T]}, 'fin-ai', ${id})`;
}

before(async () => {
  await sql`INSERT INTO sources (id, name, kind, tier) VALUES (${SOURCE}, '測試來源', 'rss', 'T1')`;
  // Published by its source three days ago, picked an hour ago: newer here than the one picked two hours ago.
  await seed(`${T}-late`, { published: hoursAgo(72), visible: hoursAgo(1), selected: true, reason: "可對照同業作法", score: 61.4 });
  await seed(`${T}-early`, { published: hoursAgo(3), visible: hoursAgo(2), selected: true, reason: null, score: null });
  await seed(`${T}-out`, { published: hoursAgo(1), visible: hoursAgo(1), selected: false, reason: "不入選", score: 30 });
});
after(async () => { await app.close(); installModules([]); await closeDb(); });

test("entries link to the original, carry plain text and are dated when published here", async () => {
  const res = await app.inject({ method: "GET", url: "/feed/plain.xml" });
  assert.equal(res.statusCode, 200);
  assert.match(String(res.headers["content-type"]), /application\/rss\+xml/);
  const ours = [...res.body.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]!).filter((item) => item.includes(T));
  assert.equal(ours.length, 2, "the item not selected stays out");
  const [late, early] = ours;
  assert.match(late!, new RegExp(`<link>https://news\\.example\\.org/${T}-late\\?a=1&amp;b=2</link>`));
  assert.match(late!, /<description>[^<]*的摘要 &lt;b&gt;\n推薦理由：可對照同業作法（分數 61）\n來源：測試來源<\/description>/);
  assert.match(late!, new RegExp(`<pubDate>${hoursAgo(1).toUTCString().slice(0, 16)}`));
  assert.ok(!early!.includes("推薦理由"), "no reason, no line for it");
  assert.ok(!res.body.includes("<![CDATA["), "plain text, no HTML");
});

test("the SharePoint feed carries the card's fields after a marker line, as plain text", async () => {
  const res = await app.inject({ method: "GET", url: "/feed/sharepoint.xml" });
  assert.equal(res.statusCode, 200);
  assert.match(String(res.headers["content-type"]), /application\/rss\+xml/);
  const ours = [...res.body.matchAll(/<item>([\s\S]*?)<\/item>/g)].map((m) => m[1]!).filter((item) => item.includes(T));
  assert.equal(ours.length, 2, "the item not selected stays out");
  const late = ours[0]!;
  assert.match(late, new RegExp(`<link>https://news\\.example\\.org/${T}-late\\?a=1&amp;b=2</link>`));
  const text = /<description>([^<]*)<\/description>/.exec(late)![1]!.split("\n");
  assert.equal(text[0], `${T}-late 的摘要 &lt;b&gt;`);
  assert.equal(text[1], FIELDS_MARKER);
  assert.deepEqual(text.slice(2, 5), ["分類：金融 AI", "來源：測試來源", "分數：61"]);
  assert.match(text[5]!, new RegExp(`^時間：${hoursAgo(72).toISOString().slice(0, 13)}`), "the source's own date, as the site's card shows it");
  assert.ok(!late.includes("推薦理由"), "the page draws no reason");
  assert.ok(!res.body.includes("<![CDATA["), "plain text, no HTML");
});

test("a picture is carried as a small WebP, and one that cannot be had or stays too large is left out", async () => {
  const icon = await readFile(new URL("../../../site/brand/sources/rss-pymnts-ai.png", import.meta.url));
  const inlined = await inlinePicture(icon, { width: 48, maxBytes: 4_000, qualities: [70, 50] }, "avatar");
  assert.match(inlined!, /^data:image\/webp;base64,[A-Za-z0-9+/]+=*$/);
  assert.ok(Buffer.from(inlined!.split(",")[1]!, "base64").length <= 4_000);
  assert.equal(await inlinePicture(icon, { width: 48, maxBytes: 10, qualities: [70] }, "avatar"), null);
  assert.equal(await inlinePicture(null, { width: 400, maxBytes: 15_000, qualities: [62] }, "thumb"), null);
});
