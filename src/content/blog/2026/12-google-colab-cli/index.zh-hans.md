---
title: "Google Colab CLI：从终端在后台运行 GPU 与 TPU 图像及音频生成任务"
description: "深入解析 googlecolab/google-colab-cli（v0.8.1）：架构设计、OAuth2 与 ADC 认证、内置 colab-operator Agent Skill、重大破坏性变更，以及在远端 Colab GPU 上运行后台生图与音频生成任务的三种实战模式。"
pubDate: 2026-12-26T14:20:00+01:00
category: "AI Agents"
tags: ["Google Colab", "CLI", "GPU", "Background Jobs", "Image Generation", "Audio Generation", "Agent Skills"]
featured: false
author: "Alex.Hsiao"
readTime: "10 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Google Colab CLI 文章封面，展示官方 Google Colab 标志与终端驱动远端 GPU 后台任务的架构图示"
---

# Google Colab CLI：从终端在后台运行 GPU 与 TPU 图像及音频生成任务

长期以来，使用 **Google Colab** 意味着必须开着浏览器标签页、守着 Notebook 单元格，并在运行时断开前手动下载产物。**Google Colab CLI**（`googlecolab/google-colab-cli`，版本 `0.8.1`，Apache-2.0 许可）彻底去除了浏览器依赖。这套以 Python 编写的 **CLI**（Command-Line Interface，命令行界面）让开发者、自动化脚本与 AI 编程智能体能直接从终端创建远端 **GPU**（Graphics Processing Unit，图形处理器）与 **TPU**（Tensor Processing Unit，张量处理器）虚拟机（**VM**），连接持久化 Jupyter 内核执行代码、传输文件，并在后台离线运行耗时的**图像生成**（**SDXL**〔Stable Diffusion XL〕/ **Flux** 开源权重生图模型 / **Diffusers** 扩散模型库）与**音频生成或转录**（**MusicGen** 文本生音乐 / **TTS**〔Text-to-Speech，文本转语音〕/ **Whisper** 语音转文本）任务。

<p class="mfig-source-note"><strong>原文与官方来源：</strong> <a href="https://github.com/googlecolab/google-colab-cli" target="_blank" rel="noopener noreferrer">googlecolab/google-colab-cli (GitHub)</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/skills/colab-operator/SKILL.md" target="_blank" rel="noopener noreferrer">内置 Agent Skill：skills/colab-operator/SKILL.md</a> · <a href="https://pypi.org/project/google-colab-cli/" target="_blank" rel="noopener noreferrer">google-colab-cli (PyPI)</a> · <a href="https://research.google.com/colaboratory/faq.html" target="_blank" rel="noopener noreferrer">Google Colab FAQ</a> · <a href="https://colab.research.google.com/signup" target="_blank" rel="noopener noreferrer">Google Colab 定价与方案</a></p>

<figure class="mfig-frame" style="text-align:center;">
<img src="/images/google-colab-cli/colab-official-icon.avif" alt="Google Colab 官方 256px 图标" width="256" height="256" loading="eager" style="width:112px;height:112px;margin:0 auto;" />
<figcaption>Google Colab 官方品牌图标。来源：<a href="https://colab.research.google.com/img/colab_favicon_256px.png" target="_blank" rel="noopener noreferrer">colab.research.google.com</a>。</figcaption>
</figure>

## 1. 什么是 Google Colab CLI 与内置的 `colab-operator` Skill？

由 Google Colab 团队维护的 `google-colab-cli` 需要 **Python 3.12 及以上版本**，官方文档支持 **Linux 与 macOS**（README 标示暂不支持 Windows，不过 `docs/06_ssh_access.md` 近期提交已出现 Windows **SSH**〔Secure Shell〕兼容性开发记录）。截至 2026 年 12 月，仓库已累计 **5,163 Stars**、**589 Forks**，**PyPI**（Python Package Index，Python 包索引）最新版本为 **`0.8.1`**。

对 AI Agent 工作流而言，该项目最关键的设计是随附了官方 **Agent Skill**（`colab-operator`——指导 AI 编程智能体安全操作工具的结构化指令文件），其原始定义文件位于 [`skills/colab-operator/SKILL.md`](https://github.com/googlecolab/google-colab-cli/blob/main/skills/colab-operator/SKILL.md)。开发者或智能体可随时执行 `colab skill` / `colab readme` 离线读取说明，也可在 **Google Antigravity**（`https://antigravity.google`）中连同伴生 **MCP**（Model Context Protocol，模型上下文协议）服务器 [`googlecolab/colab-mcp`](https://github.com/googlecolab/colab-mcp) 一并安装：

```bash
# 建议使用 uv 安装
uv tool install google-colab-cli

# 标准 pip 安装
pip install google-colab-cli

# 安装为 Google Antigravity 插件（内含 colab-operator Skill 与 Colab MCP Server）
agy plugin install https://github.com/googlecolab/google-colab-cli
```

| 核心组件 | 在 `google-colab-cli` 中的角色 |
| --- | --- |
| `colab` 入口（`typer` + `click` + `rich`） | 命令解析、格式化终端输出，并将 `stderr` 消息与 `stdout` 脚本输出分离 |
| `jupyter-kernel-client==0.9.0` + `websocket-client` | 通过 WebSocket 连接远端 Jupyter 内核并保留执行状态 |
| `google-auth`、`google-auth-oauthlib`、`keyring` | 处理 **OAuth2**（Open Authorization 2.0）与 **ADC**（Application Default Credentials，应用默认凭据）认证，将令牌安全存放于**操作系统原生密钥环**（如 macOS Keychain、Linux Secret Service） |
| `filelock` + `pydantic` | 以 `0600` 文件权限锁定保护本地会话元数据（`~/.config/colab-cli/sessions.json`） |
| `skills/colab-operator/SKILL.md` | 引导大语言模型安全创建、执行与清理 Colab 资源的 Agent Skill 规范 |

## 2. 运行时架构与连接机制

每一个 `colab` 会话（session）都对应到一台**租用 Colab VM 上的实时 Jupyter 内核**，默认工作目录为 `/content`。流量会经过 Colab 的 **TFE**（Tunnel Frontend，通道前端）代理层（`colab.research.google.com/tun/m/...`）；若加上 `--public-api` 参数或设置环境变量 `COLAB_CLI_PUBLIC_API=1`，则可切换至 Colab Public API（`colaboratory.googleapis.com/v1beta/runtimes`）。

<figure class="mfig-frame">
<img src="/images/google-colab-cli/fig01-cli-runtime-architecture.zh-hans.svg" alt="垂直架构图，展示本地终端与 AI Agent 通过 OAuth2/ADC 认证调用 google-colab-cli，经由 Google Colab 通道前端或 Public API 连接至远端 GPU/TPU VM，内含持久化 Jupyter 内核、SSH-over-WebSocket 端点、用于传文件的 Jupyter Contents API 与临时 /content 存储空间" width="600" height="760" loading="lazy" />
<figcaption>图 1：<code>google-colab-cli</code> 端到端架构。每次本地命令通过 WebSocket 或 HTTPS 附着至远端 VM，持久化 Jupyter 内核会在调用之间保留已加载显存（VRAM）的模型。</figcaption>
</figure>

有三个架构特性决定了日常操作方式：

1. **跨调用保留内核状态。** 每次 `colab exec` 或 **REPL**（Read-Eval-Print Loop，交互式解释器循环，`colab repl`）都会重新附着到同一个缓存的 kernel ID，结束时仅关闭 WebSocket。已导入包、变量以及加载进 **VRAM**（Video Random Access Memory，显存）的大型权重都会持续存在。
2. **Fire-and-forget 设计（无本地常驻后台进程）。** CLI 不再于本地维护常驻 keep-alive daemon，VM 存活性由 Colab 后端根据内核与通道活动状态自动管理。
3. **通过 Jupyter Contents API 传文件。** `colab ls`、`colab upload`、`colab download`、`colab rm` 与 `colab edit` 使用远端 `/api/contents/...` REST 接口（而非默认 **SFTP**〔SSH File Transfer Protocol〕）；下载超时为 `(connect, read) = (30, 300)` 秒。

## 3. 认证方式：OAuth2 与 ADC（无头环境与 AI Agent）

全局参数**必须放在子命令之前**。通过 `--auth {oauth2,adc}` 可选择两种认证模式：

- **`oauth2`（默认）：** 启动远端复制粘贴型 **OAuth2**（Open Authorization 2.0）浏览器授权流程（即使在无头 SSH 终端也能完成），令牌会经由 `keyring` 包存入**操作系统原生密钥环**。
- **`adc`（Application Default Credentials，应用默认凭据）：** 最适合 **CI/CD**（持续集成／持续交付）、服务器与无人值守的 AI Agent。使用时必须指定四项授权范围（scopes）：

```bash
# 为无头环境或 AI Agent 进行一次性 ADC 授权
gcloud auth application-default login \
  --scopes=openid,https://www.googleapis.com/auth/cloud-platform,https://www.googleapis.com/auth/userinfo.email,https://www.googleapis.com/auth/colaboratory

# 注意：全局参数必须置于子命令之前
colab --auth=adc --config /tmp/agent-sessions.json new -s job-01 --gpu L4
```

传入独立的 `--config PATH` 可隔离不同智能体的 `sessions.json`，避免并行作业互相覆盖。另须注意：隐藏子命令 `colab auth` **不会**验证 CLI 本身，而是将 *VM 端* 的 **GCP**（Google Cloud Platform）凭据注入远端内核（例如读取 BigQuery 或 Cloud Storage）。

## 4. 重大破坏性变更（阅读旧教程时的注意事项）

`google-colab-cli` 在 `v0.6.0` 至 `v0.8.1` 间演进迅速，许多 2026 年较早的文章已与现行版本不同。请特别留意以下四项变更：

| 变更项目 | 旧版行为 | 现行行为（`v0.8.1`） |
| --- | --- | --- |
| **移除 `colab console`** | 打开交互式远端 VM shell | 已作为破坏性变更移除；请改用 **`colab ssh`**（交互式或 `-- CMD`）或加 `!` 前缀的 `colab exec`。 |
| **空闲 `--timeout` 语义**（2026-10-24） | 易被误认为总运行时长上限 | `--timeout`（默认 `30s`）计算的是**无输出空闲秒数**；下载数 GB 权重等静默步骤请加上 `--timeout 0`。 |
| **移除本地 keep-alive daemon**（2026-09-25） | 后台常驻进程定期 ping VM | 已完全移除，改由 Colab 后端自动追踪活动状态。 |
| **操作系统原生密钥环**（2026-10-21） | 明文 `token.json` 存于磁盘 | OAuth 令牌改存于 OS keyring；会话、记录与日志文件权限锁定为 `0600` 并遮蔽机密信息。 |

此外，SSH 连接 `colab ssh` 会拒绝旧版 `ssh-rsa` 密钥，请使用 `id_ed25519` 或 `id_ecdsa`。而 `colab new` 会先在本地校验 `--gpu`（`T4`、`L4`、`G4`、`A100`、`H100`）与 `--tpu`（`v5e1`、`v6e1`），拼错即返回 `BadParameter`。

## 5. 完整已验证 CLI 命令参考

| 类别 | 命令与关键参数 | 用途 |
| --- | --- | --- |
| **会话管理** | `colab new [-s NAME] [--gpu GPU] [--tpu TPU] [--high-mem]` | 创建 CPU、GPU 或 TPU VM（`--high-mem` 适用于 Pro/Pro+ 的 `NONE`、`T4`、`A100`）。 |
| | `colab sessions` / `colab status [-s NAME]` | 列出云端活跃会话（自动清理过期记录；孤儿标记 `[?]`）或查看硬件与 IDLE/BUSY 状态。 |
| | `colab restart-kernel [-s NAME]` | 重启 Jupyter 内核而不终止 VM。 |
| | `colab stop [-s NAME]` / `--all` | 终止 VM 以停止消耗 **CU**（Compute Unit，计算单元），也可直接传入 `[?]` 端点 ID。 |
| | `colab url [-s NAME] [--open]` | 获取或打开附着至此 CLI 会话的 Colab 网页链接。 |
| **执行与交互** | `colab run [--gpu GPU] [--tpu TPU] [--high-mem] [--keep] [--timeout SEC] [--env K=V] SCRIPT [ARGS...]` | 一次性任务运行器（`new` → `exec` → `stop`），支持 `#!/usr/bin/env -S colab run --gpu T4` shebang。 |
| | `colab exec [-s NAME] [-f FILE] [--output-image PATH] [--timeout SEC] [--env K=V]` | 从 stdin、`.py` 或 `.ipynb` 执行 Python（输出 `*_output.ipynb`），并以 `--output-image` 捕获图表。 |
| | `colab repl [-s NAME] [--output-image PATH]` | 连接远端内核的交互式 Python shell，收到 EOF 即自动结束。 |
| | `colab ssh [-s NAME] [--proxy-mode] [-i KEY] [--rm] [-- CMD ...]` | SSH-over-WebSocket shell（`/colab/ssh`）、单次远端命令，或供 VS Code / JetBrains 使用的 OpenSSH `ProxyCommand` 桥接器。 |
| **文件管理** | `colab ls` / `upload` / `download` / `rm` / `edit` | 通过 Jupyter Contents API 管理 `/content` 文件（`edit` 以 SHA-256 追踪变更）。 |
| **自动化与工具** | `colab install [-s NAME] pkg...` / `-r req.txt` | 优先以 `uv pip install --system` 安装包，必要时回退 `pip`。 |
| | `colab drivemount [-s NAME] [PATH]` | 挂载 Google Drive（默认 `/content/drive`，需交互式 **TTY** 终端）。 |
| | `colab usage` / `colab log` / `colab skill` | 查询 CU 余额与消耗率（`GET /tun/m/ccu-info`）、导出记录（`.ipynb` / `.md` / `.txt` / `.jsonl`）或打印内置 `SKILL.md`。 |

官方示例（`docs/demos.md`）展示了如何使用 `--output-image` 将远端内核生成的图表直接存回本地：

<figure class="mfig-frame" style="text-align:center;">
<img src="/images/google-colab-cli/colab-output-image-plot.avif" alt="Google Colab CLI 官方示例图表，通过 colab exec --output-image 从远端运行环境捕获并存回本地" width="568" height="435" loading="lazy" style="max-width:568px;width:100%;height:auto;margin:0 auto;" />
<figcaption>图 2：<code>googlecolab/google-colab-cli</code> 官方文档展示的 <code>colab exec --output-image</code> 输出结果。来源：<a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/demos.md" target="_blank" rel="noopener noreferrer">docs/demos.md</a>。</figcaption>
</figure>

## 6. 后台运行图像与音频生成任务的三种实战模式

媒体生成工作负载——无论是以 Diffusers、SDXL 或 Flux 批量生图，还是以 MusicGen、TTS 与 Whisper 进行音频生成与转录——多半需要下载数 GB 模型权重并长时间占用 GPU VRAM。根据你的自动化与交互需求，可选择以下三种模式：

<figure class="mfig-frame">
<img src="/images/google-colab-cli/fig02-background-media-workflows.zh-hans.svg" alt="三种 Google Colab CLI 图像与音频生成工作流对比图：模式 A 使用 colab run --timeout 0 执行一次性同步任务，模式 B 通过 colab ssh 搭配 nohup 在后台运行并轮询、下载与停止，模式 C 在持久化 Jupyter 内核中保留显存模型以反复快速迭代" width="600" height="820" loading="lazy" />
<figcaption>图 3：无需打开浏览器，即可在远端 Colab GPU 上运行 SDXL、Flux、MusicGen、TTS 或 Whisper 的三种实战模式。</figcaption>
</figure>

### 模式 A：一次性自动回收批处理任务（`colab run`）

最适合单次批量出图／转录，结束即自动删除 VM，避免忘记关机持续消耗 CU：

```bash
# 运行 Diffusers/SDXL/Whisper 批处理脚本，结束时自动停止 VM。
# 加上 --timeout 0 可避免在静默下载权重时触发空闲超时。
colab run --gpu L4 --timeout 0 --env HF_TOKEN="$HF_TOKEN" \
  generate_images.py --prompts prompts.txt --out /content/outputs
```

由于 `colab run` 会在脚本结束后立刻销毁 VM，请确保脚本自行将成果上传至 Cloud Storage / S3 / Google Drive，或加上 `--keep` 参数以便后续用 `colab download` 下载再手动执行 `colab stop`。

### 模式 B：分离式后台任务（`colab ssh` + `nohup` + 轮询）

最适合想**关闭本地终端或释放 CLI**，让数分钟至数小时的生图／音频任务在云端独立运行的场景。其中 **`nohup`**（*no hang up*，POSIX 工具）能让子进程在 SSH 断开后继续运行：

```bash
# 1. 创建具名 L4 GPU 会话（较重的 Flux / MusicGen 任务可改用 A100）
colab new -s media-gen --gpu L4

# 2. 通过内置 uv 加速安装媒体生成库
colab install -s media-gen diffusers transformers accelerate safetensors soundfile

# 3. 上传生成脚本与输入数据
colab upload -s media-gen ./batch_gen.py /content/batch_gen.py

# 4. 在远端后台启动进程并立即释放本地终端
colab ssh -s media-gen -- "nohup python3 -u /content/batch_gen.py > /content/gen.log 2>&1 & echo \$! > /content/gen.pid"

# 5. 稍后随时从任何终端轮询日志与 GPU 利用率
colab ssh -s media-gen -- "tail -n 20 /content/gen.log; nvidia-smi --query-gpu=utilization.gpu,memory.used --format=csv,noheader"

# 6. 下载产出的 PNG / WAV / FLAC 压缩包，并立即终止计费 VM
colab download -s media-gen /content/outputs.zip ./outputs.zip
colab stop -s media-gen
```

若 `colab ssh` 因方案并发上限返回 HTTP `429`（`N of N` SSH 连接已满）或无法连接，可回退使用 `colab exec -s media-gen` 运行 `%%bash` 代码块并以 `nohup ... > /content/gen.log 2>&1 &` 启动后台工作，但切勿将未经处理的外部字符串直接拼接进 shell 命令。

### 模式 C：持久化内核模型常驻 VRAM 迭代

最适合微调提示词、**CFG**（Classifier-Free Guidance，无分类器引导）比例或 TTS 说话人声线等需要反复测试的场景，可避免每次重新加载模型消耗 20–60 秒：

```bash
# 第 1 次调用：将 SDXL 或 MusicGen 加载进 VRAM 一次（--timeout 0 保护权重下载）
colab exec -s media-gen --timeout 0 <<'EOF'
import torch
from diffusers import AutoPipelineForText2Image
pipe = AutoPipelineForText2Image.from_pretrained(
    "stabilityai/sdxl-turbo", torch_dtype=torch.float16, variant="fp16"
).to("cuda")
print("Model ready on GPU")
EOF

# 第 2 次以后：直接复用 VRAM 内的 `pipe`，并以 --output-image 保存预览图
colab exec -s media-gen --output-image ./preview.png <<'EOF'
img = pipe("monochrome editorial blueprint of a server rack", num_inference_steps=4, guidance_scale=0.0).images[0]
display(img)
EOF
```

高分辨率 PNG 或无损 WAV/FLAC 音频请先写入 `/content/`，再以 `colab download` 取回。

## 7. 方案定价、配额与实际限制（无官方 CLI 性能基准测试）

**透明度说明：** `googlecolab/google-colab-cli` 官方仓库**并未发布**任何 CLI 与浏览器之间的速度、延迟或每小时 CU 消耗基准测试数据。实际 CU 消耗率会随硬件供需动态调整，建议随时通过 `colab usage` 查看实时费率。

| 方案 | 价格 | 计算单元（CU） | 后台运行与会话限制 |
| --- | --- | --- | --- |
| **Free** | \$0/月 | 动态配额（无固定计费） | 需保持活动状态；空闲约 90 分钟断开，最长约 12 小时；视供应情况提供 T4 GPU。 |
| **Pay As You Go** | \$9.99 / 100 CU 或 \$49.99 / 500 CU | 90 天内有效 | 视供应情况可使用 L4 / A100；无 24 小时关闭浏览器后台保证。 |
| **Colab Pro** | \$9.99/月 | 100 CU/月（90 天有效） | 支持高内存（`--high-mem`）与 L4 / A100；最长约 12 小时，空闲约 90 分钟断开。 |
| **Colab Pro+** | \$49.99/月 | 600 CU/月（90 天有效） | 优先访问高端 GPU，并支持**最长 24 小时连续后台运行**（仅限运行中代码）。 |
| **Colab Enterprise** | GCP 按量计费 | 通过 Vertex AI / GCP 计量 | 具备托管空闲关机、**IAM**（Identity and Access Management，身份与访问管理）管控与企业合规策略。 |

运行媒体生成任务时，请务必留意以下四项实际限制：

1. **临时 `/content` 文件系统：** 停止或失去 VM 时 `/content` 会被清空，务必在执行 `colab stop` **之前**先通过 `colab download` 或同步至 Google Drive / **Google Cloud Storage（GCS）** 保存产物。
2. **后台运行结束后仍会空闲回收：** 即使是 Colab Pro+，24 小时后台保障仅适用于*运行中*的程序。一旦后台脚本结束且 VM 进入空闲，系统仍会回收实例并清除未保存的文件。
3. **机密管理：** 请通过 `colab exec` 或 `colab run` 的 `--env HF_TOKEN="$HF_TOKEN"` 传递密钥，切勿将令牌写死在脚本、Notebook 或命令行日志中。
4. **配额与创建错误（HTTP `400` / `412`）：** 请求超出方案权限或配额上限（`TooManyAssignmentsError`）会立即失败；请回退 `--gpu T4` 或 CPU，并定期用 `colab sessions` 与 `colab stop` 清理 `[?]` 孤儿 VM。

<p class="mfig-source-note"><strong>已验证官方来源汇总：</strong> <a href="https://github.com/googlecolab/google-colab-cli" target="_blank" rel="noopener noreferrer">googlecolab/google-colab-cli 仓库</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/skills/colab-operator/SKILL.md" target="_blank" rel="noopener noreferrer">skills/colab-operator/SKILL.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/README.md" target="_blank" rel="noopener noreferrer">README.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/LICENSE" target="_blank" rel="noopener noreferrer">Apache-2.0 许可</a> · <a href="https://pypi.org/project/google-colab-cli/" target="_blank" rel="noopener noreferrer">PyPI: google-colab-cli</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/01_session_management.md" target="_blank" rel="noopener noreferrer">01_session_management.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/02_execution_and_interactive.md" target="_blank" rel="noopener noreferrer">02_execution_and_interactive.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/05_run_command.md" target="_blank" rel="noopener noreferrer">05_run_command.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/06_ssh_access.md" target="_blank" rel="noopener noreferrer">06_ssh_access.md</a> · <a href="https://github.com/googlecolab/google-colab-cli/blob/main/docs/demos.md" target="_blank" rel="noopener noreferrer">docs/demos.md</a> · <a href="https://github.com/googlecolab/colab-mcp" target="_blank" rel="noopener noreferrer">googlecolab/colab-mcp</a> · <a href="https://antigravity.google" target="_blank" rel="noopener noreferrer">Google Antigravity</a> · <a href="https://research.google.com/colaboratory/faq.html" target="_blank" rel="noopener noreferrer">Google Colab FAQ</a> · <a href="https://colab.research.google.com/signup" target="_blank" rel="noopener noreferrer">Google Colab 定价与方案</a> · <a href="https://research.google.com/colaboratory/tos_v6.html" target="_blank" rel="noopener noreferrer">Google Colab ToS v6</a></p>
