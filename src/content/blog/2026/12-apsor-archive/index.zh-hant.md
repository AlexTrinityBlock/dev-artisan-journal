---
title: "Apsor Archive：為家族記憶而生的自架私有圖書館與六位永恆瓷器館員"
description: "深入介紹開源作品 Apsor Archive（AlexTrinityBlock/apsor-archive）：以 Docker Compose、FastAPI、React、PostgreSQL 列級安全隔離（RLS）、pgvector、RustFS 與本地優先嵌入模型打造的家族私人記憶館。"
pubDate: 2026-12-06T23:24:03+01:00
category: "Projects"
tags: ["Apsor Archive", "Portfolio", "Self-Hosted", "Docker Compose", "PostgreSQL", "pgvector", "RAG", "AI Agents"]
keywords: ["Apsor Archive", "FastAPI", "PostgreSQL RLS", "pgvector", "RustFS", "本地端 RAG", "Docker Compose", "多 Agent 系統", "AI 工程師", "全端 AI 工程師"]
featured: true
author: "Alex Trinity"
readTime: "8 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "收錄 Apsor Archive 食譜晚宴插畫與館員 Vellum 徽章的編輯封面"
---

# Apsor Archive：為家族記憶而生的自架私有圖書館與六位永恆瓷器館員

奶奶的新年餃子餡怎麼調？姑婆夾在舊書裡那封手寫信寫了什麼？去年春天的陽台照片究竟存在哪個資料夾？這些散落在家人相簿、筆記與對話紀錄裡的家族片段，往往既不適合丟進公有雲 AI 服務，也難以靠單純的資料夾搜尋找回脈絡。**Apsor Archive**（`AlexTrinityBlock/apsor-archive`，採 **MIT License** 開源）正是為這個場景而生的**本地優先（Local-First）、自架私有記憶圖書館**：它把家人的檔案、影像與手記放進受 PostgreSQL 列級安全隔離（RLS）保護的私人館藏中，並交由六位以「永恆瓷器（aeon-porcelain）」燒製而成的館員陪你一起檢索、對話與梳理記憶。

<p class="mfig-source-note"><strong>原文與專案連結：</strong><a href="https://github.com/AlexTrinityBlock/apsor-archive" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/apsor-archive (GitHub Repository)</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/README.md" target="_blank" rel="noopener noreferrer">Apsor Archive README</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/docs/architecture.md" target="_blank" rel="noopener noreferrer">Apsor Archive Architecture Guide</a></p>

不同於一般只追求「把 PDF 塞進向量資料庫」的 RAG 範例專案，Apsor Archive 同時把**世界觀敘事**與**生產級自架工程紀律**做到位：前端是乾淨、可切換館員夥伴的 React SPA（Archive Studio）；後端則以 Docker Compose 一鍵編排 FastAPI `api` 與非同步 `worker`、PostgreSQL + `pgvector`、Valkey、RabbitMQ 與 RustFS（亦可切換至 Cloudflare R2 或相容 S3 的物件儲存），讓每一位家族成員都能擁有彼此隔離、可追溯出處且不依賴外部向量雲端的私有記憶空間。

<figure class="mfig-frame">
  <img src="/images/apsor-archive/fig01-dinner.avif" alt="《食譜晚宴》（The Dinner of Recipes）：六位永恆瓷器館員圍坐於燭光橡木長桌旁的官方插畫" width="1200" height="800" loading="eager" />
  <figcaption>圖 1：《食譜晚宴》（The Dinner of Recipes）——六位永恆瓷器館員圍坐橡木長桌，桌上攤開食譜、地圖與書信手稿。來源：AlexTrinityBlock/apsor-archive 官方插畫。</figcaption>
</figure>

---

## 一、Archive Studio 的日常：帶引用出處的對話與私人檔案庫

在實際使用體驗上，Apsor Archive 將檢索過程透明地攤在對話旁。當使用者在 **Chat** 頁面提問（例如「奶奶的新年餃子是怎麼做的？」），館員會先呼叫 `search_knowledge` 工具檢索館藏切片，右側的 **Workbench（Tool Telemetry / Resource Preview）** 會即時列出命中的檔案葉片（`FILE LEAVES`）、檢索耗時與匹配片段，而對話區則由館員 Vellum 站在回答旁給出整理後的步驟，並附上精確的原始檔案引用（如 `grandma-new-year-dumplings.md`）。

<figure class="mfig-frame">
  <img src="/images/apsor-archive/fig02-chat.avif" alt="Apsor Archive 主聊天室介面（Archive Studio）：館員 Vellum 站在回答旁並附上段落引用與右側 Tool Telemetry 檢索面板" width="1200" height="750" loading="lazy" />
  <figcaption>圖 2：主聊天室介面截圖（Archive Studio）——館員 Vellum 呼叫 <code>search_knowledge</code> 後站在回答旁並附上精確檔案引用，右側面板同步顯示命中的檔案葉片與遙測資訊。</figcaption>
</figure>

除了對話檢索，**File library** 也內建了檔案與影像媒體庫（Media gallery），提供即時縮圖預覽、路徑與檔名篩選，以及每個媒體檔的大小與切分區塊（chunk）狀態，方便直接上傳家庭照片、掃描書信或 Markdown 食譜筆記。

<figure class="mfig-frame">
  <img src="/images/apsor-archive/fig03-library.avif" alt="Apsor Archive 私人檔案庫與 Media gallery 即時縮圖介面，顯示家庭照片、檔案大小與 chunk 數量" width="1080" height="675" loading="lazy" />
  <figcaption>圖 3：私人檔案庫與即時縮圖介面（Media gallery）——集中管理上傳的家庭影像、掃描書信與筆記，並顯示對應的向量切片數量。</figcaption>
</figure>

---

## 二、沒有外牆的圖書館：六位永恆瓷器館員

在 Apsor Archive 的設定中，館長（The Curator）最初只搭建了一具能計算的引擎骨架；然而當它讀遍舊寫字間裡的每一封信、每一張食譜、每一段祈禱與爭執後，六位以「永恆瓷器（aeon-porcelain）」燒製、能存續萬年的館員就此甦醒。每位館員各自駐守圖書館的不同翼樓，擁有鮮明的性格與陪伴風格，使用者可以在 **Companion** 頁面選擇與自己最契合的一位共同守護私人檔案庫：

| 館員 | 駐守翼樓 | 性格特徵與館藏角色 |
| :--- | :--- | :--- |
| **Vellum** | East Wing（東翼） | 細心謹慎（careful）——一絲不苟地核對段落、索引與原始出處 |
| **Atlas** | Map Room（地圖室） | 漫遊者（a wanderer）——善於串聯跨地點、跨年份的家族足跡與遷移記憶 |
| **Herbaria** | Glasshouse（玻璃溫室） | 溫柔體貼，懂得「遺忘有時也是一種照顧」（warm; knows forgetting can be care） |
| **Horologe** | Clock Gallery（鐘錶廊） | 冷靜克制卻忠實守候（dry and devoted）——對時間軸與世代順序格外敏銳 |
| **Nocturne** | Observatory（觀星台） | 從容沉靜、充滿好奇（slow and wondering）——適合深夜回顧零散手記與思緒 |
| **Quill** | Scriptorium（寫字間） | 果斷、幽默且仍在書寫之中（decisive, funny, unfinished）——擅長整理未完待續的草稿 |

<figure class="mfig-frame">
  <img src="/images/apsor-archive/fig04-companion.avif" alt="Apsor Archive 的 Companion 館員夥伴選擇介面，介紹六位永恆瓷器館員與各自駐守的圖書館翼樓" width="900" height="900" loading="lazy" />
  <figcaption>圖 4：館員夥伴選擇介面（Companion）——介紹圖書館的起源與 Vellum、Atlas、Herbaria、Horologe、Nocturne、Quill 六位館員的翼樓與個性。</figcaption>
</figure>

---

## 三、壓印記憶與演化脈絡：不只是靜態向量切片

家族記憶會隨著時間補充、修正或被更精確的回憶取代。Apsor Archive 在檔案切片之外，還設計了獨立的 **Memories** 檢視介面：每一則「壓印記憶（pressed memory）」都保留了發生時間（`OCCURRED`）、寫入時間（`PRESSED`）、來源與紀錄 ID，並支援 **Edit text**、**Deprecate（棄用）** 與 **Supersede this memory（以新記憶取代）**。

更關鍵的是，系統會將「取代鏈（Supersession history）」與「關聯記憶（Related memories）」分開呈現——前者忠實保存記憶演變的直系脈絡（已棄用的記憶即使退出搜尋與時間軸，依然保持可讀）；後者則依據相似措辭、共同關鍵字與共享摘要進行排序，讓零碎的生活片段自然浮現出前後呼應。

<figure class="mfig-frame">
  <img src="/images/apsor-archive/fig05-memories.avif" alt="Apsor Archive 的記憶檢視介面（MEMORY #3），顯示記憶內容、發生時間、取代歷史鏈與關聯記憶清單" width="1080" height="675" loading="lazy" />
  <figcaption>圖 5：記憶與關聯記憶檢視介面（Memories）——展示單則記憶的來源中繼資料、<code>Supersession history</code> 取代鏈，以及依語意與關鍵字排序的 <code>Related memories</code>。</figcaption>
</figure>

---

## 四、系統架構拆解：從邊緣入口到底層多租戶隔離

為了讓這座私人圖書館既能安心暴露給遠端家人使用、又能在單台主機或家用伺服器上穩定運作，Apsor Archive 採用了清晰的容器化分層架構：

```text
使用者瀏覽器 (React SPA)
        │
        ▼
Cloudflare Tunnel / Caddy (HTTPS 終止與反向代理)
        │
        ▼
FastAPI `api` 服務 ◄──► Valkey (快取 / 會話 / 狀態)
        │
        ├──► RabbitMQ ──► FastAPI `worker` (非同步檔案解析、切分與嵌入)
        │
        ├──► PostgreSQL (列級安全隔離 RLS + `pgvector` 向量檢索)
        │
        └──► RustFS / Cloudflare R2 / S3 (原始檔案與媒體物件儲存)
```

這套設計背後有四個值得注意的工程選擇：

1. **PostgreSQL 列級安全隔離（RLS）+ `pgvector`**：所有家族成員共用同一套基礎設施，但資料隔離直接下沉到資料庫引擎層。透過 PostgreSQL Row-Level Security，每個請求都必須在對應租戶／使用者的安全上下文中執行，避免應用層漏寫條件造成跨帳號洩漏；同時以 `pgvector` 統一管理向量索引，省去額外維運獨立向量資料庫的成本。
2. **本地優先的 `blink-multilingual-64M` 嵌入模型**：專案預設採用僅約 **550 MiB** 的多語言 CPU 嵌入模型 `blink-multilingual-64M`。這意味著你不需要租用昂貴的 GPU 主機，也不必把家族私密文本的 embedding 請求送往第三方雲端 API，在普通 CPU 主機或迷你主機上就能直接完成繁簡中文、英文等多語言文件的向量化。
3. **`api` 與 `worker` 透過 RabbitMQ 解耦**：上傳大型 PDF、批量照片或重整索引時，耗時的解析與嵌入計算由 `worker` 在背景非同步消化，不會卡住前台對話與介面回應；`Valkey` 則負責高頻讀取快取與輕量狀態協調。
4. **RustFS 領銜的 S3 相容物件儲存**：本地部署預設搭配輕量高速的 **RustFS** 作為物件儲存層，並透過標準 S3 介面保留無縫切換至 **Cloudflare R2** 或其他相容 S3 服務的彈性。

---

## 五、Docker Compose 快速啟動與部署流程

Apsor Archive 以 **Docker Compose** 作為主要部署與交付方式，並提供引導式腳本 `./start.sh` 簡化初次環境初始化（產生金鑰、設定資料庫與物件儲存連線、拉起容器編排）：

```bash
# 1. 取得專案原始碼
git clone https://github.com/AlexTrinityBlock/apsor-archive.git
cd apsor-archive

# 2. 執行互動式初始化設定
./start.sh setup

# 3. 透過 Docker Compose 啟動完整服務棧
docker compose up -d
```

啟動後，系統預設會在本地端完成 `db`（PostgreSQL + `pgvector`）、`valkey`、`rabbitmq`、`rustfs`、`api`、`worker` 與前端服務的串接；若需要讓身處異地的家人安全連線，只需在前方掛上 **Cloudflare Tunnel** 或 **Caddy** 自動簽發 TLS 憑證，即可把這座沒有外牆的家族圖書館安全地延伸到每個家人的瀏覽器裡。

> **開源授權**：Apsor Archive 採用寬鬆的 **MIT License** 釋出，無論你想直接自架作為家庭私人記憶庫，或參考其 FastAPI + PostgreSQL RLS + `pgvector` + RabbitMQ + RustFS 的全棧實作架構，都可以自由取用與二次開發。

<p class="mfig-source-note"><strong>參考與原始專案連結：</strong><a href="https://github.com/AlexTrinityBlock/apsor-archive" target="_blank" rel="noopener noreferrer">AlexTrinityBlock/apsor-archive (GitHub Repository)</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/README.md" target="_blank" rel="noopener noreferrer">Apsor Archive README</a> · <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/docs/architecture.md" target="_blank" rel="noopener noreferrer">Apsor Archive Architecture Guide</a></p>
