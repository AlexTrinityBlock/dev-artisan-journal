---
title: "Cloudflare Artifacts：以 Durable Objects 與 gitty-js 將 Git 擴展至 4,000 萬個儲存庫"
description: "深入解析 Cloudflare 如何為自主 AI Agent 重構 Git 架構：以單一儲存庫對應單一 Durable Object、雙層 SQLite 儲存、Web Streams 驅動的 gitty-js、repo-scoped 短期權杖、shallow-fork 與 ArtifactFS 支撐 4,000 萬+ 儲存庫。"
pubDate: 2026-12-12
category: "Architecture"
tags: ["Cloudflare", "Git", "AI Agents", "Durable Objects", "Storage"]
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Cloudflare Artifacts 技術封面，呈現以 Durable Objects 支撐 4,000 萬個 Agent 級 Git 儲存庫的架構"
---

# Cloudflare Artifacts：以 Durable Objects 與 gitty-js 將 Git 擴展至 4,000 萬個儲存庫

目前業界多數為 AI Coding Agent 擴展 Git 的方案，仍聚焦於**單體儲存庫（Monorepo）**：透過調校單一巨型儲存庫，讓數千名工程師、CI Runner 與 Agent 同時進行 fetch 與 push。現已於 Workers Free 與 Paid 方案全面開放（GA）的 **Cloudflare Artifacts** 則完全反轉了這個假設。平台不再將所有工作階段擠進同一個龐大程式碼庫，而是為每位使用者、每個專案或每個 Agent 任務動態建立獨立的隔離儲存庫。過去 90 天內，這個模式帶動 Artifacts 成長約 **5 倍，突破 4,000 萬個儲存庫**，單日新建峰值達 **75 萬個**，每月處理約 **15 億次操作**。

<p class="mfig-source-note"><strong>原始資料來源：</strong> <a href="https://www.cloudflare.com/products/artifacts/" target="_blank" rel="noopener noreferrer">Cloudflare Artifacts 產品頁</a> · <a href="https://developers.cloudflare.com/artifacts/" target="_blank" rel="noopener noreferrer">Cloudflare Artifacts 官方文件</a> · <a href="https://blog.cloudflare.com/scaling-artifacts-to-40-million-repos/" target="_blank" rel="noopener noreferrer">What we learned from scaling Git to 40 million repos in 3 months</a> · <a href="https://developers.cloudflare.com/artifacts/guides/artifact-fs/" target="_blank" rel="noopener noreferrer">ArtifactFS 指南</a></p>

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/fig01-artifacts-scaling-hero.avif" width="1200" height="675" alt="Cloudflare Artifacts 將 Git 擴展至 4,000 萬個儲存庫的官方主視覺" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">圖 1 // Cloudflare Artifacts：90 天內突破 4,000 萬個儲存庫</span>
    <span class="mfig-fig-sub">Cloudflare Artifacts 正式 GA 官方視覺，展示建構於 Durable Objects 之上的多租戶、Git 相容版本化儲存平台。</span>
  </figcaption>
</figure>

## 為何 Agent 工作負載會顛覆 Monorepo 模型

當每個 AI 工作階段、沙盒或使用者工作區都擁有專屬儲存庫時，負載特徵與傳統企業級 Git 託管截然不同：

- **極高建立頻率與微型規模：** 平台每日建立超過 **50 萬個儲存庫**（單日峰值高達 **75 萬個**），儲存庫中位數大小僅約 **120 KB**。
- **範本驅動的平行探索：** 平台每日執行超過 **6 萬次 fork**，反覆從同一個起始範本或檢查點分支出去，讓自主 Agent 在互不干擾的環境中平行嘗試修復方案。
- **雙重存取入口：** 在沙盒內部，Coding Agent 依然使用標準的 `git clone` 與 `git push`，因為所有模型與開發工具都原生理解 Git；但在沙盒外部，編排層與前端 UI 不想為了讀取單一檔案或列出目錄樹而啟動容器。直接 API 與 Workers Binding 讀取（`readFile`、`readTree`、`readCommit`）自 9 月初以來成長超過 **200 倍**，每日操作量突破 **3,000 萬次**，p50 延遲約 **42 ms**，採用帳號數已超越傳統 `git pull`。

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/fig02-artifacts-arch-1.avif" width="1200" height="623" alt="2026 年 6 月至 12 月 Cloudflare Artifacts 總儲存庫數量成長至 4,000 萬的趨勢圖" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">圖 2 // 儲存庫總量成長曲線（2026 年 6 月–12 月）</span>
    <span class="mfig-fig-sub">Cloudflare Artifacts 儲存庫總數在 90 天內成長約 5 倍，正式突破 4,000 萬個隔離儲存庫。資料來源：Cloudflare Blog。</span>
  </figcaption>
</figure>

## 命名空間、單庫單 Durable Object 與雙層 SQLite 儲存

為 4,000 萬個多數處於閒置狀態的 120 KB 儲存庫維持專用容器或共用檔案伺服器熱備份，在成本與延遲上都不可行。Artifacts 的核心設計是讓**每一個儲存庫都對應到一個獨立的 Cloudflare Durable Object**：

1. **隱式命名空間與資料落地轄區：** 命名空間（Namespace）是頂層路由與命名邊界（長度 `2–63` 字元），無需預先佈建，建立第一個儲存庫時即會隱式建立。若將命名空間釘選至 **EU** 或 **U.S.**，該命名空間內所有儲存庫 Durable Object 都會在指定轄區內儲存與運算。
2. **閒置零運算成本與無鎖寫入序列化：** 每個 Durable Object 都是全球可路由的單執行緒伺服器，並內建私有 SQLite 資料庫。閒置時除了儲存空間外不產生運算費用；單執行緒依序處理寫入的特性，讓同一分支的並行 push 自然序列化——先到者成功、衝突者直接被乾淨拒絕，完全不需額外的分散式鎖服務。
3. **預設同步高可用：** Cloudflare 會在多座資料中心之間同步複製儲存庫資料，並非同步寫入物件儲存與快照，開發者無須自建容錯移轉或備份管線。

在每個 Durable Object 的嵌入式 **SQLite** 內部，Artifacts 採用**雙層儲存結構**：
- **原始壓縮 Git 物件：** 讓標準 Git 用戶端能透過 Git Smart HTTP 協定正常 clone、fetch 與 push。
- **結構化 SQL 資料表：** 直接索引 commit、目錄樹（tree）與提交歷史。由於 SQLite 與運算位於同一行程內，Workers Binding 與 REST API（`readFile`、`readTree`、`readCommit`）可直接查詢 SQL 表，在 **~42 ms p50** 內回傳結果，無須解壓原始 packfile 或啟動沙盒。

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/fig03-artifacts-arch-2.avif" width="1200" height="623" alt="9.52 億次 Direct API 與 Binding 讀取對比 Git push 與 Git pull 操作量的圖表" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">圖 3 // Direct API 與 Binding 讀取（9.52 億次）vs. Git Push 與 Pull</span>
    <span class="mfig-fig-sub">透過 Workers Binding 與 REST API 執行的程式化讀取（readFile、readTree、readCommit）已大幅超越傳統 Git pull 工作流程。資料來源：Cloudflare Blog。</span>
  </figcaption>
</figure>

## 將 Git 引擎從 Zig/Wasm 重寫為 TypeScript `gitty-js`

Artifacts 於 4 月推出時，底層 Git 引擎 **`gitty`** 是以 **Zig** 撰寫並編譯為約 **100 KB 的 WebAssembly** 二進位檔。當時的考量是 Durable Objects 擁有嚴格的 **128 MB 記憶體上限**，團隊認為需要手動記憶體管理才能安全解析 packfile 與 Git delta。

隨著規模擴大，團隊驗證了兩個關鍵認知：
- **決定記憶體上限的是串流架構，而非程式語言：** 只要將傳入的 packfile 透過串流直接寫入 SQLite，記憶體用量就取決於單一 Git 物件的大小，而非整次 push 或儲存庫的總體積。
- **單一語言帶來的開發速度：** 讓整個 team 能用同一套 TypeScript 與 Workers 工具鏈維護 API、Git 協定與儲存層，迭代效率遠高於維護跨語言 Wasm 邊界。

於是 Cloudflare 以 TypeScript 重寫出全新引擎 **`gitty-js`**：

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/artifacts-gittyjs-pipeline.svg" width="960" height="460" alt="gitty-js 透過 Web Streams 將 Git packfile 串流寫入 Durable Object SQLite 並以 hidden-to-visible 狀態切換的架構圖" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">圖 4 // 128 MB DO 記憶體限制下的 `gitty-js` 串流管線</span>
    <span class="mfig-fig-sub">透過 Web Streams 分塊解壓 packfile、AsyncLocalStorage 隔離暫存 ID、免重壓縮批次寫入 SQLite，並在驗證完成後以 hidden-to-visible 原子切換，同時交錯服務並行讀取請求。</span>
  </figcaption>
</figure>

- **Web Streams 分塊串流與零重複壓縮：** `git push` 透過標準 Web Streams 進入後逐塊解壓，定位物件邊界並驗證雜湊，基底物件（base objects）直接保存用戶端送來的**原始壓縮位元組**，省去重新壓縮的 CPU 成本；`git clone` 則反向將待傳送物件清單寫入 SQLite，依用戶端讀取速度逐字節串流輸出。
- **`AsyncLocalStorage` 與 hidden-to-visible 暫存切換：** 藉由 `AsyncLocalStorage` 在非同步步驟間傳遞暫存 ID，寫入 SQLite 的進行中資料列會先標記為 **hidden**，確保並行讀取不會看到殘缺資料；待完整驗證無誤後再批次改為 **visible**，全程不需複製檔案內容。
- **交錯讀取與零遷移上線：** 每個 chunk 之間主動交還給 V8 事件迴圈，讓大型 push 執行期間仍可流暢服務讀取請求，同時由 V8 GC 回收暫存緩衝區。由於 `gitty-js` 共用與 Zig 引擎相同的核心 object 與 ref 資料表（僅有加法式 schema 變更），Cloudflare 透過 Feature Flag 雙軌並行，在**完全無需資料遷移**的情況下完成數千萬個儲存庫的平滑切換。

下方的比較矩陣將四種 Cloudflare Artifacts 存取與分支模式完整展開並排呈現，無需點擊切換即可一次對照延遲、計費比例、128 MB Durable Object 記憶體與權杖隔離邊界，以及實際 API 呼叫方式：

<section class="cfa-matrix" aria-label="Cloudflare Artifacts 四種存取與分支模式比較矩陣">
  <div class="cfa-matrix-shell">
    <header class="cfa-matrix-header">
      <div class="cfa-matrix-eyebrow">ACCESS &amp; FORK MODES // 128 MB DO BUDGET</div>
      <h3 class="cfa-matrix-title">Cloudflare Artifacts — 四種存取與分支模式一覽</h3>
      <p class="cfa-matrix-subtitle">四種模式皆建構於同一套 SQLite Durable Object 儲存架構之上，並由 repo-scoped 短期權杖嚴格隔離權限。</p>
    </header>
    <div class="cfa-matrix-grid">
      <article class="cfa-matrix-card">
        <div class="cfa-matrix-card-top">
          <span class="cfa-matrix-tag">01 / Shallow Fork</span>
          <div class="cfa-matrix-badges">
            <span class="cfa-matrix-badge">~65 ms p50</span>
            <span class="cfa-matrix-badge">1:1 操作計費</span>
          </div>
        </div>
        <h4 class="cfa-matrix-card-title">單一 Commit Tree 複製（<code>POST /shallow-fork</code>）</h4>
        <p class="cfa-matrix-card-desc">僅複製目標 commit 的目錄樹，不含歷史紀錄與其他分支；極適合專案範本初始化與平行 Agent 工作階段分支。</p>
        <div class="cfa-matrix-meta"><strong>記憶體與隔離：</strong> &lt; 128 MB DO 上限 · 獨立 DO 實例 + repo-scoped 權杖</div>
        <pre class="cfa-matrix-code"><code>POST /repos/:id/shallow-fork
{ "ref": "main", "target": "agent-run-42" }</code></pre>
      </article>
      <article class="cfa-matrix-card">
        <div class="cfa-matrix-card-top">
          <span class="cfa-matrix-tag">02 / Full Fork</span>
          <div class="cfa-matrix-badges">
            <span class="cfa-matrix-badge">~120 ms p50</span>
            <span class="cfa-matrix-badge">1:1 操作計費</span>
          </div>
        </div>
        <h4 class="cfa-matrix-card-title">完整歷史分支複製（<code>POST /fork</code>）</h4>
        <p class="cfa-matrix-card-desc">將完整 Git 歷史、所有分支與標籤複製至獨立的 Durable Object，適合需要完整稽核軌跡與 <code>git blame</code> 脈絡的工作流程。</p>
        <div class="cfa-matrix-meta"><strong>記憶體與隔離：</strong> &lt; 128 MB DO 上限 · 獨立 DO 實例 + repo-scoped 權杖</div>
        <pre class="cfa-matrix-code"><code>POST /repos/:id/fork
{ "target": "audit-branch-v2" }</code></pre>
      </article>
      <article class="cfa-matrix-card">
        <div class="cfa-matrix-card-top">
          <span class="cfa-matrix-tag">03 / ArtifactFS</span>
          <div class="cfa-matrix-badges">
            <span class="cfa-matrix-badge">~90 ms 掛載</span>
            <span class="cfa-matrix-badge">FUSE 延遲載入</span>
          </div>
        </div>
        <h4 class="cfa-matrix-card-title">FUSE 隨需載入（無 Blob 複製）</h4>
        <p class="cfa-matrix-card-desc">先抓取 <code>commits</code> 與 <code>trees</code>，再透過 FUSE 依存取需求即時載入檔案內容，優先回傳設定檔與程式碼而非大型二進位檔。</p>
        <div class="cfa-matrix-meta"><strong>記憶體與隔離：</strong> &lt; 128 MB DO 上限 · 沙盒掛載 + repo-scoped 權杖</div>
        <pre class="cfa-matrix-code"><code>artifactfs mount \
  --repo "$REPO_URL" --token "$SCOPED_TOKEN" /workspace</code></pre>
      </article>
      <article class="cfa-matrix-card">
        <div class="cfa-matrix-card-top">
          <span class="cfa-matrix-tag">04 / Direct Reads</span>
          <div class="cfa-matrix-badges">
            <span class="cfa-matrix-badge">~42 ms p50</span>
            <span class="cfa-matrix-badge">100:1 計費比例</span>
          </div>
        </div>
        <h4 class="cfa-matrix-card-title">API 與 Binding 直接讀取（零複製）</h4>
        <p class="cfa-matrix-card-desc">免 clone 直接查詢 SQLite 索引（<code>readFile</code> / <code>readTree</code> / <code>readCommit</code>），每 100 次讀取僅計為 1 次操作，日處理量超過 3,000 萬次。</p>
        <div class="cfa-matrix-meta"><strong>記憶體與隔離：</strong> &lt; 128 MB DO 上限 · Worker Binding + repo-scoped 權杖</div>
        <pre class="cfa-matrix-code"><code>const file = await repo.readFile({
  ref: "main", path: "package.json"
});</code></pre>
      </article>
    </div>
  </div>
</section>

## Repo-Scoped 短期權杖、`shallow-fork`、`ArtifactFS` 與本地開發

自主 Agent 絕不能持有能存取整個帳號所有儲存庫的長期 SSH 金鑰或個人存取權杖。Artifacts 內建由 Worker 或 API 層動態核發的 **repo-scoped 短期權杖**，將權限嚴格鎖定於單一儲存庫：
- **`read`：** 僅允許 clone、fetch、pull、索引與審查。
- **`write`：** 允許 push 與 ref 變更。

光是在 11 月，各平台便核發了 **2.56 億個 repo-scoped 權杖**，使身分驗證成為僅次於讀取的第二繁忙操作。

<figure class="mfig-fig">
  <img src="/images/cloudflare-artifacts/fig04-artifacts-arch-3.avif" width="1200" height="623" alt="11 月份 Cloudflare Artifacts 核發 2.56 億次 repo-scoped 權杖的統計圖表" loading="lazy" />
  <figcaption>
    <span class="mfig-fig-title">圖 5 // 11 月核發 2.56 億次 Repo-Scoped 權杖</span>
    <span class="mfig-fig-sub">每個沙盒皆配發限縮至單一儲存庫的短期 read/write 權杖，防止遭入侵或失控的 Agent 橫向存取其他專案。資料來源：Cloudflare Blog。</span>
  </figcaption>
</figure>

### Shallow Fork（`shallow-fork`）

標準 `fork` 會複製完整提交歷史、分支與標籤；但若只是從範本初始化使用者專案，或讓 Agent 從特定檢查點開啟新探索分支，歷史紀錄往往是不必要的負擔。全新的 **`shallow-fork`** API 僅將來源儲存庫單一 commit 的目錄樹複製到空白目標儲存庫，建立為單一初始 commit：

```bash
curl -X POST "https://api.cloudflare.com/client/v4/accounts/$ACCOUNT_ID/artifacts/namespaces/$NAMESPACE/repos/my-project/shallow-fork" \
  -H "Authorization: Bearer $API_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "source": { "namespace": "'$NAMESPACE'", "name": "starter-template" },
    "commit": "9f2c1e7a4b8d3f6e0a1c5b9d2e7f4a8c3b6d1e0f",
    "message": "Initial commit from starter-template"
  }'
```

### `ArtifactFS`：透過 FUSE 實現按需水合（Blobless Hydration）

針對大型儲存庫在沙盒、容器或 VM 中因完整 `git clone` 拖慢啟動速度的情境，**ArtifactFS**（`github.com/cloudflare/artifact-fs`）會先執行 **blobless clone**（僅抓取 commits、trees 與 refs），再透過 **FUSE** 掛載工作樹：
- 檔案內容會在工具實際讀取時非同步下載水合；僅在目標 blob 尚未就緒時短暫阻塞，後續讀取直接命中本地快取。
- 系統會優先抓取套件清單（package manifests）、相依性設定與常見原始碼，並降低大型二進位檔優先順序，讓開發工具與 Agent 立即開工。

```bash
go install github.com/cloudflare/artifact-fs/cmd/artifact-fs@latest
export ARTIFACTS_TOKEN_SECRET="${ARTIFACTS_TOKEN%%\?expires=*}"
export ARTIFACTS_AUTH_REMOTE="https://x:${ARTIFACTS_TOKEN_SECRET}@${ARTIFACTS_REMOTE#https://}"

artifact-fs add-repo --name starter-repo --remote "$ARTIFACTS_AUTH_REMOTE" --branch main --mount-root /tmp
artifact-fs daemon --root /tmp &
```

### 本地開發與生命週期事件

Artifacts 現已支援**本地開發**，開發者可在與正式環境隔離的本機環境中建立儲存庫、透過 HTTPS 匯入、核發權杖並執行 Git 操作。本地儲存庫會觸發與正式環境完全一致的生命週期事件（包含 `create`、`import`、`fork`、`delete`、`push`、`clone`、`fetch` 與權杖建立／撤銷），方便在部署前完整測試由 `git push` 驅動的自動化 Workflows。

## 計費方式與平台限制

Artifacts 支援 **Workers Free** 與 **Workers Paid** 方案，依**操作次數**（按類型加權）與**儲存空間**（`GB-mo`，與 Durable Objects SQL 儲存一致，跨區複本不額外收費）計價：

| 項目 | Workers Free | Workers Paid | 說明與備註 |
| :--- | :--- | :--- | :--- |
| **操作次數（Operations）** | 每日 `1,000` 次 | 每月前 `10,000` 次免費 + `$0.15 / 1,000` 次 | `create`、`push`、`pull`、`fork`、`delete` = 1 次；**讀取為 100:1**；**權杖操作為 5:1** |
| **儲存空間（`GB-mo`）** | 總計 `100 MB`（單庫上限 `32 MB`） | 每月前 `1 GB` 免費 + `$0.50 / GB-mo` | 複本免費；Paid 單庫上限 `1 GB`（2026-09-29 起，較早建立為 `10 GB`），帳號上限 `1 TB` |
| **儲存庫數量** *(即將推出)* | 最多 `1,000` 個 | 每月前 `100,000` 個免費 + `$0.01 / 個` | 儲存庫數量計費尚未啟用，啟用前將另行通知 |
| **控制平面／Git 速率** | `2,000 req / 10s`（每命名空間／單庫） | `2,000 req / 10s`（每命名空間／單庫） | 命名空間數量無上限（名稱長度 `2–63` 字元） |
| **Push 與單檔上限** | `64 MiB` push · `32 MiB` 單檔 | `64 MiB` push · `32 MiB` 單檔 | 單次 push 最多 `50,000` 物件 · `1 MiB` ref 更新 · 單資料夾最多 `100,000` 項目 |

透過單庫單 Durable Object、雙層 SQLite 索引、串流式 TypeScript Git 引擎（`gitty-js`）以及 repo-scoped 權杖隔離，Cloudflare Artifacts 將 Git 從集中式瓶頸轉化為可按需擴展的多租戶 AI Agent 基礎設施原語。

<p class="mfig-source-note"><strong>參考文獻與官方連結：</strong> <a href="https://www.cloudflare.com/products/artifacts/" target="_blank" rel="noopener noreferrer">Cloudflare Artifacts 產品頁</a> · <a href="https://developers.cloudflare.com/artifacts/" target="_blank" rel="noopener noreferrer">Cloudflare Artifacts 官方文件</a> · <a href="https://blog.cloudflare.com/scaling-artifacts-to-40-million-repos/" target="_blank" rel="noopener noreferrer">What we learned from scaling Git to 40 million repos in 3 months</a> · <a href="https://developers.cloudflare.com/artifacts/concepts/how-artifacts-works/" target="_blank" rel="noopener noreferrer">How Artifacts Works</a> · <a href="https://developers.cloudflare.com/artifacts/guides/artifact-fs/" target="_blank" rel="noopener noreferrer">ArtifactFS 指南</a> · <a href="https://developers.cloudflare.com/artifacts/platform/pricing/" target="_blank" rel="noopener noreferrer">Artifacts 計費說明</a> · <a href="https://developers.cloudflare.com/artifacts/platform/limits/" target="_blank" rel="noopener noreferrer">Artifacts 平台限制</a></p>
