---
title: "規格驅動開發（SDD）：當架構成為可執行的系統真相"
description: "解析 Leigh Griffin 與 Ray Carroll 在 InfoQ 發表的 Spec-Driven Development（SDD）架構框架：五層執行模型、架構反轉、閉環飄移偵測、SpecOps 核心能力、生成器 TCB 權衡，以及與後續實證 ROI 研究的對照。"
pubDate: 2026-12-26T13:40:00+01:00
category: "Engineering"
tags: ["Spec-Driven Development", "Software Architecture", "AI Engineering", "SpecOps", "Drift Detection", "Contract Testing"]
keywords: ["規格驅動開發", "Spec Driven Development", "SDD 架構", "可執行規格", "Leigh Griffin Ray Carroll", "InfoQ Spec Driven Development", "五層執行模型", "架構反轉", "飄移偵測", "SpecOps", "Ambient Code", "輸入確定性", "目標無關性", "邏輯可逆性", "可信計算基 TCB", "有界自治", "人機協作 HITL", "契約優先設計", "When Spec-Driven Development Pays off", "mTLS 驗證"]
author: "Alex.Hsiao"
featured: false
readTime: "12 min read"
cardImage: "./cover.webp"
cardImageAlt: "InfoQ《Spec Driven Development: When Architecture Becomes Executable》官方文章封面視覺"
---

# 規格驅動開發（SDD）：當架構成為可執行的系統真相

架構圖很少能撐過上線後的第一個月。開發啟動幾週後，微服務多出一個未寫進文件的回傳欄位、一次重構悄悄拿掉某條驗證規則，Wiki 上的架構圖就再也無法描述真實運作中的系統。Red Hat 技術長辦公室（Office of the CTO / Emerging Technology）的 **Leigh Griffin** 與 **Ray Carroll** 在 2026 年 1 月 12 日於 InfoQ 發表專文，主張生成式 AI 讓團隊得以徹底反轉這層關係：**規格驅動開發（Spec-Driven Development，簡稱 SDD）**把形式化規格從被動文件提升為**可執行的系統真相（executable system truth）**，而實作程式碼則退居為持續生成、驗證且可隨時替換的產出物。

作者群並沒有把 SDD 簡化成輕量寫程式習慣，而是將其定位為**第五代程式設計架構典範**：架構變成會自我監督的控制平面，人類權威上移至意圖與政策層，同時也在 schema 債、生成器供應鏈信任與執行期驗證成本上帶來全新的工程權衡。

<p class="mfig-source-note"><span class="mfig-source-label">原文來源</span> <a href="https://www.infoq.com/articles/spec-driven-development/" target="_blank" rel="noopener noreferrer">Spec Driven Development: When Architecture Becomes Executable</a> — Leigh Griffin &amp; Ray Carroll，InfoQ（2026 年 1 月 12 日）。延伸閱讀（後續實證分析）：<a href="https://www.infoq.com/articles/when-spec-driven-development-pays-off/" target="_blank" rel="noopener noreferrer">When Spec-Driven Development Pays off</a> — Nitin Garg，InfoQ（2026 年 9 月 10 日）。</p>

---

## 1. 核心觀點速覽

Griffin 與 Carroll 以五個命題支撐整套 SDD 框架：

1. **第五代程式設計抽象躍遷：** SDD 將抽象層級拉升到系統層。工程師以宣告式方式描述*什麼必須成立*，平台則透過生成與持續驗證把意圖具象化為執行系統。
2. **可執行且可強制執行的架構：** 架構不再只是建議性的設計文件。規格定義系統真相，程式碼則持續被生成、驗證與重新生成。
3. **自我監督的飄移偵測：** **飄移（Drift）**是指宣告意圖與實際執行行為之間的任何偏離；透過持續的 schema 驗證、契約測試、payload 檢查與規格差異比對，飄移會在問題發生前被攔截，而非等事故發生後才事後追查。
4. **人類權威向上遷移：** SDD 不會把人類踢出迴圈，而是將人類判斷力從低階實作細節上移至意圖、政策、風險邊界與倫理層面。
5. **以確定性交換新的複雜度：** 團隊換得架構確定性、跨語言一致性與更低的系統性飄移，但同時必須面對 schema 工程、生成器信任與執行期效能成本等新挑戰。

---

## 2. 第五代抽象層級

軟體工程一路遠離底層硬體細節：從原始機器碼、組合語言，到隱藏記憶體管理與平台差異的高階語言（C、Java、Python）。自然語言長久以來被學界視為**第五代（5G）**程式設計介面，而日益成熟的生成式 AI 終於讓結構化意圖得以在系統層級直接執行。

這裡出現了一個關鍵的歷史差異：過去世代都是先有穩定的語言，工具鏈才隨之誕生；而在 AI 時代，**工具鏈正在即時塑造並定義第五代本身**。其中有兩個關鍵概念特別值得留意：

- **角色映射（Persona Mapping）：** 將特定領域的角色專業封裝為結構化、可消費的輸入，注入 AI Agent 的上下文（文中參考了 [Ambient Code](https://github.com/ambient-code) 的 Agent 模式）。如此一來，Agent 在管線中扮演的是解讀器、驗證者與領域協作者，而非單純的程式碼補全工具。
- **活規格（Living Specifications）：** 靜態架構圖注定與實作脫節；活規格則取代靜態圖表，成為能夠同步產出程式碼、文件、SDK、模擬物件（mocks）甚至服務基礎設施的單一權威來源。

<figure class="mfig"><img src="/images/infoq-spec-driven-development/official-fig01-generations.avif" width="960" height="1423" alt="InfoQ 官方圖 1：程式語言從機器碼、高階語言演進至第五代自然語言與意圖驅動抽象的世代比較" loading="lazy" decoding="async" /><figcaption><strong>圖 1 — 程式語言的世代演進。</strong> 每一代都透過更高層的抽象隱藏底層細節；SDD 將這條邊界推向宣告式的系統意圖。來源：<em>Leigh Griffin &amp; Ray Carroll, InfoQ (2026)</em>。</figcaption></figure>

---

## 3. 五層執行模型

若只把 SDD 稱作一種「方法論」——類似先寫測試再寫實作的 **測試驅動開發（TDD，Test-Driven Development）**——其實低估了它的影響。作者群強調 SDD 是一種**架構模式（architectural pattern）**：它建立了一個宣告式、以契約為中心的**控制平面（control plane）**，結構上相當於程式語言的型別系統或編譯器前端。

這個規格控制平面正式定義了七類系統邊界：

- **介面契約**（能力、輸入／輸出與行為保證）
- **資料 schema 與不變量**（結構、限制條件與驗證規則）
- **事件拓撲**（允許的資料流、時序與傳播語意）
- **安全邊界**（身分識別、信任區域與政策強制執行）
- **相容性規則**（向前與向後相容保證）
- **版本演進語意**（演進、棄用與遷移路徑）
- **資源與效能限制**（延遲、吞吐量與成本預算）

<figure class="mfig"><img src="/images/infoq-spec-driven-development/official-fig02-five-layer-model.avif" width="1280" height="548" alt="InfoQ 官方圖 2：SDD 五層執行模型，涵蓋規格層、生成層、產物層、驗證層與執行層" loading="lazy" decoding="async" /><figcaption><strong>圖 2 — SDD 五層執行模型。</strong> 權威意圖由規格層向下流入生成層與可丟棄的產物層，並在抵達執行層前持續接受驗證層守護。來源：<em>Leigh Griffin &amp; Ray Carroll, InfoQ (2026)</em>。</figcaption></figure>

### 貫穿範例：訂單服務（`POST /orders`）

為了讓抽象模型具體落地，作者群以訂單管理服務的 `POST /orders` 端點示範。下方是代表**第 1 層（規格層）**的精簡偽規格，其中包含 **mTLS（Mutual TLS，雙向 TLS 驗證）**——由客戶端與伺服器雙方互驗證書身分的傳輸層認證機制：

```yaml
service: Orders
endpoint: POST /orders
schema:
  Order:
    id: uuid
    quantity: int > 0
responses:
  201: OrderAccepted
  400: ValidationError
policies:
  compatibility: backward-only
  security:
    auth: mTLS
```

從這份單一宣告出發，**第 2 層（生成層）**會為不同目標語言編譯出可執行的邊界元件，例如在第 **3 層（產物層）**輸出 TypeScript 介面與請求驗證函式：

```ts
export interface Order {
  id: string;
  quantity: number;
}

export function validateOrder(order: Order): void {
  if (order.quantity <= 0) {
    throw new ValidationError("quantity must be greater than zero");
  }
}
```

下表完整對照五層架構的職責與範例：

| 層級 | 角色與核心特徵 | `Orders` 服務範例 |
| :--- | :--- | :--- |
| **1. 規格層（Specification Layer）** | 權威且宣告式地定義*什麼必須成立*（而非*如何實作*）；兼具人類可讀與機器可執行特性，與語言、框架、基礎設施解耦。 | 宣告 `service: Orders`、`POST /orders`、`Order { id: uuid, quantity: int > 0 }`、`201`/`400` 回應、`compatibility: backward-only` 與 `security: auth: mTLS`。 |
| **2. 生成層（Generation Layer）** | 多目標系統編譯器，跨語言與平台產出可強制執行的執行期介面。 | 將 `spec.yaml` 編譯為 Java 與 TypeScript 型別模型、請求驗證器、API 存根（stubs）與契約測試。 |
| **3. 產物層（Artifact Layer）** | 具體生成的輸出物，被視為**可丟棄、可重新生成、可替換**的資產（而非核心資產）。作者在此引入 **Ambient Code** 概念。 | 生成的 TypeScript `Order` 介面，以及在 `order.quantity <= 0` 時拋出 `ValidationError` 的驗證器。 |
| **4. 驗證層（Validation Layer）** | 涵蓋契約測試、schema 驗證、payload 檢查、相容性分析與**飄移偵測**的持續對齊檢查。類比於語言的型別系統或虛擬機的 Hypervisor。 | 在建置期、部署期與 CI 閘門強制執行：拒絕所有 `quantity <= 0` 的請求。 |
| **5. 執行層（Runtime Layer）** | 實際運作中的系統（API、訊息佇列、串流管線、函式、整合服務），屬於**架構確定性**而非事後湧現的行為。 | 呼叫 `POST /orders` 並傳入 `{"id": "123", "quantity": -1}` 時，確定回傳 `400 ValidationError`，因為上游層級已在執行前完成強制攔截。 |

第 3 層出現了一個重要新詞：**Ambient Code**——指的是被視為可無限重現、可隨時丟棄、按需求從規格即時生成的程式碼，而不再是工程師手工維護的唯一系統真相。

---

## 4. 架構反轉：從有損線性管線到閉環控制迴圈

傳統軟體交付是一條**線性且有損的管線（linear, lossy pipeline）**。每一次轉譯——從需求到架構圖、從架構圖到程式碼、再從程式碼到正式環境——都會引入重新詮釋與隱性假設。等到人們發現偏離時，往往已經變成事故調查、稽核缺失或合規違規。

<figure class="mfig"><img src="/images/infoq-spec-driven-development/official-fig03-traditional-pipeline.avif" width="1280" height="118" alt="InfoQ 官方圖 3：傳統線性軟體交付管線，意圖在每次轉譯步驟中逐步流失" loading="lazy" decoding="async" /><figcaption><strong>圖 3 — 傳統線性交付管線。</strong> 每個依序轉譯的環節都會引入失真與隱性假設，使飄移只能在事後被動發現。來源：<em>Leigh Griffin &amp; Ray Carroll, InfoQ (2026)</em>。</figcaption></figure>

**架構反轉（Architectural Inversion）**則將階層徹底倒置：改由**規格決定系統現實**，而非讓已部署的程式碼去推翻過時的文件。整體交付變成一條受治理的閉環控制迴圈：

<figure class="mfig"><img src="/images/infoq-spec-driven-development/official-fig04-sdd-pipeline.avif" width="1280" height="340" alt="InfoQ 官方圖 4：SDD 受治理的軟體交付控制迴圈，具備持續驗證與飄移回饋機制" loading="lazy" decoding="async" /><figcaption><strong>圖 4 — SDD 受治理的交付管線。</strong> 規格位於持續生成、驗證與飄移偵測迴圈的核心，而非單向瀑布流的起點。來源：<em>Leigh Griffin &amp; Ray Carroll, InfoQ (2026)</em>。</figcaption></figure>

| 傳統模型（Classical Model） | SDD 模型 |
| :--- | :--- |
| 程式碼定義行為 | 規格定義行為 |
| 架構僅具建議性質 | 架構可執行且可強制約束 |
| 飄移在事後才被發現（或乾脆被忽略） | 飄移在執行前被預防並持續監控 |
| 實作定義真相 | 規格定義真相 |
| 驗證屬於事後回溯 | 驗證是持續且系統性的 |
| 執行期行為是湧現的 | 執行期行為具架構確定性 |

作者群指出，這種反轉呼應了軟體史上的五次典範轉移——每次都是將正確性從「人類自律約定」搬進「平台機械式強制」：

1. **手動記憶體管理 → 垃圾回收（GC）**（記憶體安全不變量）
2. **裸機部署 → 虛擬機器（VM）**（隔離與資源邊界保證）
3. **實體伺服器 → 宣告式基礎設施**（持續飄移調校）
4. **無型別語言 → 靜態型別系統**（編譯期結構正確性）
5. **非正式介面約定 → schema 與契約強制 API**（機械化互動驗證）

每一次轉變初期，工程師都會擔心失去直接掌控權——正如 Richard P. Gabriel 在經典文章 [*The Rise of "Worse is Better"*](https://www.dreamsongs.com/RiseOfWorseIsBetter.html) 所探討的取捨——但最終都將更強的系統不變量視為理所當然的基礎設施。

---

## 5. 飄移偵測：讓架構具備自我約束力

**飄移（Drift）**涵蓋宣告意圖與實際執行行為之間任何結構、行為、語意、安全或演進層面的偏離。**飄移偵測（Drift Detection）**則是透過 schema 驗證、契約測試、payload 檢查與規格差異比對來持續捕捉偏離的機制。正如作者強調：*沒有飄移偵測，SDD 就會退回成文件驅動開發。*

在作者群的實驗中，共有五種常見的飄移失誤反覆出現：

1. API 回傳了規格中從未宣告的額外欄位。
2. 服務在重構過程中悄悄漏掉必填欄位。
3. 訊息 payload 持續演進，卻沒有同步進行 schema 版本控管。
4. 錯誤處理行為偏離契約保證（例如回傳錯誤的狀態碼或缺少規定欄位）。
5. 安全權限範圍相較於原始政策意圖悄悄降級或弱化。

在多模型並行的未來，這些問題只會加速發生。變更如今同時來自人類工程師、AI Coding Agent、自動化重構工具與政策驅動生成器；偏離已經成為**系統的預設常態**，唯有持續性的自動化治理才能守住邊界。

---

## 6. 人機協作（HITL）：有界自治而非全面放手

作者群坦承，他們早期天真的「vibe coding」做法——幾乎不加審查就接受 AI 生成的修改——**很快就失敗了**。因此 SDD 主張的是**人機協作（Human-in-the-Loop，HITL）**下的**有界自治（Bounded Autonomy）**，而非完全無人介入的自動化：

> 強制執行走向自動化；意義與取捨仍由人類掌控。

在有界自治模型中，例行性的合規驗證交由機器自動執行，但四類高風險變更必須設有明確的人工核准關卡：

- **破壞性 schema 變更（breaking schema changes）**需經人工核准。
- **政策調整（policy shifts）**需經人工授權。
- **AI 提出的重構（AI-proposed refactors）**需經人工確認。
- **相容性降級（compatibility downgrades）**需由人類提供正當理由。

---

## 7. SpecOps：五項核心能力與三大生成器保證

為了讓 SDD 具備可落地的營運紀律，作者群提出新詞 **SpecOps（Specification Operations，規格維運）**，把規格當作一級、受版本控制、經正式驗證與治理的系統資產。以下五項能力緊密耦合，缺一不可，否則 SDD 就會退化為傳統文件驅動開發或零散的程式碼生成：

1. **將規格撰寫視為一級工程介面：** 版本控管、同儕審查、分支、受控合併，並支援橫跨結構、行為與政策 schema 的可組合領域建模。
2. **形式化驗證與型別強制：** 涵蓋結構驗證、語意一致性、領域不變量、條件約束、參照完整性與跨規格一致性檢查。
3. **確定性生成與組合：** 可重現的多目標程式碼生成，必須滿足三大嚴格保證：
   - **輸入確定性（Input Determinism）：** 相同的規格輸入，每次執行都產出完全相同的產物。
   - **目標無關性（Target Agnosticism）：** 生成產物在不同程式語言、框架與執行環境之間維持一致的語意。
   - **邏輯可逆性（Logical Reversibility）：** 具備完整的血緣可追溯性，能從執行期行為反推它是由哪一個規格狀態所生成。
4. **持續合規與飄移強制執行：** 在 CI 與執行期自動攔截未記錄的行為，或對未定義屬性的依賴。
5. **受治理的演進與相容性控制（最困難的一項）：** 自動將變更分類為新增、相容、破壞性或模稜兩可；管理並行版本介面、相容窗口、受控棄用曲線與核准關卡。

<figure class="mfig"><img src="/images/infoq-spec-driven-development/fig01-specops-guarantees.zh-hant.svg" width="600" height="1048" alt="編輯視覺圖：比較傳統線性交付與 SDD 控制迴圈的架構反轉，並整理三大生成器保證（輸入確定性、目標無關性、邏輯可逆性）與五項 SpecOps 核心能力" loading="lazy" decoding="async" /><figcaption><strong>圖 5 — 架構反轉、可信計算基（TCB）生成器保證與 SpecOps 五項能力總覽。</strong> 第 05 項（受治理的演進與相容性控制）被作者標記為實務上最難維持的能力。整理自 <em>Leigh Griffin &amp; Ray Carroll, InfoQ (2026)</em>。</figcaption></figure>

這帶來的結構轉變非常直接：**交付的基本單位不再是微服務或程式碼庫，而是規格本身。**

---

## 8. 工程權衡與成本

SDD 能帶來架構確定性、持續正確性強制、系統性飄移縮減、跨語言一致性與可重現的系統邊界。由於本文屬於**概念與架構框架**，文中**沒有提供量化基準測試數據**；相對地，作者群誠實列出了賦予規格「架構權威」所必須支付的五項代價：

| 權衡面向 | 變難的地方 | 營運與團隊影響 |
| :--- | :--- | :--- |
| **1. 規格成為新的複雜度表面** | 規格會繼承技術債、跨團隊耦合、相容性慣性與架構重力。 | schema 工程必須升級為一級工程專業，而不能再當作附屬工作。 |
| **2. 生成器信任與 TCB** | AI 程式碼生成器正式進入系統的**可信計算基（Trusted Computing Base，簡稱 TCB）**——亦即決定整體安全性與正確性的最小關鍵元件集合。 | 生成器本身變成供應鏈基礎設施，需要確定性、可重現性、可稽核性、沙盒執行與可驗證來源。 |
| **3. 執行期強制成本** | 執行期持續進行契約驗證會消耗運算資源並增加延遲。 | 高頻 API、即時串流與延遲敏感系統必須明編驗證預算（「正確性成為需要計費的資源」）。 |
| **4. 認知模式轉換** | 工程師必須從「實作優先」轉向「契約優先」的推理方式。 | 優先思考不變量而非程序步驟、相容性優先於功能速度、把 schema 視為可執行程式，需要不小的學習曲線。 |
| **5. 長期相容性負擔** | 在長年多版本並存下維持演進，同時不破壞正確性保證。 | 自動化治理與棄用紀律會成為長期存在的平台成本。 |

---

## 9. 與後續實證研究的對照閱讀

在 Griffin 與 Carroll 發表這篇架構藍圖八個月後，InfoQ 又刊出了一篇互補的實證文章——**Nitin Garg** 的 [*When Spec-Driven Development Pays off*](https://www.infoq.com/articles/when-spec-driven-development-pays-off/)（2026 年 9 月 10 日）。把兩篇放在一起看，能清楚區分「SDD 的架構理想」與「什麼時候投入才划算」：

| 比較維度 | `Spec Driven Development: When Architecture Becomes Executable`（2026/01） | `When Spec-Driven Development Pays off`（2026/09） |
| :--- | :--- | :--- |
| **作者** | Leigh Griffin &amp; Ray Carroll（Red Hat） | Nitin Garg |
| **文章類型** | 定性架構典範與系統設計框架 | 實證研究與成本效益導入指南 |
| **核心問題** | *架構如何轉化為可執行的系統真相？* | *在 AI 輔助開發中，什麼情況下投資 SDD 才真正回本？* |
| **關鍵結論** | 建立五層執行模型、SpecOps、飄移偵測與 TCB 權衡 | 在簡單任務上，「spec-first」的收益常只是推理效果的偽裝；規格基準未必直接提升原始 bug 召回率，而是讓飄移審查有契約可依且可歸因——最佳投報率落在困難且多約束的任務上。 |

合起來讀的結論很務實：當你的系統高度重視正確性、跨語言一致性與飄移防範，且願意承擔 SpecOps 成本時，Griffin 與 Carroll 提供了清晰的**目標架構**；而 Garg 的後續實證則幫你判斷**哪些任務**真正值得付出這份治理成本。

<p class="mfig-source-note"><span class="mfig-source-label">參考資料與原文連結</span> <a href="https://www.infoq.com/articles/spec-driven-development/" target="_blank" rel="noopener noreferrer">Spec Driven Development: When Architecture Becomes Executable（InfoQ，2026-01-12）</a> · <a href="https://www.infoq.com/articles/when-spec-driven-development-pays-off/" target="_blank" rel="noopener noreferrer">When Spec-Driven Development Pays off（InfoQ，2026-09-10）</a> · <a href="https://github.com/ambient-code" target="_blank" rel="noopener noreferrer">Ambient Code GitHub 組織</a> · <a href="https://github.com/ambient-code/platform" target="_blank" rel="noopener noreferrer">ambient-code/platform 專案庫</a> · <a href="https://www.dreamsongs.com/RiseOfWorseIsBetter.html" target="_blank" rel="noopener noreferrer">The Rise of &ldquo;Worse is Better&rdquo; — Richard P. Gabriel</a></p>
