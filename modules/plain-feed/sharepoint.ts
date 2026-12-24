// A feed for a SharePoint page that cannot reach this site: Power Automate's RSS trigger copies each entry
// into a SharePoint list, and an HTML page in SharePoint (sandboxed, no outbound requests, pictures only as
// base64 or from its own domain) draws the list as this site's card board. So <description> carries what a
// card draws as plain text lines, the pictures included as small base64 WebP: the summary, then a marker
// line, then 分類／來源／分數／時間 and the source icon and cover. Nothing in it is HTML or runs; the page
// reads each value as text and takes a picture only when it starts with `data:image/webp;base64,`.
// <link> is the original report and <pubDate> is when the item was published here, as in /feed/plain.xml.
import { readFile } from "node:fs/promises";
import sharp from "sharp";
import { CATEGORY_LABELS, toPublicApiCategory } from "@aihot/contracts/taxonomy";
import { SITE } from "@aihot/site";
import { sql } from "@aihot/backend/db";
import { escapeXml } from "@aihot/backend/lib/text";
import { produceImage } from "@aihot/backend/media/images";
import { PUBLIC_ITEM_COLUMNS, SOURCE_REF_COLUMNS } from "@aihot/backend/publication/items";
import { siteUrl } from "@aihot/backend/publication/links";
import { publicSourceName, relayedOutlet } from "@aihot/backend/publication/rules";
import { seatedCondition } from "@aihot/backend/publication/scope";

export const SHAREPOINT_FEED_PATH = "/feed/sharepoint.xml";
/** Each entry carries up to ~22 KB of pictures, and the list keeps every entry: fewer than the plain feed. */
const ITEMS_KEPT = 30;
/** The line between the summary and the fields, so a summary that says 分類： is never read as one. */
export const FIELDS_MARKER = "〔金非昔比〕";
/** Cards draw a cover about 300 px wide; at most this many bytes, else the card goes without. */
const COVER = { width: 400, maxBytes: 15_000, qualities: [62, 50, 40, 32] };
const ICON = { width: 48, maxBytes: 4_000, qualities: [70, 50] };
const IMAGE_TIMEOUT_MS = 8_000;
/** The trigger checks every half hour at the most; the pictures are cut again at most every ten minutes. */
const REBUILD_MS = 10 * 60_000;

interface Row {
  id: string; source_id: string; title: string; summary: string | null; url: string; category: string | null;
  published_at: Date | null; source_name: string; source_kind: string; source_config: Record<string, unknown>;
  author: string | null; post_author: string | null; source_icon_url: string | null; outlet_icon_url: string | null;
  score: string | number | null; listed_at: Date; cover_url: string | null;
}

/** The site's own copies of source icons (site/brand/sources/<source id>.png), which its cards show first. */
const OWN_ICONS = new URL("../../site/brand/sources/", import.meta.url);

async function ownIcon(sourceId: string): Promise<Buffer | null> {
  if (!/^[\w-]+$/.test(sourceId)) return null;
  return readFile(new URL(`${sourceId}.png`, OWN_ICONS)).catch(() => null);
}

/**
 * A picture as a small base64 WebP, or null when it cannot be had in time or stays too large. `from` is the
 * picture's address, fetched through the site's image cache, or the picture itself.
 */
export async function inlinePicture(from: string | Buffer | null, size: typeof COVER, mode: "thumb" | "avatar"): Promise<string | null> {
  if (!from) return null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const prepared = typeof from !== "string" ? { body: from, type: "image/png" } : await Promise.race([
      produceImage(from, mode),
      new Promise<null>((resolve) => { timer = setTimeout(() => resolve(null), IMAGE_TIMEOUT_MS); }),
    ]);
    if (!prepared || !prepared.type.startsWith("image/")) return null;
    for (const quality of size.qualities) {
      const webp = await sharp(prepared.body, { animated: false }).resize({ width: size.width, withoutEnlargement: true })
        .flatten({ background: "#ffffff" }).webp({ quality, effort: 4 }).toBuffer();
      if (webp.length <= size.maxBytes) return `data:image/webp;base64,${webp.toString("base64")}`;
    }
    return null;
  } catch {
    return null;
  } finally {
    clearTimeout(timer);
  }
}

/** Runs `work` over `items` with at most `limit` at a time, keeping their order. */
async function mapLimited<T, R>(items: readonly T[], limit: number, work: (item: T) => Promise<R>): Promise<R[]> {
  const out: R[] = new Array(items.length);
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, async () => {
    while (next < items.length) {
      const i = next++;
      out[i] = await work(items[i]!);
    }
  }));
  return out;
}

async function entry(r: Row): Promise<string> {
  const outlet = relayedOutlet({ kind: r.source_kind as never, config: r.source_config as never }, r.author, r.post_author);
  const [icon, cover] = await Promise.all([
    inlinePicture(outlet ? r.outlet_icon_url : (await ownIcon(r.source_id)) ?? r.source_icon_url, ICON, "avatar"),
    inlinePicture(r.cover_url, COVER, "thumb"),
  ]);
  const category = toPublicApiCategory(r.category);
  const score = r.score === null ? null : Math.round(Number(r.score));
  const fields = [
    category ? `分類：${CATEGORY_LABELS[category]}` : "",
    `來源：${outlet ?? publicSourceName(r.source_name)}`,
    score === null || !Number.isFinite(score) ? "" : `分數：${score}`,
    `時間：${(r.published_at ?? r.listed_at).toISOString()}`,
    icon ? `來源圖示：${icon}` : "",
    cover ? `封面：${cover}` : "",
  ].filter(Boolean);
  const text = [r.summary?.trim() ?? "", FIELDS_MARKER, ...fields].filter(Boolean).join("\n");
  return `    <item>
      <title>${escapeXml(r.title)}</title>
      <link>${escapeXml(r.url)}</link>
      <description>${escapeXml(text)}</description>
      <pubDate>${r.listed_at.toUTCString()}</pubDate>
      <guid isPermaLink="false">${escapeXml(r.id)}</guid>
    </item>`;
}

export async function sharePointFeed(now = new Date()): Promise<string> {
  const rows = await sql<Row[]>`
    SELECT ${PUBLIC_ITEM_COLUMNS}, ${SOURCE_REF_COLUMNS}, p.score, p.visible_after AS listed_at,
      CASE WHEN p.channel = 'news' AND NOT p.suppress_original THEN coalesce(a.cover, (
        SELECT m FROM jsonb_array_elements(a.media) m
        WHERE m->>'kind' = 'image' AND coalesce((m->>'width')::numeric, 800) >= 480 LIMIT 1)) ->> 'url' END AS cover_url
    FROM publications p JOIN sources s ON s.id = p.source_id JOIN articles a ON a.id = p.article_id
    WHERE ${seatedCondition(now)}
    ORDER BY p.visible_after DESC, p.article_id DESC LIMIT ${ITEMS_KEPT}`;
  const items = await mapLimited(rows, 4, entry);
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(`${SITE.name} — 精選（SharePoint 卡片用）`)}</title>
    <link>${escapeXml(siteUrl("/"))}</link>
    <description>${escapeXml(`最新 ${ITEMS_KEPT} 則精選，連結指向原文。內容是純文字的摘要，接著一行 ${FIELDS_MARKER}，再列分類、來源、分數、時間，以及內嵌的來源圖示與封面小圖，供 Power Automate 寫進 SharePoint 清單，由 SharePoint 頁面排成卡片。`)}</description>
    <language>zh-TW</language>
    <atom:link href="${escapeXml(siteUrl(SHAREPOINT_FEED_PATH))}" rel="self" type="application/rss+xml" />
    <ttl>30</ttl>
${items.join("\n")}
  </channel>
</rss>
`;
}

let built: { at: number; xml: Promise<string> } | null = null;

/** The feed, built at most once per REBUILD_MS: cutting thirty pictures is the slow part. */
export function cachedSharePointFeed(nowMs = Date.now()): Promise<string> {
  if (!built || nowMs - built.at >= REBUILD_MS) {
    const xml = sharePointFeed(new Date(nowMs));
    built = { at: nowMs, xml };
    xml.catch(() => { if (built?.xml === xml) built = null; });
  }
  return built.xml;
}
