---
title: "AutoClip (v1.8.3) 深度解析：本機優先 AI 影片剪輯、免 API Key MCP 工作流與單行程架構"
description: "深入拆解 zhouxiaoka/autoclip v1.8.3：Tauri v2 + Python/FastAPI/SQLite 單行程設計、AutoMotion Beta、本機 Whisper 與 SenseVoice 語音辨識、兩項官方 Agent Skill、免 API Key MCP 兩段式工作流，以及官方單次實測耗時與成本紀錄。"
pubDate: 2026-12-26T14:50:00+01:00
category: "AI Agents"
tags: ["AutoClip", "Video Editing", "MCP", "Agent Skills", "FFmpeg", "Whisper", "Local-First"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "AutoClip v1.8.3 編輯封面：展示官方應用程式圖示與 Studio 編輯器中的 9:16 直式人物構圖與字幕範本"
---

# AutoClip (v1.8.3) 深度解析：本機優先 AI 影片剪輯、免 API Key MCP 工作流與單行程架構

於 **2026 年 12 月 25 日** 發布的 **`AutoClip` `v1.8.3`**（GitHub 專案 `zhouxiaoka/autoclip`，截至 2026 年 12 月 26 日已累積 `25,144` stars、`3,095` forks），是一款採用 MIT 授權的開源桌面應用程式、Docker 網頁服務、**CLI**（Command-Line Interface，命令列介面）與 **MCP**（Model Context Protocol，模型上下文協定）伺服器，專為將長影片、Podcast 與直播回放裁切為可直接發布的短影音而設計。AutoClip 定位為免訂閱的開源 OpusClip 替代方案，將解碼、人物構圖、字幕燒錄與算圖全數留在**本機執行**，並內建兩項官方 **Agent Skills** 與**免 API Key 兩段式工作流**，可直接沿用既有的 Claude Code、Cursor 或 Codex 訂閱來完成精華片段規劃。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://github.com/zhouxiaoka/autoclip" target="_blank" rel="noopener noreferrer">zhouxiaoka/autoclip Repository</a> · <a href="https://github.com/zhouxiaoka/autoclip/releases/tag/v1.8.3" target="_blank" rel="noopener noreferrer">AutoClip Desktop v1.8.3 Release</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/skills/autoclip/SKILL.md" target="_blank" rel="noopener noreferrer">Skill: autoclip (SKILL.md)</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/skills/template-cloner/SKILL.md" target="_blank" rel="noopener noreferrer">Skill: template-cloner (SKILL.md)</a> · <a href="https://pypi.org/project/autoclip-mcp/" target="_blank" rel="noopener noreferrer">PyPI: autoclip-mcp</a></p>

<figure class="mfig">
  <img src="/images/autoclip/official-autoclip-icon.avif" alt="AutoClip 官方桌面應用程式圖示，黑底圓角方形內嵌襯線體 A 字標" width="256" height="256" loading="lazy" />
  <figcaption>圖 1 — AutoClip 官方應用程式圖示（<code>src-tauri/icons/icon.png</code>）。AutoClip 本體採 MIT 授權，但選用的第三方語音辨識權重（如 <a href="https://huggingface.co/FunAudioLLM/SenseVoiceSmall" target="_blank" rel="noopener noreferrer">SenseVoiceSmall</a>）各自適用其原始授權條款。來源：<a href="https://github.com/zhouxiaoka/autoclip" target="_blank" rel="noopener noreferrer">zhouxiaoka/autoclip</a>。</figcaption>
</figure>

---

## 1. 術語與縮寫速查表

AutoClip 橫跨桌面封裝、影音編碼、語音辨識與 AI Agent 工具串接，以下先以白話整理本文會用到的核心術語：

| 術語 / 縮寫 | 在 AutoClip 中的白話說明 |
| :--- | :--- |
| **API**（Application Programming Interface，應用程式介面） | 讓軟體元件彼此通訊的介面；AutoClip 暴露本機 HTTP 端點，供前端、CLI 與 AI 代理程式觸發剪輯任務。 |
| **ASR**（Automatic Speech Recognition，自動語音辨識） | 將音軌轉寫為帶時間戳記文字的技術，可透過 Whisper、SenseVoiceSmall 或雲端語音模型執行。 |
| **SRT**（SubRip 字幕檔） | 純文字字幕格式，內含編號與 `HH:MM:SS,mmm` 時間軸；若已有 SRT，AutoClip 可直接跳過 ASR 加速處理。 |
| **LLM**（大型語言模型） | 負責替逐字稿評分、挑選前 2–3 秒吸睛鉤子（hook），並產生貼文標題、文案與標籤的模型。 |
| **MCP**（模型上下文協定） | 開放協定，讓 Claude Code、Cursor、Codex、OpenCode 等代理程式直接呼叫 `prepare_media`、`render_from_plan` 等本機工具。 |
| **FFmpeg / `ffprobe`** | 內建於 AutoClip 內的開源靜態影音引擎，負責解碼、裁切、字幕燒錄與硬體加速輸出。 |
| **Tauri v2** | 基於 Rust 的輕量桌面框架，用來封裝 React/Vite 前端並管理內嵌 Python 後端，無須打包整套 Chromium。 |
| **FastAPI 與 SQLite** | Python 非同步 API 框架搭配單檔關聯式資料庫（`autoclip.db`），省去外部佇列中介軟體的維運負擔。 |
| **SAR 1:1**（像素寬高比 1:1） | 正方形像素中繼資料，確保輸出的直式影片精準維持 `1080×1920`，不會在社群平台上被拉伸變形。 |
| **DMG**（Apple 磁碟映像檔） | macOS 常見的安裝檔格式，用於發布 Apple Silicon 版本的 `AutoClip.Desktop_1.8.3_aarch64.dmg`。 |
| **SmartScreen** | Windows Defender 的應用程式信譽警示，執行未簽章安裝檔（`x64-setup.exe`）時會觸發提醒。 |
| **PyPI 與 `uvx`** | **PyPI** 為託管 `autoclip-mcp` 的 Python 套件庫；**`uvx`** 可在隔離環境直接執行套件而無須全域安裝。 |
| **VAD**（語音活動偵測） | 利用 `webrtcvad` / FSMN-VAD 偵測人聲與靜音邊界，提升時間戳對齊與切點準確度。 |
| **ONNX**（Open Neural Network Exchange，開放神經網路交換格式） | 跨平台推論格式，驅動 AutoClip 內建的本機視覺分割模型，實現三層景深字幕範本。 |
| **Docker** | 容器化執行環境，將 AutoClip 的前後端與 FFmpeg 打包為可於 Linux 與 Intel Mac 自架的網頁服務。 |

---

## 2. 產品定位與 `v1.8.3` 更新重點

AutoClip 支援三種輸入來源：**本機影片檔**（`.mp4`、`.mkv` 等）、**HTTPS 連結**（透過 `yt-dlp` 擷取 YouTube 與 Bilibili）以及**直播回放**（**OBS**〔Open Broadcaster Software〕本機錄影、Twitch、YouTube、Kick 與 Discord），並對應 **7 個發布平台 ID**：`tiktok`、`youtube_shorts`、`instagram_reels`、`youtube_long`（需 `>= 180s`）、`douyin`、`xiaohongshu` 與 `bilibili`。每支輸出片段都會附上裁切好的影片（`9:16` 直式或原始 `16:9`）、燒錄／翻譯字幕、封面圖（預設免費本機排版，亦可選用 AI 生圖）、貼文文案／標籤與可匯出的 ZIP 發布包。

專案目前為**個人獨立維護**，透過 GitHub Issues 與 Discussions 提供非同步社群支援；README 列出支援 **21 種介面語言**（含繁體中文、簡體中文、英文、日文、韓文、西文、法文、德文等）。

### `v1.8.3` 核心亮點（2026 年 12 月 25 日）

- **AutoMotion Beta（首度登場）：** 為表現最佳的片段自動套用背景動態視覺增強，預設為 **`top1`**（可在偏好設定切換 `Top 1 / All / Off`）。支援一鍵原位安裝選用 `framing/packaging` 元件、保留 1.8 秒品牌片尾、不更動原始片段，且輸出與發布完全遵循所見即所得（**WYSIWYG**）。
- **可發布性 P0/P1 改善：** 中文預設樣式改為乾淨滿版 `classic` / `interview_zh` 裁切（**SAR 1:1**、精準 `1080×1920`），加入 Whisper `auto` 簡體中文標點注入、可複用字幕的 **`POST /rescreen`**（**Refresh Batch** 搭配 5 種切角快選）、Editorial v2 前 **2–3 秒 hook 優先排序**，並改善 `cinema` 英文短語斷行。
- **回饋修正：** 修復標題輸入空白鍵異常（`#1375`）、Editorial v2 `payoff_quote` 換行截斷（`#1388`），並將 YouTube `source_blocked` 反爬蟲錯誤與 AI 供應商錯誤清楚分離，提供一鍵改走本機上傳的退路（`#1399`）。

<figure class="mfig">
  <img src="/images/autoclip/official-studio-editor.avif" alt="AutoClip Studio 編輯器官方截圖，顯示 9:16 直式人物構圖與 Classic、Editorial、Street 樣式切換" width="1280" height="800" loading="lazy" />
  <figcaption>圖 2 — AutoClip Studio 編輯器官方介面截圖（v1.7 系列），呈現 9:16 直式人物追蹤構圖、時間軸微調以及 <code>Classic</code>、<code>Editorial</code>、<code>Street</code> 樣式切換。來源：<a href="https://github.com/zhouxiaoka/autoclip" target="_blank" rel="noopener noreferrer">zhouxiaoka/autoclip</a>（<code>docs/images/v1.7/en-studio.webp</code>）。</figcaption>
</figure>

---

## 3. 本機優先的單行程架構

許多自架影片處理管道要求使用者先啟動 **Redis**（記憶體訊息代理）、**Celery**（分散式任務佇列）、**Flower**（佇列監控介面）、PostgreSQL 與獨立轉檔 Worker 才能開始剪片。AutoClip 刻意反其道而行，採用**單行程本機優先架構**，在大幅降低部署門檻的同時，仍保有持久化任務佇列與當機復原能力。

<figure class="mfig">
  <img src="/images/autoclip/fig01-pipeline-and-mcp.zh-hant.svg" alt="AutoClip 單行程本機優先架構圖（Tauri v2、React、FastAPI、SQLite、FFmpeg、ONNX）與免 API Key MCP 兩段式工作流" width="600" height="840" loading="lazy" />
  <figcaption>圖 3 — AutoClip 的單行程本機優先架構（Tauri v2 桌面端或 Docker 容器，整合 FastAPI、SQLite、可攜式 Python 與靜態 FFmpeg），以及免 API Key 的 MCP 兩段式工作流（<code>prepare_media</code> → 宿主代理依據 SRT 規劃 → <code>render_from_plan</code>）。資料來源：<a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/MCP.en.md" target="_blank" rel="noopener noreferrer">docs/MCP.en.md</a> 與 <a href="https://github.com/zhouxiaoka/autoclip" target="_blank" rel="noopener noreferrer">zhouxiaoka/autoclip</a>。</figcaption>
</figure>

### 分層架構一覽

| 層級 | 採用技術 | 設計職責 |
| :--- | :--- | :--- |
| **桌面外殼**（`src-tauri/`） | **Tauri v2**（Rust）、`autoclip://` deep-link、minisign 自動更新 | 內建可攜式 Python 與靜態 FFmpeg，讓 macOS 與 Windows 使用者免裝前置環境。 |
| **前端介面**（`frontend/`） | React `18.2`、TypeScript `5.2`、Vite `5`、Ant Design `5.12`、Tailwind CSS `4.1`、Zustand `4.4`、React Router `7.18` | Studio 編輯器、直播回放掃描、每週發布行事曆、範本庫與 21 語系 `i18next` 介面。 |
| **後端 API**（`backend/`） | Python `>=3.11`、**FastAPI** `0.141.1`、Uvicorn `0.52.4`、SQLAlchemy `2.0.52`、Alembic `1.19.2`、Pydantic `2.13.5` | 提供 REST + WebSocket API、調度剪輯流程，並同時暴露 CLI（`cli.py`）與 MCP 伺服器（`mcp_server.py`）。 |
| **資料庫與佇列** | **SQLite**（`sqlite:///./data/autoclip.db`） | 負責持久化批次佇列、當機復原與受控執行緒池 — **完全無須 Redis、Celery 或 Flower**。 |
| **影音與本機推論** | 靜態 **FFmpeg / `ffprobe`**（支援 Apple Silicon 硬體編碼）、`yt-dlp`、`pysrt`、`webrtcvad-wheels`、Pillow、ONNX 模型 | 影片下載、音訊與 VAD 切分、人物追蹤構圖、景深圖層合成與 `SAR 1:1` MP4 輸出。 |

### 平台發布與程式碼簽章注意事項

| 平台 | 安裝方式 | 簽章／執行提醒 |
| :--- | :--- | :--- |
| **macOS（Apple Silicon）** | `brew install --cask autoclip` 或下載 `AutoClip.Desktop_1.8.3_aarch64.dmg` | **已完成 Apple Developer ID 簽章與公證（Notarized）**（`v1.7.3+`），可直接開啟。 |
| **Windows 10/11（x64）** | 下載 `AutoClip.Desktop_1.8.3_x64-setup.exe` | **目前尚未簽章** — 執行時會觸發 **Windows SmartScreen** 警示（點選「其他資訊 → 仍要執行」）。相關進度追蹤於 Issue `#119`（詳見 [`CODE_SIGNING.md`](https://github.com/zhouxiaoka/autoclip/blob/main/docs/CODE_SIGNING.md)）。 |
| **Intel Mac 與 Linux** | Docker Compose 或 CLI / MCP（`uvx autoclip-mcp`） | 無原生桌面安裝檔，建議改用自架 Docker 網頁版或無頭代理整合。 |

---

## 4. 處理管線、範本生態與支援的 AI / ASR 供應商

AutoClip 在 `<data_dir>/ai-model-settings.json` 中透過原子寫入將**連線金鑰**與**任務綁定**（`analysis`、`vision`、`cover` 與 `ASR`）分離，並支援動態模型探索（`POST /settings/ai-models/discover`），可透過 `models.dev`（快取 24 小時）與 Ollama `/api/show` 查詢模型能力。

### 支援的模型與語音辨識（ASR）選項

| 類別 | 支援選項 | 特性與權衡 |
| :--- | :--- | :--- |
| **雲端 LLM 供應商** | `dashscope`（阿里雲通義千問，含國內與國際端點）、`openai`（或相容 Base URL）、`gemini`、`deepseek`、`seed`（火山方舟）、`kimi`、`glm`、`grok`、`infistar`、`api88`、`apimart` | 負責單輪精華評分、hook 挑選、翻譯與貼文文案生成。 |
| **本機 LLM 供應商** | **`ollama`**（`http://localhost:11434/v1`）與 **`lmstudio`** | 逐字稿完全不離開本機；效果取決於本機模型參數規模與上下文長度。 |
| **既有字幕（快速通道）** | 作者上傳 `.srt` 或平台現有字幕 | **ASR 耗時為 0 分鐘** — 直接跳過轉寫，進入精華挑選階段。 |
| **本機 ASR：`faster-whisper`** | 下載至 `whisper-models/hub`（支援 `huggingface.co` 並自動備援 `hf-mirror.com`） | 音訊不離開本機；可透過 `AUTOCLIP_WHISPER_MODEL_SOURCE` 指定下載來源。 |
| **本機 ASR：`SenseVoiceSmall`** | 選用 **FunASR `1.3.14`** + **FSMN-VAD**，運行於隔離 Python 子行程（`sensevoice/runtime`） | 產出嚴格字級時間戳（`.words.json`），支援中、粵、英、日、韓與自動偵測；預設 CPU 2 執行緒，**Windows 安裝約占 5.8 GB**（建議預留 `>= 8 GB` 磁碟空間）。 |
| **雲端 ASR** | 例如阿里雲 DashScope `qwen-audio-3.1-asr-flash` | 實測筆記中採 8 路併發上傳；2–3 小時長片速度最快，但音訊會上傳至雲端。 |
| **直接發布整合** | Bilibili 或 **[Upload-Post](https://www.upload-post.com)**（`UPLOAD_POST_API_KEY` / `UPLOAD_POST_USER`） | 支援 TikTok、Instagram、YouTube Shorts、X 與每週排程行事曆。 |

### 內建樣式、景深範本與 Style Cloner

AutoClip 內建 **5 種核心樣式**（`editorial`、`street`、`news`、`cinema`、`classic`），並提供可熱更新的**範本目錄**（README 連結 [`autoclip.tv/en/templates/`](https://autoclip.tv/en/templates/) 的 100+ 免費樣式，而 `skills/autoclip/SKILL.md` 則提到包含本機三層 ONNX 景深範本在內的 **370+** 動態範本，如 `depth_billboard`、`depth_zen`、`depth_chapter_num`、`depth_neon_glow` 與 `depth_card_peek`）。針對雙人 Podcast 或訪談，直式重構圖會結合人物追蹤（`crop` / `podcast` / `interview`）與雙人寬景 `fit` 備援（`blur` 或 `bars` 背景）。

透過 **Style Cloner**（`TemplateSpec v2`），使用者只需提供參考影片或截圖，就能將其版面、字體與配色反推封裝為可攜式 `.autoclip-style.zip` 範本包。

<figure class="mfig">
  <img src="/images/autoclip/official-clip-results.avif" alt="AutoClip 成品結果庫官方截圖，顯示三支已算圖完成的直式短影音與下載、發布、編輯按鈕" width="1280" height="800" loading="lazy" />
  <figcaption>圖 4 — AutoClip 成品結果庫官方截圖（v1.7 系列），展示三支已完成算圖的直式短影音，支援直接下載、二次編輯或一鍵發布。來源：<a href="https://github.com/zhouxiaoka/autoclip" target="_blank" rel="noopener noreferrer">zhouxiaoka/autoclip</a>（<code>docs/images/v1.7/en-results.webp</code>）。</figcaption>
</figure>

---

## 5. 原生 MCP 伺服器與兩項官方 Agent Skills

AutoClip 並非只把 AI 代理當成附加功能，而是同步發布了 PyPI 套件（[`autoclip-mcp`](https://pypi.org/project/autoclip-mcp/)）、**Claude Code 外掛清單**（[`.claude-plugin/plugin.json`](https://github.com/zhouxiaoka/autoclip/blob/main/.claude-plugin/plugin.json)）、**MCP 設定檔**（[`.mcp.json`](https://github.com/zhouxiaoka/autoclip/blob/main/.mcp.json)，啟動 `uvx autoclip-mcp` 並透過環境變數傳遞 `AUTOCLIP_API_KEY`，不經由工具參數暴露），以及**兩項官方 Agent Skills**：

| 官方 Agent Skill | 原始碼連結 | 自動化範疇 |
| :--- | :--- | :--- |
| **`autoclip`** | [Repository](https://github.com/zhouxiaoka/autoclip) · [`skills/autoclip/SKILL.md`](https://github.com/zhouxiaoka/autoclip/blob/main/skills/autoclip/SKILL.md) | 端到端 URL 或本機影片剪輯 → 構圖短片、封面、貼文文案與 ZIP 發布包，完整涵蓋**免 API Key 兩段式工作流**。 |
| **`template-cloner`** | [Repository](https://github.com/zhouxiaoka/autoclip) · [`skills/template-cloner/SKILL.md`](https://github.com/zhouxiaoka/autoclip/blob/main/skills/template-cloner/SKILL.md) | 5 步驟迴圈：以 `scripts/template_cloner.py extract-ref` 擷取參考影格、分析 7 個視覺維度生成 `TemplateSpec v2`、通過安全驗證並於本機熱安裝。 |

### 免 API Key 兩段式工作流（Zero-API-Key Split Workflow）

傳統 AI 剪輯工具通常要求額外申請 LLM API Key。AutoClip 的 `autoclip` Skill 與 MCP 伺服器設計了**兩段式拆解流程**，直接將「挑精華片段」交給宿主 AI 編程代理（Claude Code、Cursor、Codex 或 OpenCode）：

1. **準備素材（`prepare_media` / `autoclip ingest`）：** 於本機下載或讀取影片，產出帶時間戳的 `.srt` 字幕（可複用既有字幕或執行本機 Whisper / SenseVoice）。
2. **規劃片段（宿主代理）：** 代理程式直接在既有訂閱環境內讀取 SRT，輸出結構化 `plan.json`（含起迄時間、hook、標題與樣式）。
3. **本機算圖（`render_from_plan` / `autoclip render --plan plan.json`）：** AutoClip 呼叫本機 FFmpeg 完成裁切、字幕燒錄、封面排版與 ZIP 匯出 — **全程不需額外設定 LLM API Key**。

除了 `prepare_media`、`render_from_plan` 與 `check_environment` 之外，MCP 伺服器還提供 `get_version`、`list_styles`、`start_quick_output`、`list_recordings`、`get_quick_output_status` 與 `cancel_job`，並內建 5 組提示詞範本：`clip_obs_gaming_highlights`、`clip_podcast_to_shorts`、`clip_zero_api_key`、`clone_viral_style` 與 `batch_repurpose_folder`。

---

## 6. 快速啟動：MCP / CLI 與 Docker 部署

### Agent Skill、MCP 伺服器與 CLI

```bash
# 加入 Claude Code MCP 伺服器
claude mcp add autoclip -- uvx autoclip-mcp

# 安裝官方 Agent Skills（支援 Claude Code / Cursor / Codex / OpenCode）
npx skills add zhouxiaoka/autoclip

# 或透過 PyPI / uvx 直接執行 CLI
pip install autoclip-mcp
autoclip --version
autoclip produce talk.mp4 --srt talk.srt --platform tiktok --portrait-style podcast --json
autoclip outputs PROJECT_ID --export-kits
```

### 自架 Docker 網頁版（Linux / Intel Mac）

```bash
git clone https://github.com/zhouxiaoka/autoclip.git
cd autoclip
cp env.example .env
mkdir -p data logs uploads
docker compose build
docker compose run --rm --no-deps --user root --entrypoint sh autoclip -c 'chown -R autoclip:autoclip /app/data /app/logs /app/uploads'
docker compose up -d
```

啟動後，Web UI 位於 `http://localhost:3000`，API 文件位於 `http://localhost:8000/docs`，健康檢查端點為 `http://localhost:8000/api/v1/health/`。Docker 預設僅綁定於 **`127.0.0.1`**（`${AUTOCLIP_BIND_HOST:-127.0.0.1}`）。若需開放區網或公網存取，請務必設定 `AUTOCLIP_BIND_HOST=0.0.0.0`、`AUTOCLIP_ALLOWED_HOSTS`（防範 DNS rebinding）與高強度 `AUTOCLIP_API_TOKEN` — 未設定時，非本機對 `/api/v1/settings/*` 的請求會回傳 HTTP `403`。

---

## 7. 官方單次實測耗時與成本紀錄（`docs/COST_PER_VIDEO.md`）

AutoClip 在 [`docs/COST_PER_VIDEO.md`](https://github.com/zhouxiaoka/autoclip/blob/main/docs/COST_PER_VIDEO.md) 公開了 **2026 年 10 月 1 日** 於 **Apple Silicon Mac** 上實測的營運紀錄（文字 LLM 使用 `qwen-plus`，以輸入 `¥0.8/M` tokens、輸出 `¥2/M` tokens 估算）。

> **重要方法論提醒：** 這些數據屬於**非標準化的歷史單次執行紀錄**，並非針對 OpusClip 或其他競品的對照基準測試（Benchmark）。各支影片的片長、片段數量與管線設定皆不同，且**估算的 LLM 成本不包含雲端 ASR、視覺模型、AI 封面生圖與發布服務費用**。官方目前亦未發布精華準確率／召回率的標準評測報告。

<figure class="mfig">
  <img src="/images/autoclip/fig02-cost-per-video-records.zh-hant.svg" alt="AutoClip docs/COST_PER_VIDEO.md 四支長影片的單次實測耗時與文字 LLM 估算成本圖表" width="600" height="650" loading="lazy" />
  <figcaption>圖 5 — 取自 <code>docs/COST_PER_VIDEO.md</code> 的非標準化單次營運紀錄（2026-10-01 於 Apple Silicon 搭配 <code>qwen-plus</code> 實測）。請留意圖中 LLM 成本不含雲端 ASR、視覺模型、AI 封面生圖與發布服務。來源：<a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/COST_PER_VIDEO.md" target="_blank" rel="noopener noreferrer">docs/COST_PER_VIDEO.md</a>。</figcaption>
</figure>

### 管線演進紀錄（4 支實測影片，本機 Whisper `base`）

| 影片 | 片長 | 管線版本 | 總耗時 | 候選 → 自動產出 | LLM 呼叫次數 | Tokens（輸入 / 輸出） | 估算 LLM 成本 |
| :--- | :--- | :--- | ---: | :--- | ---: | :--- | ---: |
| MrBeast（英 → TikTok） | 2h 06m | 舊版 | **65 min** | 33 → 33 | 194 | 531K / 106K | ¥0.64 |
| Karpathy（英 → 抖音） | 2h 26m | 過渡版 | 34 min | 25 → 25 | 53 | 143K / 25K | ¥0.16 |
| Jensen Huang（英 → 小紅書） | 1h 43m | **新版**（作者字幕） | **7.5 min** | 21 → 10 | 34 | 77K / 12K | **¥0.09** |
| TIM × 羅永浩（中 → 抖音） | 2h 52m | 新版（無字幕，Whisper） | 29.5 min | 18 → 10 | 32 | 222K / 11K | ¥0.20 |

從分階段拆解可以看出兩個關鍵工程結論：

- **既有字幕能消滅最大瓶頸：** 在附帶作者字幕的 Jensen Huang（1h 43m）影片中，下載約 1 分鐘、**ASR 耗時為 0 分鐘**、精華挑選僅 25 秒（2 次呼叫）、精修與構圖約 2.5 分鐘，10 支硬體加速算圖約 3 分鐘（**總計 7.5 分鐘**）。
- **無字幕長片主要卡在本機轉寫：** 在無字幕的 TIM × 羅永浩（2h 52m）影片中，**本機 Whisper ASR 就佔了 23 分鐘**（總耗時 29.5 分鐘）。在另一組 9 支影片的雲端 ASR 回歸紀錄中（`qwen-audio-3.1-asr-flash`、8 路併發上傳），2–3 小時影片的雲端 ASR 多落在 2.5–4 分鐘（TIM × 羅永浩降至 **3.6 分鐘**），端到端總耗時介於 **4.5 分鐘**（Stallone × NYT，1h 17m，5 支，¥0.02 LLM）至 **22.4 分鐘**（Neumann × DOAC，2h 15m，20 支，¥0.17 LLM — 異常值來自 889 秒 ASR 等待）。每個平台預設自動產出前 **10** 支合格片段，其餘保留為依需求生成的候選片段。

---

## 8. 適用情境與導入前的現實考量

如果你重視**影音資料留在本機**、**零訂閱費用**、**單行程極簡部署**（免 Redis / Celery），或希望直接透過 MCP 與 `SKILL.md` 把剪輯流程接進 **Claude Code / Cursor / Codex**，AutoClip 是相當紮實的選擇。導入團隊前則建議先確認三件事：

1. **Windows 安裝檔簽章：** Windows x64（`x64-setup.exe`）目前未簽章，會跳出 SmartScreen 警示（追蹤於 `#119`）；Apple Silicon macOS 版本已完成公證。
2. **個人維護與第三方權重授權：** 專案由單一開發者維護、採非同步社群支援；選用的本機 ASR 模型（如 `SenseVoiceSmall`）帶有獨立授權與較大磁碟需求（Windows 安裝約 `5.8 GB`）。
3. **平台反爬蟲限制：** 直接貼 YouTube 連結可能遇上 `source_blocked` 驗證（`v1.8.3` 已將其與 AI 供應商錯誤清楚拆離，並提供一鍵本機上傳備案）。

<p class="mfig-source-note"><span class="mfig-source-label">VERIFIED PRIMARY SOURCES</span> <a href="https://github.com/zhouxiaoka/autoclip" target="_blank" rel="noopener noreferrer">zhouxiaoka/autoclip</a> · <a href="https://github.com/zhouxiaoka/autoclip/releases/tag/v1.8.3" target="_blank" rel="noopener noreferrer">v1.8.3 Release Notes</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/skills/autoclip/SKILL.md" target="_blank" rel="noopener noreferrer">skills/autoclip/SKILL.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/skills/template-cloner/SKILL.md" target="_blank" rel="noopener noreferrer">skills/template-cloner/SKILL.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/.claude-plugin/plugin.json" target="_blank" rel="noopener noreferrer">.claude-plugin/plugin.json</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/.mcp.json" target="_blank" rel="noopener noreferrer">.mcp.json</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/MCP.en.md" target="_blank" rel="noopener noreferrer">docs/MCP.en.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/DOCKER.en.md" target="_blank" rel="noopener noreferrer">docs/DOCKER.en.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/AI_MODEL_CONFIGURATION.md" target="_blank" rel="noopener noreferrer">docs/AI_MODEL_CONFIGURATION.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/COST_PER_VIDEO.md" target="_blank" rel="noopener noreferrer">docs/COST_PER_VIDEO.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/docs/CODE_SIGNING.md" target="_blank" rel="noopener noreferrer">docs/CODE_SIGNING.md</a> · <a href="https://github.com/zhouxiaoka/autoclip/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">MIT LICENSE</a> · <a href="https://pypi.org/project/autoclip-mcp/" target="_blank" rel="noopener noreferrer">PyPI: autoclip-mcp</a> · <a href="https://autoclip.tv/en/" target="_blank" rel="noopener noreferrer">autoclip.tv/en/</a> · <a href="https://autoclip.tv/en/templates/" target="_blank" rel="noopener noreferrer">Free Styles Gallery</a> · <a href="https://huggingface.co/FunAudioLLM/SenseVoiceSmall" target="_blank" rel="noopener noreferrer">SenseVoiceSmall Model Card</a> · <a href="https://www.upload-post.com" target="_blank" rel="noopener noreferrer">Upload-Post</a></p>
