---
title: "漸進揭露的表單 UI 設計：從五大設計系統拆解圓球線圓球進度條、Wizard 與 Progress Footer"
description: "從 UI/UX 理論到實戰程式碼的漸進揭露多步驟表單（Wizard）指南：比較 Material Design、IBM Carbon、Atlassian、Ant Design 與 Microsoft Fluent 五大設計系統，完整拆解圓球線圓球進度條、Progress Footer、真實場景與無障礙 HTML/CSS/ARIA 實作。"
pubDate: 2026-12-14T20:00:00+08:00
category: "Design"
tags: ["UI Design", "UX Design", "Progressive Disclosure", "Form Design", "Design Systems", "Stepper", "Accessibility", "ARIA"]
keywords: ["漸進揭露表單設計", "多步驟表單 Wizard 設計", "圓球線圓球進度條", "Stepper 設計系統比較", "Material UI Stepper vs Carbon Progress Indicator", "Atlassian Progress Tracker vs Ant Design Steps", "FluentWizard Win32 UX Guide", "aria-current 無障礙步驟條", "Progress Footer 設計"]
featured: false
author: "Alex.Hsiao"
readTime: "閱讀時間約 12 分鐘"
cardImage: ./cover.webp
cardImageAlt: "漸進揭露的表單 UI 設計專題封面：拆解圓球線圓球進度條、多步驟 Wizard 與五大設計系統規範"
---

# 漸進揭露的表單 UI 設計：從五大設計系統拆解圓球線圓球進度條、Wizard 與 Progress Footer

當使用者一打開註冊、結帳或合規申請頁面，迎面而來的是塞滿 20 個欄位的單頁長表單時，第一反應往往不是填寫，而是直接關閉分頁。**漸進揭露（Progressive Disclosure）**——以及它在多步驟流程中的延伸型態 **階段式揭露（Staged Disclosure）** 與 **精靈表單（Wizard / 多步驟表單）**——正是為了解決認知超載而生：把龐大的填寫任務拆成數個專注、可消化的小步驟。然而，設計不良的 Wizard 反而會製造新痛點，例如隱藏必填條件、按「上一步」就清空資料，或在手機螢幕上擠成一團。本文將拆解經典**圓球線圓球式進度條（Stepper / Wizard Progress Bar）**的結構，深入比較 **Material Design / MUI**、**IBM Carbon**、**Atlassian**、**Ant Design** 與 **Microsoft Fluent / Windows** 五大設計系統的規範差異，並附上可直接套用的無障礙 **HTML / CSS / ARIA** 實作範例。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.nngroup.com/articles/progressive-disclosure/" target="_blank" rel="noopener noreferrer">Progressive Disclosure (Nielsen Norman Group)</a> · <a href="https://www.nngroup.com/articles/wizards/" target="_blank" rel="noopener noreferrer">Wizards: Definition and Design Recommendations (Nielsen Norman Group)</a> · <a href="https://m2.material.io/components/steppers" target="_blank" rel="noopener noreferrer">Steppers (Material Design 2)</a> · <a href="https://mui.com/material-ui/react-stepper/" target="_blank" rel="noopener noreferrer">React Stepper component (Material UI / MUI)</a> · <a href="https://www.carbondesignsystem.com/building-blocks/core/components/progress-indicator/guidelines" target="_blank" rel="noopener noreferrer">Progress indicator (IBM Carbon Design System)</a> · <a href="https://atlassian.design/components/progress-tracker/usage" target="_blank" rel="noopener noreferrer">Progress tracker (Atlassian Design System)</a> · <a href="https://ant.design/components/steps/" target="_blank" rel="noopener noreferrer">Steps (Ant Design)</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/uxguide/win-wizards" target="_blank" rel="noopener noreferrer">Wizards (Microsoft Learn Win32 UX Guide)</a> · <a href="https://www.fluentui-blazor.net/Wizard" target="_blank" rel="noopener noreferrer">FluentWizard (Microsoft Fluent UI Blazor)</a> · <a href="https://www.w3.org/TR/wai-aria-1.2/#aria-current" target="_blank" rel="noopener noreferrer">aria-current (W3C WAI-ARIA 1.2)</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current" target="_blank" rel="noopener noreferrer">aria-current (MDN Web Docs)</a></p>

<figure class="mfig">
  <img src="/images/progressive-disclosure-form-ui/progressive-disclosure-funnel-zh-hant.svg" alt="單頁 20 欄位長表單與漸進揭露 4 步驟精靈表單（Wizard）的認知負荷與完成率對比圖" width="960" height="520" loading="lazy" />
  <figcaption>圖 1 — 單頁 20 欄位長表單 vs. 4 步驟精靈表單（Wizard）：階段式揭露能降低單頁認知負荷並提早攔截錯誤，代價則是增加步驟切換的互動成本。</figcaption>
</figure>

---

## 1. 白話名詞表：先看懂 UI、UX、ARIA 與表單術語

設計系統與無障礙規格書常出現大量英文縮寫，開始拆解元件前，先用白話釐清本文出現的每個技術名詞：

| 術語 / 縮寫 | 白話解釋 |
| :--- | :--- |
| **UI（User Interface，使用者介面）** | 螢幕上使用者看得到、點得到的按鈕、輸入框、進度條與版面配置。 |
| **UX（User Experience，使用者體驗）** | 使用者透過 **UI** 完成整個任務時，感受到的順暢度、清晰度與心理負擔高低。 |
| **NN/g（Nielsen Norman Group）** | 由 Jakob Nielsen 與 Don Norman 創立的權威 **UX** 研究機構，長期發表具實證基礎的介面設計指南。 |
| **HTML（HyperText Markup Language）** | 網頁的結構骨架，定義標題、導覽區塊（`<nav>`）、有序清單（`<ol>`）與表單元素（`<input>`）。 |
| **CSS（Cascading Style Sheets）** | 負責網頁視覺樣式與排版的語言；文中會用到 **Flexbox**（一維彈性列/欄排版）與 **Grid**（二維網格排版）。 |
| **DOM（Document Object Model，文件物件模型）** | 瀏覽器將 **HTML** 解析後建立在記憶體中的元素樹狀結構，JavaScript 與螢幕報讀軟體都透過它讀取頁面狀態。 |
| **RWD（Responsive Web Design，響應式網頁設計）** | 讓同一套網頁能在桌機、平板與窄螢幕手機上自動調整排版，不出現水平捲軸或文字擠壓。 |
| **WAI-ARIA / ARIA（無障礙網頁應用規格）** | 由 W3C 制定的 **HTML** 補充屬性標準（例如 `aria-current="step"`），用來告訴螢幕報讀軟體目前元件的語意與所在步驟。 |
| **線性（Linear）vs. 非線性（Non-linear）** | **線性流程**要求使用者必須先完成第 1 步才能解鎖第 2 步；**非線性流程**則允許自由點擊跳轉任意步驟。 |
| **即時行內驗證（Inline Validation）** | 使用者輸入完單一欄位（或離開焦點）時就立刻檢查格式，並在欄位旁顯示提示，不必等到最後按送出才一次爆錯。 |
| **SaaS（Software as a Service，軟體即服務）** | 透過瀏覽器即可使用的雲端軟體（如雲端主控台、協作工具），極常在註冊初始化階段使用引導精靈。 |
| **KYC（Know Your Customer，認識你的客戶）** | 銀行、金融科技或合規平台在開通帳號前，依法必須執行的身分與實名驗證流程。 |
| **`EditContext`** | Microsoft Blazor 框架內建的表單狀態追蹤物件，用來在 `FluentWizard` 各步驟間管理欄位值與驗證訊息。 |

---

## 2. 漸進揭露 vs. 階段式揭露，以及 Wizard 的雙面刃取捨

在 **NN/g** 對 *Progressive Disclosure*（漸進揭露）的定義中，核心原則是：**只呈現當下決策所需的資訊，將進階或罕用選項延後到次要面板**（例如常見的「進階設定」摺疊區）。

當這套邏輯套用到連續性的多畫面任務時，便成了 **階段式揭露（Staged Disclosure）**，在 **UI** 實務上最常見的型態就是 **精靈表單（Wizard / 多步驟表單）**——把原本 20 個欄位的長表單，切分成 3 到 6 個有先後順序的畫面（例如：*帳號設定 → 基本資料 → 付款方式 → 確認送出*）。

### 為什麼單頁 20 欄位表單容易讓使用者中途放棄？
1. **視覺壓迫與決策疲勞：** 一次看到 20 個空白輸入框會讓使用者覺得「這像在填公文」，還沒開始輸入就先產生抗拒。
2. **錯誤回溯成本高：** 若等到最後送出才驗證，使用者必須在長頁面中來回捲動尋找標紅的欄位，極易漏掉或感到煩躁。
3. **無關條件干擾：** 許多欄位其實只在特定條件下才需要（例如選「企業帳號」才要填統一編號），全塞在同一頁會讓一般使用者被迫閱讀無關問題。

### 精靈表單（Wizard）的真實代價與取捨
拆成多步驟**並不代表一定比較好**，每多切一步都會引入新的工程與體驗成本：

- **優勢：** 顯著降低單一畫面的認知負荷、更適合針對每組欄位做**行內驗證（Inline Validation）**、能自然承接條件分支，且進度條逐步完成會帶來前進的成就感。
- **劣勢：** 提高**互動成本（Interaction Cost）**（需要更多次點擊與頁面切換）、降低全覽性（使用者無法用 `Ctrl+F` 搜尋或預先知道最後需要準備什麼文件，除非你在第 1 步先告知）、以及**中斷風險**——若使用者填到第 3 步不小心關掉分頁，又沒有自動暫存或「儲存草稿」機制，所有心血都會歸零。

> **經驗法則：** 當使用者手邊已備齊所有資訊、且總欄位少於 8–10 個簡單欄位時，用 `<fieldset>` 分區的單頁表單通常更快；當任務具備明確的先後依賴、條件分支、外部資料查詢，或跨越多個心智脈絡且超過 10–12 個欄位時，才適合採用 Wizard。

---

## 3. 經典「圓球線圓球式進度條」結構全拆解

**圓球線圓球式進度條**（英文設計系統常稱為 **Stepper**、**Progress indicator** 或 **Wizard Progress Bar**）是階段式揭露最經典的視覺語言。任何成熟的實作都能拆解為三個核心零件：**步驟節點（Step Nodes）**、**連接線（Connector Lines）** 與 **簡潔標籤與輔助文字（Labels + Helper Text）**。

<figure class="mfig">
  <img src="/images/progressive-disclosure-form-ui/stepper-anatomy-zh-hant.svg" alt="圓球線圓球式進度條結構拆解圖：包含五種節點狀態、已啟用與未啟用連接線、以及標籤與輔助文字配置" width="960" height="440" loading="lazy" />
  <figcaption>圖 2 — 圓球線圓球進度條解剖圖：五種標準節點狀態、已啟用 vs. 未啟用連接線，以及標籤與輔助文字的層級配置。</figcaption>
</figure>

### 3.1 步驟節點（5 種標準狀態）
1. **已完成（Completed `✓`）：** 實心填滿或高對比外框搭配勾選圖示，代表該步驟已驗證通過。多數流程允許使用者點擊已完成的圓球回頭修改。
2. **目前所在（Current / Active `●` 或步驟數字）：** 採用高對比主色或雙層外圈強調，並在 **DOM** 中標記 `aria-current="step"`。
3. **尚未開始（Upcoming / Not Started `○`）：** 低對比空心圓圈或淡色數字，傳達「還有幾步」，但視覺上不與當前步驟搶焦點。
4. **錯誤（Error `!`）：** 當步驟驗證失敗或需回頭修正時顯示警告色與 `!` 圖示（**切忌只用顏色區分**，必須搭配圖示與文字讓色盲與報讀軟體使用者都能辨識）。
5. **停用 / 選填（Disabled / Optional）：** 虛線或低對比外觀，常搭配 `(選填)` 副標題，表示該步驟在**線性**流程中尚未解鎖，或可直接略過。

### 3.2 連接線（已啟用 vs. 未啟用）
- **已啟用 / 已完成連接線：** 使用實心粗線或深色線段串聯已完成的節點，強化「一路推進」的視覺動線。
- **未啟用 / 未來連接線：** 使用細髮絲線（`1px`–`2px`）或淺灰線條連接尚未到達的步驟。
- **標籤位置與 RWD 影響：** 將文字放在圓球**右側**（水平行內排列）能省下垂直高度，但只要標籤超過幾個字就極易擠壓連接線；將文字放在圓球**正下方**（即 Material UI 的 `alternativeLabel` 模式）能讓所有圓球與連接線保持在同一個水平軸線上，排版穩定度遠高於行內排列。

### 3.3 簡潔標籤與輔助文字
步驟標題應控制在 **1 到 3 個字詞**（如：*收件資訊*、*付款方式*、*確認訂單*）。輔助文字只放必要提示（如 `選填` 或 `卡號格式錯誤`），避免把整段說明塞進進度條裡導致高度錯位。

---

## 4. 五大主流設計系統深度比較

雖然外觀都是「圓球配連接線」，但各大設計系統對於方向、步驟上限、狀態定義與手機版 **RWD** 降級策略都有截然不同的規範。

<figure class="mfig">
  <img src="/images/progressive-disclosure-form-ui/design-systems-stepper-zh-hant.svg" alt="Material Design、IBM Carbon、Atlassian、Ant Design 與 Microsoft Fluent 五大設計系統的步驟條與精靈表單規格比較圖" width="960" height="640" loading="lazy" />
  <figcaption>圖 3 — Material Design / MUI、IBM Carbon、Atlassian、Ant Design 與 Microsoft Fluent / Windows 在步驟狀態、排版方向與限制條件上的規範差異。</figcaption>
</figure>

### 五大設計系統規格總覽表

| 設計系統 | 官方元件名稱 | 步驟狀態模型 | 排列方向與變體 | 步驟數與流程限制 | 手機 / RWD 降級策略 |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **Material Design 2 / MUI** | `Stepper`（`Step`, `StepLabel`, `StepConnector`） | Completed (`✓`), Active (`●`), Disabled/Upcoming, Error (`!`) | 水平（行內或 `alternativeLabel` 下置）與垂直 | 同時支援 `linear`（線性）與 `nonLinear`（非線性） | 提供專屬 Mobile Steppers：**文字**（`Step 1 of 4`）、**圓點（Dots）** 或 **進度條（Progress Bar）** |
| **IBM Carbon** | `Progress indicator` | **7 種狀態：** `complete`, `current`（半實心圓環）, `incomplete`, `disabled`, `error`, `warning`, `hover` | 長標籤**優先用垂直（Vertical）**；短流程用水平 | **嚴格線性**；至少 **$\ge 3$ 步**；**禁止**用於步驟數會動態增減的流程 | 轉為垂直堆疊；長標籤採截斷或換行處理 |
| **Atlassian** | `Progress tracker` | **4 種狀態：** `Visited`, `Current`, `Unvisited`, `Disabled` | 水平（`default` / `compact` 間距） | 明確規範**最多 6 步（Max 6 steps）**；允許回頭點擊 `Visited` 步驟 | 壓縮間距並強烈建議精簡標籤字數 |
| **Ant Design** | `Steps` | **4 種狀態：** `wait`, `process`, `finish`, `error` | **5 種外觀：** `default`, `dot`, `inline`, `navigation`, `panel` | 支援當前步驟 **`percent` 進度環** 與 **`maxCount`** 摺疊過多步驟 | 內建 `responsive` 屬性，寬度 **$< 576\text{px}$ 自動轉垂直** |
| **Microsoft Fluent / Win32** | Win32 `Wizard` & `FluentWizard` (Blazor) | Completed, Current, Upcoming, `EditContext` 驗證狀態 | 水平或左側欄垂直步驟清單 | **「一個 Wizard 只做一件事」**；分支 **$\le 2$ 個決策點**；Commit vs. Undo | Blazor `FluentWizard` 輸出語意化 `<ol>` 並搭配響應式頁首 |

### 4.1 Material Design（`Stepper` / MUI `Stepper`）
Material Design 2 與 **Material UI (MUI)** 將進度條拆解為可組合的四個子元件：`<Stepper>`、`<Step>`、`<StepLabel>` 與 `<StepConnector>`。
- **`alternativeLabel`：** 將步驟文字移到圓球正下方，確保所有圓球與連接線水平對齊，不受文字長短影響。
- **`linear` vs. `nonLinear`：** 預設為線性引導；加上 `nonLinear` 後，使用者可自由點擊任何節點跳轉（適合個人檔案多區塊編輯）。
- **手機版專屬替代方案：** Material 明確建議不要把 5 顆圓球硬塞進 `360px` 手機螢幕，而是改用 **Text（文字提示）**、**Dots（圓點）** 或 **Progress Bar（連續細條）**。

### 4.2 IBM Carbon（`Progress indicator`）
IBM Carbon 把 `Progress indicator` 定義得非常嚴謹，專注於企業級流程：
- **7 種狀態與半實心圓環：** 最具代表性的是 `current` 狀態採用**半填滿的圓環（half-filled circle）**，視覺上精準傳達「進行中但尚未完成」；其餘包含 `complete`、`incomplete`、`disabled`、`error`、`warning` 與 `hover`。
- **優先採用垂直排版：** 只要步驟標籤較長或具描述性，Carbon 建議優先使用垂直版。
- **三大鐵律：** 必須 **$\ge 3$ 步驟**、必須是**嚴格線性**流程（若可任意跳轉應改用 Tabs 分頁），且**禁止用於步驟數量會動態改變的流程**。

### 4.3 Atlassian Design System（`Progress tracker`）
Atlassian 的 `Progress tracker` 主打簡潔與克制：
- **4 種狀態：** `Visited`（已造訪）、`Current`（目前）、`Unvisited`（未造訪）與 `Disabled`（停用）。
- **最多 6 步上限：** 規範明確指出進度條**最多放 6 個步驟**。若流程多達 8–10 步，應重新合併群組，而不是把圓球越縮越小。
- **可回溯性：** `Visited` 節點預設可點擊，讓使用者在不遺失後續資料的前提下回頭檢查先前輸入。

### 4.4 Ant Design（`Steps`）
Ant Design 的 `Steps` 是開箱即用功能最豐富的設計系統：
- **5 種視覺型態：** 支援 `default`（經典圓球線圓球）、`dot`（點狀時間軸）、`inline`（緊湊行內）、`navigation`（導覽列底線風）與 `panel`（面板式分區）。
- **4 種狀態：** `wait`、`process`、`finish` 與 `error`。
- **實用進階功能：** 可在進行中的節點外圈加上 **`percent` 環狀進度**；步驟過多時可用 **`maxCount`** 自動摺疊中間步驟；開啟 **`responsive`** 會在螢幕寬度小於 **`576px`** 時自動切換為垂直排列。

### 4.5 Microsoft Fluent / Win32 UX Guide（`Wizard` 與 `FluentWizard`）
微軟經典的 **Win32 UX Guide**（Windows 傳統 32 位元桌面應用程式介面規範）*Wizards* 章節奠定了多數精靈表單的互動基石：
- **「一個 Wizard 只做一件事（One wizard, one task）」：** 不要把互不相關的設定全塞進同一個精靈裡。
- **分支不超過 2 個決策點（Branching $\le 2$）：** 過深的條件分支會讓使用者搞不清為什麼步驟突然變多或變少。
- **Commit vs. Undo 原則：** 按下 `Next` 切換頁面時**不應寫入不可逆的系統變更**；所有變更必須等到最後按下 `Finish` 才正式提交（Commit），而中途按 `Cancel` 則必須乾淨復原（Undo）。
- **`FluentWizard`（Fluent UI Blazor）：** 將這套規範帶到現代 Web，底層使用語意化的 `<ol>` 清單，並直接整合 Blazor 的 `EditContext`，確保每一步都通過表單驗證才放行。

---

## 5. 表單精靈的靈魂操作區：Progress Footer 設計規範

如果頂部的圓球進度條告訴使用者「我在哪裡」，表單底部的 **Progress Footer（進度操作列）** 就決定了「我能往哪裡去」。一個穩健的 Footer 應該包含四個關鍵元素：

1. **主要前進按鈕（`Next` / `Continue` / `Finish`）：** 固定置於右側（手機版可佔滿寬度）。**最後一步請改用具體動詞**（如 `確認下單`、`建立叢集`），避免使用模糊的 `送出（Submit）`。
2. **後退按鈕（`Back` / `Previous`）：** 放在前進按鈕左側，採次要或外框樣式。**絕對鐵律：點擊 `Back` 必須保留當前步驟已輸入的所有資料**，千萬不能重設表單狀態。
3. **方位提示（`Step X of Y`）：** 在 Footer 旁標註 `第 2 步，共 4 步`（`Step 2 of 4`）。當手機版空間不足、頂部進度條收合時，這行字就是使用者唯一的進度錨點。
4. **可中斷性（`Save Draft` 與 `Cancel`）：** 面對耗時較長的申請表（如 **KYC** 或報稅），應提供 **`儲存草稿（Save Draft）`** 將局部進度寫入後端或瀏覽器儲存空間；`Cancel` 則應在有未儲存變更時跳出確認對話框，避免誤觸流失資料。

---

## 6. 三大真實場景應用與無障礙 HTML/CSS/ARIA 實作

### 場景 1：電商結帳（E-Commerce Checkout）
- **流程：** `收件地址` → `配送方式` → `付款資訊` → `訂單確認`（4 步，**嚴格線性**前進）。
- **關鍵細節：** 允許點擊頂部 **`Visited`** 節點或在最後一步點擊 `修改`，讓買家改完地址後能保留已填好的信用卡資訊，不必重頭來過。

### 場景 2：SaaS / 雲端資源初始化（Onboarding）
- **流程：** `工作區名稱` → `方案與區域` → `邀請團隊（選填）` → `整合工具（選填）`。
- **關鍵細節：** 每個步驟都提供合理預設值，並在選填步驟的 `Next` 旁放上清楚的 **`暫時略過（Skip for now）`**。

### 場景 3：KYC / 報稅 / 金融申請
- **流程：** `身分類別` → `基本資料` → `證件上傳` → `聲明條款` → `簽署送出`。
- **關鍵細節：** 使用者常需暫離去翻找護照或統編，因此 **`Save Draft` 暫存機制** 與第 1 步觸發的 **條件分支** 是必備設計，絕不能因閒置逾時而清空整份表單。

### 無障礙語意化 HTML + CSS + ARIA 實作範本

以下是不依賴任何前端框架的 **圓球線圓球** 進度條範本，採用 `<nav>`、`<ol>`、`aria-current="step"` 與 CSS Flexbox，在 `576px` 以下自動轉為垂直排版：

```html
<nav class="stepper" aria-label="結帳進度">
  <ol class="stepper__list">
    <li class="stepper__item is-completed">
      <a href="#step-1" class="stepper__node">
        <span class="stepper__circle" aria-hidden="true">✓</span>
        <span class="stepper__text">
          <span class="stepper__label">收件資訊</span>
          <span class="stepper__meta">已完成</span>
        </span>
      </a>
    </li>
    <li class="stepper__item is-current" aria-current="step">
      <div class="stepper__node">
        <span class="stepper__circle" aria-hidden="true">2</span>
        <span class="stepper__text">
          <span class="stepper__label">付款方式</span>
          <span class="stepper__meta">目前步驟</span>
        </span>
      </div>
    </li>
    <li class="stepper__item is-upcoming">
      <div class="stepper__node" aria-disabled="true">
        <span class="stepper__circle" aria-hidden="true">3</span>
        <span class="stepper__text">
          <span class="stepper__label">訂單確認</span>
          <span class="stepper__meta">下一步</span>
        </span>
      </div>
    </li>
  </ol>
</nav>
```

```css
.stepper__list {
  display: flex;
  list-style: none;
  margin: 0;
  padding: 0;
  gap: 0.75rem;
}

.stepper__item {
  position: relative;
  flex: 1 1 0;
}

/* 連接兩顆圓球中心的線段 */
.stepper__item:not(:last-child)::after {
  content: "";
  position: absolute;
  top: 15px; /* 32px 圓球高度的一半 */
  left: calc(50% + 20px);
  right: calc(-50% + 20px);
  height: 2px;
  background: #d4d4d8;
}

.stepper__item.is-completed:not(:last-child)::after {
  background: #18181b;
}

.stepper__node {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  text-decoration: none;
  color: inherit;
}

.stepper__circle {
  width: 32px;
  height: 32px;
  border-radius: 9999px;
  display: grid;
  place-items: center;
  font-weight: 700;
  font-size: 0.875rem;
  border: 2px solid #a1a1aa;
  background: #ffffff;
  color: #52525b;
  z-index: 1;
}

.is-completed .stepper__circle {
  background: #18181b;
  border-color: #18181b;
  color: #ffffff;
}

.is-current .stepper__circle {
  border-color: #18181b;
  color: #18181b;
  box-shadow: 0 0 0 3px rgba(24, 24, 27, 0.14);
}

.stepper__label {
  display: block;
  margin-top: 0.5rem;
  font-size: 0.875rem;
  font-weight: 600;
}

.stepper__meta {
  display: block;
  font-size: 0.75rem;
  color: #71717a;
}

/* RWD：手機窄螢幕（< 576px）自動轉為垂直堆疊 */
@media (max-width: 575px) {
  .stepper__list { flex-direction: column; gap: 1rem; }
  .stepper__item:not(:last-child)::after { display: none; }
  .stepper__node { flex-direction: row; text-align: left; gap: 0.75rem; }
  .stepper__label { margin-top: 0; }
}
```

**為什麼這段 ARIA 結構能通過無障礙檢驗？**
- `<nav aria-label="結帳進度">` 搭配 `<ol>`，能讓螢幕報讀軟體精準播報「結帳進度，清單，共 3 項」。
- 在目前步驟的 `<li>` 加上 `aria-current="step"`，能讓視障使用者立刻知道自己正處於哪一個階段。
- 圓圈內的裝飾數字與 `✓` 符號加上 `aria-hidden="true"`，避免報讀軟體重複唸出無意義的符號。

---

## 7. 上線前必檢的六大核心設計原則

1. **步驟數控制在 3–6 步：** 少於 3 步不需要 Wizard；超過 6 步應合併群組或改用左側導覽欄。
2. **按「上一步」絕對保留資料：** 返回修改時絕不可清空使用者已經輸入的內容。
3. **每步即時驗證，不留到最後爆雷：** 結合**行內驗證**與換頁檢查，讓錯誤在當下脈絡立刻修正。
4. **不依賴單一顏色傳達狀態：** 錯誤與完成狀態必須同時具備圖示（`!`、`✓`）與文字說明。
5. **守住 `< 576px` 手機斷點：** 窄螢幕務必切換為垂直步驟條、`Step X of Y` 或圓點，避免水平標籤擠壓變形。
6. **結尾才 Commit，中途可安全暫存：** 避免在按下 `Finish` 前寫入不可逆變更，長表單務必提供 `Save Draft`。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://www.nngroup.com/articles/progressive-disclosure/" target="_blank" rel="noopener noreferrer">Progressive Disclosure (Nielsen Norman Group)</a> · <a href="https://www.nngroup.com/articles/wizards/" target="_blank" rel="noopener noreferrer">Wizards: Definition and Design Recommendations (Nielsen Norman Group)</a> · <a href="https://m2.material.io/components/steppers" target="_blank" rel="noopener noreferrer">Steppers (Material Design 2)</a> · <a href="https://mui.com/material-ui/react-stepper/" target="_blank" rel="noopener noreferrer">React Stepper component (Material UI / MUI)</a> · <a href="https://www.carbondesignsystem.com/building-blocks/core/components/progress-indicator/guidelines" target="_blank" rel="noopener noreferrer">Progress indicator (IBM Carbon Design System)</a> · <a href="https://atlassian.design/components/progress-tracker/usage" target="_blank" rel="noopener noreferrer">Progress tracker (Atlassian Design System)</a> · <a href="https://ant.design/components/steps/" target="_blank" rel="noopener noreferrer">Steps (Ant Design)</a> · <a href="https://learn.microsoft.com/en-us/windows/win32/uxguide/win-wizards" target="_blank" rel="noopener noreferrer">Wizards (Microsoft Learn Win32 UX Guide)</a> · <a href="https://www.fluentui-blazor.net/Wizard" target="_blank" rel="noopener noreferrer">FluentWizard (Microsoft Fluent UI Blazor)</a> · <a href="https://www.w3.org/TR/wai-aria-1.2/#aria-current" target="_blank" rel="noopener noreferrer">aria-current (W3C WAI-ARIA 1.2)</a> · <a href="https://developer.mozilla.org/en-US/docs/Web/Accessibility/ARIA/Reference/Attributes/aria-current" target="_blank" rel="noopener noreferrer">aria-current (MDN Web Docs)</a></p>
