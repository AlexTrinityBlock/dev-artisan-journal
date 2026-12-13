---
title: "ok-use：專為 Coding Agent 打造的 Windows 電腦操作 MCP，不燒截圖 Token 也不搶滑鼠焦點"
description: "深入解析 ok-use（v1.1.0，Apache-2.0）如何以 Windows UI Automation、背景 Win32/MSAA 控制、一次性 UAC 提權伺服器、Playwright CDP 持久連線與 Python 腳本 Skill，取代高耗能的截圖式 Computer Use——在 Codex 與 Claude Code 基準測試中平均降本 3.9 倍、提速 1.7 倍。"
pubDate: 2026-12-13T05:54:53+01:00
category: "AI Engineering"
tags: ["AI Agents", "Windows", "Computer Use", "MCP", "UI Automation", "Playwright", "Codex", "Claude Code"]
keywords: ["ok-use", "Windows 電腦操作", "Windows computer use", "Coding Agent", "MCP 伺服器", "Windows UI Automation", "UIA", "MSAA", "無障礙樹", "UIPI 權限隔離", "UAC 提權伺服器", "背景視窗控制", "Playwright CDP 持久連線", "ok_use.client", "Agent Skill", "Codex CLI", "Claude Code", "Antigravity"]
featured: false
author: "Alex.Hsiao"
readTime: "12 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "ok-use Windows 電腦操作文章封面圖，展示無障礙樹自動化、背景控制、一次性 UAC 提權架構與 3.9 倍成本降幅"
---

內建的 Windows Computer Use 往往像是在「蒙眼截圖迴圈」裡操作桌面：Coding Agent 每看一次對話框就得擷取整張視窗或螢幕畫面，單張圖就燒掉 **1,500–2,500 個 Vision Token**；點擊按鈕時還會強行把目標視窗拉到前景、搶走你的滑鼠游標與鍵盤焦點；一旦遇到系統管理員（UAC）視窗，更會立刻被 Windows 的 **UIPI（User Interface Privilege Isolation，使用者介面權限隔離）** 擋在門外。**`ok-oldking/ok-use`**（v1.1.0，Apache-2.0）徹底翻轉了這套流程：優先讀取 Windows 無障礙樹、透過 Win32 訊息與 MSAA 在背景操作被遮擋的視窗、以一次性 UAC 授權的本機 HTTP 提權伺服器突破 UIPI 限制，並透過 Agent Skill 引導模型用 Python 腳本串接多步驟操作。

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://github.com/ok-oldking/ok-use" target="_blank" rel="noopener noreferrer">ok-oldking/ok-use: Windows computer use for coding agents</a> · <a href="https://github.com/ok-oldking/ok-use/blob/main/ok_use/skill.py" target="_blank" rel="noopener noreferrer">ok_use/skill.py — ok-use Agent Skill</a> · <a href="https://github.com/ok-oldking/ok-use/blob/main/bench/RESULTS.md" target="_blank" rel="noopener noreferrer">bench/RESULTS.md — Agent use comparison: ok-use vs computer use</a> · <a href="https://pypi.org/project/ok-use/" target="_blank" rel="noopener noreferrer">ok-use on PyPI</a></p>

<figure class="mfig"><img src="/images/ok-use-windows-computer-use/fig01-compare-all.avif" alt="Codex 與 Claude Code 綜合基準測試圖表，顯示 ok-use 相較內建 Computer Use 便宜 3.9 倍且快 1.7 倍" width="1200" height="630" loading="eager" /><figcaption>FIG 01 // Codex（gpt-6.2-sol）與 Claude Code（Haiku 5.5）綜合基準結果：ok-use 平均成本降低 3.9 倍（$0.033 對比 $0.131）、速度提升 1.7 倍（54 秒對比 92 秒），通過率達 39/40（對照組 36/36）。</figcaption></figure>

---

## 1. 為什麼內建 Computer Use 在 Windows 上處處受限？

無論是一般開發者想自動化日常流程，還是資深工程師在設計 Agent 工具鏈，純截圖驅動的 Computer Use 在 Windows 上都會遇到三個結構性瓶頸：

- **截圖 Token 燃燒過快：** 每次呼叫 `screenshot` 都會將約 **1,500–2,500 個視覺 Token** 塞進 Context，且這些圖像 Token 會在後續輪次重複計費。只要遇到多欄位表單、下拉選單或反覆確認狀態的任務，單次執行就可能膨脹到數十萬 Token。
- **搶佔前景焦點與滑鼠游標：** 傳統 Computer Use 必須把視窗拉到最上層、移動實體滑鼠並將按鍵送到目前系統焦點。Agent 在操作桌面時，開發者幾乎無法同時在 IDE 或終端機繼續工作。
- **Windows UIPI 封鎖管理員視窗：** 基於 **User Interface Privilege Isolation（UIPI）** 安全機制，從一般權限終端機啟動的 Coding Agent 無法對以系統管理員身分執行的程式（例如裝置管理員、服務、工作管理員或提權安裝程式）發送輸入或視窗訊息。

---

## 2. `ok-use` 的核心解法

### 什麼是 Windows 無障礙樹？（文字優先於截圖）

在談底層 API 之前，先用白話理解什麼是**無障礙樹（Accessibility Tree）**。這套機制最初是為了讓 **Windows Narrator（朗讀程式）** 或 **NVDA** 等螢幕報讀軟體，能把畫面上的介面朗讀給視障使用者聽而設計的。因此，每個原生 Windows 應用程式都會對外暴露一棵即時的結構化控制項樹（`button`、`edit`、`combobox`、`checkbox`、`tabitem` 等），每個節點都帶有角色、名稱、螢幕座標與目前數值。

`ok-use` 不靠拍照讓視覺模型猜按鈕座標，而是把這棵無障礙樹轉成給 AI Agent 使用的精簡文字 API：

- `find_elements` 會回傳結構化元件代號（例如 `e12 button "Save" @[x, y, w, h]`），過濾查詢僅消耗**數十個 Token**（整視窗也僅數百個），遠低於單張截圖的 1,500–2,500 個視覺 Token。
- `element_action` 直接依元件 ID 執行 `invoke`、`toggle`、`select`、`expand`、`collapse` 或 `set_value`，**完全不需要像素座標**。
- `element_text` 可直接讀取欄位內容、狀態標籤或網頁文字，讓 Agent 不用截圖就能驗證操作結果。
- `batch` 允許在單次 MCP 呼叫中依序執行多個固定動作，大幅減少 LLM 來回往返（Round-trip）次數。

### UIA、MSAA 與 Win32 視窗訊息：為何 `ok-use` 要三者併用？

Windows 其實並存著兩套無障礙介面與傳統 Win32 訊息機制，而 `ok-use`（`ok_use/uia.py`）刻意將**讀取**與**操作**拆開處理，藉此守住「背景執行不搶焦點」（`allow_focus_change=False`）的原則：

- **Windows UI Automation（UIA）：** 微軟自 2006 年起推出的現代化無障礙框架（`UIAutomationCore.dll`、`IUIAutomation`），以結構化的 **Control Patterns**（`Invoke`、`Value`、`Toggle`、`ExpandCollapse`、`SelectionItem`、`Text`）為核心。UIA 非常擅長跨 Win32、WinForms、WPF、WinUI、Qt 6 與 Chromium **穩定讀取**整棵控制項樹。
- **MSAA（Microsoft Active Accessibility）：** 微軟於 1997 年推出的經典 COM 無障礙介面（`IAccessible`，在 UIA 中透過 `LegacyIAccessiblePattern` 橋接）。即使是現代框架、Electron 與 Chromium 頁面，依然保留了 `DoDefaultAction()`、`accSelect` 等 `IAccessible` 動作介面。
- **為何「用 UIA 讀取，卻用 Win32 訊息與 MSAA 操作」：** UIA 原生的動作方法經常會強制 Windows **啟用並將目標視窗拉到前景**，搶走使用者的焦點。為了避免干擾桌面，`ok-use` 在獨立的 **COM MTA 執行緒** 上透過 UIA 讀取樹狀結構（搭配屬性快取降低跨程序 COM 往返成本，並在遇到 Modal 對話框卡住 Provider 時以逾時執行緒重建恢復），接著改由 **Win32 視窗訊息**（針對傳統 Win32 控制項）或 **MSAA**（針對現代框架、Electron 與 Chromium 頁面）在背景派送動作。只有當兩條背景路徑都走不通（`NoBackgroundPath`，例如部分 UWP/WinUI 小算盤清單項目）時，才會在明確允許 `allow_focus_change=True` 的前提下退回 UIA 原生 Pattern；否則 `element_action` 會直接拋出 `ToolError`，確保你的滑鼠游標、鍵盤與前景視窗依然歸你所有。

| 自動化機制 | Token 消耗 | 背景安全性（`allow_focus_change=False`） | 支援框架與在 `ok-use` 中的角色 |
| --- | --- | --- | --- |
| **截圖迴圈（Screenshot Loop）** | 極高（每輪 **1,500–2,500** 視覺 Token） | 低（通常需搶前景焦點與實體游標） | 任何像素畫面（遊戲、自繪畫布、`no_tree` 備援） |
| **UIA（讀取＋原生 Pattern）** | 低（**數十至數百**文字 Token） | 混合（**讀取**可在背景進行；**原生 Pattern** 常搶焦點） | Win32、WinForms、WPF、WinUI、Qt 6、Chromium（**負責讀取樹狀結構**；僅作操作最後備援） |
| **MSAA（`LegacyIAccessible`）** | 極低（沿用 UIA 查得的元件 ID） | 高（可於背景執行 `DoDefaultAction`／改值） | 現代框架、Electron、Chromium（**主要的背景操作路徑**） |
| **Win32 視窗訊息** | 極低（直接對 `HWND`／控制項 ID 發送） | 高（PostMessage 不會搶奪前景焦點） | 傳統 Win32 控制項（`Button`、`Edit`、`ComboBox` 等 — **Win32 主要操作路徑**） |

### 一次性 UAC 與提權伺服器架構

為了避免每次啟動 Agent 都跳出 UAC 確認視窗，`ok-use` 將 MCP 架構拆分為輕量級 stdio 橋接器與常駐共用提權伺服器：

1. 安裝時執行 `ok-use setup`，僅需核准**一次 UAC 提示**，便會註冊 Windows 排程工作 `OK Use MCP`。
2. 當 Claude Code、Codex 或 Antigravity 啟動 MCP 工作階段時，會先拉起輕量的 stdio 橋接程式（`ok_use/bridge.py`）。
3. 若背景的提權伺服器尚未執行，橋接器會透過 `OK Use MCP` 排程工作以系統管理員權限啟動它，無需再次跳出 UAC。
4. 橋接器透過本機迴路 HTTP（`127.0.0.1:8791`）轉發 MCP 呼叫，並以存放在 `%APPDATA%\ok-use\settings.json` 的 Bearer Token 進行驗證（執行中的連線資訊寫入 `%APPDATA%\ok-use\server.json`）。
5. 單一提權伺服器可由所有 Agent 工作階段共用，並在閒置 **30 分鐘** 後自動退出釋放資源。

<figure class="mfig"><img src="/images/ok-use-windows-computer-use/fig03-architecture-zh-hant.svg" alt="ok-use 架構圖，顯示 Coding Agent 透過 stdio 橋接器連線至 127.0.0.1:8791 上的一次性 UAC 提權 HTTP 伺服器" width="960" height="480" loading="lazy" /><figcaption>FIG 02 // 橋接器與提權伺服器分離架構：Agent 啟動輕量 stdio 橋接器，透過一次性 UAC 排程工作喚起並驗證 127.0.0.1:8791 上的共用提權 HTTP 伺服器。</figcaption></figure>

---

## 3. 透過 `inspect_window` 動態選擇最佳方法

並非所有 Windows 軟體都有完整的無障礙樹。`ok-use` 會要求 Agent 在接觸新應用程式時先呼叫一次 `inspect_window`，依回傳的視窗類型（`kind`）與建議計畫（`plan`）切換操作模式：

| 視窗類型（`kind`） | 常見應用程式 | 建議自動化路徑 |
| --- | --- | --- |
| `accessible_app` | Win32、WinForms、WPF、WinUI、檔案總管、Office、Qt 6 | 以 `find_elements` / `element_text` 讀取、`element_action` 操作；僅在確認視覺外觀時截圖 |
| `chromium_app` | Electron 與各類 Chromium 桌面應用 | 優先使用無障礙工具；必要時搭配 `mode="foreground"` 進行座標點擊與輸入 |
| `sparse_tree` | 僅暴露少數 UIA 節點的應用程式 | 先嘗試一次 `find_elements`，不足再改用 `screenshot` 搭配座標輸入 |
| `game` / `no_tree` | 遊戲、GPU 繪製畫面、自繪 UI、未開無障礙的 Qt 5 | `screenshot` → `click` / `key` / `type_text` / `drag` → `screenshot`；若背景訊息無效改用 `mode="foreground"` |
| `user_browser` | 使用者日常開啟的 Edge、Chrome、Firefox（含既有分頁與登入狀態） | 使用 `element_text`、`find_elements`、`element_action` 或截圖＋前景點擊；**嚴禁**將 Playwright 掛載上去 |
| `session_browser` | `ok-use` 專屬管理的 Playwright 瀏覽器 | 透過 `playwright_env` / `ok_use.browser.session()` 執行 Playwright 腳本 |
| `elevated` | 伺服器未提權時遇到的系統管理員視窗 | 執行 `ok-use setup` 啟用提權伺服器 |

<figure class="mfig"><img src="/images/ok-use-windows-computer-use/fig04-method-routing-zh-hant.svg" alt="inspect_window 方法路由決策圖，將各類 Windows 應用程式分流至 UIA/MSAA、Playwright CDP 或截圖備援" width="960" height="440" loading="lazy" /><figcaption>FIG 03 // inspect_window 方法路由：依應用程式底層技術選擇 Token 消耗最低且不干擾前景的自動化路徑。</figcaption></figure>

---

## 4. Playwright CDP 持久連線與 Agent Skill 腳本化

針對網頁自動化，`ok-use` 內建 **Playwright** 與持久連線工具 `ok_use.browser.session()`。不同於一般腳本跑完就關閉瀏覽器、清除登入狀態，它能透過 CDP 在多次 Python 腳本執行之間保留分頁與 Cookie，同時與使用者自己的日常瀏覽器完全隔離。

更重要的是，`ok-use setup` 會將 **ok-use Agent Skill**（`ok_use/skill.py`）安裝至 Claude Code（`~/.claude/skills/ok-use/SKILL.md`）、Codex（`~/.codex/skills/ok-use/SKILL.md`）與 Antigravity（`~/.gemini/config/skills/ok-use/`）。Agent 不必每點一個按鈕就消耗一次模型推論，而是直接撰寫呼叫 `ok_use.client.connect()` 的短 Python 腳本：

```python
from ok_use.client import connect

ok = connect()  # 連線至已提權的 ok-use 伺服器（未安裝服務時自動退回同程序執行）
win = ok.list_windows(query="Order Form")["windows"][0]["hwnd"]
combo = ok.find_elements(window=win, name="Country", role="combobox")["elements"][0]
combo_id = combo.split()[0]
ok.element_action(element=combo_id, action="select", value="Norway")
```

**「無障礙樹 ＋ `batch` ＋ `ok_use.client` 腳本化」** 的組合，正是大幅壓低延遲與 Token 成本的關鍵。

---

## 5. 實測基準結果（`bench/RESULTS.md`）

在 `bench/RESULTS.md` 中，開發者以四項 Windows 桌面任務（**T1 記事本**、**T2 小算盤**、**T3 訂單表單**、**T6 點擊目標**）測試了 **Codex CLI**（`gpt-6.2-sol`，medium）與 **Claude Code**（`Haiku 5.5`，medium），對比 `ok-use`（MCP + Skill）與各 Agent 內建 Computer Use 的表現。

<figure class="mfig"><img src="/images/ok-use-windows-computer-use/fig02-compare-codex.avif" alt="Codex CLI 基準測試圖表，比較 ok-use 與內建 Computer Use 的 API 成本與執行時間" width="1200" height="630" loading="lazy" /><figcaption>FIG 04 // Codex CLI（gpt-6.2-sol，每組各 20 次測試）：ok-use 將 API 成本壓低 3.7 倍（$0.0555 對比 $0.2032）、執行時間縮短 2.2 倍（53 秒對比 114 秒），Token 消耗減少 5.9 倍。</figcaption></figure>

| 測試組別 | 通過率 | 平均單次 API 成本 | 平均耗時 | 平均 Token 用量 | 關鍵觀察 |
| --- | --- | --- | --- | --- | --- |
| **雙 Agent 綜合平均**（`ok-use` 對比內建） | **39/40** vs 36/36 | **\$0.033** vs \$0.131 | **54 s** vs 92 s | — | 整體 **便宜 3.9 倍**、**快 1.7 倍** |
| **Codex CLI**（`gpt-6.2-sol`，`ok-use` 對比內建） | **20/20** vs 20/20 | **\$0.0555** vs \$0.2032 | **53 s** vs 114 s | **157k** vs 928k | **便宜 3.7 倍**、**快 2.2 倍**、**Token 少 5.9 倍** |
| **Claude Code CLI**（`Haiku 5.5`，`ok-use` 對比 Desktop 基準） | **19/20** vs 16/16 | **\$0.0115** vs \$0.0580 | **55.3 s** vs 70.8 s | **690k** vs 1,523k | **成本低 80%**、**快 22%**、**Token 少 55%** |
| **Antigravity**（`Gemini 4 Hydrogen`，參考組 G） | **20/20**（無對照組） | — | 87 s（T3 訂單表單） | 約 307k（T3） | 全程透過 `ok_use.client` Python 腳本完成 |

基準數據也清楚呈現了 **Agent Skill** 的價值：在 Codex 僅使用 `ok-use` MCP 工具而**不載入 Skill** 的次要測試組（`A1`，每個動作一次工具呼叫，基於 `0.1.2` 版）中，平均單次成本為 \$0.1260、用量 `490k` Token（僅比內建便宜 `1.6x`）；加上 `ok_use.client` Skill 後（`A2`，commit `c740c17`），成本進一步降至 \$0.0555、`157k` Token，平均每次任務僅需 `6.3` 次模型呼叫。

---

## 6. 安裝、CLI 指令與安全性權衡

透過 `uv` 在 PowerShell 中僅需兩行指令即可完成安裝與設定：

```powershell
uv tool install --force ok-use
ok-use setup --auto-update fixes --auto-approve yes
```

常見的 CLI 參數與生命週期管理指令如下：

- **`--no-admin`**：略過註冊 `OK Use MCP` 排程工作（不跳出 UAC 提示）；`ok-use` 將以 Agent 自身權限執行，無法控制提權後的管理員視窗。
- **`--auto-approve yes|no`**：決定是否允許 Claude Code（`~/.claude/settings.json`）與 Codex（`~/.codex/config.toml`）免詢問直接呼叫 `ok-use` 工具（包含在提權模式下以管理員身分執行的 `run_command`）。無互動模式 `codex exec` 必須設為 `yes` 才能正常運作。
- **`--keep-builtin`**：保留 Agent 原本內建的 Computer Use 工具（預設 `setup` 會將其停用，確保 Agent 優先改用 `ok-use`）。
- **`ok-use stop`**：停止背景提權伺服器與所有橋接程序／腳本；由於 Windows 會鎖定執行中的 Python 檔案，升級前（`uv tool install --force ok-use`）務必先執行此指令。
- **`ok-use uninstall`**：移除 `OK Use MCP` 排程工作、清除 Skill 與 MCP 設定，並恢復先前被 `setup` 停用的內建 Computer Use 工具。

### 安全性權衡

若在提權模式下搭配 `--auto-approve yes`，等於授權 Coding Agent **免確認執行系統管理員級操作**（包含 `run_command` 與管理員視窗控制）。這非常適合獨立的開發測試虛擬機或受監控的自動化環境；若是在存放敏感資料的日常主力工作機上，建議改用 `--auto-approve no` 或 `--no-admin` 以維持最小權限原則。

<p class="mfig-source-note"><strong>References &amp; Primary Links:</strong> <a href="https://github.com/ok-oldking/ok-use" target="_blank" rel="noopener noreferrer">ok-oldking/ok-use: Windows computer use for coding agents</a> · <a href="https://github.com/ok-oldking/ok-use/blob/main/ok_use/skill.py" target="_blank" rel="noopener noreferrer">ok_use/skill.py — ok-use Agent Skill</a> · <a href="https://github.com/ok-oldking/ok-use/blob/main/bench/RESULTS.md" target="_blank" rel="noopener noreferrer">bench/RESULTS.md — Agent use comparison: ok-use vs computer use</a> · <a href="https://pypi.org/project/ok-use/" target="_blank" rel="noopener noreferrer">ok-use on PyPI</a></p>
