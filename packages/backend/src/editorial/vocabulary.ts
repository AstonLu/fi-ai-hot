// Tag normalization and company identity over the industry pack's vocabulary (industry/taxonomy.ts),
// which the topics (industry/topics.json) are built on.
import { CATEGORIES, CATEGORY_TAGS, ENTITIES, ENTITY_TAGS, RELEASE, STAGES, TAG_SYNONYMS, TOPIC_TAGS } from "@aihot/industry/taxonomy";

export { CATEGORY_TAGS, ENTITIES, ENTITY_TAGS, ITEM_TYPES, TOPIC_TAGS } from "@aihot/industry/taxonomy";

const STAGE_TAGS: readonly string[] = STAGES?.tags.map((s) => s.tag) ?? [];
const ALLOWED_TAGS = new Set<string>([...CATEGORY_TAGS, ...TOPIC_TAGS, ...ENTITY_TAGS, ...STAGE_TAGS]);

/**
 * Known tags only, synonyms mapped, duplicates dropped, at most six; the category tag goes first, and a
 * list without one gets the pack's last category tag (其他). A stage (STAGES) comes last, one at most and
 * only in its category.
 */
export function normalizeTags(v: unknown, articleCategory: string | null = null): string[] {
  const raw = Array.isArray(v) ? v : typeof v === "string" ? v.split(/[,，]/g) : [];
  const tags: string[] = [];
  for (const x of raw) {
    const t = String(x ?? "").trim().replace(/^#/, "");
    const tag = TAG_SYNONYMS[t] ?? TAG_SYNONYMS[t.toLowerCase()] ?? t;
    if (tag && ALLOWED_TAGS.has(tag) && !tags.includes(tag)) tags.push(tag);
  }
  const isCategory = (t: string) => (CATEGORY_TAGS as readonly string[]).includes(t);
  const categoryIndex = tags.findIndex(isCategory);
  const category = categoryIndex >= 0 ? tags[categoryIndex]! : CATEGORY_TAGS[CATEGORY_TAGS.length - 1]!;
  const stage = articleCategory === STAGES?.category ? tags.filter((t) => STAGE_TAGS.includes(t)).slice(0, 1) : [];
  return [...[category, ...tags.filter((t) => t !== category && !STAGE_TAGS.includes(t))].slice(0, 6 - stage.length), ...stage];
}

/** The structure prompt's rule on stages; nothing for a pack without them. */
export const STAGE_RULE = STAGES
  ? `category 為 ${STAGES.category} 且原文明示導入階段時，標籤最後最多再加一個階段：${STAGES.tags.map((s) => `「${s.tag}」（${s.guide}）`).join("、")}。多項用途的階段不同時，取標題所指的那一項；只說「將」「擬」「預計」的不算已上線；原文沒說或判斷不了就不加，不從語氣推測。`
  : "";

/** The category boundaries the structure step reads, one line per category. */
export const CATEGORY_GUIDE = CATEGORIES.map((c) => `- ${c.key}（${c.label}）：${c.guide}`).join("\n");

/** The industry's headline launch (RELEASE): narrower than its category, which also holds prices and benchmarks. */
export const isRelease = (category: string | null, tags: readonly string[]) => RELEASE !== null && category === RELEASE.category && tags.includes(RELEASE.tag);

/** Every name the vocabulary knows a company by. */
export const entityNames = (e: (typeof ENTITIES)[string]) => [e.name, ...e.aliases, ...(e.orgNames ?? []), ...(e.otherNames ?? [])];

const key = (value: string) => value.normalize("NFKC").trim().toLowerCase().replace(/\s+/g, "");
/** Exact entity/alias only: mentions embedded in a sentence are not ownership. */
export function entityIdentity(value: string | null | undefined): string | null {
  if (!value?.trim()) return null;
  const normalized = key(value);
  const matches = Object.entries(ENTITIES).filter(([id, entity]) => [id, ...entityNames(entity)].some((alias) => key(alias) === normalized));
  return matches.length > 1 ? null : matches[0]?.[0] ?? null;
}
