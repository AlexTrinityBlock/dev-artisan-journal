---
title: "Google Colab CLI：從終端機在背景執行 GPU 與 TPU 圖像及音訊生成任務"
description: "深入解析 googlecolab/google-colab-cli（v0.8.1）：架構設計、OAuth2 與 ADC 認證、內建 colab-operator Agent Skill、重大破壞性變更，以及在遠端 Colab GPU 上執行背景生圖與音訊生成任務的三種實戰模式。"
pubDate: 2026-12-26T14:20:00+01:00
category: "AI Agents"
tags: ["Google Colab", "CLI", "GPU", "Background Jobs", "Image Generation", "Audio Generation", "Agent Skills"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "Google Colab CLI 文章封面，展示官方 Google Colab 標誌與終端機驅動遠端 GPU 背景任務的架構圖示"
---

# Google Colab CLI：從終端機在背景執行 GPU 與 TPU 圖像及音訊生成任務

長期以來，使用 **Google Colab** 意味著必須開著瀏覽器分頁、守著 Notebook 儲存格，並在執行階段斷線前手動下載產物。**Google Colab CLI**（`googlecolab/google-colab-cli`，版本 `0.8.1`，Apache-2.0 授權）徹底拿掉了瀏覽器依賴。這套以 Python 撰寫的 **CLI**（Command-Line Interface，命令列介面）讓開發者、自動化腳本與 AI Coding Agent 能直接從終端機佈建遠端 **GPU**（Graphics Processing Unit，圖形處理器）與 **TPU**（Tensor Processing Unit，張量處理器）虛擬機器（**VM**），連線至持久化 Jupyter 核心執行程式碼、傳輸檔案，並在背景離線執行耗時的**圖像生成**（**SDXL**〔Stable Diffusion XL〕/ **Flux** 開放權重生圖模型 / **Diffusers** 擴散模型函式庫）與**音訊生成或轉錄**（**MusicGen** 文字生音樂 / **TTS**〔Text-to-Speech，文字轉語音〕/ **Whisper** 語音轉文字）任務。

<p class="mfig-source-note"><strong>原文與官方來源：</strong> <a href="https://github.com/googlecolab/google-colab-cli" target="_blank" rel="noopener noreferrer">googlecolab/google-colab-cli (GitHub)</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/skills/colab-operator/SKILL.md" target="_blank" rel="noopener noreferrer">內建 Agent Skill：skills/colab-operator/SKILL.md</a> · <a href="https://pypi.org/project/google-colab-cli/" target="_blank" rel="noopener noreferrer">google-colab-cli (PyPI)</a> · <a href="https://research.google.com/colaboratory/faq.html" target="_blank" rel="noopener noreferrer">Google Colab FAQ</a> · <a href="https://colab.research.google.com/signup" target="_blank" rel="noopener noreferrer">Google Colab 定價與方案</a></p>

<figure class="mfig-frame" style="text-align:center;">
<img src="/images/google-colab-cli/colab-official-icon.avif" alt="Google Colab 官方 256px 圖示" width="256" height="256" loading="eager" style="width:112px;height:112px;margin:0 auto;" />
<figcaption>Google Colab 官方品牌圖示。來源：<a href="https://colab.research.google.com/img/colab_favicon_256px.png" target="_blank" rel="noopener noreferrer">colab.research.google.com</a>。</figcaption>
</figure>

## 1. 什麼是 Google Colab CLI 與內建的 `colab-operator` Skill？

由 Google Colab 團隊維護的 `google-colab-cli` 需要 **Python 3.12 以上版本**，官方文件支援 **Linux 與 macOS**（README 標示暫不支援 Windows，不過 `docs/06_ssh_access.md` 近期提交已出現 Windows **SSH**〔Secure Shell〕相容性開發紀錄）。截至 2026 年 12 月，儲存庫已累積 **5,163 Stars**、**589 Forks**，**PyPI**（Python Package Index，Python 套件索引）最新版本為 **`0.8.1`**。

對 AI Agent 工作流而言，此專案最關鍵的設計是隨附了官方 **Agent Skill**（`colab-operator`——教導 AI Coding Agent 安全操作工具的結構化指令檔），其原始定義檔位於 [`skills/colab-operator/SKILL.md`](https://github.com/googlecolab/google-colab-cli/blob/main/skills/colab-operator/SKILL.md)。開發者或代理程式可隨時執行 `colab skill` / `colab readme` 離線讀取說明，也可在 **Google Antigravity**（`https://antigravity.google`）中連同伴生 **MCP**（Model Context Protocol，模型上下文協定）伺服器 [`googlecolab/colab-mcp`](https://github.com/googlecolab/colab-mcp) 一併安裝：

```bash
# 建議使用 uv 安裝
uv tool install google-colab-cli

# 標準 pip 安裝
pip install google-colab-cli

# 安裝為 Google Antigravity 外掛（內含 colab-operator Skill 與 Colab MCP Server）
agy plugin install https://github.com/googlecolab/google-colab-cli
```

| 核心元件 | 在 `google-colab-cli` 中的角色 |
| --- | --- |
| `colab` 進入點（`typer` + `click` + `rich`） | 指令解析、格式化終端輸出，並將 `stderr` 訊息與 `stdout` 腳本輸出分離 |
| `jupyter-kernel-client==0.9.0` + `websocket-client` | 透過 WebSocket 連線遠端 Jupyter 核心並保留執行狀態 |
| `google-auth`、`google-auth-oauthlib`、`keyring` | 處理 **OAuth2**（Open Authorization 2.0）與 **ADC**（Application Default Credentials，應用程式預設憑證）認證，將權杖安全存放於**作業系統原生金鑰圈**（如 macOS Keychain、Linux Secret Service） |
| `filelock` + `pydantic` | 以 `0600` 檔案權限鎖定保護本機工作階段中繼資料（`~/.config/colab-cli/sessions.json`） |
| `skills/colab-operator/SKILL.md` | 引導大型語言模型安全佈建、執行與清理 Colab 資源的 Agent Skill 規範 |

## 2. 執行期架構與連線機制

每一個 `colab` 工作階段（session）都對應到一台**租用 Colab VM 上的即時 Jupyter 核心**，預設工作目錄為 `/content`。流量會經過 Colab 的 **TFE**（Tunnel Frontend，通道前端）代理層（`colab.research.google.com/tun/m/...`）；若加上 `--public-api` 旗標或設定環境變數 `COLAB_CLI_PUBLIC_API=1`，則可切換至 Colab Public API（`colaboratory.googleapis.com/v1beta/runtimes`）。

<figure class="mfig-frame">
<img src="/images/google-colab-cli/fig01-cli-runtime-architecture.zh-hant.svg" alt="垂直架構圖，展示本機終端機與 AI Agent 透過 OAuth2/ADC 認證呼叫 google-colab-cli，經由 Google Colab 通道前端或 Public API 連線至遠端 GPU/TPU VM，內含持久化 Jupyter 核心、SSH-over-WebSocket 端點、用於傳檔的 Jupyter Contents API 與暫時性 /content 儲存空間" width="600" height="760" loading="lazy" />
<figcaption>圖 1：<code>google-colab-cli</code> 端到端架構。每次本機指令透過 WebSocket 或 HTTPS 附掛至遠端 VM，持久化 Jupyter 核心會在呼叫之間保留已載入 VRAM 的模型。</figcaption>
</figure>

有三個架構特性決定了日常操作方式：

1. **跨呼叫保留核心狀態。** 每次 `colab exec` 或 **REPL**（Read-Eval-Print Loop，互動式直譯迴圈，`colab repl`）都會重新附掛到同一個快取的 kernel ID，結束時僅關閉 WebSocket。已匯入套件、變數以及載入 **VRAM**（Video Random Access Memory，視訊記憶體）的大型權重都會持續存在。
2. **Fire-and-forget 設計（無本機常駐背景程式）。** CLI 不再於本機維護常駐 keep-alive daemon，VM 存活性由 Colab 後端依核心與通道活動狀態自動管理。
3. **透過 Jupyter Contents API 傳檔。** `colab ls`、`colab upload`、`colab download`、`colab rm` 與 `colab edit` 使用遠端 `/api/contents/...` REST 介面（而非預設 **SFTP**〔SSH File Transfer Protocol〕）；下載逾時為 `(connect, read) = (30, 300)` 秒。

## 3. 認證方式：OAuth2 與 ADC（無頭環境與 AI Agent）

全域旗標**必須放在子指令之前**。透過 `--auth {oauth2,adc}` 可選擇兩種認證模式：

- **`oauth2`（預設）：** 啟動遠端複製貼上型 **OAuth2**（Open Authorization 2.0）瀏覽器授權流程（即使在無頭 SSH 終端機也能完成），權杖會經由 `keyring` 套件存入**作業系統原生金鑰圈**。
- **`adc`（Application Default Credentials，應用程式預設憑證）：** 最適合 **CI/CD**（持續整合／持續交付）、伺服器與無人值守的 AI Agent。使用時必須指定四項授權範圍（scopes）：

```bash
# 為無頭環境或 AI Agent 進行一次性 ADC 授權
gcloud auth application-default login \
  --scopes=openid,https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/userinfo.email,https://www.googleapis.com/auth/colaboratory

# 注意：全域旗標必須置於子指令之前
colab --auth=adc --config /tmp/agent-sessions.json new -s job-01 --gpu L4
```

傳入獨立的 `--config PATH` 可隔離不同代理程式的 `sessions.json`，避免並行作業互相覆蓋。另須注意：隱藏子指令 `colab auth` **不會**驗證 CLI 本身，而是將 *VM 端* 的 **GCP**（Google Cloud Platform）憑證注入遠端核心（例如讀取 BigQuery 或 Cloud Storage）。

## 4. 重大破壞性變更（閱讀舊教學時的注意事項）

`google-colab-cli` 在 `v0.6.0` 至 `v0.8.1` 間演進迅速，許多 2026 年稍早的文章已與現行版本不同。請特別留意以下四項變更：

| 變更項目 | 舊版行為 | 現行行為（`v0.8.1`） |
| --- | --- | --- |
| **移除 `colab console`** | 開啟互動式遠端 VM shell | 已作為破壞性變更移除；請改用 **`colab ssh`**（互動式或 `-- CMD`）或加 `!` 前綴的 `colab exec`。 |
| **閒置 `--timeout` 語意**（2026-10-24） | 易被誤認為總執行時間上限 | `--timeout`（預設 `30s`）計算的是**無輸出閒置秒數**；下載數 GB 權重等安靜步驟請加上 `--timeout 0`。 |
| **移除本機 keep-alive daemon**（2026-09-25） | 背景常駐程式定期 ping VM | 已完全移除，改由 Colab 後端自動追蹤活動狀態。 |
| **作業系統原生金鑰圈**（2026-10-21） | 明文 `token.json` 存於磁碟 | OAuth 權杖改存於 OS keyring；工作階段、紀錄與日誌檔權限鎖定為 `0600` 並遮蔽機密資訊。 |

此外，SSH 連線 `colab ssh` 會拒絕舊版 `ssh-rsa` 金鑰，請使用 `id_ed25519` 或 `id_ecdsa`。而 `colab new` 會先於本機驗證 `--gpu`（`T4`、`L4`、`G4`、`A100`、`H100`）與 `--tpu`（`v5e1`、`v6e1`），拼錯即回傳 `BadParameter`。

## 5. 完整已驗證 CLI 指令參考

| 類別 | 指令與關鍵旗標 | 用途 |
| --- | --- | --- |
| **工作階段** | `colab new [-s NAME] [--gpu GPU] [--tpu TPU] [--high-mem]` | 佈建 CPU、GPU 或 TPU VM（`--high-mem` 適用於 Pro/Pro+ 的 `NONE`、`T4`、`A100`）。 |
| | `colab sessions` / `colab status [-s NAME]` | 列出雲端作用中工作階段（自動清除過期紀錄；孤兒標記 `[?]`）或檢視硬體與 IDLE/BUSY 狀態。 |
| | `colab restart-kernel [-s NAME]` | 重啟 Jupyter 核心而不終止 VM。 |
| | `colab stop [-s NAME]` / `--all` | 終止 VM 以停止消耗 **CU**（Compute Unit，運算單元），亦可直接傳入 `[?]` 端點 ID。 |
| | `colab url [-s NAME] [--open]` | 取得或開啟附掛至此 CLI 工作階段的 Colab 網頁連結。 |
| **執行與互動** | `colab run [--gpu GPU] [--tpu TPU] [--high-mem] [--keep] [--timeout SEC] [--env K=V] SCRIPT [ARGS...]` | 一次性任務執行器（`new` → `exec` → `stop`），支援 `#!/usr/bin/env -S colab run --gpu T4` shebang。 |
| | `colab exec [-s NAME] [-f FILE] [--output-image PATH] [--timeout SEC] [--env K=V]` | 從 stdin、`.py` 或 `.ipynb` 執行 Python（輸出 `*_output.ipynb`），並以 `--output-image` 擷取圖表。 |
| | `colab repl [-s NAME] [--output-image PATH]` | 連線遠端核心的互動式 Python shell，收到 EOF 即自動結束。 |
| | `colab ssh [-s NAME] [--proxy-mode] [-i KEY] [--rm] [-- CMD ...]` | SSH-over-WebSocket shell（`/colab/ssh`）、單次遠端指令，或供 VS Code / JetBrains 使用的 OpenSSH `ProxyCommand` 橋接器。 |
| **檔案管理** | `colab ls` / `upload` / `download` / `rm` / `edit` | 透過 Jupyter Contents API 管理 `/content` 檔案（`edit` 以 SHA-256 追蹤變更）。 |
| **自動化與工具** | `colab install [-s NAME] pkg...` / `-r req.txt` | 優先以 `uv pip install --system` 安裝套件，必要時退回 `pip`。 |
| | `colab drivemount [-s NAME] [PATH]` | 掛載 Google Drive（預設 `/content/drive`，需互動式 **TTY** 終端機）。 |
| | `colab usage` / `colab log` / `colab skill` | 查詢 CU 餘額與消耗率（`GET /tun/m/ccu-info`）、匯出紀錄（`.ipynb` / `.md` / `.txt` / `.jsonl`）或列印內建 `SKILL.md`。 |

官方範例（`docs/demos.md`）示範了如何使用 `--output-image` 將遠端核心產生的圖表直接存回本機：

<figure class="mfig-frame" style="text-align:center;">
<img src="/images/google-colab-cli/colab-output-image-plot.avif" alt="Google Colab CLI 官方示範圖表，透過 colab exec --output-image 從遠端執行環境擷取並存回本機" width="568" height="435" loading="lazy" style="max-width:568px;width:100%;height:auto;margin:0 auto;" />
<figcaption>圖 2：<code>googlecolab/google-colab-cli</code> 官方文件展示的 <code>colab exec --output-image</code> 輸出結果。來源：<a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/demos.md" target="_blank" rel="noopener noreferrer">docs/demos.md</a>。</figcaption>
</figure>

## 6. 背景執行圖像與音訊生成任務的三種實戰模式

媒體生成工作負載——無論是以 Diffusers、SDXL 或 Flux 批次生圖，或是以 MusicGen、TTS 與 Whisper 進行音訊生成與轉錄——多半需要下載數 GB 模型權重並長時間佔用 GPU VRAM。依你的自動化與互動需求，可選擇以下三種模式：

<figure class="mfig-frame">
<img src="/images/google-colab-cli/fig02-background-media-workflows.zh-hant.svg" alt="三種 Google Colab CLI 圖像與音訊生成工作流比較圖：模式 A 使用 colab run --timeout 0 執行一次性同步任務，模式 B 透過 colab ssh 搭配 nohup 在背景執行並輪詢、下載與停止，模式 C 在持久化 Jupyter 核心中保留 VRAM 模型以反覆快速迭代" width="600" height="820" loading="lazy" />
<figcaption>圖 3：無需開啟瀏覽器，即可在遠端 Colab GPU 上執行 SDXL、Flux、MusicGen、TTS 或 Whisper 的三種實戰模式。</figcaption>
</figure>

### 模式 A：一次性自動回收批次任務（`colab run`）

最適合單次批次算圖／轉錄，結束即自動刪除 VM，避免忘記關機持續消耗 CU：

```bash
# 執行 Diffusers/SDXL/Whisper 批次腳本，結束時自動停止 VM。
# 加上 --timeout 0 可避免在安靜下載權重時觸發閒置逾時。
colab run --gpu L4 --timeout 0 --env HF_TOKEN="$HF_TOKEN" \
  generate_images.py --prompts prompts.txt --out /content/outputs
```

由於 `colab run` 會在腳本結束後立刻銷毀 VM，請確保腳本自行將成果上傳至 Cloud Storage / S3 / Google Drive，或加上 `--keep` 參數以便後續用 `colab download` 下載再手動執行 `colab stop`。

### 模式 B：分離式背景任務（`colab ssh` + `nohup` + 輪詢）

最適合想**關閉本機終端機或釋放 CLI**，讓數分鐘至數小時的生圖／音訊任務在雲端獨立執行的情境。其中 **`nohup`**（*no hang up*，POSIX 工具）能讓子程序在 SSH 斷線後繼續執行：

```bash
# 1. 佈建具名 L4 GPU 工作階段（較重的 Flux / MusicGen 任務可改用 A100）
colab new -s media-gen --gpu L4

# 2. 透過內建 uv 加速安裝媒體生成套件
colab install -s media-gen diffusers transformers accelerate safetensors soundfile

# 3. 上傳生成腳本與輸入資料
colab upload -s media-gen ./batch_gen.py /content/batch_gen.py

# 4. 在遠端背景啟動程序並立即釋放本機終端機
colab ssh -s media-gen -- "nohup python3 -u /content/batch_gen.py > /content/gen.log 2>&1 & echo \$! > /content/gen.pid"

# 5. 稍後隨時從任何終端機輪詢日誌與 GPU 使用率
colab ssh -s media-gen -- "tail -n 20 /content/gen.log; nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader"

# 6. 下載產出的 PNG / WAV / FLAC 壓縮檔，並立即終止計費 VM
colab download -s media-gen /content/outputs.zip ./outputs.zip
colab stop -s media-gen
```

若 `colab ssh` 因方案併發上限回傳 HTTP `429`（`N of N` SSH 連線已滿）或無法連線，可退回使用 `colab exec -s media-gen` 執行 `%%bash` 區塊並以 `nohup ... > /content/gen.log 2>&1 &` 啟動背景工作，但切勿將未經處理的外部字串直接拼接進 shell 指令。

### 模式 C：持久化核心模型常駐 VRAM 迭代

最適合微調提示詞、**CFG**（Classifier-Free Guidance，無分類器引導）比例或 TTS 語者聲線等需要反覆測試的場景，可避免每次重新載入模型消耗 20–60 秒：

```bash
# 第 1 次呼叫：將 SDXL 或 MusicGen 載入 VRAM 一次（--timeout 0 保護權重下載）
colab exec -s media-gen --timeout 0 <<'EOF'
import torch
from diffusers import AutoPipelineForText2Image
pipe = AutoPipelineForText2Image.from_pretrained(
    "stabilityai/sdxl-turbo", torch_dtype=torch.float16, variant="fp16"
).to("cuda")
print("Model ready on GPU")
EOF

# 第 2 次以後：直接重用 VRAM 內的 `pipe`，並以 --output-image 儲存預覽圖
colab exec -s media-gen --output-image ./preview.png <<'EOF'
img = pipe("monochrome editorial blueprint of a server rack", num_inference_steps=4, guidance_scale=0.0).images[0]
display(img)
EOF
```

高解析度 PNG 或無損 WAV/FLAC 音訊請先寫入 `/content/`，再以 `colab download` 取回。

## 7. 方案定價、配額與實務限制（無官方 CLI 效能基準測試）

**透明度說明：** `googlecolab/google-colab-cli` 官方儲存庫**並未發布**任何 CLI 與瀏覽器之間的速度、延遲或每小時 CU 消耗基準測試數據。實際 CU 消耗率會隨硬體供需動態調整，建議隨時透過 `colab usage` 查看即時費率。

| 方案 | 價格 | 運算單元（CU） | 背景執行與工作階段限制 |
| --- | --- | --- | --- |
| **Free** | \$0/月 | 動態配額（無固定計費） | 需保持活動狀態；閒置約 90 分鐘斷線，最長約 12 小時；視供應提供 T4 GPU。 |
| **Pay As You Go** | \$9.99 / 100 CU 或 \$49.99 / 500 CU | 90 天內有效 | 視供應可使用 L4 / A100；無 24 小時關閉瀏覽器背景保證。 |
| **Colab Pro** | \$9.99/月 | 100 CU/月（90 天有效） | 支援高記憶體（`--high-mem`）與 L4 / A100；最長約 12 小時，閒置約 90 分鐘斷線。 |
| **Colab Pro+** | \$49.99/月 | 600 CU/月（90 天有效） | 優先存取高階 GPU，並支援**最長 24 小時連續背景執行**（僅限執行中程式碼）。 |
| **Colab Enterprise** | GCP 依量計費 | 透過 Vertex AI / GCP 計量 | 具備受管閒置關機、**IAM**（Identity and Access Management，身分與存取管理）控管與企業合規政策。 |

執行媒體生成任務時，請務必留意以下四項實務限制：

1. **暫時性 `/content` 檔案系統：** 停止或失去 VM 時 `/content` 會被清空，務必在執行 `colab stop` **之前**先透過 `colab download` 或同步至 Google Drive / **Google Cloud Storage（GCS）** 保存產物。
2. **背景執行結束後仍會閒置回收：** 即使是 Colab Pro+，24 小時背景保障僅適用於*執行中*的程式。一旦背景腳本結束且 VM 進入閒置，系統仍會回收執行個體並清除未保存的檔案。
3. **機密管理：** 請透過 `colab exec` 或 `colab run` 的 `--env HF_TOKEN="$HF_TOKEN"` 傳遞金鑰，切勿將權杖寫死在腳本、Notebook 或命令列日誌中。
4. **配額與佈建錯誤（HTTP `400` / `412`）：** 請求超出方案權限或配額上限（`TooManyAssignmentsError`）會立即失敗；請退回 `--gpu T4` 或 CPU，並定期用 `colab sessions` 與 `colab stop` 清理 `[?]` 孤兒 VM。

<p class="mfig-source-note"><strong>已驗證官方來源彙整：</strong> <a href="https://github.com/googlecolab/google-colab-cli" target="_blank" rel="noopener noreferrer">googlecolab/google-colab-cli 儲存庫</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/skills/colab-operator/SKILL.md" target="_blank" rel="noopener noreferrer">skills/colab-operator/SKILL.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Apache-2.0 授權</a> · <a href="https://pypi.org/project/google-colab-cli/" target="_blank" rel="noopener noreferrer">PyPI: google-colab-cli</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/01_session_management.md" target="_blank" rel="noopener noreferrer">01_session_management.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/02_execution_and_interactive.md" target="_blank" rel="noopener noreferrer">02_execution_and_interactive.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/05_run_command.md" target="_blank" rel="noopener noreferrer">05_run_command.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/06_ssh_access.md" target="_blank" rel="noopener noreferrer">06_ssh_access.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/demos.md" target="_blank" rel="noopener noreferrer">docs/demos.md</a> · <a href="https://github.com/googlecolab/colab-mcp" target="_blank" rel="noopener noreferrer">googlecolab/colab-mcp</a> · <a href="https://antigravity.google" target="_blank" rel="noopener noreferrer">Google Antigravity</a> · <a href="https://research.google.com/colaboratory/faq.html" target="_blank" rel="noopener noreferrer">Google Colab FAQ</a> · <a href="https://colab.research.google.com/signup" target="_blank" rel="noopener noreferrer">Google Colab 定價與方案</a> · <a href="https://research.google.com/colaboratory/tos_v6.html" target="_blank" rel="noopener noreferrer">Google Colab ToS v6</a></p>
