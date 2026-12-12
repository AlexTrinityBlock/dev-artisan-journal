---
title: "Cloudflare Durable Objects 深度解析：零延遲內嵌 SQLite、Output Gates 與有狀態邊緣 Actor"
description: "深入剖析 Cloudflare Durable Objects 架構：透過 idFromName() 實現全球單一寫入者 Actor、同執行緒同步 SQLite（L5 NVMe 快取）、Output Gates 與 Storage Relay Service、WebSocket Hibernation、30 天 PITR、計費模型，以及如何支撐 Cloudflare Artifacts。"
pubDate: 2026-12-12
category: "Architecture"
tags: ["Cloudflare", "Durable Objects", "SQLite", "Serverless", "Distributed Systems"]
author: "Alex.Hsiao"
readTime: "閱讀時間約 14 分鐘"
cardImage: "./cover.webp"
cardImageAlt: "Cloudflare Durable Objects 編輯封面，展示有狀態邊緣 Actor、內嵌 SQLite 與 Output Gates 架構"
---

# Cloudflare Durable Objects 深度解析：零延遲內嵌 SQLite、Output Gates 與有狀態邊緣 Actor

傳統 Serverless 架構長期存在一個結構性矛盾：無狀態函式可以輕鬆在邊緣節點水平擴展，但應用程式狀態卻必須跨越網路送到集中式資料庫，進而重新引入往返延遲（RTT）、連線池耗盡與分散式鎖定等難題。**Cloudflare Durable Objects（DO）** 徹底反轉了這個模型——它將單執行緒運算與強一致性儲存結合在一個可全球定址的 Actor 之中。隨著 **SQLite-backed Durable Objects** 在 Workers Free 與 Paid 方案全面正式上線，每個 DO 實例都在同一個 JavaScript 執行緒內直接嵌入完整的 SQLite 引擎，把本機 NVMe SSD 當作「L5 快取」使用，並由跨資料中心同步 WAL 複製與 30 天時間點復原（PITR）提供持久性保障。

<p class="mfig-source-note"><span class="mfig-source-label">原始參考來源</span> <a href="https://www.cloudflare.com/zh-tw/products/durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Durable Objects Product (繁體中文)</a> · <a href="https://developers.cloudflare.com/durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Durable Objects Documentation</a> · <a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Zero-latency SQLite storage in every Durable Object</a> · <a href="https://developers.cloudflare.com/durable-objects/platform/pricing/" target="_blank" rel="noopener noreferrer">Durable Objects Pricing</a></p>

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig01-do-sqlite-hero.avif" alt="Cloudflare Durable Objects 在全球邊緣網路嵌入零延遲 SQLite 儲存的架構插圖" width="1200" height="675" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">圖 1 — 每個 Durable Object 內建零延遲 SQLite 儲存引擎</div>
    <p class="mfig-fig-sub">應用程式無需透過網路查詢遠端資料庫，而是在全球邊緣網路的同一個執行緒內直接呼叫內嵌 SQLite。來源：<a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>。</p>
  </figcaption>
</figure>

---

## 1. Actor 模型與全球單一寫入者（Single-Writer）唯一性

從本質上講，Durable Object 是部署在 Cloudflare 全球邊緣網路上的 **Actor 模型**實作：

- **透過 `idFromName()` 保證全球唯一性：** 當任何無狀態的 Cloudflare Worker 呼叫 `env.MY_DO.idFromName("room:42")` 並取得 `env.MY_DO.get(id)` stub 時，Cloudflare 的全球路由器保證來自世界各地（無論是台北、法蘭克福還是維吉尼亞）對 `"room:42"` 的請求，都會被導向**同一個單執行緒 Durable Object 實例**。
- **單一寫入者序列化（Single-Writer）：** 由於每個 ID 同時只存在一個活躍實例，且執行於單一 V8 Isolate 執行緒中，開發者完全不需要撰寫分散式鎖、樂觀並發重試或擔心雙寫腦裂（split-brain）。
- **水平擴展（Scale-out），而非垂直擴展（Scale-up）：** 單一 Durable Object 因為是單執行緒，簡單操作的軟性吞吐上限約為 **每秒 1,000 次請求（RPS）**，Workers Paid 方案下單一物件的 SQLite 儲存上限為 **10 GB**。正確的擴展方式是依邏輯單元分片——例如每個聊天室、每份文件、每位使用者會話、每台 IoT 裝置或每個 Git 儲存庫各自對應一個 DO，在無上限的命名空間內建立數百萬甚至數十億個獨立物件。

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/do-actor-lifecycle.svg" alt="Durable Object Actor 生命週期單色編輯架構圖，展示 idFromName 全球路由、Output Gates、WebSocket 休眠與內嵌 SQLite 及 Storage Relay Service" width="960" height="540" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">圖 2 — Durable Object Actor 生命週期：路由、閘門、休眠與持久化</div>
    <p class="mfig-fig-sub">全球 <code>idFromName()</code> 路由將請求匯聚至單一寫入者 Actor，結合執行緒內 SQLite、Input/Output Gates、WebSocket 休眠與非同步 WAL-to-R2 複製。</p>
  </figcaption>
</figure>

---

## 2. 運算與儲存共置：將本機 NVMe SSD 視為「L5 快取」的同執行緒 SQLite

在傳統雲端架構中，無狀態應用伺服器與遠端資料庫叢集分離，即使位於同一個可用區（AZ），每次查詢仍需承擔 TCP/TLS 序列化與毫秒級的網路往返延遲。

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig02-do-arch-1.avif" alt="傳統雲端架構圖：無狀態應用伺服器透過網路與遠端資料庫通訊" width="1200" height="540" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">圖 3 — 傳統雲端架構：無狀態運算與遠端儲存分離</div>
    <p class="mfig-fig-sub">每次查詢都必須跨越網路邊界，迫使開發者進行查詢批次化、管理連線池並極力減少往返次數。來源：<a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>。</p>
  </figcaption>
</figure>

Durable Objects 徹底消除了這道邊界。由於 SQLite 是作為 C 函式庫直接連結進 Workers 執行環境，呼叫 `ctx.storage.sql.exec()` 時，資料庫引擎就運行在與 TypeScript/JavaScript 程式碼**完全相同的執行緒**內——沒有任何網路跳躍，甚至沒有作業系統的 Context Switch。

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig03-do-arch-2.avif" alt="Durable Objects 架構圖：應用程式碼與 SQLite 資料庫共置於同一執行緒內" width="1200" height="600" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">圖 4 — Durable Objects 架構：運算與 SQLite 共置於同一執行緒</div>
    <p class="mfig-fig-sub">SQLite 作為內嵌函式庫在應用執行緒內執行，並將本機 NVMe SSD 視為 L5 快取層。來源：<a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>。</p>
  </figcaption>
</figure>

### 為何同步 `sql.exec()` 能根除競爭條件（與 N+1 查詢恐懼）

由於資料多半已快取在記憶體或本機 NVMe SSD（Cloudflare 工程師將其比喻為 **「L5 快取」**），查詢能在微秒級完成，並以**同步**方式直接回傳結果，無需 `await`：

```ts
import { DurableObject } from "cloudflare:workers";

export class SeatAllocator extends DurableObject {
  sql = this.ctx.storage.sql;

  assignSeat(seatId: string, passengerId: string) {
    const row = [...this.sql.exec("SELECT occupant FROM seats WHERE seatId = ?", seatId)][0];
    if (!row) throw new Error(`Unknown seat: ${seatId}`);
    if (row.occupant !== null) throw new Error(`Seat ${seatId} already taken`);

    // 檢查與更新之間沒有任何 await：其他併發請求絕不可能中途插隊！
    this.sql.exec("UPDATE seats SET occupant = NULL WHERE occupant = ?", passengerId);
    this.sql.exec("UPDATE seats SET occupant = ? WHERE seatId = ?", passengerId, seatId);
  }
}
```

這種同步執行模型帶來兩項關鍵工程優勢：

1. **杜絕非同步 `await` 期間的狀態飄移：** 只要 JavaScript 執行 `await`，事件迴圈就可能切換去處理其他請求或事件，導致記憶體或資料庫狀態在你不知情的情況下被改寫。同步 `sql.exec()` 讓「檢查並更新（check-then-act）」從頭到尾原子性執行，不會被任何其他程式碼打斷。
2. **N+1 查詢不再是效能地雷：** 在延遲 5 ms 的遠端資料庫上，執行 101 次循序查詢需要 505 ms；但在同執行緒 SQLite 中，先查出 100 筆文件再逐筆查詢作者名稱僅需數十微秒，讓你用直覺的程式碼邏輯取代複雜的多表 `JOIN`。

---

## 3. Input 與 Output Gates：兼顧高吞吐與絕不洩漏未持久化狀態

資料庫專家常會提出一個深層疑問：*如果寫入操作不必等待磁碟與跨節點確認就同步返回，萬一主機在資料落盤前突然斷電怎麼辦？*

讓我們比較三種執行模型：

1. **傳統非同步交錯執行（Async Interleaving）：** 當處理器 `await` 緩慢的寫入操作時，執行環境切換去處理下一個請求。雖然提升了整體吞吐量，但多個請求的執行交錯在一起，極易暴露出只修改了一半的中間狀態。

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig04-do-arch-3.avif" alt="傳統非同步應用伺服器在等待儲存寫入時交錯處理多個併發請求的示意圖" width="732" height="817" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">圖 5 — 傳統非同步應用伺服器：併發請求交錯執行</div>
    <p class="mfig-fig-sub">在 <code>await</code> 時讓出控制權會使其他請求中途介入，使應用程式暴露於難以重現的併發與順序錯誤。來源：<a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>。</p>
  </figcaption>
</figure>

2. **天真的同步阻塞寫入（Naive Synchronous Writes）：** 若每次同步寫入都把整個 JS 執行緒卡死直到遠端複製完成，請求 2 就必須等請求 1 完全落盤後才能開始，吞吐量將大幅崩跌。

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig05-do-arch-4.avif" alt="天真的同步寫入阻塞後續請求直到儲存層確認持久性的示意圖" width="732" height="817" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">圖 6 — 天真的同步寫入：等待儲存確認導致吞吐量停滯</div>
    <p class="mfig-fig-sub">在每次寫入確認前阻塞單一 JS 執行緒，會讓運算無法與 I/O 確認重疊執行。來源：<a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>。</p>
  </figcaption>
</figure>

3. **Durable Objects 的 Output Gates 機制：** 當 DO 呼叫 `sql.exec("INSERT ...")` 時，JavaScript 會立即繼續執行、組裝 HTTP/RPC 回應，並接著處理下一個請求（全程不交錯）。但與此同時，執行環境會在所有對外網路通道（HTTP 回應、`fetch()` 請求、WebSocket 訊框）前設置一道 **Output Gate（輸出閘門）**——它會暫時扣留對外回應，直到底層 **Storage Relay Service（SRS）** 確認寫入已安全持久化為止。

<figure class="mfig-fig">
  <img src="/images/cloudflare-durable-objects/fig06-do-arch-5.avif" alt="Durable Objects 搭配 Output Gates 處理多個寫入請求的示意圖，將回應組裝與儲存確認重疊以降低延遲" width="732" height="734" loading="lazy" />
  <figcaption>
    <div class="mfig-fig-title">圖 7 — 搭配 Output Gates 的 Durable Objects：零交錯且更低延遲</div>
    <p class="mfig-fig-sub">每個請求無交錯地執行完畢，同時 Output Gates 緩衝對外回應直到 SRS 確認資料持久化。來源：<a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Blog</a>。</p>
  </figcaption>
</figure>

萬一寫入最終失敗，Output Gate 會直接丟棄已組裝的成功回應、改回傳錯誤給呼叫端，並重啟該 Durable Object——確保**任何外部客戶端永遠不可能看到未持久化的寫入結果**。

### 底層引擎：Storage Relay Service（SRS）

SRS 如何在不等待緩慢物件儲存上傳的前提下，於毫秒級內確認資料持久性？

- **WAL 批次上傳至物件儲存：** SRS 透過自訂 VFS 攔截 SQLite 的 Write-Ahead Log（WAL），每 **10 秒或累積達 16 MB**（以先到者為準）便將變更批次上傳至類 R2 的物件儲存；當累積日誌超過資料庫本身大小時，SRS 會上傳完整快照，確保重建資料庫時最多只需下載 2 倍資料庫大小的資料。
- **跨 5 座資料中心的同步中繼（Follower Quorum）：** 每次 SQLite 提交交易時，SRS 會立即將 WAL 變更日誌轉發給位於**不同實體資料中心的 5 台 Follower 機器**。只要其中**至少 3 台 Follower** 確認已寫入本機磁碟緩衝區，寫入即視為確認並開啟 Output Gate。若主機在 10 秒批次視窗內當機，存活的 Follower 會負責將尚未上傳的 WAL 送入物件儲存；此外，只要能聯繫到 5 台中的 3 台 Follower 並下令停止為失聯主機確認寫入，系統就能安全隔離舊實例並啟動新實例接手。

---

## 4. 架構比較矩陣：Actor 路由、Output Gates 與計費模型

下方的架構比較矩陣同時攤開四種核心執行與計費模式，直接對比傳統遠端資料庫的網路跳數，以及 Durable Objects 的同執行緒 SQLite、Input/Output Gates 與 WebSocket 休眠機制。

<section class="cdo-matrix" aria-label="Durable Objects 架構比較矩陣">
<div class="cdo-matrix-header">
<div>
<p class="cdo-matrix-eyebrow">Architecture Matrix // 4 Core Modes</p>
<h3 class="cdo-matrix-title">遠端資料庫 vs. 同執行緒 SQLite、Output Gates 與 WebSocket 休眠</h3>
</div>
<p class="cdo-matrix-subtitle">延遲、網路跳數、一致性保證與計費模型並排對照</p>
</div>
<div class="cdo-matrix-grid">
<article class="cdo-matrix-card">
<div class="cdo-matrix-card-head">
<p class="cdo-matrix-mode">01 / Traditional App + Remote DB</p>
<h4 class="cdo-matrix-card-title">無狀態 Worker + 遠端資料庫</h4>
<div class="cdo-matrix-badges">
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">跳數</span> 2+ TCP/TLS</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">延遲</span> ~8–45 ms</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">計費</span> 請求 + 遠端 DB</span>
</div>
</div>
<p class="cdo-matrix-summary">每次讀寫都必須跨越網路連往集中式資料庫或連線池。併發非同步處理器容易出現讀寫交錯（Async Interleave）風險，且高流量下易發生連線池爭用。</p>
<div class="cdo-matrix-api"><span class="cdo-matrix-api-label">呼叫模式</span><code>await db.query('UPDATE accounts SET ...')</code></div>
</article>
<article class="cdo-matrix-card">
<div class="cdo-matrix-card-head">
<p class="cdo-matrix-mode">02 / Durable Object (In-Thread SQLite)</p>
<h4 class="cdo-matrix-card-title">零網路跳數同執行緒 SQLite</h4>
<div class="cdo-matrix-badges">
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">跳數</span> 0（同執行緒）</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">延遲</span> ~0.02 ms</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">計費</span> 活躍 CPU + 列數</span>
</div>
</div>
<p class="cdo-matrix-summary">SQLite 與 JS 隔離區運行於同一條作業系統執行緒，直讀 L5 快取與本機 SSD。同步、零 <code>await</code> 的 API 徹底消除網路往返延遲與交易中途交錯。</p>
<div class="cdo-matrix-api"><span class="cdo-matrix-api-label">API 呼叫</span><code>this.ctx.storage.sql.exec('UPDATE accounts SET ...')</code></div>
</article>
<article class="cdo-matrix-card">
<div class="cdo-matrix-card-head">
<p class="cdo-matrix-mode">03 / Single-Writer Actor + Output Gate</p>
<h4 class="cdo-matrix-card-title">全域單一寫入者與持久性閘門</h4>
<div class="cdo-matrix-badges">
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">路由</span> TPE/NRT/SJC/FRA &rarr; 1</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">排序</span> Input Gate A&rarr;B&rarr;C</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">仲裁</span> WAL + 5 Follower</span>
</div>
</div>
<p class="cdo-matrix-summary"><code>idFromName()</code> 將全球節點（<code>TPE</code>、<code>NRT</code>、<code>SJC</code>、<code>FRA</code>）導向唯一權威 Actor；Input Gate 將重疊請求序列化為 <code>A&rarr;B&rarr;C</code>；Output Gate 則扣留回應直到 WAL 與 5 台 Follower 仲裁確認持久寫入。</p>
<div class="cdo-matrix-api"><span class="cdo-matrix-api-label">API 呼叫</span><code>env.ROOM.get(env.ROOM.idFromName('room-42'))</code></div>
</article>
<article class="cdo-matrix-card">
<div class="cdo-matrix-card-head">
<p class="cdo-matrix-mode">04 / WebSocket Hibernation</p>
<h4 class="cdo-matrix-card-title">閒置零計費 WebSocket 休眠</h4>
<div class="cdo-matrix-badges">
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">閒置</span> 0 GB-s</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">活躍</span> 128 MB 牆上時間</span>
<span class="cdo-matrix-badge"><span class="cdo-matrix-badge-label">計費比</span> 20:1 WS 訊息</span>
</div>
</div>
<p class="cdo-matrix-summary">閒置時釋放 JS 記憶體並由執行環境代管連線，Duration 計費降為 <code>0 GB-s</code>（相較於 <code>128 MB</code> 常駐牆上時間），傳入 WS 訊息享 <code>20:1</code> 計費折扣，狀態則透過 <code>serializeAttachment()</code> 與 SQLite 保存。</p>
<div class="cdo-matrix-api"><span class="cdo-matrix-api-label">API 呼叫</span><code>this.ctx.acceptWebSocket(ws); ws.serializeAttachment(meta)</code></div>
</article>
</div>
</section>

---

## 5. WebSocket 休眠、Alarms 與 30 天時間點復原（PITR）

Durable Objects 除了儲存引擎之外，還提供三項專為長生命週期有狀態負載設計的核心原語：

- **WebSocket Hibernation（`ctx.acceptWebSocket()`）：** 若使用標準 `ws.accept()`，即使沒有任何訊息往來，Durable Object 仍會常駐記憶體並持續產生運算時長費用。改用 `this.ctx.acceptWebSocket(ws)` 後，閒置的 WebSocket 連線將交由 Workers 執行環境託管：當沒有訊息或 I/O 處理時，DO 會自動**休眠（Hibernation）**（釋放 JS 記憶體但維持 TCP 連線開啟），期間**運算時長費用為零**，直到 `webSocketMessage()` 或 `webSocketClose()` 事件將其喚醒。搭配 `ctx.setWebSocketAutoResponse()` 還可實現零計費的心跳自動回覆。
- **Alarms API（`ctx.storage.setAlarm()`）：** 每個 DO 皆可排程一個持久化的未來喚醒任務（`alarm()` 處理器每次最長可執行 15 分鐘牆上時間）。即使物件被記憶體回收或重啟，Alarm 依然可靠觸發，適合延遲重試、會話過期清理或定期壓縮。每次呼叫 `setAlarm()` 計為 1 筆列寫入。
- **30 天時間點復原（PITR）：** 由於 SRS 本身就會將 WAL 批次與快照保存於物件儲存中，只需將舊日誌的刪除標記延後 **30 天**，所有 SQLite-backed DO 便預設免費具備隨選 PITR 能力——無需事先啟用，若誤執行錯誤的 Migration 或破壞資料，可將任一物件還原至過去 30 天內的任意時間點。

---

## 6. SQLite-Backed Durable Objects 定價與資源限制

Workers Free 方案僅支援 **SQLite-backed Durable Objects**（需在 `wrangler.toml` 以 `new_sqlite_classes` 宣告），Cloudflare 也建議所有付費方案的新建 DO 類別一律採用 SQLite 後端。運算時長固定以每個活躍（未休眠）物件分配 **128 MB** 記憶體計算（不論實際用量），而傳入的 WebSocket 訊息享有 **20:1 計費折算**（100 則傳入訊息僅計為 5 次請求，傳出訊息免費）。

| 計費與限制維度 | Workers Free 方案 | Workers Paid 方案（$5/月基本費） |
| :--- | :--- | :--- |
| **請求數（HTTP / RPC / Alarm / WS）** | 100,000 次 / 天 | 每月含 100 萬次，超過每百萬 $0.15（WS 訊息 20:1） |
| **運算時長（固定以 128 MB 計算）** | 13,000 GB-s / 天 | 每月含 400,000 GB-s，超過每百萬 GB-s $12.50 |
| **SQLite 讀取列數（Rows Read）** | 500 萬列 / 天 | 每月含 250 億列，超過每百萬列 $0.001 |
| **SQLite 寫入列數（Rows Written）** | 100,000 列 / 天 | 每月含 5,000 萬列，超過每百萬列 $1.00 |
| **SQL 儲存空間** | 帳號總計 5 GB（單物件 1 GB） | 每月含 5 GB-month，超過每 GB-month $0.20（單物件上限 10 GB） |
| **DO 類別上限 / 單次請求 CPU 時間** | 100 個類別 / 預設 30 秒 | 500 個類別 / 預設 30 秒（`cpu_ms` 最高可調至 5 分鐘） |

從 Cloudflare 官方計費範例可見 **WebSocket Hibernation** 的威力：100 個 DO 各維持 100 條連線、每分鐘每條連線傳送 1 則訊息（每次處理 10 ms），啟用 Hibernation 每月總計僅 **USD 20.65**；若未啟用休眠而讓物件每天保持活躍 8 小時，費用則高達 **USD 142.95**。

---

## 7. Durable Objects 如何驅動 Cloudflare Artifacts 等高階平台

Durable Objects 不僅是開發者可用的基礎元件，更是 Cloudflare 自家高階有狀態平台的底層引擎，包括 **D1**（本身即建構於 SQLite-in-DO 與 SRS 之上）以及專為 AI Agent 與自動化工作流打造的隨選 Git 託管服務 **Cloudflare Artifacts**：

- **每個儲存庫即一個邏輯實例：** 如同 `idFromName()` 將聊天室或文件映射到全球單一 Actor，Artifacts 將每個 `namespace + repo` 位址映射為可從任何區域路由的獨立邏輯實例，擁有專屬的 Git 歷史、Refs、細粒度 `read`/`write` 權杖與生命週期。
- **相同的 SRS 持久性架構：** 在底層，Artifacts 會將儲存庫狀態同步複製到多個資料中心，並以非同步方式將快照寫入物件儲存——這正是 Durable Objects 與 Storage Relay Service 所確立的持久化模式。
- **支援大規模 AI Agent 零協調併發：** 當數千個 AI Agent 同時建立分支、Fork 儲存庫或記錄中間狀態檢查點時，每個儲存庫都作為獨立的單一寫入者運作，完全不會在集中式資料庫鎖上產生爭用。

---

## 總結

Cloudflare Durable Objects 解決了邊緣運算中最棘手的問題——**如何在不犧牲全球低延遲與強一致性的前提下安放可變狀態**。透過 `idFromName()` 單一寫入者 Actor、同執行緒同步 `ctx.storage.sql.exec()`、由 5 節點 SRS 複製支撐的 Output Gates、WebSocket 休眠與 30 天 PITR，開發者得以用本機內嵌 SQLite 的開發體驗，獲得跨資料中心等級的分散式系統可靠性。

<p class="mfig-source-note"><span class="mfig-source-label">原始參考來源與延伸閱讀</span> <a href="https://www.cloudflare.com/zh-tw/products/durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Durable Objects Product (繁體中文)</a> · <a href="https://developers.cloudflare.com/durable-objects/" target="_blank" rel="noopener noreferrer">Cloudflare Durable Objects Documentation</a> · <a href="https://blog.cloudflare.com/sqlite-in-durable-objects/" target="_blank" rel="noopener noreferrer">Zero-latency SQLite storage in every Durable Object</a> · <a href="https://developers.cloudflare.com/durable-objects/platform/pricing/" target="_blank" rel="noopener noreferrer">Durable Objects Pricing</a> · <a href="https://developers.cloudflare.com/durable-objects/platform/limits/" target="_blank" rel="noopener noreferrer">Durable Objects Limits</a> · <a href="https://developers.cloudflare.com/artifacts/concepts/how-artifacts-works/" target="_blank" rel="noopener noreferrer">How Cloudflare Artifacts Works</a></p>
