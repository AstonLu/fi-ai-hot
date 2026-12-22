// /feed/plain.xml: an entry links to the original report, says in plain text what it is and why it was
// picked, and is dated when it was published here, newest first, so a tool that takes entries newer than
// its last check still gets one picked after its source's own date. Items not selected stay out.
import { tag } from "../../../tests/setup.ts";
import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { closeDb, sql } from "@aihot/backend/db";
import { installModules } from "@aihot/backend/modules";
import { buildApp } from "../../../apps/api/src/app.ts";
import { plainFeedModule } from "../server.ts";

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
