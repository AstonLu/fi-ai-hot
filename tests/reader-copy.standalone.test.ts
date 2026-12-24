// Failures guarded: copy written in simplified Chinese reaches readers (2026-12-24: whole reasons and summaries),
// or a word Taiwan writes too is sent back; a stage of adoption on a report outside its category, or two on one.
import assert from "node:assert/strict";
import { test } from "node:test";
import { stageOf } from "@aihot/contracts/taxonomy";
import { normalizeTags } from "@aihot/backend/editorial/vocabulary";
import { wordingProblems } from "@aihot/backend/editorial/wording";

test("simplified Chinese goes back to be changed; Taiwan's own words do not", () => {
  const copy = (summaryZh: string) => wordingProblems({ titleZh: "標題", summaryZh, reasonZh: null });
  assert.ok(copy("高盛正在讨论将年度初级银行家招聘削减至少10%").length > 0);
  assert.equal(copy("廈門銀行將訪前一頁紙列為刚性要求").length, 1, "one character is enough");
  assert.deepEqual(copy("台新銀行獲獎，占比逾三成，群益、后里分行與佣金、雇主、諮詢、批准、只要、面對、干預、秘書、床位、恒生、涂姓主委、厘清、海淀"), []);
});

test("a report has one stage at most, last among its tags, in its own category only", () => {
  const many = ["AI 導入案例", "Agent", "資安", "風控/反詐", "客服/對話", "成本/ROI", "已上線", "試辦中"];
  assert.deepEqual(normalizeTags(many, "fin-ai"), [...many.slice(0, 5), "已上線"]);
  assert.deepEqual(normalizeTags(["行業動態", "已上線"], "industry"), ["行業動態"]);
  assert.equal(stageOf({ category: "fin-ai", tags: ["AI 導入案例", "試辦中"] }), "試辦中");
  assert.equal(stageOf({ category: "fin-ai", tags: ["AI 導入案例"] }), null);
});
