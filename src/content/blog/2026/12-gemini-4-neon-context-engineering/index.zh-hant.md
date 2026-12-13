---
title: "減少鷹架、放大訊號：從 Gemini 4 Neon 看 Context Engineering 的五大轉變"
description: "深度解析 Philipp Schmid 針對 Gemini 4 Neon 調整 Context Engineering 的五大實戰原則：移除死板禁令、以嚴格 Schema 取代 Few-shot、按需載入 Skill、視覺化自我驗證，以及用 Phase Handoff 取代中途壓縮。"
pubDate: 2026-12-12T02:02:20+01:00
category: "AI Engineering"
tags: ["gemini-4-neon", "context-engineering", "ai-agents", "skills", "prompt-cache", "tooling"]
keywords: ["Gemini 4 Neon", "Context Engineering", "上下文工程", "Agentic AI", "Agent Skills", "Prompt Caching", "Tool Calling Schema", "AI 工程師", "LLMOps", "AI 代理架構"]
featured: false
author: "Alex Trinity"
readTime: "7 分鐘閱讀"
cardImage: "./cover.webp"
cardImageAlt: "代表 Gemini 4 Neon Context Engineering 訊號純化的低多邊形單色幾何稜鏡封面圖"
---

隨著基礎模型的推理與指令遵循能力大幅躍進，過去為了「補救舊模型缺陷」而層層堆疊的提示詞鷹架，反而正在成為新一代 Coding Agent 的效能瓶頸。Philipp Schmid 在其文章中分享了從舊有工作流切換至 **Gemini 4 Neon** 後，如何大刀闊斧地刪減提示詞規則、重構工具介面並調整工作階段管理策略——核心目標只有一個：**減少雜訊，把乾淨的上下文空間留給真正的開發工作**。

<p class="mfig-source-note"><span class="mfig-source-label">原文出處</span> <a href="https://www.philschmid.de/gemini-4-neon-context-engineering" target="_blank" rel="noopener noreferrer">How my context engineering changed for Gemini 4 Neon</a> — Philipp Schmid（2026 年 11 月 25 日）。</p>

## 為什麼舊版 Context Engineering 會拖累新模型？

在典型的 Agent 迴圈中，系統指令、專案導引檔（`GEMINI.md`、`AGENTS.md`）、工具定義、Skill 與歷史對話會在每一次請求中被重複送入模型。當我們為了修補舊模型的小毛病而累積了數十條「絕對禁止」與「務必遵守」的規則後，這些持久性上下文（Persistent Context）就會開始互相打架。

舉例來說，全域規則寫著「嚴禁在程式碼中加入任何註解」，但使用者在當下任務卻要求「為這個公開函式補上文件註解」。新一代模型會花費大量思考 token 去調解這些互相矛盾的指令，甚至在邊界案例上陷入猶豫。

<figure class="mfig-frame"><img src="/images/gemini-4-neon-context-engineering/fig01-legacy-vs-lean-stack.avif" alt="傳統提示詞堆疊與精簡版 Gemini 4 Neon Context 堆疊對比" width="1280" height="636" loading="eager" /><figcaption>FIG 01 // 傳統提示詞堆疊 vs. 精簡版 Gemini 4 Neon 堆疊：清除互相衝突的禁令、重複的工具規則與預載 Skill，為真正的開發工作騰出乾淨空間。來源：Philipp Schmid。</figcaption></figure>

為了讓 Gemini 4 Neon 發揮最佳表現，Philipp Schmid 總結了五個關鍵的 Context Engineering 轉變。

## 轉變一：移除死板禁令，讓 `GEMINI.md` 與 `AGENTS.md` 瘦身至單一畫面

面對推理能力更強的模型，第一件該做的事就是「減法」。過去寫在 `GEMINI.md` 或 `AGENTS.md` 裡的大量風格規範與目錄結構說明，多半是已經過時的權宜之計：

- **刪除程式碼風格禁令**：不再硬性規定「禁止註解」或繁瑣的排版微調，改以簡短的判斷提示，讓 Gemini 4 Neon 直接觀察周圍程式碼的命名習慣、風格與註解密度並保持一致。
- **停止複製貼上目錄樹**：模型自己讀取檔案系統就能掌握專案結構，在導引檔裡維護一份容易過期的目錄樹只會浪費 token。
- **保留真正跨工作階段的通用習慣**：把全域設定精簡到**單一畫面就能看完的長度**，僅保留不可妥協的安全護欄（例如：執行 `git push`、部署或開啟 PR 前必須取得人工核准）、來源查證規範、長任務的進度回報習慣，以及基本的回覆格式偏好。至於專案層級的 `AGENTS.md`，只留下模型無法從程式碼本身推論出的特殊約定（例如自訂的測試執行命令）。

## 轉變二：以嚴格的型別化 JSON Schema 取代重複工具規則與 Few-shot 範例

在舊模型的時代，開發者習慣把工具使用規則寫兩遍——一次寫在工具定義裡，一次又寫在 System Prompt 甚至對話尾端提醒，並且塞滿大量 Few-shot 範例來「示範」怎麼呼叫工具。

這套做法在 Gemini 4 Neon 上反而會帶來負面效果：**Few-shot 範例會把模型錨定（Anchor）在特定寫法上**，遇到邊界案例時失去彈性；而散落在多處的重複規則一旦不同步，就會製造新的指令衝突。

解法是將工具規格收斂為**單一來源（Single-source）的嚴格型別化 JSON Schema**，把約束直接表達在參數型別、`enum` 與精準的欄位描述中。以任務規劃工具 `update_plan` 為例，與其在提示詞裡寫三段散文解釋怎麼追蹤步驟，不如直接交給乾淨的 Schema：

```json
{
  "name": "update_plan",
  "description": "更新目前任務的執行計畫與步驟狀態。",
  "parameters": {
    "type": "object",
    "properties": {
      "steps": {
        "type": "array",
        "description": "依執行順序列出的完整步驟清單。",
        "items": {
          "type": "object",
          "properties": {
            "step": {
              "type": "string",
              "description": "簡潔明確的步驟描述。"
            },
            "status": {
              "type": "string",
              "enum": ["pending", "in_progress", "completed"],
              "description": "步驟目前狀態，同一時間僅能有一個步驟為 in_progress。"
            }
          },
          "required": ["step", "status"],
          "additionalProperties": false
        }
      }
    },
    "required": ["steps"],
    "additionalProperties": false
  }
}
```

當介面定義本身足夠嚴謹且無歧義時，模型就能自然產出正確的工具呼叫，不再需要冗長的提示詞說教與範例綁架。

## 轉變三：按需載入 Skill 與延遲工具路由

把所有專業工作流（例如 API 審查、UI 設計規範、除錯手冊或部署流程）全部預載進第一輪上下文，是造成 Context 膨脹的主因之一——在任何單一任務中，絕大多數預載的規範根本派不上用場。

<figure class="mfig-frame"><img src="/images/gemini-4-neon-context-engineering/fig02-on-demand-skill-loading.avif" alt="Gemini 4 Neon 按需載入 Skill 與延遲載入工具的路由流程" width="1280" height="499" loading="lazy" /><figcaption>FIG 02 // 按需載入 Skill 與延遲工具路由：第一輪僅暴露單行索引，Gemini 4 Neon 僅在任務意圖匹配時才拉取對應的 SKILL.md 與型別化工具 Schema。來源：Philipp Schmid。</figcaption></figure>

更健康的架構是**漸進式揭露（Progressive Disclosure）與按需載入**：

1. **第一輪僅暴露單行索引**：在初始上下文中，只為每個 Skill 提供名稱與一行意圖描述（例如 `ui-craft`、`api-review`、`deploy-service`）。
2. **動態匹配與拉取**：Gemini 4 Neon 根據當前任務意圖判斷需要哪項能力後，才在執行期主動讀取對應的 `SKILL.md` 完整內容。
3. **延遲載入工具 Schema**：僅在特定工作流被觸發時，才載入該領域專用的工具定義（例如僅在需要視覺檢查時載入 `render_preview()`），讓常駐上下文始終維持極簡狀態。

## 轉變四：以視覺參考與自我驗證取代純文字規格

當任務涉及 UI 版面、系統架構圖或動態互動效果時，純文字描述往往存在極高的歧義——寫了五百字的 CSS 間距與排版規則，模型依然可能誤解設計意圖。

針對這類多模態任務，Philipp Schmid 將策略調整為「**直接看圖說話，並讓模型自己驗收**」：

- **附上視覺參考**：直接將參考截圖或短秒數的螢幕錄影放進上下文，明確傳達版面比例、留白與視覺層級，效果遠勝過長篇大論的文字形容。
- **要求視覺化自我驗證**：不再輕信「建置成功、無錯誤日誌」就代表完成，而是在提示詞或 Skill 中要求 Agent 在宣告完成前，必須實際渲染頁面或圖表、開啟產出的圖片檔案進行檢查，主動抓出文字裁切、元件重疊、對齊偏移或標籤意外折行等純文字日誌看不出來的瑕疵。

## 轉變五：以 Phase Handoff 與 Session Fork 取代任務中途壓縮

擁有 **1M token** 的上下文視窗後，許多人會過度依賴長對話與「任務中途自動壓縮（Mid-task Compaction）」。但實務上，在任務執行到一半時強行將歷史對話摘要壓縮，往往會帶來兩個嚴重後果：

1. **遺失關鍵行級細節**：壓縮摘要很難完整保留檔案行號、邊界條件與剛試過的失敗路徑，導致模型在下一輪重新讀取同一批檔案、重複執行相同的搜尋，白白增加延遲與 token 消耗。
2. **破壞 Prompt Cache**：中途改寫歷史上下文會讓前綴快取（Prefix Cache）失效，失去原本高命中率帶來的速度與成本優勢。

<figure class="mfig-frame"><img src="/images/gemini-4-neon-context-engineering/fig03-context-retention-handoffs.avif" alt="任務中途壓縮與刻意階段交接或工作階段分支的流程對比" width="1280" height="572" loading="lazy" /><figcaption>FIG 03 // 任務中途壓縮 vs. 階段交接（Phase Handoff）與工作階段分支（Session Fork）：保留 Prompt Cache 與行級細節，避免有損的中途摘要迫使模型重讀檔案。來源：Philipp Schmid。</figcaption></figure>

與其依賴被動的自動壓縮，不如在架構上刻意切分工作階段：

- **Phase Handoff（階段交接）**：當一個明確的階段（例如「架構調查」或「核心重構」）告一段落時，讓 Agent 將目標、已驗證的關鍵決策與相關檔案路徑寫入 `handoff.md`，接著開啟一個乾淨的新工作階段繼續下一階段。
- **Session Fork（工作階段分支）**：當需要從目前的探索狀態平行處理第二個子任務時，直接從當前已快取的狀態分支出新的工作階段，避免互相干擾。
- **延後保底壓縮閾值**：如果確實需要保留自動壓縮作為最後防線，建議將觸發門檻設在 **~500k tokens** 左右（而非過早壓縮），並確保摘要內容明確釘選（Pin）已拍板的設計決策與使用中的檔案路徑。

## 實戰落地：Gemini 4 Neon 五層 Context Engineering 檢查清單

想立即檢視自己的 Agent 設定是否還殘留「舊時代的鷹架」，可以依照以下五個層級逐一盤點：

1. **全域系統層（`GEMINI.md`）**：是否能在一頁畫面內讀完？是否已移除針對舊模型的程式碼風格禁令，僅保留不可逾越的安全護欄與跨任務溝通慣例？
2. **專案導引層（`AGENTS.md`）**：是否已刪除模型自己就能讀懂的目錄樹複製品，只保留專案專屬的建置、測試指令與非顯性約定？
3. **工具介面層（Tool Schemas）**：工具規則是否只在 JSON Schema 寫過一次？是否已清除 System Prompt 中的重複說明與容易僵化模型行為的 Few-shot 範例？
4. **能力模組層（`SKILL.md`）**：第一輪是否只暴露單行索引，並搭配延遲工具路由，確保模型只在任務意圖匹配時才按需載入完整指引？
5. **工作階段與狀態層（Session & Handoff）**：是否善用 1M token 視窗與 Prompt Cache，改以 `handoff.md` 與 Session Fork 取代頻繁的中途壓縮，並將保底壓縮門檻設定在 ~500k tokens 左右？

當模型本身已經足夠聰明時，**最好的 Context Engineering 往往不是寫得更多，而是敢於刪掉多餘的控制**——把提示詞的雜訊降到最低，讓工具定義與視覺回饋成為清晰的高訊噪比訊號。

<p class="mfig-source-note"><span class="mfig-source-label">參考來源</span> 本文整理自 Philipp Schmid（2026 年 11 月 25 日）於個人技術部落格發表的 <a href="https://www.philschmid.de/gemini-4-neon-context-engineering" target="_blank" rel="noopener noreferrer">How my context engineering changed for Gemini 4 Neon</a>。</p>
