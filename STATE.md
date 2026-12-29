# 今非昔比（fi-ai-hot）現況

更新：2026-12-25。這份只記這個站自己的實況；本站介紹看 README，框架本身的說明看 `docs/`。

## 一句話
fin-ai.astonlu.com 上線中，只收「金融業導入 AI」，最多放寬到一般企業導入 AI；一般 AI 新聞不收。程式是 AIHOT 開源框架（MIT）的分支，站名、Logo 不用 AIHOT。

## 主機與部署
- Google Cloud 專案 `fi-ai-hot`，主機 `intel`（e2-small，us-west1-b），Docker Compose：Postgres、api、worker、web、RSSHub（只在內部網路，384 MB）、Caddy（HTTPS）。
- 合併到 main 後 Check 通過，Deploy 工作流程用 Workload Identity 登入主機，`git pull` 後在主機上 `docker compose --profile https up -d --build`，再套用 `sources.json` 的全文與門檻類別，最後確認首頁與 API 有回應。一次約 7 到 15 分鐘。
- Image 工作流程仍會把映像檔推到 ghcr，但部署沒用到；`deploy/gce/README.md` 的手動更新已改成和 Deploy 一樣在主機上 build。
- Deploy 手動任務（Actions 的 workflow_dispatch，不用登入主機）：`rescore`（重評近 N 天，會花模型費；填 `ids` 只重評指定文章）、`regroup`（`ids` 指定的文章重新判斷是不是同一件事，分數不動，會花模型費）、`eval`（拿指定分支的提示詞對 `industry/labels/` 的標註跑一遍，會花模型費，不動網站）、`refresh-copy`（近 N 天裡文字有簡體字、或精選的金融 AI 文章還沒有導入階段的，重問改過的步驟：分數不動，分類、標籤與事件歸屬會重新判斷；預設只列出，勾 `apply` 才執行並花模型費）、`fix-copy`（直接改單篇文章的標題、摘要或推薦理由，或用 `"selected": false` 把沒被認出的重複卡片移出精選，不重評；內容貼在 `candidates` 欄位的 JSON，預設只列出，勾 `apply` 才存）、`score-export`（唯讀匯出評分）、`preview`（抓候選來源，不存；可在 `candidates` 欄位直接貼 JSON 清單）、`source-health`（唯讀列出每個來源的狀態與 7 天則數）、`source-enabled`（開或關主機上的單一來源，填來源 id）、`vm-status`（不經 SSH，唯讀列出主機狀態與序列埠主控台最後幾行，SSH 連不上時用）、`vm-restart`（正常關機再開機，主機的 Google guest agent 當掉、不收 SSH 金鑰時用）。
- 存活監看：Site monitor 工作流程（`.github/workflows/site-monitor.yml`）從外面檢查網站。排程寫每 15 分鐘，但 GitHub 會漏掉大半（2026-12-24 上線後 7 小時只自動跑了 1 次），不能指望它準時；所以每次 Deploy 結束也會跑一次，另外有一個不在 GitHub 上的排程每天 08:37、13:37、19:37 直接讀首頁與 `/feed/plain.xml`，並轉告開著的監看 issue。首頁或資料介面連續 5 分鐘都失敗、超過 12 小時沒有新文章、最近一次部署失敗，各開一張標籤 `site-monitor` 的 issue，已開著就不再開，恢復後自動關閉。手動執行選 `drill` 可演練，不影響網站。

## 檢查與合併
- 每個 PR 跑 Check（typecheck、測試、網頁測試、Docker 啟動）與 Cold read（Claude Haiku 只讀 diff 寫摘要，再和 PR 說明比對，不一致就失敗）。main 有 GitHub ruleset「Cold read」，不能直接推 main，要開 PR。
- Aston 的規則：檢查全過就可以合併，不用再問他。
- Dependabot 的 PR：由它觸發的檢查拿不到金鑰，Cold read 一定失敗，手動重跑也一樣。做法是核對後把 PR 說明改寫成我們平常的格式（不留 release notes），檢查就改用我們的身分重跑；Check 與 Cold read 都過就合併那個 PR。
  - 改說明前要全部成立：PR 作者與每個 commit 的作者都是 `dependabot[bot]`、簽章有效、分支在本 repo；只動 `package.json`（只改版本號）、`package-lock.json`（`resolved` 都在 registry.npmjs.org），或 workflow 裡 `uses: …@sha` 那一行，而且新 sha 就是該官方 repo 那個版本 tag 的 commit。
  - 把核對過的 head sha 寫進說明，合併時也帶上它（REST 合併的 `sha` 參數），變了就不會合併。Dependabot rebase 之後重新核對，再改一次說明；說明有變才會重跑。
  - 都成立但改了說明仍讀不到金鑰：用我們的身分手動啟動 `gh workflow run cold-read.yml --ref <Dependabot 分支> -f pr=<n>`。
  - 有一項不成立、要另外改程式，或上面兩種都不行：在自己的分支重做一個 PR（PR #54 就是這樣合併的），不要推 Dependabot 的分支。
  - 改說明與手動啟動依據 GitHub 文件（限制只看觸發的人是不是 Dependabot），2026-12-24 時沒有開著的 Dependabot PR 可試；第一次用過後把結果寫回這裡。
- Cold read 的步驟與腳本在 `.github/actions/cold-read/`，這是唯一一份：personal-cfo-dashboard 用 `AstonLu/fi-ai-hot/.github/actions/cold-read@<sha>` 呼叫它，新 repo 照該資料夾的 README 接上即可。改這份等於改所有 repo 的檢查，別的 repo 要換新 sha 才會用到。
- Cold read 失敗多半是說明漏寫或寫錯：改說明會自動重跑。2026-12-15 起 21 次裡 7 次失敗（另 4 次是同一 PR 連續觸發被取消），其中 5 次在建這個檢查的 PR #35 本身（早期換過 GitHub Models、Gemini 兩種審查模型）。另 2 次同一個 commit 改說明後就通過：PR #37 說明寫 21財經留在候選，實際刪了其中「金融科技」頻道，是說明不清；PR #39 是誤判，比對模型以為 `'"$RUN_ENV"'` 的引號會讓所有任務失敗，其實這段只是把變數接進 SSH 指令字串，之後各任務都正常。檢查標準沒有放寬。

## 套件漏洞
2026-12-24 `npm audit`：0 critical、6 high、1 moderate，全部來自下面兩個沒有相容修補版的套件，已接受。
- `domutils` 3.2.2（cheerio 1.2.0 與 linkedom 的 htmlparser2 10 底下；audit 連帶把 `cheerio`、`cheerio-select`、`css-select`、`htmlparser2`、`linkedom` 列為 high）：3.x 沒有修補版。不要用 overrides 換成 4.x：4.x 不再匯出 `isTag`，cheerio 的選擇器會全部壞掉。特製的深層巢狀網頁可能讓解析變慢或堆疊溢位（用 2 萬層標記試過，會溢位）；溢位只讓該來源那次抓取失敗，要被抓到也得先是我們自己選的來源。沒有擋的是直接解析原始網頁的地方（例如 `sources/web-list.ts`）；內文清洗（sanitize-html）在 1000 層就停。linkedom 沒有用到這個 3.2.2，它的選擇器走已修補的 4.1.2。
- `css-what` 6.2.2（cheerio 底下）：6.x 沒有修補版。要由外部控制 CSS 選擇器才會發生，本站交給 cheerio 的選擇器只來自程式碼與來源設定。
- 等 cheerio 出新版再重看。

## 來源
- `industry/sources.json` 80 筆、50 筆開啟；主機資料庫另有在後台手動加的 Google 新聞查詢，以 `source-health` 為準。
- 2026-12-22 03:32 UTC `source-health`：主機上 110 個來源、83 個開啟；75 個正常，6 個偶發失敗（4 個 Google 新聞查詢回 429，21財經、德勤中國逾時），1 個持續失敗：金管會新聞稿 RSS 從 2026-12-18 起連續 17 次 HTTP 403。之後改讀台灣機房抓的結果（`json-fsc-news-tw-relay`，見 `industry/SOURCES.md`），舊的 `rss-fsc-news` 2026-12-22 關閉。grok-x 是外部推送，沒有抓取狀態。
- 新來源流程：先用 Deploy 的 `preview` 試抓，抓得到、切題的才寫進 `sources.json`；合併後自動匯入。採用與不採用的理由記在 `industry/SOURCES.md`。
- 中國：RSSHub 路由（移動支付網、雷峰網金融科技、量子位金融、36氪、第一財經、晚點、德勤、麥肯錫中國、21財經）、官網 RSS（未央網、智東西）、甲子光年網頁列表、機器之心與新智元（公開 Wechat2RSS）、7 個簡中 Google 新聞查詢。零壹財經從主機連不上；WeRSS 要掃碼登入微信，不部署，也不用 Aston 自己的微信。
- 香港：1 個繁中 Google 新聞查詢。南華早報、財新、香港經濟日報、明報試過沒加（理由見 `industry/SOURCES.md`）。

## 評分
- 模型與提示詞在 `site/models.ts`、`industry/prompts/`；門檻在 `industry/selection.ts`，2026-12-14 用兩週 4,932 篇評分重校（PR #32、#33）。2026-12-24 只改提示詞、門檻沒動（PR #65）：招標與採購公告最高 35、純募資最高 20、沒有數字的合作稿與展會稿最高 43；金融機構開放或封鎖外部 AI 代理算金融業導入；具體的監理要求有保底。同日再改得獎稿（Aston 的規則：得獎、名次、榜單算雜訊，正文講到具體 AI 導入的照留）：正文要有一個 AI 系統寫出誰在用、用在哪個流程、用起來的規模或成效，否則最高 35；課程數、得獎數、集團 Token 用量、非 AI 得獎項目的數字都不算。2026-12-25 補一項：只說平台用了 AI 或模型、沒寫 AI 負責哪個動作時，整個平台的客戶數、業績貢獻、事件數也不算（起因是中信銀行與中信集團的得獎稿）。
- 關於頁「怎麼評分」的說明在 `site/site.ts` 的 `ABOUT.scoring`：門檻數字直接取自 `industry/selection.ts`；上限、面向是手寫的，改評分提示詞時要一起對。
- 改門檻或提示詞後要重評，用 Deploy 的 `rescore`，會花模型費。
- 重評、重新分群會讓文章暫時離開精選再回來；`/feed/plain.xml` 與 `/feed/sharepoint.xml` 的時間固定在第一次進精選的時間（取自 `selected_ledger`），不會變成重跑那天。以前跑亂的日期，重新發布那篇就會改回：用 `fix-copy` 帶 `"selected": null`，不花模型費。

## 卡片與首頁
- 排列依據是收進本站的時間（同一件事取第一篇），卡片也印這個時間；發布日早於收錄日的印「發布 12月23日」，事件更早的印「事件 10月30日」。
- 導入階段（規劃中、試辦中、已上線、已喊停）：結構抽取步驟在原文明示時多給一個標籤（`industry/taxonomy.ts` 的 `STAGES`），只用在金融 AI 類，顯示在卡片左下角，不進標籤列。2026-12-24 以前收錄的要跑 `refresh-copy` 才有。
- 標題、摘要、推薦理由寫完會查簡體字（`industry/wording.ts`），有就讓模型改一次。日報導語、事件綜述沒有這道檢查。
- 來源的預設圖、自家標誌不當封面：網址樣式列在 `site/site.ts` 的 `POLICY.notCovers`，看到新的就加。
- 手機首屏是一張可滑動的圖片頭條（`HeroPhone.tsx`），沒有圖的用橘底大標；手機一般卡片的圖是右側縮圖。桌機沿用原本的橘色輪播。沒採用的兩版截圖在專案檔案 `fi-ai-hot-ui/`。
- `industry/labels/`：2026-12-24 由 Fable 5.2 依 Aston 的範圍規則標的 291 篇與 174 對重複樣本（12-14 到 12-24 的精選 195 篇、低於門檻的 56 篇，加 11-26 到 12-24 的得獎稿與對照 40 篇）。12-25 再加 11 篇與 7 對（中信得獎稿 6 篇、易鑫、匯豐與美國銀行封鎖或限制 AI 代理的重複卡片）。Aston 覺得哪篇標錯，改那一行的 `decision` 或 `relation` 就好。

## 待辦
- 公司（凱基）那邊拿得到文章：2026-12-22 Aston 改成只要公司端拿得到資料，不一定要開這個網址。站上加了 `/feed/plain.xml`（模組 `modules/plain-feed`）：連結指向原文、內容是純文字摘要加推薦理由與分數、時間是收進本站的時間，給 Power Automate 的 RSS 觸發寫進 SharePoint 清單。Power Automate 從微軟雲端抓，不經公司網路；公司租用戶若封鎖 RSS 連接器就停，不繞。2026-12-24 起 Aston 的 SharePoint 清單「金融業AI新聞」已在收資料，他要頁面更像原站卡片牆（含來源圖示與封面，不要頂部輪播、推薦理由與日報）。為此加 `/feed/sharepoint.xml`（同模組 `sharepoint.ts`）：最新 30 則，摘要後接一行 `〔金非昔比〕`，再列分類、來源、分數、時間，以及內嵌的 base64 WebP 來源圖示（48px，≤4 KB）與封面（400px，≤15 KB，超過就不放）；SharePoint HTML 頁面只能顯示 base64 或同網域圖片，所以圖片隨 RSS 走。整份每 10 分鐘最多重做一次。頁面檔不在 repo，在專案檔案 `fi-ai-hot-sharepoint/`。

2026-12-08 三方評鑑留下的，未逐項重新確認：
- 同一事件去重：2026-12-24 PR #65 起，同一場展會的綜述與同一項決定的隔日整理會合成一張卡片；174 對標註裡認出的重複從三成升到近八成，沒有誤併。還會漏的是「一篇同時講兩件事」和「多家銀行的趨勢稿」；同一天試過為此再加兩句規則，認出數沒有增加，沒採用。漏網的用 Deploy 的 `fix-copy` 移出精選。
