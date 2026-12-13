---
title: "Claude Code 自动压缩默认降至 400K：为何 -p、SDK 与关闭遥测／第三方供应商会立刻生效？"
description: "解析 Claude Code v2.1.334 将 1M 模型每模型 auto 自动压缩窗口调降至 400K（约 367K 触发）的工程背景：为何提前压缩更省钱、-p 与 Agent SDK 的同步行为、第三方与停用遥测环境为何立即生效，以及 /autocompact 1m 退回方式。"
pubDate: 2026-12-02T17:58:49+01:00
category: "Engineering"
tags: ["Claude Code", "AI Agents", "Context Management", "Auto-Compact", "Agent SDK", "CLI"]
keywords: ["Claude Code", "Auto-Compact 400K", "Claude Agent SDK", "上下文压缩管理", "Context Engineering", "Token 优化", "Coding Agents", "Agentic AI", "AI 工程师", "开发者工具"]
featured: false
author: "Alex.Hsiao"
readTime: "5 分钟阅读"
cardImage: "./cover.webp"
cardImageAlt: "Claude Code 自动压缩从 1M 降至 400K 的黑白编辑风封面图：对比 967K 与 367K 触发点"
---

2026 年 12 月 1 日，Claude Code 在 **v2.1.334** 中调整了一项影响长程 Agent 成本与行为的默认参数：对于原生支持 1M 上下文窗口的模型，每模型 `auto` 自动压缩窗口从过去的接近 `1M` 下调至 **`400K`**。这意味着许多原本习惯让对话一路跑到将近一百万 Token 才压缩的 CLI、`-p` 脚本与 Agent SDK 任务，现在会在大约 **`367K`** 时提前触发自动压缩。

<p class="mfig-source-note"><span class="mfig-source-label">官方原文与延伸阅读</span> <a href="https://code.claude.com/docs/en/changelog" target="_blank" rel="noopener noreferrer">Claude Code Changelog — v2.1.334</a>（官方更新日志）· <a href="https://code.claude.com/docs/en/model-config" target="_blank" rel="noopener noreferrer">Model Configuration — Compaction near 400K on a 1M model</a>（模型配置文档）· <a href="https://code.claude.com/docs/en/env-vars" target="_blank" rel="noopener noreferrer">Environment Variables — Features that need feature-flag fetching</a>（环境变量与 Feature Flag 说明）· 站内相关：<a href="/zh-hans/blog/2026/12-dense-agent-compaction/">高密度压缩状态架构</a> · <a href="/zh-hans/blog/2026/12-agent-tool-awareness/">Agent 工具感知与上下文预算</a></p>

## 一、核心变更：从 967K 提前到 367K

根据 v2.1.334 更新日志与模型配置文档，这项默认调整适用于 **Fable、Sonnet 5+、Haiku 5.5 与 Opus 4.7+** 等原生 1M 上下文模型：

- **默认窗口变为 `400K`**：每模型 `auto` 自动压缩窗口下调至 `400K`，并保留约 `33K` Token 的压缩输出缓冲，因此在累计约 **`367K` tokens** 时就会触发自动压缩（过去在 `1M` 窗口下约为 **`967K` tokens**）。
- **状态栏分母不变**：触发自动压缩时，状态栏中的 `used_percentage` 大约会停在 **`37%`** 左右。这是因为该百分比仍以模型完整的 `1M` 上下文作为分母，而非 `400K`。
- **为何要提前压缩**：LLM 在每一轮新请求中都必须重新发送完整的历史对话。对话越长，单轮重传的输入 Token 越昂贵；在长程多轮任务中，提前把冗长历史压成高密度摘要，能让后续几十轮请求保持轻量，显著降低累积成本。

<figure class="mfig-fig">
<img src="/images/claude-code-autocompact-400k/autocompact-400k-shift.svg" alt="对比 Claude Code 在 1M 上下文模型下从旧默认 967K 触发自动压缩改为新默认 400K 窗口约 367K 触发的结构图" loading="lazy" />
<figcaption class="mfig-cap">旧默认（约 967K 触发）与 v2.1.334 新默认（400K 窗口、约 367K 触发并保留约 33K 缓冲）对比；状态栏分母仍为 1M，因此触发点约显示 37%。</figcaption>
</figure>

你可以通过下方的交互式估算器，对比在 `400K` 与 `1M` 窗口下长对话各轮次的上下文水位变化：

<div id="ac400-demo" data-lang="zh-hans"></div>
<script src="/js/autocompact-400k-demo.js" defer></script>

## 二、为何 `-p`、SDK 与第三方／关闭遥测会立刻生效？

v2.1.334 更新说明中特别点出了两句看似零碎、实则直指架构差异的细节：

1. **同样适用于 `-p` 与 Agent SDK**：Claude Code 的交互式终端、非交互式无头模式（`claude -p`）以及 Agent SDK 共用同一套自动压缩窗口计算逻辑。只要底层调用的是同一套运行期配置，CI/CD 流水线或后台批处理中的 `-p` 与 SDK 会话也会同步在约 `367K` 触发压缩。
2. **「rolling out; on now with third-party providers or telemetry off」**：第一方直接连接且开启遥测（Telemetry）的环境，会通过远程 Feature Flag 灰度推送（rolling out）来逐步切到 `400K`；但若你处于以下任一环境，客户端会跳过远程 Feature Flag 拉取，因此**直接以内置默认值（`400K`）立即生效**：
   - **第三方云厂商后端**：Amazon Bedrock、Vertex AI（Agent Platform）与 Microsoft Foundry；
   - **关闭遥测或禁用非必要网络流量**：设置了 `DISABLE_TELEMETRY`、`DO_NOT_TRACK`、`CLAUDE_CODE_DISABLE_NONESSENTIAL_TRAFFIC` 或 `CLAUDE_CODE_DISABLE_FEATURE_FLAGS`。

这也解释了为什么不少企业在私有化或 CI 环境升级到 v2.1.334 后，会比普通个人开发者更早观察到 `37%` 左右就开始自动压缩。

## 三、仍会超过 400K 的 4 种例外与退回方式

即便已升级到 v2.1.334 且命中 `400K` 默认值，官方仍列出了 **4 种会突破 400K 限制的情况**：

1. **系统提示词与工具定义过大**：当系统提示词、CLAUDE.md 与 MCP 工具描述本身合计超过约 **`~180K`** 时，Claude Code 会自动调高压缩窗口，避免刚开局就频繁压缩。
2. **`--resume` 接续旧会话**：恢复一个历史长度已经超过 `400K` 的旧对话时，不会在恢复瞬间强行截断。
3. **特定托管执行环境**：Desktop、Cloud 以及自托管定时任务（scheduled tasks）目前仍按各自环境配置运行。
4. **旧版本客户端**：运行在 v2.1.334 之前的 Claude Code 版本。

如果你的长上下文代码审计或全仓库分析确实需要完整 `1M` 窗口，可以通过以下任一方式显式退回或覆写：

- **对话内命令**：执行 `/autocompact 1m`（同样可在 `/config` 中新增的 **`Auto-compact window`** 配置行里切换）；
- **CLI 启动参数**：传入 `--autocompact 1m`；
- **环境变量**：设置 `CLAUDE_CODE_AUTO_COMPACT_WINDOW` 指定目标窗口大小（例如 `1000000` 或 `1m`），适用于 `-p` 脚本与 Agent SDK 统一托管配置。

<p class="mfig-source-note"><span class="mfig-source-label">参考来源汇总</span> <a href="https://code.claude.com/docs/en/changelog" target="_blank" rel="noopener noreferrer">Claude Code Changelog</a> · <a href="https://code.claude.com/docs/en/model-config" target="_blank" rel="noopener noreferrer">Model Configuration</a> · <a href="https://code.claude.com/docs/en/env-vars" target="_blank" rel="noopener noreferrer">Environment Variables</a> · <a href="https://code.claude.com/docs/en/commands" target="_blank" rel="noopener noreferrer">Slash Commands</a> · <a href="https://code.claude.com/docs/en/headless" target="_blank" rel="noopener noreferrer">Run Claude Code programmatically (-p / Headless)</a> · <a href="https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md" target="_blank" rel="noopener noreferrer">GitHub CHANGELOG.md</a></p>
