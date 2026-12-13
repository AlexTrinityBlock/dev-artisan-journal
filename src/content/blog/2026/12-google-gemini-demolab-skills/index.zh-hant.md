---
title: "Google Gemini 官方 Demo 是怎麼煉成的？拆解 google-gemini/demolab 的三大核心 Skill"
description: "深入解析 google-gemini/demolab 開源倉庫中的三個官方 Agent Skill：負責平行查證的 deep-research、根治 AI 樣板味的 gemini-frontend-design，以及結合 Nano Banana 3 打造 4K 2.5D 視差敘事與像素級 WCAG 品管的 nano-banana-parallax。"
pubDate: 2026-12-10T23:54:08+01:00
category: "Agent Engineering"
tags: ["agent-skills", "gemini", "deep-research", "frontend-design", "nano-banana-3", "playwright"]
keywords: ["google-gemini/demolab", "Agent Skills", "SKILL.md", "Gemini 前端設計", "Nano Banana 3", "Deep Research Agent", "Playwright 自動化測試", "Agentic AI", "AI 工程師", "前端工程"]
featured: false
author: "Alex Trinity"
readTime: "11 min read"
cardImage: "./cover.webp"
cardImageAlt: "收錄 Google Gemini 標誌與 google-gemini/demolab 三大核心 Skill 的編輯封面圖"
---

# Google Gemini 官方 Demo 是怎麼煉成的？拆解 google-gemini/demolab 的三大核心 Skill

每當 Google 發表新一代 Gemini 模型，隨之登場的官方互動 Demo 總能展現出遠超一般「AI 生成網頁」的完成度：研究報告有憑有據、前端介面擺脫了千篇一律的 AI 樣板味，甚至連 4K 滾動視差敘事都能兼顧無障礙對比度與穩定幀率。這些展示並不是靠一次性的「魔法提示詞」抽卡抽來的，而是源自一套高度工程化的 **Agent Skill（代理技能）** 規格。Google 開源的 `google-gemini/demolab` 倉庫，正是這套內部工作流的對外公開版本，將研究查證、反樣板前端設計與 2.5D 視差敘事打包成可重現、可跨平台安裝的標準化技能模組。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/google-gemini/demolab" target="_blank" rel="noopener noreferrer">google-gemini/demolab GitHub Repository</a> · <a href="https://github.com/google-gemini/demolab/tree/main/skills" target="_blank" rel="noopener noreferrer">skills/ Directory</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/deep-research/SKILL.md" target="_blank" rel="noopener noreferrer">deep-research/SKILL.md</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md" target="_blank" rel="noopener noreferrer">gemini-frontend-design/SKILL.md</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/nano-banana-parallax/SKILL.md" target="_blank" rel="noopener noreferrer">nano-banana-parallax/SKILL.md</a></p>

## 倉庫架構與跨平台生態：從內部展示腳本到標準化 Plugin

根據 `plugin.json` 的定義，`google-gemini/demolab` 目前為 **v1.2.0** 版本，採用 **Apache-2.0** 開源授權。這個倉庫並不只是一堆零散的 Prompt 範本，而是一套完整封裝了 Skills、Prompts 與自動化驗證腳本的工程套件，目的是讓開發者與 Coding Agent 能夠以一致的品質標準建構並重現 Gemini 模型展示。

<figure class="mfig-frame"><img src="/images/demolab-skills/official-demolab-og.avif" alt="google-gemini/demolab 官方 GitHub OpenGraph 預覽圖" width="1200" height="600" loading="eager" /><figcaption>FIG 01 // google-gemini/demolab 官方 GitHub 倉庫預覽圖（v1.2.0、Apache-2.0 授權），封裝了用來建構與重現 Gemini 模型展示的 Skills、Prompts 與自動化腳本。</figcaption></figure>

為了適配目前主流的多種 AI 開發環境，`demolab` 在根目錄同時維護了多套插件清單設定，包含 `.agents/plugins/marketplace.json`、`.claude-plugin/`、`.codex-plugin/` 與 `.cursor-plugin/`。開發者可以依據自己使用的 Agent 宿主環境，直接透過標準 CLI 指令安裝單一或全部技能：

```bash
# 使用 skills CLI 安裝指定技能
npx skills add google-gemini/demolab --skill <name>

# 使用 Context7 CLI 安裝
npx ctx7 skills install /google-gemini/demolab <name>

# 使用 Antigravity CLI (agy) 安裝插件
agy plugin install
```

在 `skills/` 目錄下，最核心的三個元件分別對應了一條完整 Demo 生產線的三個關鍵階段：**平行查證（`deep-research`）**、**反樣板前端工程（`gemini-frontend-design`）**，以及 **4K 2.5D 視差敘事與像素級品管（`nano-banana-parallax`）**。

<figure class="mfig-frame"><img src="/images/demolab-skills/fig01-demolab-pipeline.zh-hant.svg" alt="連結 deep-research、gemini-frontend-design 與 nano-banana-parallax 的端到端工作流圖" width="960" height="460" loading="lazy" /><figcaption>FIG 02 // demolab 三大 Skill 構成的完整 Demo 生產線：平行一手查證（deep-research）、反樣板前端工程（gemini-frontend-design）與 4K 2.5D 視差敘事（nano-banana-parallax）。</figcaption></figure>

---

## Skill 1：`deep-research` — 21 行定義出的平行查證紀律

在多數人的印象中，研究型 Agent 的提示詞往往又臭又長，試圖用繁複的格式規定來換取深度。但 `deep-research` 的 `SKILL.md` 全文僅有 **21 行**，卻精準抓住了複雜研究任務最容易失敗的幾個痛點。首先，它明確界定適用邊界：**專為複雜研究設計，不適用於簡單事實查詢**，避免殺雞用牛刀浪費推理預算。

針對需要深度綜合的問題，`deep-research` 強制執行一套嚴謹的五步工作流：

1. **問題拆解**：將原始複雜主題拆解為 **3 到 5 個互不重疊的子問題**，確保覆蓋面完整且彼此不重複做功。
2. **平行派發與預算控管**：針對每個子問題平行派發子 Agent，並為每個子任務設定 **8 到 12 步** 的執行預算（Step Budget），防止單一分支陷入無止盡的搜尋迴圈。
3. **堅持一手來源與原始數據**：明確要求追溯原始文件、官方論文、倉庫原始碼或第一手基準測試，並引述具體的原始數據，而非轉述二手部落格的模糊結論。
4. **收斂與斷尾機制**：在彙整階段，優先讀取已經回報結果的子任務，同時果斷**取消卡住的長尾子任務**，確保整體回應速度與資訊新鮮度不被個別慢節點拖垮。
5. **精簡輸出與誠實揭露**：最終只產出一份精簡的技術報告，開頭附帶 **2 句話總結**、內文嵌入**可點擊的引用來源**，並在文末強制設立 **`Unresolved` 區塊**，明確列出尚未查明或存在缺口的項目，絕不靠模型腦補硬湊完整。

根據 `README.md` 公開的盲測評比數據，在 Gemini 4 模型的評測中，**超過 90% 的情況下評審偏好啟用 `deep-research` Skill 的輸出結果**，證明「明確的預算邊界 + 平行拆解 + 未解事項揭露」比單純拉長提示詞更能提升研究可信度。

---

## Skill 2：`gemini-frontend-design` — 根治「AI 樣板味」的硬性設計規範

只要看過夠多由 LLM 直接生成的網頁，你一定對兩種視覺慣性不陌生：一種是過度溫吞的「米白配陶土色」文青極簡風，另一種則是千篇一律的「深藍底配霓虹紫」賽博龐克風。`gemini-frontend-design`（`SKILL.md` 共 **245 行**）存在的唯一目的，就是透過可檢查的硬性約束，徹底根治這些 AI 樣板病。

### 版面、字體與動態的量化鐵律

這份 Skill 不講空泛的「美感」，而是直接寫死工程上可驗證的幾何與排版邊界：

- **字體家族上限**：全站最多使用 **2 種字體家族**。若需要對齊數字或程式碼數據，直接利用 CSS 的 `tabular-nums` 特性取代引入第 3 種等寬字體（Monospace），減少字體載入與視覺雜訊。
- **字級與行寬紀律**：Hero 區塊以下的正文最多使用 **3 種字號**；**首屏以上（Above the Fold）嚴禁出現小於 `13px` 的文字**；內文閱讀寬度嚴格限制在 **`<= 65ch`**，維持最佳閱讀節奏。
- **依產品類型決定首屏策略**：若專案屬於**部落格、新聞網站、技術文件、儀表板或個人履歷**，明確要求**跳過 `100vh` 的巨型行銷大圖**，讓核心內容直接進場。
- **拒絕懶人對半切與冗長文案**：明令禁止「左文右圖 / 左圖右文」的 **50/50 對半切 Hero 模板**；首屏副文案限制在 **`<= 25` 字**，並只保留 **1 個主要 CTA 按鈕**。
- **克制的微互動曲線**：所有狀態轉場維持在 **`140ms–240ms`** 的 ease-out 區間，並指定採用 `cubic-bezier(0.22, 1, 0.36, 1)` 曲線，俐落收尾而不拖泥帶水。

### 直接寫死的「AI 壞習慣黑名單」

除了正面規範，`gemini-frontend-design` 還列出一張極具針對性的反模式清單（Blacklist），直接封殺 LLM 最愛亂加的裝飾性雜物：

| 禁用項目 | 典型 AI 壞習慣表現 | 規範背後的設計考量 |
| :--- | :--- | :--- |
| **小標與裝飾標籤** | `.eyebrow`、`.kicker` 小標與無意義的圓角裝飾徽章（Badge） | 避免用視覺標籤製造「假層級」，迫使主標題本身承擔資訊傳達責任 |
| **假數據與編號前綴** | 3–4 欄空洞指標條、`01` / `02` 編號前綴、假的 `LIVE` 或 `SCROLL` 提示 | 消除為了填滿版面而編造的裝飾性數字與誤導性狀態指示 |
| **過度巢狀結構** | 卡片套卡片（Card-in-card）的多層邊框堆疊 | 保持視覺平面乾淨，用留白與排版比例區分群組 |
| **排版與標點癖好** | 標題強制 `<br><em>` 斷行斜體、濫用 em-dash（—）或 en-dash（–） | 清除高度可辨識的「LLM 寫作指紋」，讓文案回歸自然排版 |

這套嚴格規範的實戰效果也經過盲測驗證：在同題對比測試中，啟用 `gemini-frontend-design` 相較於無 Skill 基線拿下了 **67% 的勝率**；即使對比市面上已經相當熱門的第三方前端設計 Skill，依然取得 **75% 的勝率**。

---

## Skill 3：`nano-banana-parallax` — 4K 2.5D 視差敘事與像素級 WCAG 品管

如果說前兩個 Skill 解決的是「內容真實性」與「日常介面質感」，那麼 `nano-banana-parallax` 就是 `demolab` 裡工程密度最高、也最具視覺野心的重裝武器。它的架構由 **459 行的 `SKILL.md`**、**138 行的 `references/prompt-recipes.md`**、**743 行的 `scripts/layer_pipeline.mjs`** 與 **358 行的 `scripts/qa_capture.mjs`** 共同組成，依賴 **Node >= 22**、`@google/genai ^3.8.0`、`playwright ^1.52.0` 與 `sharp ^0.35.6`。

這套 Skill 的核心任務，是調用支援**原生 RGBA 透明通道**的 `gemini-nano-banana-3` 影像模型，產出 **4K（`3840x2160`）解析度、包含 5 到 6 幕** 的滾動視差敘事網站，並且全程透過自動化腳本把關效能與無障礙標準。

<figure class="mfig-frame"><img src="/images/demolab-skills/fig02-parallax-qa-loop.zh-hant.svg" alt="nano-banana-parallax 三層 Z 軸三明治架構與 Playwright WCAG 像素對比度品管迴圈" width="960" height="480" loading="lazy" /><figcaption>FIG 03 // nano-banana-parallax 內部管線：透過 layer_pipeline.mjs 分離 4K 不透明底圖與原生 RGBA 透明前景、將標題夾入景深層之間，並以 qa_capture.mjs 執行多視口與 WCAG 像素對比度自動化驗收。</figcaption></figure>

### 1. Z 軸三明治夾層與 HiDPI 視口修復

在多數視差網頁中，文字往往只是單純浮在最上層，缺乏真正的空間深度。`nano-banana-parallax` 採用了「**Z 軸三明治夾層**」結構：將遠景底圖放在底層（`z-scene`），而將關鍵敘事標題夾在 `z-scene` 與中景／前景透明圖層（`z-mid` / `z-near`）之間。當使用者滾動頁面時，前景物件會自然地從文字前方掠過，形成逼真的 2.5D 景深遮擋感。

同時，工程團隊也踩過 Chromium 在高 DPI（HiDPI）螢幕下的渲染深坑：當網頁使用 `position: sticky` 搭配大型視差容器時，Chromium 容易觸發合成層裁切限制（Clipping Limit）。因此規範明確要求改用 **`position: fixed; inset: 0;`** 作為視差舞台容器，徹底避開 HiDPI 裁切異常。為了保護使用者的 GPU 記憶體，系統更設定了嚴格的貼圖淘汰機制（Eviction Policy），確保在任何滾動時間點上，同時處於活躍狀態的 **4K 貼圖數量 `<= 6` 張**。

### 2. `layer_pipeline.mjs`：從 4K 生圖到 Alpha 溢色清理

僅僅請模型生圖並不足以直接上線，透明邊緣的鋸齒、半透明溢色（Color Bleeding）或對稱物件切分，都由 `scripts/layer_pipeline.mjs` 負責自動化處理。這個 743 行的腳本提供了一套完整的影像處理子命令：

- **`generate`**：呼叫 `gemini-nano-banana-3` 依 `prompt-recipes.md` 配方生成 4K 底圖與原生 RGBA 前景層。
- **`export-base`**：將背景層匯出並最佳化為不透明的 4K 底圖資產。
- **`clean-rgba`**：清理透明前景邊緣的雜訊與色彩溢邊，支援精細參數如 `--bleed 12,16,14`、水平翻轉 `--flip-x`，以及將對稱物件或舞台簾幕左右拆分的 `--split-left` / `--split-right`。
- **`inspect-alpha`**：檢查 Alpha 通道分佈，確認沒有意外的全透明或實心死角。
- **`check-contrast`**：在部署前預先對圖層進行像素級對比度估算。

### 3. `qa_capture.mjs`：多視口、轉場接縫與 WCAG 自動化驗收

視差網站最怕「在開發者電腦上看起來很美，換個螢幕比例或停在轉場中間就文字糊成一團」。為此，`scripts/qa_capture.mjs`（358 行）利用 Playwright 啟動真實瀏覽器，執行極度嚴苛的自動化視覺驗收：

1. **多視口與無障礙模式覆蓋**：自動測試桌機 **`1440x900`**、筆電 **`1366x768`**、手機 **`390x844`** 三種關鍵視口，並額外測試 **`?reducedMotion=1`** 降動態模式，確認關閉視差動畫後排版依然完整。
2. **轉場接縫幀精準截圖**：不只截圖每一幕的靜止狀態，還會在滾動軸的 **`start-0.001`**、**`start`**、**`25%`**、**`50%`** 與 **`95%`** 位置精準取樣，專門抓出兩幕交替瞬間的遮擋穿幫或閃爍問題。
3. **像素級 WCAG 對比度與背景雜訊量測**：腳本會直接讀取文字區域背後的渲染像素，計算真實的 WCAG 中位對比度——要求**正文對比度 `>= 4.5:1`**、**大標題對比度 `>= 3.0:1`**；同時計算文字背後區域的背景標準差，確保 **`bg_std <= 0.20`**，防止文字壓在過度複雜的高頻紋理上導致無法閱讀。

---

## 結語：Agent 時代的「品質即程式碼」

拆解完 `google-gemini/demolab` 的三大核心 Skill，我們可以清楚看見 Google 團隊如何看待 Agent Engineering：真正決定產出上限的，往往不是把模型參數越調越大，而是把資深研究員、前端設計師與圖形工程師的**隱性經驗，編譯成明確、可執行的邊界條件與自動化驗收迴圈**。

無論是 `deep-research` 用 21 行定下的平行預算與誠實缺口、`gemini-frontend-design` 用量化規則與黑名單拔除 AI 樣板味，還是 `nano-banana-parallax` 用 Playwright 與像素統計守護 WCAG 底線，都指向同一個工程哲學——把「品味與品管」寫進 `SKILL.md` 與驗證腳本裡，AI 才能穩定交出真正能上生產環境的作品。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/google-gemini/demolab" target="_blank" rel="noopener noreferrer">google-gemini/demolab GitHub Repository</a> · <a href="https://github.com/google-gemini/demolab/tree/main/skills" target="_blank" rel="noopener noreferrer">skills/ Directory</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/deep-research/SKILL.md" target="_blank" rel="noopener noreferrer">deep-research/SKILL.md</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/gemini-frontend-design/SKILL.md" target="_blank" rel="noopener noreferrer">gemini-frontend-design/SKILL.md</a> · <a href="https://github.com/google-gemini/demolab/blob/main/skills/nano-banana-parallax/SKILL.md" target="_blank" rel="noopener noreferrer">nano-banana-parallax/SKILL.md</a></p>
