---
title: "pstack 深度解析：用 60 個 Agent Skill、22 套劇本與 24 條原則治好 AI 敷衍寫碼"
description: "深入拆解 backnotprop/pstack（將 Lauren Tan 原創 cursor/plugins/pstack 改造為跨工具中立鏡像）：從 /poteto-mode 路由、/arena 跨模型嫁接、/interrogate 對抗驗證到 Codex／Antigravity／Claude Code 適配層。"
pubDate: 2026-12-11T12:44:00+01:00
category: "Agent Engineering"
tags: ["pstack", "agent-skills", "claude-code", "codex", "antigravity", "multi-agent"]
keywords: ["pstack Agent Skills", "backnotprop/pstack", "Agent Skill 規範", "Claude Code 外掛", "OpenAI Codex CLI", "Antigravity 多代理", "AI 編碼工作流", "AI 工程師", "Agentic AI", "多 Agent 協作"]
featured: false
author: "Alex Trinity"
readTime: "閱讀時間 8 分鐘"
cardImage: "./cover.webp"
cardImageAlt: "包含 pstack 官方標誌與指南插畫的編輯封面圖"
---

讓 AI 寫程式最令人頭痛的從來不是「它寫不出來」，而是它太容易**敷衍交差（AI slop）**：測試沒跑完就宣稱全部通過、遇到邊界條件就隨手硬編碼繞過、跨檔案重構時漏改一半卻語氣篤定地回報完成，或是換了一套代理工具（Agent Harness）後，原本調校好的規則與提示詞就完全失靈。[`backnotprop/pstack`](https://github.com/backnotprop/pstack)（`v0.15.51`，MIT 授權，GitHub 累計 `6,809` stars）正是為了解決這個問題而生的工程級技能框架——它將 Lauren Tan（`@poteto`）原創的 [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack) 改造為**跨工具中立鏡像（tool-agnostic mirror）**，把 **60 個模組化 Agent Skill**、**22 套端到端開發劇本（Playbooks）**、**24 條工程原則**與 **2 個專職子代理定義**統一收斂於單一事實來源，讓 Claude Code、Codex CLI、Antigravity 與 Cursor 共用同一套嚴格的工程紀律。

<p class="mfig-source-note">核心原始資料與連結：<a href="https://github.com/backnotprop/pstack">backnotprop/pstack</a> ｜ <a href="https://github.com/cursor/plugins/tree/main/pstack">cursor/plugins/pstack</a> ｜ <a href="https://github.com/backnotprop/pstack/blob/main/skills/poteto-mode/SKILL.md">skills/poteto-mode/SKILL.md</a> ｜ <a href="https://x.com/poteto/article/2094457600259842065?lang=en">See Pstack Blog (@poteto)</a></p>

<figure class="fig">
<img src="/images/pstack/official-pstack-router.avif" alt="pstack /poteto-mode 入口路由器與官方指南總覽插畫" width="1200" height="800" loading="eager" />
<figcaption>FIG 01 // pstack 官方概念圖：以 /poteto-mode 作為單一入口路由器，將模糊的開發請求轉化為受劇本與工程原則約束的可驗證工作流。</figcaption>
</figure>

## 一、從 Cursor 專屬插件到跨工具中立鏡像

`pstack` 最初是由 Lauren Tan（`@poteto`）在 [`cursor/plugins/pstack`](https://github.com/cursor/plugins/tree/main/pstack) 發布的 Cursor 插件與開發工作流集合，目的在於透過明確的指令路由與對抗式驗證，逼迫 AI 像資深工程師一樣先釐清需求、拆解設計、實測驗證，再交付程式碼。然而，現代開發團隊往往同時在多種終端與 IDE 代理環境之間切換——今天在 Claude Code 跑長時任務，明天用 Codex CLI 做批次重構，後天在 Antigravity 或 Cursor 裡進行互動除錯。如果規則與技能只綁定在單一工具的專屬目錄裡，團隊就會立刻面臨「規則漂移」與重複維護的困境。

[`backnotprop/pstack`](https://github.com/backnotprop/pstack) 在 `v0.15.51` 版本中解決了這個痛點。它以**中立鏡像（Tool-Agnostic Mirror）**為設計核心，保留原創體系的完整靈魂，並透過適配層將同一套規範無縫映射到四大原生代理目標：

- **Cursor**：對應 `.cursor/rules` 與專屬技能目錄。
- **Claude Code**：透過 `claude-code.md` 適配層整合 `.claude/skills` 與 `CLAUDE.md`。
- **Codex CLI**：透過 `codex-policy.py` 自動生成 `agents/openai.yaml` 策略設定。
- **Antigravity**：透過 `antigravity.md` 適配層映射到 `.agents/skills/` 鏡像目錄。

整套架構的總樞紐是 [`skills/poteto-mode/SKILL.md`](https://github.com/backnotprop/pstack/blob/main/skills/poteto-mode/SKILL.md)。當使用者啟動 `/poteto-mode` 時，它扮演**意圖分類與調度器（Intent Router）**：先評估任務性質（釐清需求、架構設計、多模型競技、對抗審查或並行實作），再將任務精準路由至對應的 **22 套劇本**、**24 條工程原則**與 **60 項技能鏈**，確保代理不會直接「憑感覺硬寫」。

<figure class="fig">
<img src="/images/pstack/fig01-pstack-architecture.zh-hant.svg" alt="PSTACK 架構總覽圖：由 /poteto-mode 入口路由器驅動 22 份劇本、24 條工程原則與 60 項技能，並透過適配層輸出至 Cursor、Claude Code、Codex CLI 與 Antigravity" width="960" height="480" loading="lazy" />
<figcaption>FIG 02 // pstack 架構總覽：以單一事實來源貫穿 /poteto-mode 路由器、三大核心規範層與四大原生代理工具適配層。</figcaption>
</figure>

## 二、22 套劇本、24 條原則與 2 個專職子代理

為什麼一般團隊寫的 `CLAUDE.md` 或 `.cursorrules` 常常超過幾百行後就開始失效？因為把所有規範塞進單一長篇系統提示詞裡，模型在長上下文中很容易「選擇性遺忘」。`pstack` 的解法是將知識結構化切分為**劇本（Playbooks）**、**原則（Principles）**與**子代理（Subagents）**三層，只在需要時按需載入：

### 1. 22 套端到端工作流劇本（Playbooks）

這 22 套劇本覆蓋軟體開發生命週期的四個關鍵階段，把「怎麼做才不會漏步」寫成標準作業程序：

- **理解剖析（Understand）**：在動手改任何一行程式碼前，強制代理先盤點呼叫鏈、資料流與既有慣例（例如搭配 `/how` 與 `/why` 等探索型技能）。
- **規劃與設計（Plan & Design）**：拆解介面邊界、狀態轉移與失敗模式，避免邊寫邊改導致架構腐化。
- **建構與測試（Build & Test）**：小步推進實作，並在隔離環境中撰寫與執行真實測試案例。
- **驗證與交付（Verify & Ship）**：強制執行端到端查驗與原始輸出檢查，確認無誤後才允許提交或回報完成。

### 2. 分屬 5 大分組的 24 條工程原則（Principles）

劇本定義了「流程」，而 24 條工程原則則是貫穿所有流程的**不變量護欄（Engineering Guardrails）**，清晰歸納為 5 大分組：

| 分組編號 | 分組主題 | 核心工程護欄精神 |
| :--- | :--- | :--- |
| **Group 1** | **真實與實證（Truth & Evidence）** | 嚴禁編造測試結果或「應該可以動」的推測，所有結論必須附上實際指令與原始輸出。 |
| **Group 2** | **邊界與簡潔（Boundaries & Simplicity）** | 拒絕過度設計與無關重構，嚴格鎖定任務範圍與模組介面邊界。 |
| **Group 3** | **實測與查驗（Testing & Verification）** | 修改必有實證，不接受跳過檢查、Mock 過頭或只測快樂路徑的假驗證。 |
| **Group 4** | **隔離與並行運算（Isolation & Concurrency）** | 善用獨立 Git Worktree 隔離變更，避免多代理或平行任務互相污染工作區。 |
| **Group 5** | **故障恢復與潔淨（Recovery & Hygiene）** | 保留可回滾路徑、清理暫存產物，並維持註解與文件與程式碼同步的潔淨度。 |

### 3. 2 個專職子代理定義：`poteto-agent.md` 與 `comment-sicko.md`

除了技能與原則，倉庫內還明確定義了兩個關鍵子代理角色：`poteto-agent.md` 與 `comment-sicko.md`。前者負責承載 `poteto-mode` 的核心執行紀律，在委派任務時確保子代理遵守實證與邊界原則；後者（`comment-sicko.md`）則專注於極度嚴苛的註解與文件潔淨度審查——揪出過時註解、冗餘廢話註解（只重複「做什麼」卻沒解釋「為什麼」的註解），以及與實際程式碼邏輯脫節的說明，從根源清除 AI 最愛生成的垃圾註解。

<figure class="fig">
<img src="/images/pstack/official-pstack-design.avif" alt="pstack 設計階段與原則護欄官方概念插畫" width="1200" height="800" loading="lazy" />
<figcaption>FIG 03 // pstack 設計與規劃層示意：透過結構化劇本與 5 大分組工程原則，防止代理在未釐清邊界前直接盲目寫碼。</figcaption>
</figure>

## 三、三大核心多代理引擎：`/arena`、`/interrogate` 與 `/swarm`

在 60 個技能中，最能體現 `pstack` 工程含金量的，是三個專為複雜任務與嚴格品管打造的多代理編排引擎：`/arena`、`/interrogate` 與 `/swarm`。它們各自解決不同維度的問題——從「多模型取長補短」、「對抗式實證拷問」到「大規模並行切片」。

<figure class="fig">
<img src="/images/pstack/fig02-arena-interrogate-flow.zh-hant.svg" alt="多代理執行引擎對比圖：展示 /arena 六階段多模型合成、/interrogate 對抗式實證審查閘門，以及 /swarm 並行工作樹切片與競速流程" width="960" height="460" loading="lazy" />
<figcaption>FIG 04 // 三大多代理執行引擎對比：/arena 主攻多模型競技嫁接，/interrogate 執行對抗式指令實證閘門，/swarm 負責 Worktree 並行切片與競速。</figcaption>
</figure>

### 1. `/arena`：六階段多模型競技與優點嫁接

單一大型語言模型往往有各自的盲區——有的擅長宏觀架構但細節粗心，有的邊界條件考慮周全卻寫得過度繁瑣。`/arena` 不把寶壓在單一模型的一次輸出上，而是設計了一套嚴謹的**六階段多模型合成流程**：

1. **Frame（鎖定規格）**：先將問題陳述、驗收標準與約束條件凍結，確保所有參賽模型在完全相同的基準線上起跑。
2. **Fan out（多模型並行）**：將規格同步派發給多個不同模型或獨立代理實例，各自產出完整實作方案。
3. **Cross-judge（盲測互評）**：隱藏方案來源身分，讓模型彼此進行盲測交叉審查，點出各自方案的結構優勢、潛在 Bug 與邊界遺漏。
4. **Pick base（選定主幹）**：依據盲測評分與架構清晰度，挑選出最適合作為整合基底的主幹方案。
5. **Graft（嫁接優點）**：將落選方案中最精良的局部設計（例如更安全的錯誤處理、更簡潔的資料結構或更完整的邊界防呆）精準嫁接到主幹之上。
6. **Verify（實測驗證）**：嫁接完成後不是直接交付，而是執行編譯、靜態檢查與測試，確認合成後的版本真正可運行。

### 2. `/interrogate`：對抗式拷問與指令實證閘門

AI 寫完程式碼後，如果讓「同一個代理」自己審查自己的產出，它通常只會禮貌地稱讚自己幾句就放行。`/interrogate` 徹底反轉這個模式，將程式碼放進**隔離工作樹（Worktree）**，扮演極度懷疑論者的對抗式審查員：

- **對抗式拷問探針**：逐一挑戰變更背後的隱含假設——「如果輸入為空陣列會怎樣？」「這個非同步呼叫超時時鎖有釋放嗎？」「這段修改真的有覆蓋到所有呼叫端嗎？」
- **指令實證閘門（Command Evidence Gate）**：任何宣稱「沒問題」或「測試通過」的結論都必須過這道閘門——實際執行對應的測試或驗證指令，取得 **Exit Code `0` 與原始終端輸出（Raw Output）**作為證據。
- **實證裁決**：沒有實證支撐的宣稱一律視為失敗（零無根據宣稱），迫使代理把模糊的「應該可行」轉化為可重現的事實。

<figure class="fig">
<img src="/images/pstack/official-pstack-verification.avif" alt="pstack 驗證閘門與對抗式實證檢查官方概念插畫" width="1200" height="800" loading="lazy" />
<figcaption>FIG 05 // 驗證與實證閘門：/interrogate 透過隔離工作樹與指令實證要求，根除 AI 未經實測就宣稱完成的壞習慣。</figcaption>
</figure>

### 3. `/swarm` 與 `worker.md`：並行切片與競速執行

當任務規模擴大到需要同時修改數十個獨立模組、或是針對同一個難題嘗試多種解法並擇優錄取時，單線程執行會拖垮效率。`/swarm` 搭配專職的 `worker.md` 定義，支援兩種並行模式：

- **任務切分（Sharding）**：將大型任務拆解為**互斥的檔案切片（Mutually Exclusive File Slices）**，派發給多個獨立的 `Worktrees W₁ .. Wₙ` 並行處理，徹底避免多代理同時編輯同一個檔案導致的 Git 衝突。
- **競速（Racing）**：針對高難度或效能敏感的子問題，讓多個 Worker 在隔離 Worktree 中並行探索不同實作路徑，最後在彙整階段統一回收產物並通過閘門檢查。

## 四、跨代理工具適配層與 `codex-policy.py` 防誤觸機制

把 60 個技能同時塞進不同 AI 工具的 Context 裡，最常發生的災難就是「技能誤觸發（Implicit Trigger Pollution）」——使用者只是隨便問一個小問題，模型卻因為某個 `SKILL.md` 的描述剛好沾到邊，就擅自啟動龐大的多代理工作流。

`backnotprop/pstack` 在適配層設計上非常克制且務實，針對不同工具的特性做了精準對接：

- **Codex CLI 與 `codex-policy.py`**：這是 `backnotprop/pstack` 極具工程巧思的組件。專案透過 `codex-policy.py` 腳本，為 **59 個需要明確呼叫（explicit-only）的 Skill** 自動生成並維護 `agents/openai.yaml` 策略設定（意即在全部 60 個技能中，除了核心路由器 `/poteto-mode` 之外，其餘 59 個專職技能皆鎖定為顯式觸發），防止 Codex CLI 在一般對話中誤判並自動載入過重的流程。
- **Antigravity（`antigravity.md`）**：提供明確的目錄與規範映射指南，將中立技能庫對齊至 `.agents/skills/` 鏡像結構，讓 Antigravity 原生即可識別並調用整套工作流與子代理紀律。
- **Claude Code（`claude-code.md`）**：定義如何將技能接入 `.claude/skills` 並與專案根目錄的 `CLAUDE.md` 協同運作，在不汙染主對話視窗的前提下維持嚴格的驗證閘門。

<figure class="fig">
<img src="/images/pstack/official-pstack-overnight.avif" alt="pstack 長時自動化執行與跨代理工具適配官方概念插畫" width="1200" height="800" loading="lazy" />
<figcaption>FIG 06 // 跨工具適配與長時執行：透過 codex-policy.py、antigravity.md 與 claude-code.md，讓同一套 60 項技能在不同代理環境中穩定運行。</figcaption>
</figure>

## 五、安裝與實戰起手式

如果你想在自己的專案或個人工作環境中實際導入 [`backnotprop/pstack`](https://github.com/backnotprop/pstack)（`v0.15.51`），可以直接透過 `skills` CLI 安裝，或是複製完整倉庫後執行內建的初始化精靈 `/setup-pstack`：

```sh
# 方式一：使用 skills CLI 直接安裝
npx skills add backnotprop/pstack

# 方式二：複製倉庫並依目標代理工具執行 /setup-pstack 初始化
git clone https://github.com/backnotprop/pstack.git
```

完成安裝後，建議按照以下三步建立日常開發節奏：

1. **初始化環境（`/setup-pstack`）**：在目標專案中執行 `/setup-pstack`，依你正在使用的代理工具（Cursor、Claude Code、Codex CLI 或 Antigravity）完成對應適配層與策略檔的掛載。
2. **以 `/poteto-mode` 作為日常入口**：遇到需求模糊或跨模組開發時，先呼叫 `/poteto-mode`，讓路由器幫你匹配對應的劇本與工程原則，不要急著叫 AI 直接寫碼。
3. **關鍵變更必過 `/arena` 與 `/interrogate`**：遇到高風險架構決策時用 `/arena` 做多模型盲測與優點嫁接；在準備開 PR 或合併前，務必跑一次 `/interrogate`，讓對抗式探針與指令實證閘門替你把關最後一哩路。

<p class="mfig-source-note">參考與原始來源：<a href="https://github.com/backnotprop/pstack">backnotprop/pstack</a> ｜ <a href="https://github.com/cursor/plugins/tree/main/pstack">cursor/plugins/pstack</a> ｜ <a href="https://github.com/backnotprop/pstack/blob/main/skills/poteto-mode/SKILL.md">skills/poteto-mode/SKILL.md</a> ｜ <a href="https://x.com/poteto/article/2094457600259842065?lang=en">See Pstack Blog (@poteto)</a></p>
