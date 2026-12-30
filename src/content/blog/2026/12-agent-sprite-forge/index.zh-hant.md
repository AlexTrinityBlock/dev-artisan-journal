---
title: "Agent Sprite Forge（v1.2.1）深度解析：把 AI 程式代理變成 2D 遊戲美術與精靈圖產線"
description: "深入解析 0x0funky/agent-sprite-forge（v1.2.1，MIT）：五大 Agent Skills、112 支 Python 腳本、嚴格三層媒體路由、確定性結束代碼、全身呼吸待機動畫、Grok-to-Codex 混合動作修復、單檔 HD-2D HTML 遊戲、官方實測基準與原始碼查核差異。"
pubDate: 2026-12-30T17:45:00+01:00
category: "AI Agents"
tags: ["Agent Skills", "Game Dev", "Pixel Art", "Sprite Sheet", "Claude Code", "Codex", "Open Source"]
keywords: ["agent-sprite-forge", "Agent Sprite Forge v1.2.1", "Agent Skills", "2D 精靈圖產生器", "像素藝術 AI 管線", "Sprite Sheet", "Claude Code 外掛", "Codex CLI", "Grok CLI", "Antigravity CLI", "generate2dsprite", "video2dsprite", "generate2dmap", "generate2dmedia", "codeart2d", "HD-2D HTML 遊戲"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Agent Sprite Forge 官方宣傳海報美術圖，呈現像素角色與石燈籠 Boss（保留 v1.0.0 時期的 7K STARS 舊徽章；截至 2026-12-30 專案已達 14,525 顆星）"
---

# Agent Sprite Forge（v1.2.1）深度解析：把 AI 程式代理變成 2D 遊戲美術與精靈圖產線

叫圖像生成模型幫 2D 遊戲畫一位走路的主角，你通常會得到一張很漂亮的**單張插圖**——接著就是好幾個小時的痛苦修圖。第 2 格忘了腰帶扣環、第 3 格往旁偏移三個像素、背景留下一圈毛毛的綠邊，匯入遊戲引擎後還得逐張手動對位。把 **Sprite Sheet（精靈圖集，把所有動作姿勢排成同一張網格圖）**想像成攤平在製圖桌上的**手翻書**：只要其中一頁歪了一毫米，角色就會在原地抖動而不是往前走。[**Agent Sprite Forge（`0x0funky/agent-sprite-forge`，v1.2.1，MIT）**](https://github.com/0x0funky/agent-sprite-forge) 用一條鐵律解開這個落差：**交給 AI 作畫，交給確定性工具測量與修補**。截至 `2026-12-30`，專案已累積 **14,525 顆 GitHub 星標**、**1,169 個 Fork（儲存庫分支複本）**與 **26 個待處理議題**，將 **5 套 Agent Skills**（可讓 AI 程式助理按需載入的模組化指令與腳本包）封裝成包含 **112 支 Python 腳本**、**81 份參考文件**與 **107 支 pytest（Python 測試套件）+ 3 支 Node 測試**的完整工具鏈。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文來源</span> <a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge (GitHub)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dsprite/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dsprite/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/video2dsprite/SKILL.md" target="_blank" rel="noopener noreferrer">video2dsprite/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmap/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dmap/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmedia/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dmedia/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/codeart2d/SKILL.md" target="_blank" rel="noopener noreferrer">codeart2d/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/which-ai.md" target="_blank" rel="noopener noreferrer">Which AI? (docs/which-ai.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/known-limitations.md" target="_blank" rel="noopener noreferrer">Known Limitations (docs/known-limitations.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/routes-and-keys.md" target="_blank" rel="noopener noreferrer">Routes & Keys (docs/routes-and-keys.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/tools.md" target="_blank" rel="noopener noreferrer">Tools & Requirements (docs/tools.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.2.1" target="_blank" rel="noopener noreferrer">Release v1.2.1</a> · <a href="https://arxiv.org/abs/2302.05543" target="_blank" rel="noopener noreferrer">Adding Conditional Control to Text-to-Image Diffusion Models</a></p>

<section class="mfig-lead">
  <div class="mfig-lead-head">
    <span class="card-tag">30 秒重點總覽 // AGENT SPRITE FORGE v1.2.1 · MIT</span>
    <p class="mfig-lead-kicker">專為 Claude Code、Codex、Grok 與 Antigravity CLI 打造的五套可安裝 Agent Skills——將文字提示、母圖與短影片轉化為對齊精靈圖、分層地圖與單檔可玩 HTML 遊戲。</p>
    <h3 class="mfig-lead-title">讓它能真正走進製作流程的三個架構設計。</h3>
    <p class="mfig-lead-sub">已於 2026-12-30 對照 1,087 個檔案的原始碼查核（14,525 星 · 1,169 Fork · 112 支 Python 腳本 · 7 種 README 語言）。</p>
  </div>
  <div class="mfig-lead-grid">
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></svg></div>
      <div class="mfig-tag">01 / 五大 AGENT SKILLS</div>
      <h4>模組化遊戲美術工作室</h4>
      <p>精靈圖、影片去背、分層地圖、統一媒體路由與程式碼繪製備援集中在 skills/ 下，共用 9 個同步 Python 模組與 7 個 JSON Schema（資料格式契約）。</p>
      <div class="mfig-meta">112 腳本 · 81 參考文件</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v4"/><path d="M12 18v4"/><path d="m4.93 4.93 2.83 2.83"/><path d="m16.24 16.24 2.83 2.83"/><path d="M2 12h4"/><path d="M18 12h4"/><circle cx="12" cy="12" r="3"/></svg></div>
      <div class="mfig-tag">02 / 嚴格三層路由</div>
      <h4>付費 API → 本機 CLI → 程式碼</h4>
      <p>route_media.py 依序調度 5 個 API 轉接器、3 種本機 CLI 訂閱與明確啟用的 codeart2d 備援，搭配全有或全無的安全寫入（絕不半途覆寫好檔）與結束代碼 0/1/2/3/4。</p>
      <div class="mfig-meta">SHA-256 收據 · 帳本</div>
    </div>
    <div class="mfig-arrow" aria-hidden="true">→</div>
    <div class="mfig-card">
      <div class="mfig-icon"><svg class="mfig-ico" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M3 12h4l3-8 4 16 3-8h4"/></svg></div>
      <div class="mfig-tag">03 / 活生生的動態</div>
      <h4>下半身呼吸像素最高達 87%</h4>
      <p>living_idle.py 鎖住頭與雙腳原像素，讓頭髮、護甲與站姿自然呼吸——實測精靈圖的下半身移動像素比例由 0% 躍升至 82%–87%。</p>
      <div class="mfig-meta">V1.2.0 / V1.2.1 · 21 PRs</div>
    </div>
  </div>
</section>

<figure class="mfig"><img src="/images/agent-sprite-forge/official-banner.avif" alt="Agent Sprite Forge 官方橫幅，顯示 Forge Bot 吉祥物與品牌字標" width="1200" height="400" loading="lazy" /><figcaption>Agent Sprite Forge 官方橫幅與 Forge Bot 吉祥物。註：橫幅副標寫著 <em>"Agent Skills for turning prompts into 2D GIFs &amp; sprite sheets"</em>，屬 v1.0–v1.2 新增 HD-2D 戰鬥、活體地圖與全身待機前的舊版文案（正如文章封面海報仍保留 v1.0.0 時期的 <code>7K STARS</code> 徽章，而非目前的 14,525 顆星）。來源：<a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>。</figcaption></figure>

---

## 1. 專案結構與規模

`0x0funky/agent-sprite-forge` 採用 **MIT（麻省理工學院）授權**，但授權範圍僅涵蓋專案內的程式碼與文件——**不包含** AI 生成的媒體檔案，也**不包含**外部專有展示遊戲 [*HUNDRED BONES*（`bones.suixu.ai`）](https://bones.suixu.ai/?lang=en&from=readme-en)。主要執行環境為 **Python 3.10+**，並搭配選用的 **Node 22（JavaScript/MJS 模組執行期）**，以及 [**FFmpeg**](https://ffmpeg.org/)（命令列影音萬用刀）與 **Blender 4.2+（免費 3D 算圖軟體）**（用於為 **HD-2D**——結合 3D 光影與 2D 像素精靈的風格——Boss 戰打光）。

| 指標 | 數值（`2026-12-30` 查核） | 備註 |
| --- | --- | --- |
| **GitHub 星標 / Fork / 待處理議題** | `14,525` / `1,169` / `26` | 自 `v1.0.0`（`7K STARS` 海報）大幅成長 |
| **最新版本** | `v1.2.1` | GitHub Release 為 `2026-12-29`；`CHANGELOG.md` 標註 `2026-12-30` |
| **儲存庫總檔案數** | `1,087` | 含 `192` 個媒體檔（約 `183 MB`） |
| **Python 腳本 / 參考文件** | `112` / `81` | 分佈於 5 個 skill 資料夾中 |
| **共用模組 / JSON Schema** | `9` / `7` | `shared/*.py` 與 `shared/schemas/*.json`，由 `tools/vendor_sync.py` 同步 |
| **工具腳本 / 自動化測試** | `3` / `107 pytest` + `3 Node` | 涵蓋契約、排序、路由與格式驗證 |
| **README 語言數** | `7` | `EN`、`zh-TW`、`zh-CN`、`JA`、`KO`、`FR`、`VI` |

安裝支援四大 **CLI（Command-Line Interface，命令列介面）**與代理生態：**Claude Code**（透過 `.claude-plugin/plugin.json` 與 `.claude-plugin/marketplace.json` 封裝為原生外掛）、**Codex**、**Grok** 與 **Antigravity CLI**（`~/.agents/skills`）。安裝後，五個 skill 資料夾以相對路徑互叫腳本，讓代理能順暢串起母圖生成、影片去背、地圖編譯與引擎匯出。

---

## 2. 五大 Agent Skills 與確定性契約

你可以把這五套 skills 想像成**獨立遊戲美術工作室裡的五個專業部門**，共用同一把量尺與同一本收據簿：

<figure class="mfig"><img src="/images/agent-sprite-forge/fig01-five-skills-architecture.svg" alt="Agent Sprite Forge 五大 Skills 架構圖：generate2dsprite、video2dsprite、generate2dmap、generate2dmedia 與 codeart2d，透過共用 Python 模組、JSON Schema 與 0 至 4 的確定性結束代碼連接" width="920" height="420" loading="lazy" /><figcaption><code>0x0funky/agent-sprite-forge</code> 五大 Agent Skills 架構：四套主力產線 skill 加上明確啟用才上場的 <code>codeart2d</code> 備援，並由 9 個同步 Python 模組與 7 個 JSON Schema 統一規範。</figcaption></figure>

| Skill | 腳本 | 文件 | 核心職責 | 主要產出 |
| --- | :---: | :---: | --- | --- |
| [`generate2dsprite`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dsprite/SKILL.md) | `29` | `22` | 母圖、角色、生物、可破壞部件 Boss、道具、圖示、特效、1× 像素風格、繪製招式、全身呼吸待機、32 方向堆疊立體模型與 8 方向小人 | `master.json`、對齊影格、clips v2（60 Hz tick，每秒 60 步計時）、**OKLab**（符合人眼感知的均勻色彩空間）調色盤、Aseprite/Godot 匯出 |
| [`video2dsprite`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/video2dsprite/SKILL.md) | `21` | `13` | 單張核准母圖 → 透過圖生影片（一動作一影片）產出完整動作組、柔邊去背（soft-matte chroma keying，柔邊背景去背）、自動對齊、步態循環、重新計時與 HD/像素/hi-bit 後製 | `animation.json` 3.0、透明 **WebM**（網頁透明影片）、封裝 **MP4**（iPhone 相容）、**PNG**（無損點陣圖）備援、`preview_gif.py` |
| [`generate2dmap`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmap/SKILL.md) | `40` | `21` | 俯視與橫向捲軸地圖、圖塊集、道具包、視差層（以不同速度捲動的景深圖層）、hi-bit 底圖、活體地圖、Blender 打光 HD-2D 戰鬥，以及單檔可玩 **HTML** 網頁遊戲 | `map_bundle.v2`、碰撞／導航檢查、Tiled 1.10 / Godot 4.3+ / **LDtk**（關卡編輯器工具）1.5.3 匯出 |
| [`generate2dmedia`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmedia/SKILL.md) | `9` | `11` | 統一媒體調度層（`route_media.py`）、環境診斷（`forge_doctor.py`）、花費帳本（`media_ledger.py`）、5 個付費 **API**（應用程式介面）轉接器與 3 條本機 CLI 路徑 | 原始 PNG/MP4 與 `job.json`、**SHA-256**（加密檔案指紋）收據、`.forge/ledger.jsonl`（每行一筆 JSON 紀錄） |
| [`codeart2d`](https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/codeart2d/SKILL.md) | `13` | `14` | 僅限明確指定（或結束代碼 `3` 備援）的**最後手段**：PixelSpec **JSON**（以程式碼描述的像素藍圖）、含 **FK/2-bone IK**（正向／反向運動學）的可攜 **SVG**（向量圖）骨架、`fx.v1` 與接縫驗證自動圖塊（自動銜接鄰格邊緣的圖塊） | 精確調色盤影格、`fx-runtime.mjs`、圖塊清單、`codeart-meta.json` |

### 為什麼嚴格的結束代碼對 AI 代理如此重要？

AI 代理擅長即興創作，卻非常容易默默吞掉壞掉的輸出。Agent Sprite Forge 讓每支腳本都遵守四條鐵律：

1. 從專案根目錄執行。
2. **絕不覆寫**既有 `--output-dir`——先在旁邊暫存，支援時再原子發布。
3. 標準輸出只印出**單行 ASCII JSON（純文字 JSON）**，讓代理穩定解析。
4. 透過**確定性結束代碼**回報結果：
   - **`0`**：成功——輸出通過檢查。
   - **`1`**：失敗——未發布任何可用內容。
   - **`2`**：用法錯誤——參數錯誤或缺少必填輸入。
   - **`3`**：`no-route`——沒有可用的 API 金鑰或本機 CLI，允許明確回退至 `codeart2d`。
   - **`4`**：已發布供檢視，但 **QA（品質保證）狀態 = `fail`**——讓開發者與代理直接檢查問題，不必盲猜。

---

## 3. 嚴格三層媒體路由（`route_media.py`）

如果說 `generate2dsprite` 與 `generate2dmap` 是畫師，`route_media.py` 就是**工作室調度台**。它在動筆前會先檢查使用者設定的工具，並嚴格按照三層順序派單；所有 API 金鑰都存在環境變數或使用者設定檔（Linux/macOS 為 `~/.config/agent-sprite-forge/config.json`，Windows 為 `%APPDATA%\agent-sprite-forge\config.json`），絕不放進專案倉庫。**為什麼這很重要？**這套嚴格順序能防止代理觸發意外 API 帳單、將金鑰誤存進 git 倉庫，或在沒告知的情況下把程式碼畫出的圖形充當 AI 美術：

<figure class="mfig"><img src="/images/agent-sprite-forge/fig02-media-routing-tiers.svg" alt="route_media.py 三層媒體路由流程圖：第一層付費 API（OpenAI、Gemini、xAI、BytePlus ModelArk、fal.ai）、第二層本機 CLI（Codex CLI、Antigravity CLI、Grok CLI ACP），以及僅於明確指定或結束代碼 3 時啟用的第三層 codeart2d 備援" width="920" height="390" loading="lazy" /><figcaption><code>generate2dmedia/route_media.py</code> 的嚴格三層路由：存在 API 金鑰即視為擁有者授權；本機 CLI 使用訂閱額度而不將金鑰寫入專案；<code>codeart2d</code> 僅於明確要求或回傳結束代碼 <code>3</code>（<code>no-route</code>）時觸發。</figcaption></figure>

| 層級 / 供應商 | 圖像能力 | 影片能力 | 已查核備註與限制 |
| --- | --- | --- | --- |
| **第一層 · OpenAI**（`OPENAI_API_KEY`） | 生成／編輯，最多 16 張參考圖，原生透明通道（built-in transparency） | — | 預設模型層級：`gpt-image-2.5-sunburst`（目錄已列 `2.6`，並標註 `gpt-image-2` 將於 `2027-02-10` 退役） |
| **第一層 · Google Gemini**（`GOOGLE_API_KEY` / `GEMINI_API_KEY`） | 生成／編輯，最多 14 張參考圖，含 SynthID（Google 隱形 AI 浮水印） | — | 預設模型層級：`gemini-3.1-flash-image` / `gemini-3-pro-image` |
| **第一層 · xAI**（`XAI_API_KEY`） | `grok-imagine-image-2.0`（5 張參考圖） | `grok-imagine-video-1.5`（1–15 秒，480p–1080p） | 於 `480p`/`720p` 支援鎖定尾幀（鎖定收尾姿勢以便俐落循環） |
| **第一層 · BytePlus ModelArk**（`ARK_API_KEY`） | Seedream 5.0（10 張參考圖） | Seedance 2.0/2.5（4–15 秒；2.5 最長 30 秒） | 支援鎖定尾幀；不支援真實人臉 |
| **第一層 · fal.ai**（`FAL_KEY`） | **僅限參考圖編輯**（`generate: false`） | 10 個端點（Kling v3、Veo 3.1、Luma Ray 3.2、MiniMax H3、Wan 3.0、Vidu Q3、LTX-2.5） | 所列影片端點皆支援鎖定尾幀；停用純文生圖 |
| **第二層 · 本機 CLI** | Codex CLI `image_gen`（8 參考圖）→ Antigravity CLI（`agy`）→ Grok CLI 單次呼叫 | Grok CLI **ACP（Agent Client Protocol，代理用戶端協定）**模式（6 秒或 10 秒） | `agy` 會將 JPEG 發布為 PNG；Grok ACP **無法鎖定尾幀**，且在獨立隔離的 `HOME`/`USERPROFILE` 環境下執行 |
| **第三層 · `codeart2d`** | PixelSpec / SVG 骨架 / 自動圖塊 | `fx.v1` 程式化執行期 | 僅限明確指定或結束代碼 `3`（`no-route`）；一律標示為程式碼繪製 |

*（重要原始碼提醒：`capabilities.json` 明確指出**作者並未執行任何付費 API 實測呼叫**，因為作者沒有 API 金鑰——請求格式僅依據官方文件撰寫。）*

---

## 4. 核心工作流：從扁平母圖到活生生的遊戲世界

Agent Sprite Forge 之所以不只是簡單的包裝腳本，在於它從 `v0.4.0` 到 `v1.2.1` 逐一擊破了 2D 獨立開發最常踩的坑：

- **單張母圖 → 完整動作組（`v0.4.0`，`2026-10-06`）：** `sprite_set.py` 拿一張核准的角色插圖，透過圖生影片（每個動作一支影片）、柔邊去背與自動對位，展開成完整動作庫。
- **真正 1× 像素風格與 Hi-Bit 降採樣（`v0.6.0`–`v0.7.0`，`2026-11-13` / `2026-12-05`）：** 直接縮圖會讓俐落的線條糊成一團泥。`pixel_look.py` 與 `finish_frames.py hibit` 採用**多數決降採樣**——就像每個像素區塊由出現最多的顏色勝出——把乾淨的平塗插圖轉成 80 像素的 **hi-bit（高細節現代像素藝術）**精靈圖與 16 色鎖定調色盤。

<figure class="mfig"><img src="/images/agent-sprite-forge/official-hibit-master-to-pixels.avif" alt="Agent Sprite Forge 官方對比圖：將乾淨的無線稿母圖轉換為 80px hi-bit 像素精靈並萃取出 16 色調色盤" width="997" height="420" loading="lazy" /><figcaption>官方 hi-bit 後製管線：乾淨的無線稿母圖經多數決量化降採樣為 80 px hi-bit 精靈圖（以 4× 顯示），並鎖定 16 色調色盤。來源：<a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>。</figcaption></figure>

- **單檔可玩 HTML 遊戲（`v1.0.0`，`2026-12-24`）：** `hd2d_page.py`、`side_view.py` 與 `top_down.py` 將畫作與萃取出的深度圖、光影圖編譯成自包含的可玩 HTML 網頁，涵蓋 Blender 打光 HD-2D Boss 戰、雨港橫向捲軸與活體俯視地圖。
- **文字出招、旋轉立體件與八方向小人（`v1.1.0`，`2026-12-27`）：**
  - `painted_motion.py` 直接在精靈圖自己的像素網格上繪製**關鍵格 → 中間格**，不必依賴影片模型。
  - `solid_forms.py` 把**一張畫變成 32 方向堆疊立體模型**（像疊起一疊薄紙板模擬 3D 旋轉），並附帶可破壞碎片。
  - `eight_ways.py` 產出八方向小人與**法線貼圖（normal maps）**——一份看不見的方向凹凸表，告訴遊戲引擎每個像素面朝哪裡，讓火把與法術能真實打亮角色。
- **王牌混合工作流（`v1.1.2`，`2026-12-27`）：** 影片模型擅長自然物理與節奏，圖像編輯模型擅長清晰細節。`painted-motion.md` 第 7 節將兩者結合：Grok 提供動作草稿影片 → Claude 挑選關鍵格，並在網格上把前後腳染成紫／粉紅色避免左右腳互換（因為扁平 AI 影片在跨步中途常會混淆前後腳）→ Codex 乾淨重繪每一格 → Claude 還原原始配色、臉部、落地線與時間節奏。這類以色彩標記空間位置的概念，正呼應 **ControlNet** 等條件控制技術（參見 [*Adding Conditional Control to Text-to-Image Diffusion Models*](https://arxiv.org/abs/2302.05543)），讓重繪模型在下筆前先掌握明確的姿勢約束。

<figure class="mfig"><img src="/images/agent-sprite-forge/official-hybrid-workflow.avif" alt="官方四格混合工作流示意圖：Grok 動態影片影格、紫粉紅腿部標記草稿、Codex 乾淨重繪以及最終對齊精靈圖" width="1200" height="296" loading="lazy" /><figcaption>官方四格混合工作流（<code>painted-motion.md</code> 第 7 節）：(1) Grok 影片提供動作 → (2) 網格上以紫／粉紅標記遠近腳 → (3) Codex 乾淨重繪 → (4) 還原原色、臉部、落地線與節奏。來源：<a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>。</figcaption></figure>

### 全身呼吸待機（`v1.2.0`）與社群打磨（`v1.2.1`）

早期的 AI 待機動畫常常像**只會眨眼的雕像**。`living_idle.py` 直接以完成的精靈圖為基礎重繪全身呼吸：頭部與雙腳保留原像素，石塊或護甲剛性移動，頭髮、圍巾與火焰自然跟隨。

<figure class="mfig"><img src="/images/agent-sprite-forge/fig03-living-idle-benchmarks.svg" alt="living_idle.py 下半身移動像素比例長條圖：格鬥家由 0% 升至 82%、石巨人由 12% 升至 80%、狼由 0% 升至 87%" width="920" height="360" loading="lazy" /><figcaption><code>living_idle.py</code>（v1.2.0）官方回報的下半身移動像素比例：格鬥家（高 101 像素）由 <code>0%</code> 提升至 <code>82%</code>、石巨人（高 190 像素）由 <code>12%</code> 提升至 <code>80%</code>、狼（高 78 像素）由 <code>0%</code> 提升至 <code>87%</code>。</figcaption></figure>

**`v1.2.1`** 合併了來自 **9 位貢獻者的 21 項社群 PR（Pull Request，合併請求）**，專注在最省開發時間的細節修補：
- **自然數字排序**（第 `10` 格排在 `9` 後面，而不是 `1` 後面）。
- 修正 **pingpong（先正播再倒播的循環）`end` 事件與 tick 捨入**、**LDtk 邊界格差一錯誤**，以及 Godot／預覽器的圖片圖層偏移。
- 新增 **`preview_gif.py`**（**GIF** — Graphics Interchange Format 動態預覽輸出）與更平緩的水面（`"smooth": true`）。
- **影片去背更快更省記憶體：** 49 格 `1280×720` 由 **`9.9s` → `5.9s`**（加速 `1.68×`），`2048×2048` 峰值記憶體由 **`265 MiB` → `190 MiB`**（下降 `28.3%`）。
- **多語文件擴充：** 新增法文與越南文 **README**（專案說明文件），總語言數達 **7 種**。

---

## 5. 官方 AI 橫向對比（`docs/which-ai.md`）

作者於 `2026-12-27` 在 Windows 11 上以 **Codex CLI `0.179`（`GPT-6.3 Astra`）**、**Grok CLI `1.0.104`（`Grok 4.7`）**、**Antigravity CLI `1.6.4`（`Gemini 4 Neon`）**與 **Claude Code（`Claude Opus 5.6`）**進行對比，每招上限 **10 張圖與 3 支影片**（不使用付費 API）。由於每種組合**只跑了一次**，請把這些數據視為**能力側寫**，而非統計排名。

### 任務 A：飛踢側蹴 + 奔跑（`51×90 px` 精靈圖）

| 組合 | 分工方式 | 呼叫量 | 總耗時 | 飛踢產出 | 奔跑產出 |
| --- | --- | --- | :---: | --- | --- |
| **單用 Codex** | 指揮 + 作畫 | `6` 張圖 | `13 min` | `16` 格，`0.93 s` | `12` 格，`0.53 s` |
| **單用 Grok** | 指揮 + 影片 | `3` 支影片（1 未用） | `22 min` | `8` 格，`0.72 s` | `6` 格，`0.50 s` |
| **Claude Code + Codex** | Claude 指揮、Codex 作畫 | `12` 張圖（退件 1） | `101 min` | `13` 格，`0.98 s` | `12` 格，`0.60 s` |
| **Claude + Codex + Grok** *（作者首選）* | Grok 動作 → Codex 重繪 → Claude 指揮／修復 | `13` 張圖 + `2` 支影片 | `65 min` | `16` 格，`1.12 s` | `10` 格，`0.50 s` |

### 任務 B 與任務 C 重點

| 任務 | 組合 | 呼叫量 | 耗時 | 產出與觀察 |
| --- | --- | --- | :---: | --- |
| **任務 B：水獺伐木工** *（一句話提示，待機 + 揮斧）* | 單用 Codex | `5` 張圖 | `13 min` | `85×70 px`，`12` 格重擊 |
| **任務 B：水獺伐木工** | 單用 Grok | `6` 張圖 + `1` 支影片 | `30 min` | `65×69 px`，`9` 格重擊 |
| **任務 C：機器人重錘** *（`71×68 px` 精靈圖）* | Claude + Codex | `10` 張圖 | `64 min` | `17` 格 |
| **任務 C：機器人重錘** | 單用 Codex | `4` 張圖 | `8 min` | `10` 格（全場最快） |
| **任務 C：機器人重錘** | 單用 Antigravity | `2` 張圖 | `23 min` | `8` 格（**生圖額度耗盡**——無中間格） |
| **任務 C：機器人重錘** | 單用 Grok | `1` 支影片 | `20 min` | `6` 格 |

實戰結論非常務實：**日常精靈圖單用 Codex 又快又省**，**Grok 最適合當動作參考**（較不適合獨立完稿），而當你想花約一小時打磨主角招牌技時，**Claude + Codex + Grok 三方混合流程**的動作質感最強。

---

## 6. 世界地圖與遊戲引擎整合

除了角色精靈，`generate2dmap` 也能組裝包含道具、陰影與碰撞資料的多層俯視與橫向捲軸地圖，匯出給 Tiled 1.10、LDtk 1.5.3 與 Godot 4.3+。下方的 Stoneford 分層預覽展示了地面、道具與氛圍圖層的堆疊效果，Godot 編輯器截圖則示範精靈資源匯入後的工作環境。

<figure class="mfig"><img src="/images/agent-sprite-forge/official-stoneford-layered.avif" alt="Stoneford 官方俯視分層地圖預覽，展示地面圖塊、道具、建築與氛圍光影圖層" width="1200" height="800" loading="lazy" /><figcaption>透過 <code>generate2dmap</code> 產生的 Stoneford 官方俯視分層地圖預覽，分離地面圖塊、道具、陰影與樹冠圖層。來源：<a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>。</figcaption></figure>

<figure class="mfig"><img src="/images/agent-sprite-forge/official-godot-editor.avif" alt="Agent Sprite Forge 精靈圖集與中繼資料匯入 Godot 編輯器的官方截圖" width="1200" height="711" loading="lazy" /><figcaption>Godot 編輯器整合官方截圖。依 <code>docs/known-limitations.md</code> 說明，Godot、LDtk、Aseprite、Phaser、PixiJS 與 Unity 匯出目前多為剖析層級驗證（僅驗證檔案載入無語法錯誤；5 組資源僅在 Godot 4.5.1 無 GUI 視窗下執行載入檢查，未在完整場景中實際試玩目視）。來源：<a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge</a>。</figcaption></figure>

---

## 7. 原始碼查核差異、注意事項與誠實限制

交叉比對原始碼、**CHANGELOG**（版本異動紀錄）與 `docs/known-limitations.md` 後，有六項具體差異與限制值得在導入前了解：

1. **官方視覺圖仍留有舊版徽章與文案：** `src/playable/film-poster-en.webp`（本文封面圖）仍印著 v1.0.0 時期的 **`7K STARS`** 徽章，而專案截至 `2026-12-30` 已有 **`14,525` 顆星**。同樣地，`src/banner.png` 副標仍寫著 `"Agent Skills for turning prompts into 2D GIFs & sprite sheets"`，尚未反映後續新增的可玩 HTML 遊戲、HD-2D 戰鬥與活體地圖。
2. **`CHANGELOG.md` 語言數過時：** `v1.1.2` 條目仍寫 `"in all five languages"`，但 `v1.2.1` 已加入法文與越南文，目前共 **7 種 README 語言**。
3. **`v1.2.1` 日期相差一天：** GitHub Release 顯示 `v1.2.1` 發布於 **`2026-12-29`**（推送時間 `2026-12-29T21:19:52Z`），但 `CHANGELOG.md` 將 `v1.2.1` 與 `v1.2.0` 標記為 **`2026-12-30`**（時區偏移所致）。
4. **`capabilities.json` 模型目錄落差與未實測 API：** 目錄已列出 `gpt-image-2.6-sunburst` / `gpt-image-2.6-flare` 與 `gemini-nano-banana-3`（`2026-12-27` 查核），並提醒 `gpt-image-2` 將於 **`2027-02-10`** 退役，但預設 `tiers.image` 仍指向 `gpt-image-2.5-sunburst` 與 `gemini-3.1-flash-image` / `gemini-3-pro-image`。此外 `fal.ai` 影像模型**僅支援編輯**（`generate: false`），且檔案明確警告**作者沒有 API 金鑰，未曾執行任何付費 API 實測呼叫**。
5. **僅在 Windows 實測與樣本偏小（`docs/known-limitations.md`）：**
   - 開發與測試環境僅限 **Windows 11**（`RTX 4090`、Blender `5.2.5`、Chrome/Edge、Python `3.13`、`ffmpeg 8.0.1`）；**Linux、macOS、Safari、Firefox 與實體手機皆未測試**。
   - 引擎匯出（Godot 4.3+、LDtk 1.5.3、Aseprite、Phaser、PixiJS、Unity）多數僅完成**剖析層級驗證**（僅確認檔案載入無語法錯誤；5 組在 Godot `4.5.1` 無 GUI 視窗環境載入，未在完整場景中目視試玩檢查）。
   - 影片柔邊去背（soft-matte，柔邊綠幕移除）、自動去溢色（auto-despill，清除殘留綠／藍邊緣光暈）與循環門檻僅在**一支真實影片**（Ryo 片段）上調校；閃爍度達 **`3.6` 次／影格對**（flips/frame-pair，相鄰影格間的像素跳變次數），未達 **`2.0`** 目標值。
   - `solid_forms.py` 與 `eight_ways.py` 在單用 Grok 生圖時表現不佳；Antigravity 在任務 C 生 2 張圖即耗盡額度；`living_idle.py` 尚未由全新代理從頭實測。
6. **外部遊戲授權邊界：** [*HUNDRED BONES*（`bones.suixu.ai`）](https://bones.suixu.ai/?lang=en&from=readme-en) 屬**專有作品**，程式碼與美術皆**不在**儲存庫中，也**不受** MIT 授權涵蓋。

---

## 8. 快速上手：安裝五套 Skills

只要使用既有的本機 CLI 訂閱，**不需付費 API 金鑰**就能透過 `route_media.py` 的第二層路徑啟動：

```bash
# 步驟一：安裝至 Antigravity CLI (~/.agents/skills)
git clone --depth 1 https://github.com/0x0funky/agent-sprite-forge.git
cp -r agent-sprite-forge/skills/* ~/.agents/skills/

# 步驟二：檢查可用工具、本機 CLI 與 API 金鑰
python3 ~/.agents/skills/generate2dmedia/scripts/forge_doctor.py
```

若使用 **Claude Code**，可透過 `.claude-plugin/marketplace.json` 以外掛市集（plugin marketplace）方式安裝；若使用 **Codex** 或 **Grok**，將 `skills/` 下五個資料夾複製或建立符號連結（目錄捷徑）至代理的 skills 目錄，準備好 Python 3.10+ 與 **FFmpeg**，僅在需要 Blender 打光 HD-2D Boss 戰網頁時再另裝 Blender 4.2+（免費 3D 算圖軟體）即可。

---

## 9. 專有名詞與縮寫速查表

| 名詞 / 縮寫 | 白話說明 |
| --- | --- |
| **Agent Skill / `SKILL.md`** | 供 AI 程式助理按需載入的模組化指令與輔助腳本資料夾。 |
| **ACP** | Agent Client Protocol（代理用戶端協定）—— Grok CLI 生成影片時使用的互動模式。 |
| **API / CLI** | 應用程式介面（遠端網路服務）／命令列介面（終端機工具）。 |
| **Chroma Key / Auto-Despill** | 色鍵去背（綠／藍幕背景移除）與自動去溢色（清除邊緣殘留的綠／藍光暈）。 |
| **FK / 2-bone IK** | 正向／反向運動學 —— 以關節角度或目標位置控制角色肢體的骨架運算。 |
| **GIF / PNG / JPEG / WebM / MP4** | 常見圖影格式（動態預覽、無損靜圖、壓縮照片、網頁透明影片、行動裝置相容影片）。 |
| **HD-2D** | 將 2D 像素精靈結合現代 3D 光影、景深與陰影的視覺風格。 |
| **Hi-bit** | 高細節現代像素藝術，比經典 8-bit/16-bit 精靈擁有更豐富的色彩與光影層次。 |
| **JSON / JSONL / JSON Schema** | 結構化純文字資料、每行一筆紀錄的日誌格式，以及資料格式驗證契約。 |
| **LDtk / Aseprite / Godot / Tiled** | 常見獨立 2D 遊戲工具：關卡編輯器（LDtk、Tiled）、像素繪圖軟體（Aseprite）與遊戲引擎（Godot）。 |
| **MiB** | Mebibyte —— 二進位記憶體單位，等於 `1,048,576` 位元組（`1,024 KiB`）。 |
| **Normal Map** | 法線貼圖 —— 看不見的方向凹凸表，讓動態光影能真實打亮平面精靈。 |
| **OKLab** | 符合人眼感知的均勻色彩空間，數值距離更貼近人眼判別的色差。 |
| **QA / PR / MIT** | 品質保證（檢查流程）、合併請求（程式碼貢獻）與 MIT 寬鬆開源授權。 |
| **SHA-256** | 加密檔案指紋，用來確認輸出檔案未被篡改或損毀。 |
| **Sprite Sheet / Stacking** | 將所有動畫影格排成單張網格的精靈圖集／堆疊多層平面切片以模擬 3D 旋轉的技術。 |

<p class="mfig-source-note"><span class="mfig-source-label">全部官方原文來源</span> <a href="https://github.com/0x0funky/agent-sprite-forge" target="_blank" rel="noopener noreferrer">0x0funky/agent-sprite-forge (GitHub)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dsprite/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dsprite/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/video2dsprite/SKILL.md" target="_blank" rel="noopener noreferrer">video2dsprite/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmap/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dmap/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/generate2dmedia/SKILL.md" target="_blank" rel="noopener noreferrer">generate2dmedia/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/skills/codeart2d/SKILL.md" target="_blank" rel="noopener noreferrer">codeart2d/SKILL.md</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/which-ai.md" target="_blank" rel="noopener noreferrer">Which AI? (docs/which-ai.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/known-limitations.md" target="_blank" rel="noopener noreferrer">Known Limitations (docs/known-limitations.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/routes-and-keys.md" target="_blank" rel="noopener noreferrer">Routes & Keys (docs/routes-and-keys.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/blob/main/docs/tools.md" target="_blank" rel="noopener noreferrer">Tools & Requirements (docs/tools.md)</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.2.1" target="_blank" rel="noopener noreferrer">Release v1.2.1</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.2.0" target="_blank" rel="noopener noreferrer">Release v1.2.0</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.1.2" target="_blank" rel="noopener noreferrer">Release v1.1.2</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.1.0" target="_blank" rel="noopener noreferrer">Release v1.1.0</a> · <a href="https://github.com/0x0funky/agent-sprite-forge/releases/tag/v1.0.0" target="_blank" rel="noopener noreferrer">Release v1.0.0</a> · <a href="https://github.com/patch-gg/pixelfx" target="_blank" rel="noopener noreferrer">patch-gg/pixelfx</a> · <a href="https://github.com/rehan-remade/hollow-crown" target="_blank" rel="noopener noreferrer">rehan-remade/hollow-crown</a> · <a href="https://www.spritefusion.com/pixel-art-vfx" target="_blank" rel="noopener noreferrer">Sprite Fusion Pixel Art VFX</a> · <a href="https://arxiv.org/abs/2302.05543" target="_blank" rel="noopener noreferrer">Adding Conditional Control to Text-to-Image Diffusion Models</a> · <a href="https://bones.suixu.ai/?lang=en&from=readme-en" target="_blank" rel="noopener noreferrer">HUNDRED BONES</a> · <a href="https://asf.suixu.ai/?from=readme-en" target="_blank" rel="noopener noreferrer">Agent Sprite Forge Browser Waitlist</a> · <a href="https://ffmpeg.org/" target="_blank" rel="noopener noreferrer">FFmpeg</a></p>
