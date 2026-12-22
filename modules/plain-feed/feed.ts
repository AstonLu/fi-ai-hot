// A feed for tools that copy each entry into fields, such as Power Automate's RSS trigger writing a
// SharePoint list: <link> is the original report (the reader may not reach this site), <description> is
// plain text (the summary, then why it was picked and its score), and <pubDate> is when the item was
// published here, so a reader that only takes entries newer than its last check never misses one picked
// after its source's own date. The same 50 selected items as /feed.xml.
import { feedCategoryLabelIn, toPublicApiCategory } from "@aihot/contracts/taxonomy";
import { SITE } from "@aihot/site";
import { sql } from "@aihot/backend/db";
import { escapeXml } from "@aihot/backend/lib/text";
import { PUBLIC_ITEM_COLUMNS } from "@aihot/backend/publication/items";
import { siteUrl } from "@aihot/backend/publication/links";
import { publicSourceName } from "@aihot/backend/publication/rules";
import { seatedCondition } from "@aihot/backend/publication/scope";

export const PLAIN_FEED_PATH = "/feed/plain.xml";
const ITEMS_KEPT = 50;

interface Row {
  id: string; title: string; summary: string | null; url: string; category: string | null;
  published_at: Date | null; source_name: string; reason: string | null; score: string | number | null; listed_at: Date;
}

function description(r: Row): string {
  const why = r.reason?.trim();
  const score = r.score === null ? null : Math.round(Number(r.score));
  const pick = why ? `推薦理由：${why}${score === null ? "" : `（分數 ${score}）`}` : score === null ? "" : `分數 ${score}`;
  return [r.summary?.trim() ?? "", pick, `來源：${publicSourceName(r.source_name)}`].filter(Boolean).join("\n");
}

export async function plainFeed(now = new Date()): Promise<string> {
  const rows = await sql<Row[]>`
    SELECT ${PUBLIC_ITEM_COLUMNS}, p.reason, p.score, p.visible_after AS listed_at
    FROM publications p JOIN sources s ON s.id = p.source_id
    WHERE ${seatedCondition(now)}
    ORDER BY p.visible_after DESC, p.article_id DESC LIMIT ${ITEMS_KEPT}`;
  const items = rows.map((r) => {
    const category = toPublicApiCategory(r.category);
    return `    <item>
      <title>${escapeXml(r.title)}</title>
      <link>${escapeXml(r.url)}</link>
      <description>${escapeXml(description(r))}</description>${category ? `\n      <category>${escapeXml(feedCategoryLabelIn(category, "zh"))}</category>` : ""}
      <pubDate>${r.listed_at.toUTCString()}</pubDate>
      <guid isPermaLink="false">${escapeXml(r.id)}</guid>
    </item>`;
  });
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${SITE.name} — 精選（純文字）`)}</title>
    <link>${escapeXml(siteUrl("/"))}</link>
    <description>${escapeXml(`最新 ${ITEMS_KEPT} 則精選，連結指向原文，內容是純文字的摘要與推薦理由，時間是收進本站的時間，供自動流程寫進清單或表格。`)}</description>
    <language>zh-TW</language>
    <atom:link href="${escapeXml(siteUrl(PLAIN_FEED_PATH))}" rel="self" type="application/rss+xml" />
    <ttl>30</ttl>
${items.join("\n")}
  </channel>
</rss>
`;
}
