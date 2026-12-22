# 來源說明

`sources.json` 共 80 個來源，50 個預設開啟（2026-12-22）。下面「AI」到「Google 新聞搜尋」是 2026-11 第一批的說明；之後加的來源都先在主機預覽過，記在「RSSHub 與候選來源」。主機上每個來源的實際狀態用 Deploy 的 `source-health` 任務看。

## AI
- `json-aihot-selected`：直接讀 aihot.news 公開 API 的精選（`/api/v1/items?mode=selected&window=24h`），每小時一次，原文連結當作條目網址，跟自己的官方來源可以去重。上線前請先讀 aihot.news 的使用條款，確認允許這樣轉用；回應裡的 attribution 欄位建議保留。
- 原本範本附的 18 個官方 AI 部落格照留，T1 的那幾個能讓官方一手消息優先當代表稿。

## 金融業 AI 導入
- 監理：Fed 演講與新聞稿（開啟）、Bank of England、FSB、BIS（關閉，網址待確認）、金管會新聞稿（網頁列表，選擇器是猜的，關閉）。
- 國際媒體：Banking Dive、PYMNTS（開啟）；Finextra、Fintech Futures、The Financial Brand、Payments Dive、Insurance Journal（關閉）。2026-11-26 重測：Finextra、Fintech Futures、The Financial Brand 從本機和主機都被 Cloudflare 擋（HTTP 403），不繞過；Payments Dive 回 200，但近 30 天 10 則沒有一則講 AI。這四個維持關閉。
- 電子報：Fintech Business Weekly、Net Interest、Fintech Brainfood（開啟）、This Week in Fintech（關閉）。只收公開版，付費全文之後走 Gmail 標籤轉進來。
- 台灣：iThome（舊的 `rss-ithome` 在主機上是關閉的，2026-12-20 另開 `rss-ithome-tw`）、數位時代（官方 RSS 404，RSSHub 路由 0 則，沒加）。

## Google 新聞搜尋
金融業導入 AI 的案例以英文報導最多、最早，台灣金控、銀行、保險的中文報導次之，日文選用。這些都靠 Google 新聞搜尋的 RSS 補上。在後台新增 `rss` 來源，`feedUrl` 填搜尋網址：`https://news.google.com/rss/search?q=<查詢，URL 編碼>&<語言參數>`。`when:7d` 的冒號不要編碼。

| 語言 | 語言參數 |
|---|---|
| 英文 | `hl=en-US&gl=US&ceid=US:en` |
| 繁中 | `hl=zh-TW&gl=TW&ceid=TW:zh-Hant` |
| 日文 | `hl=ja&gl=JP&ceid=JP:ja` |

建議的查詢（2026-11-26 實測，7 天內各有幾則到六十幾則；券商的查詢量少但準）：

| ID | 查詢 | 建議 |
|---|---|---|
| `gnews-en-bank-genai` | `bank "generative AI" when:7d` | 開 |
| `gnews-en-bank-agentic` | `bank ("AI agent" OR agentic) when:7d` | 開 |
| `gnews-en-big-banks-ai` | `(JPMorgan OR "Goldman Sachs" OR "Morgan Stanley" OR Citi OR "Bank of America" OR HSBC OR "Wells Fargo") ("generative AI" OR "AI agent" OR agentic OR "AI tool" OR "AI assistant") when:7d` | 開 |
| `gnews-en-insurer-ai` | `insurer ("generative AI" OR "AI agent" OR agentic) when:7d` | 開 |
| `gnews-en-wealth-ai` | `("wealth management" OR "asset manager") AI when:7d` | 開 |
| `gnews-en-agentic-payments` | `("agentic payments" OR "agentic commerce") (Visa OR Mastercard OR PayPal OR Stripe OR bank) when:7d` | 開 |
| `gnews-fhc-ai` | `金控 AI when:7d` | 開 |
| `gnews-bank-genai` | `銀行 生成式AI when:7d` | 開 |
| `gnews-insurance-ai` | `保險 AI 導入 when:7d` | 開 |
| `gnews-ja-bank-genai` | `銀行 生成AI when:7d` | 選用 |
| `gnews-ja-megabanks-genai` | `(三菱UFJ OR 三井住友 OR みずほ OR りそな) 生成AI when:7d` | 選用 |
| `gnews-ja-insurer-ai` | `(損保 OR 生保 OR 東京海上 OR 第一生命) AI 導入 when:7d` | 選用，雜訊較多 |
| `gnews-en-broker-ai-agents` | `("agentic trading" OR "AI trading agent" OR "AI agents" OR "AI assistant") (Robinhood OR Schwab OR "Interactive Brokers" OR eToro OR Webull OR Public.com OR "E*Trade") when:7d` | 開（券商） |
| `gnews-en-capital-markets-ai` | `("trading desk" OR "capital markets" OR "equity research") ("generative AI" OR "AI agent" OR agentic) when:7d` | 開（券商） |
| `gnews-tw-broker-genai` | `(證券 OR 券商) (導入 OR 推出 OR 上線) 生成式AI when:7d` | 開（券商） |
| `gnews-tw-brokers-ai` | `(凱基證 OR 元大證 OR 富邦證 OR 永豐金證 OR 國泰證 OR 群益 OR 統一證) (生成式AI OR AI助理 OR AI客服 OR AI理專 OR 導入AI) when:7d` | 開（券商） |
| `gnews-ja-brokers-ai` | `(野村 OR 大和証券 OR SBI証券 OR 楽天証券 OR マネックス OR 松井証券) (生成AI OR AIエージェント) (導入 OR 活用 OR 実証) when:7d` | 選用（券商） |
| `gnews-en-asia-banks-genai` | `(DBS OR OCBC OR UOB OR "Standard Chartered" OR "HDFC Bank" OR ICICI OR Mizuho) ("generative AI" OR "AI agent" OR agentic) when:7d` | 開 |
| `gnews-en-credit-union-ai` | `"credit union" ("generative AI" OR "AI agent" OR agentic) when:7d` | 開 |
| `gnews-en-fintech-launch-ai` | `fintech (launches OR "rolls out") ("AI agent" OR "generative AI") when:7d` | 開，雜訊較多 |
| `gnews-en-regulators-ai` | `(FCA OR OCC OR FINRA OR MAS OR HKMA) ("AI agent" OR "generative AI") (bank OR banks OR insurers) when:7d` | 開（監理） |
| `gnews-tw-insurers-genai` | `(壽險 OR 產險) (生成式AI OR AI理賠 OR AI核保) when:7d` | 開，量少 |
| `gnews-tw-banks-ai-agent` | `(國銀 OR 金控 OR 銀行業) (AI代理 OR AI助理 OR 智能客服) when:7d` | 開 |

上表最後 6 個寫在 `sources.json`，主機更新時自動匯入；前面的是在後台手動新增的。最後 6 個 2026-11-26 用上面的網址實測（則數／切題）：亞洲銀行 40／21、信用合作社 18／10、金融科技上線 22／14、監理機關 43／28、壽險產險 7 天 2 則、30 天 7／6、銀行 AI代理 38／22（不少是同一則路透報導的轉載，事件歸組會併成一則）。亞洲銀行和信用合作社剛過一半，跑兩週後看精選通過率，太低就關掉。同一個查詢把括號寫成 `%28` `%29` 時，Google 回的則數不同，要以實際填進去的網址為準。

- 只寫公司名加 AI 的查詢（例如只列大銀行或券商名稱）會混進大量股市評論和 AI 主題 ETF，要再加「generative AI」「AI agent」「生成式AI」「導入」這類詞收窄。
- 「證券 AI」「金管會 AI」「メガバンク AI」「broker-dealer AI」實測多半是 AI 股市、券商研報、裁罰新聞或不相關的同名詞，不建議開。
- `(銀行 OR 金控) (AI代理 OR AI助理 OR 智能客服) 導入` 實測 32 則只有 15 則切題，多是 AI 代理人職缺和一般企業導入，改用上表的 `gnews-tw-banks-ai-agent`。
- 同一篇文章被幾個查詢同時抓到時，用原文網址去重，只算一篇。

例如第一個查詢的採集配置：

```json
{ "feedUrl": "https://news.google.com/rss/search?q=bank+%22generative+AI%22+when:7d&hl=en-US&gl=US&ceid=US:en" }
```

`modules/google-news/` 會自動處理 `news.google.com` 的訂閱：
- 每則的連結是 Google 的轉址頁。模組把它還原成原文網址，用原文網址當條目網址和去重鍵；同一篇文章從 iThome 等來源進來時算同一篇。
- 標題去掉 Google 加的「 - 媒體名」，媒體名記成作者。Google 的描述只是標題加媒體名，不留。
- 卡片（列表、首頁輪播、事件頁、日報）顯示媒體名和它的首字圖示，不顯示搜尋的來源名；沒有媒體名時才顯示來源名。
- 每則只還原一次，結果存在 `google_news_links`，30 天後刪除。每輪最多還原 40 則新連結（每則 2 個請求），其餘下一輪再還原。
- 還原失敗的條目這一輪不收，下一輪再試。這一輪要還原的新連結全部失敗、而且不只一則時，整輪算失敗，後台會顯示原因。
- 原文網站擋自動程式（例如天下雜誌的 Cloudflare）時，不繞過；文章只用標題做預篩，預篩規則允許只有標題的條目 PASS。

Google 新聞 RSS 的版權聲明寫明只供個人、非商業的閱讀器使用。這個站只顯示標題、摘要和原文連結；上線前請自己確認可以接受。

## RSSHub 與候選來源
沒有自己 RSS 的中國、香港媒體和顧問公司網站，走同一台主機上的 RSSHub（`docker-compose.yml` 的 `rsshub` 服務，只在內部網路，網址 `http://rsshub:1200/...`）。只用不需要登入、不需要瀏覽器的路由。

新來源先寫進 `source-candidates.json`，在 GitHub Actions 手動跑 Deploy，task 選 `preview`：主機逐一抓一次、不存任何東西，記錄裡列出每個來源抓到幾則、最新日期和前三則標題，失敗的列出原因。抓得到又切題的再搬進 `sources.json`，部署時自動匯入。手動跑時也可以在 `candidates` 欄位直接貼一個來源清單（JSON 陣列），不用先部署；候選加上 `"previewItems": 20` 會印出前 20 則的網址，用來找沒有 RSS 的網頁裡哪些是文章連結。上線後用 task `source-health` 看每個來源的狀態、最後錯誤和 7 天則數；要開或關主機上某個來源，用 task `source-enabled`，在 `source` 填來源 id、勾或不勾 `enabled`。

2026-12-20 主機預覽後加進 `sources.json` 的 11 個：移動支付網、雷峰網金融科技、量子位金融標籤、36氪搜尋「金融AI」、第一財經金融、晚點、德勤中國金融服務、中央社產經、iThome（`rss-ithome-tw`，舊的 `rss-ithome` 已在主機上，改不了開關，所以另開一個）、機器之心與新智元公眾號（公開的 Wechat2RSS 服務，不用登入微信）。

同一次預覽沒採用的：雷峰網銀行 AI 與 36氪「銀行大模型」半年以上沒更新；畢馬威中國的列表停在 2026 年 1 月；數位時代官方 RSS 回 404，改試 RSSHub 路由；BCG 搜尋的參數沒帶進去；財新、21財經、香港經濟日報、麥肯錫中國這次逾時或回 503，留在候選再試一次。

第二次預覽（同日 14:2x UTC）：麥肯錫中國金融服務、21財經金融抓得到，加進 `sources.json`。財新、香港經濟日報、明報經濟連兩次回 503；BCG 搜尋改寫參數後仍回全站最新，不是 AI 與銀行；數位時代的 RSSHub 路由抓到 0 則。這五個不加，候選清單清空。

公眾號的官網（2026-12-20 用 preview 的 `candidates` 欄位試）：未央網 `/feed`（30 則，最新 12-18）、智東西 `/rss`（20 則，最新 12-19）有 RSS；甲子光年沒有 RSS，用 `web_list` 抓首頁的文章卡片（37 則，卡片沒有日期）。零壹財經從主機連不上（逾時或連線失敗），不加。

中國與香港的 Google 新聞查詢（2026-12-21 主機預覽，7 天內則數）：簡中版（`hl=zh-CN&gl=CN&ceid=CN:zh-Hans`）銀行大模型落地 40、九大銀行 AI 39、券商大模型 38、保險大模型 26、螞蟻／微眾／網商 30；繁中香港版（`hl=zh-HK&gl=HK&ceid=HK:zh-Hant`）香港金融 AI 40。南華早報沒加：官方分類 RSS（商業、公司、中國科技）是一般商業新聞，站內查詢 `site:scmp.com` 配 AI 與銀行詞，10 則裡只有 2 則跟金融業用 AI 有關。

補零壹財經的缺口（2026-12-22 主機預覽，用 `candidates` 欄位試）：加進 `sources.json` 的是兩個簡中 Google 新聞查詢：支付與智能體（`gnews-cn-payment-agent`，排除已收的移動支付網，7 天 29 則，銀聯智能體支付、美團小額支付、郵儲智能體支付卡）、金融科技大模型落地（`gnews-cn-fintech-llm`，排除移動支付網，7 天 40 則，馬上消費、宇信、長亮、MiniMax 金融智能體評測，少數是 ETF 與得獎新聞）。沒加的：
- 零壹財經：Google 新聞 `site:01caijing.com` 0 則；查「零壹财经」5 則，只有 2 則切題，而且不是它自己的稿。
- 金融時報 `site:financialnews.com.cn` 多是版面頁（「要聞」「公司」）；中國銀行保險報 `site:cbimc.cn` 0 則。
- 鈦媒體金融專欄、界面新聞金融、華爾街見聞金融（RSSHub）抓得到，但 20 則裡金融業用 AI 只有 0 到 2 則，多是一般財經與股市。
- 「零壹財經、未央網、輕金融、移動支付網」加大模型的查詢：27 則全是移動支付網，跟 `rsshub-mpaypass` 重複。
- 公眾號：兩份公開的 Wechat2RSS 清單（xlab 約 390 個、BestBlogs 約 150 個）沒有金融 AI 的帳號，只有資安類；WeRSS 要掃碼登入微信，不部署。
同一次預覽連續查 Google 新聞時，第 5 個查詢起回 HTTP 429，隔 5 分鐘重試就正常；正式抓取每個查詢間隔 120 分鐘，不受影響。

## 金管會新聞稿改由台灣機房轉抓
金管會新聞稿 RSS（`rss-fsc-news`）從 2026-12-18 起從主機抓一律 HTTP 403。主機在美國，推測是金管會擋境外機房；依規則不繞過。改讀 Sharon Radar 每天 07:05（台北）在 Google Cloud asia-east1 抓好的結果：`json-fsc-news-tw-relay` 讀 `https://storage.googleapis.com/sr-news-917285440461/sources/latest.json` 的 `sources.0.items`（標題、連結、日期）。
- 每天只更新一次；金管會內文頁同樣擋美國機房，所以只有標題，預篩與評分靠標題。
- 依賴那支抓取程式的輸出結構：金管會必須是 `sources` 的第一個。程式放在專案檔案 `sharon-radar-news-fetch/fetch.py`，那邊改順序或欄位要一起改這裡。
- JSON 裡的連結仍是 `&amp;`，`json_list` 讀網址時會解碼成 `&`。
- 舊的 `rss-fsc-news` 已關閉（2026-12-22）：`sources.json` 標為關閉，主機上用 Deploy 的 `source-enabled` 任務關掉（`sources.json` 只在第一次匯入時決定開關，之後改開關都用這個任務）。

## 之後可加
- 付費媒體：Gmail 標籤加腳本，推到 `/api/ingest/items`。
- X 帳號：SocialData，每 1,000 則約 US$0.20，要你同意才開。
- YouTube、PTT：字幕腳本與網頁列表，第二階段。
