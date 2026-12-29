# 金非昔比

> **English summary:** [金非昔比](https://fin-ai.astonlu.com) (Financial Institution AI Daily) collects real cases of banks, insurers and securities firms adopting AI, and tracks what regulators require. A model selects, scores and summarizes articles in Traditional Chinese, with a daily digest at 8 a.m. Taipei time. Free, no sign-up. Built on the open-source [AIHOT](https://github.com/KKKKhazix/AIHOT) framework.

<a href="https://fin-ai.astonlu.com">
  <img src="docs/assets/banner.jpg" alt="金非昔比：掌握金融業如何導入 AI。右側是日報頁與手機版首頁" width="100%">
</a>

**網站：<https://fin-ai.astonlu.com>**

金非昔比每天收集金融業導入 AI 的實例，讓讀者掌握銀行、保險、證券業者把 AI 用在哪個流程、做到哪個階段、有什麼成效。監理機關對 AI 的要求也一併追蹤。文章由模型篩選、評分，寫成繁體中文摘要，每天早上 8 點出一份日報。網站免費，不用註冊。

這是 Aston Lu 的個人專案，2026 年 11 月上線。程式改自數字生命卡茲克的開源框架 [AIHOT](https://github.com/KKKKhazix/AIHOT)。

## 收什麼內容

<a href="https://fin-ai.astonlu.com">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/site-home-dark.jpg">
    <img src="docs/assets/site-home-light.jpg" alt="金非昔比首頁：上方輪播近期值得看的監理動態，下方是可依分類篩選的精選卡片" width="100%">
  </picture>
</a>

| 分類 | 內容 |
|---|---|
| **金融 AI（重點）** | 具名金融機構導入 AI 的實例，包括上線、試辦、採購、成效數字和喊停的專案 |
| 監理 | 金融監理機關、央行和國際組織對 AI 的規範、指引、裁罰與演講 |
| 產業 | 公司經營、併購、合作、一般 AI 政策，以及 AI 廠商推出的金融版產品 |
| 研究 | 論文、技術報告、產業調查與指數 |
| 觀點 | 評論、訪談和做法分享 |

一般 AI 新聞不收。金融 AI 類的文章如果寫明進度，卡片會標出導入階段：規劃中、試辦中、已上線或已喊停。

## 收錄來源

截至 2026 年 12 月 29 日，網站開啟 82 個來源。

| 類型 | 數量 | 來源 |
|---|---:|---|
| 監理機關與國際組織 | 13 | 金管會、Fed（演講、新聞稿）、英格蘭銀行（演講、新聞）、FINRA（新聞稿、公告）、SEC、OCC、FCA、ECB 銀行監理、BIS、FSB |
| 台灣媒體 | 2 | iThome、中央社產經 |
| 中國媒體 | 12 | 移動支付網、未央網、第一財經、21財經、36氪、雷峰網、量子位、機器之心、新智元、智東西、甲子光年、晚點 LatePost |
| 香港與東南亞媒體 | 3 | Fintech News 香港、新加坡、馬來西亞 |
| 銀行與支付媒體 | 7 | American Banker、ABA Banking Journal、Banking Dive、Payments Dive、PYMNTS、Tearsheet、National Mortgage News |
| 保險媒體 | 3 | Digital Insurance、InsureAI Wire、InsuranceIndustry.ai |
| 財富管理與資本市場媒體 | 3 | WealthManagement.com、Traders Magazine、AI Street |
| 金融科技媒體與電子報 | 9 | FinTech Global、The Fintech Times、Fintech Blueprint、Fintech Brainfood、Fintech Business Weekly、Net Interest、Builders in Fintech、Emerj、Stripe Blog |
| 顧問公司 | 2 | 麥肯錫中國、德勤中國 |
| Google 新聞關鍵字 | 27 | 英文 12 組、台灣 7 組、中國 7 組、香港 1 組，涵蓋銀行、保險、證券、財富管理、支付與監理 |
| X 貼文 | 1 | 金融 AI 相關貼文，由 Grok 整理後推送 |

採用或不採用的理由記在 [`industry/SOURCES.md`](industry/SOURCES.md)。

## 日報

<a href="https://fin-ai.astonlu.com/daily">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/assets/site-daily-dark.jpg">
    <img src="docs/assets/site-daily-light.jpg" alt="金融 AI 日報：左側是往期目錄，右側是當天的今日判讀與頭條" width="100%">
  </picture>
</a>

[日報](https://fin-ai.astonlu.com/daily) 開頭的「今日判讀」寫三件事：今天的變化、對台灣金融業的意義、可以先做什麼。[週報](https://fin-ai.astonlu.com/weekly) 每週一 10:00 出刊，[月報](https://fin-ai.astonlu.com/monthly) 每月 1 日 10:30 出刊，兩者都從日報彙編。

## 一篇文章怎麼進精選

<img src="docs/assets/pipeline.png" alt="流程圖：採集、預篩、兩次評分、寫作、歸組、精選、日報七個步驟，分成收集、篩選、整理、發布四個階段" width="100%">

評分看五個面向：實質份量、資訊增量、證據強度、和台灣及亞洲金融從業者的關聯，以及能不能拿來對照自家做法。金融機構的導入案例最看重證據強度。

| 來源類型 | 精選門檻 |
|---|---|
| 官方第一手來源 | 45 |
| 媒體與個人 | 47 |
| 社群轉述 | 60 |

門檻依 2026 年 11 月 30 日起兩週的 4,932 篇評分校準。招標公告、純募資、談願景和沒有具體成果的得獎稿，分數都有上限，進不了精選。評分由 AI 判斷，可能出錯，重要資訊請以原文為準。

## 訂閱與接入

全部可以匿名讀取，不需要 API Key。

| 方式 | 網址 |
|---|---|
| RSS 精選 | <https://fin-ai.astonlu.com/feed.xml> |
| RSS 日報 | <https://fin-ai.astonlu.com/feed/daily.xml> |
| MCP（讓 AI 助理直接查詢本站的介面） | `https://fin-ai.astonlu.com/api/mcp` |
| 公開 API 規格 | <https://fin-ai.astonlu.com/openapi-v1.json> |

其他 RSS 和設定步驟見 [Agent 接入頁](https://fin-ai.astonlu.com/agent)。

## 和 AIHOT 的差別

採集、評分、歸組和出刊的引擎來自 AIHOT。我在上面改了這些：

- 分類、主題、來源、提示詞和精選門檻，全部換成金融業 AI 的版本。
- 介面與模型寫出的內容改成繁體中文和台灣用語，標題、摘要和推薦理由會再檢查一次簡體字。
- 重新設計品牌、首頁和手機版面，加上導入階段與日報的「今日判讀」。
- 新增 [Google 新聞模組](modules/google-news)，把轉址連結還原成原文網址，並顯示原本的媒體名稱。
- 新增 [純文字 RSS 模組](modules/plain-feed)，讓 Power Automate 能把文章寫進 SharePoint 清單。
- 用 GitHub Actions 自動部署到 Google Cloud 主機，並從外部監看網站是否正常。

## 專案結構

| 位置 | 內容 |
|---|---|
| [`site/`](site) | 站名、文案、品牌、條款與隱私說明 |
| [`industry/`](industry) | 分類、來源、提示詞、門檻與標註樣本 |
| [`modules/`](modules) | 本站自己加的功能 |
| [`apps/`](apps)、[`packages/`](packages) | 網站、API、背景工作與共用程式，主要來自 AIHOT |
| [`deploy/gce/`](deploy/gce) | Google Cloud 主機的設定 |
| [`STATE.md`](STATE.md) | 本站現況、維運方式與待辦 |

技術組成是 Node.js 24、TypeScript、React Router、Fastify、PostgreSQL 17 和 Docker Compose。

## 在本機執行

需要 Docker、Node.js 24 和一把 Gemini API 金鑰。啟動後會抓取文章並呼叫模型，會產生模型費用。

```bash
git clone https://github.com/AstonLu/fi-ai-hot.git
cd fi-ai-hot
node scripts/init-env.ts --llm-key <你的 Gemini API 金鑰>
docker compose up -d --build
```

打開 <http://localhost:3000>。後台在 `/admin`，密碼是 `.env` 裡的 `ADMIN_PASSWORD`。換用其他模型的寫法見 [`.env.example`](.env.example)。

部署方式見 [`deploy/gce/`](deploy/gce)，程式架構見 [`docs/architecture.md`](docs/architecture.md)。`docs/` 裡多數是 AIHOT 原本的簡體文件。

## 回報問題

網站的錯誤、建議，或來源方的更正與下架請求，請開 [Issue](https://github.com/AstonLu/fi-ai-hot/issues/new/choose) 或用網站的 [反饋頁](https://fin-ai.astonlu.com/feedback)。安全漏洞請看 [SECURITY.md](SECURITY.md)。

## 致謝與授權

感謝 [數字生命卡茲克](https://github.com/KKKKhazix) 開源 AIHOT。對框架有興趣，請看 [原本的 repo](https://github.com/KKKKhazix/AIHOT)。程式依 [MIT 授權](LICENSE) 釋出，保留原作者的著作權聲明。AIHOT 的名稱與 Logo 不在授權範圍內，本站沒有使用。字型等第三方素材見 [NOTICE](NOTICE)。

網站只整理摘要和連結，原文著作權歸各來源所有。
