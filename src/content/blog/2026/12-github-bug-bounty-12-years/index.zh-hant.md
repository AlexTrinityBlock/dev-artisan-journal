---
title: "GitHub 漏洞懸賞計畫 12 週年：創紀錄 10 萬美元獎金、AI 時代提交量暴增 119% 與 VIP 制度重整"
description: "完整拆解 GitHub Security Bug Bounty 2026 年度回顧：截至 11 月底發放 967,280 美元、HackerOne 累積突破 720 萬美元、Wiz 發現 CVE-2026-3854 獲 10 萬美元破紀錄獎金，以及應對 AI 低品質報告與 7 月 VIP 制度重整。"
pubDate: 2026-12-13T13:18:00+01:00
category: "Security"
tags: ["GitHub", "Bug Bounty", "Vulnerability Disclosure", "CVE-2026-3854", "Wiz", "HackerOne", "Security Research", "AI Security"]
keywords: ["GitHub Security Bug Bounty", "12 years of the GitHub Security Bug Bounty program", "CVE-2026-3854", "Wiz 100000 bounty", "GitHub bug bounty 967280", "HackerOne 7.2 million", "GitHub VIP bug bounty program", "AI slop bug bounty triage", "bounty.github.com scope", "DEF CON 34 Glass Firewall 2026"]
featured: false
author: "Alex.Hsiao"
readTime: "閱讀時間約 7 分鐘"
cardImage: ./cover.webp
cardImageAlt: "GitHub 漏洞懸賞計畫 12 週年專題封面，呈現 10 萬美元破紀錄獎金、4,100 餘件通報量與 2026 年 VIP 制度重整"
---

# GitHub 漏洞懸賞計畫 12 週年：創紀錄 10 萬美元獎金、AI 時代提交量暴增 119% 與 VIP 制度重整

自 **2014 年**啟動以來，**GitHub Security Bug Bounty**（GitHub 安全漏洞懸賞計畫）在 **2026 年**迎來第 12 週年。這一年堪稱計畫歷史上最關鍵的轉折點：不僅發出史上最高單筆 **\$100,000**（10 萬美元）獎金、在 AI 輔助研究普及下迎來年增 **+119%** 的通報潮，更在年中正式重整計畫架構，全面強化以高品質研究人員為核心的 **VIP**（受邀制私人專案）機制。從 2026 年 1 月 1 日至 11 月 30 日，GitHub 已發放 **\$967,280** 獎金（提前超越 2025 全年的 **\$756,278**），並透過第三方漏洞懸賞與協調揭露平台 **HackerOne** 自 2016 年起累積突破 **\$7.2 million**（720 萬美元）的總獎勵。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCE</span> <a href="https://blog.github.com/security/2026-12-10-12-years-of-the-github-security-bug-bounty-program/" target="_blank" rel="noopener noreferrer">12 years of the GitHub Security Bug Bounty program</a>（Shilpa Kumari, <code>@shilpakum</code>，GitHub Security Blog，2026 年 12 月 9 日）· <a href="https://bounty.github.com/" target="_blank" rel="noopener noreferrer">GitHub Security Bug Bounty (bounty.github.com)</a></p>

<figure class="mfig">
  <img src="/images/github-bug-bounty-12-years/bounty-hero.avif" alt="GitHub 安全漏洞懸賞計畫 12 週年官方里程碑視覺圖" loading="lazy" />
  <figcaption>圖 1 — GitHub Security Bug Bounty 12 週年年度回顧，涵蓋 2026 年獎金統計、AI 時代報告品質規範與 VIP 制度重整。來源：<a href="https://blog.github.com/security/2026-12-10-12-years-of-the-github-security-bug-bounty-program/" target="_blank" rel="noopener noreferrer">12 years of the GitHub Security Bug Bounty program</a>。</figcaption>
</figure>

---

## 1. 白話名詞速查：漏洞懸賞與揭露機制核心概念

無論你是系統工程師、資安從業者或剛入門的研究者，以下先將 GitHub 2026 年度報告中的關鍵產業術語一次釐清：

| 術語／縮寫 | 白話解釋與在計畫中的意義 |
| :--- | :--- |
| **Bug Bounty（漏洞懸賞計畫）** | 企業公開設立的獎勵機制，邀請外部資安研究人員在攻擊者利用漏洞前，先行找出並回報軟體弱點以換取獎金。 |
| **CVD（Coordinated Vulnerability Disclosure，協調式漏洞揭露）** | 一套標準化的私密回報流程：研究人員先將漏洞私下通報給廠商，待驗證與修補完成後才對外公開，避免使用者暴露在**零時差攻擊**（Zero-day attacks，指修補程式尚未發布前即遭惡意利用的攻擊）風險中。 |
| **Triage（分流與初審）** | 安全團隊收到通報後的第一線審查程序，負責驗證漏洞是否可重現、是否在獎勵範圍內、是否具備真實危害，並過濾重複或誤報案件。 |
| **Scope 與 Out-of-Scope（獎勵範圍內／外）** | **In-Scope** 明確定義哪些網域、產品與漏洞類型符合獎金資格（詳見 `bounty.github.com`）；**Out-of-Scope** 則是排除在外的目標或純理論性問題。 |
| **RCE（Remote Code Execution，遠端程式碼執行）** | 危害等級最高的漏洞類型之一，代表攻擊者可透過網路在遠端伺服器上執行任意指令。 |
| **CVE（Common Vulnerabilities and Exposures，通用漏洞揭露編號）** | 賦予已確認資安漏洞的全球標準化公開編號（例如 `CVE-2026-3854`），方便跨廠商追蹤與修補。 |
| **VIP / Private Engagements（VIP 受邀制私人專案）** | 僅限受邀的信任研究人員參與的私人測試計畫，提供未公開新功能的搶先測試權限、較小競爭壓力、與工程師直接溝通管道及更高獎金級距。 |
| **AI Slop / 低訊噪比 AI 生成報告** | 由 **LLM**（大型語言模型）大量產出、未經實測驗證、純屬理論推演甚至幻覺拼湊的無效漏洞報告，會嚴重消耗團隊的 Triage 審查能量。 |
| **CTF 與 Swag** | **CTF**（**Capture The Flag**，搶旗賽）是動手解題找出隱藏旗幟的資安實戰競賽；**Swag** 則是致贈給社群貢獻者的官方紀念周邊（如帽 T、貼紙、硬體套件）。 |

---

## 2. 2026 關鍵數據：獎金與通報量雙雙創高

根據 GitHub 統計（**2026 年 1 月 1 日至 11 月 30 日**），無論是獎金投入或外部研究人員的參與熱度都出現大幅躍升：

| 指標項目 | 2025 年基準 | 2026 年（1 月 1 日 – 11 月 30 日） | 成長幅度與里程碑 |
| :--- | :--- | :--- | :--- |
| **年度發放總獎金** | \$756,278（全年） | **\$967,280**（前 11 個月） | 已成長 **+27.9%**，尚未計入 12 月 |
| **HackerOne 累積總獎金** | — | **\$7.2 million+** | 自 2016 年起透過 HackerOne 發放的歷史總額 |
| **總通報件數（公開 + VIP）** | 約 1,870+ 件（全年） | **4,100+ 件** | 年增 **+119%**（超過 2025 全年的兩倍） |
| **單一漏洞最高獎金紀錄** | \$75,000（2023 年創下） | **\$100,000** | 成長 **+33.3%**，刷新 12 年歷史新高 |

<figure class="mfig">
  <img src="/images/github-bug-bounty-12-years/bounty-growth-chart.avif" alt="2025 與 2026 年 GitHub 安全漏洞懸賞計畫獎金與通報量對比圖表" loading="lazy" />
  <figcaption>圖 2 — 2026 年對比 2025 年計畫數據：截至 11 月 30 日發出 $967,280（超越 2025 全年 $756,278）、超過 4,100 件通報（+119%）以及單筆最高 $100,000 紀錄。來源：<a href="https://blog.github.com/security/2026-12-10-12-years-of-the-github-security-bug-bounty-program/" target="_blank" rel="noopener noreferrer">12 years of the GitHub Security Bug Bounty program</a>。</figcaption>
</figure>

---

## 3. 破紀錄 10 萬美元獎金：`git push` 管線重大漏洞 `CVE-2026-3854`

GitHub 上一次單筆最高獎金紀錄是在 **2023 年**創下的 **\$75,000**。到了 **2026 年 3 月 4 日**，來自雲端資安公司 **Wiz** 的研究團隊回報了一個位於 `git push`（將本地程式碼提交推送至遠端儲存庫的操作）處理管線中的嚴重 **RCE**（遠端程式碼執行）漏洞，影響範圍涵蓋 `github.com`、**GitHub Enterprise Cloud** 以及 **GitHub Enterprise Server**。

GitHub 團隊在這次事件展現了極高效率的協調揭露與應變節奏：

1. **兩小時內完成驗證與修補**：收到 Wiz 通報後不到 **2 小時**，安全與工程團隊便完成漏洞路徑驗證，並將修補程式部署至 `github.com`。
2. **鑑識調查確認零濫用**：同步啟動的資安鑑識調查確認，在修補前並未出現任何真實世界的惡意利用紀錄。
3. **公開編號與創紀錄獎勵**：此漏洞正式獲配編號 **`CVE-2026-3854`**，並於專文《Securing the git push pipeline: Responding to a critical remote code execution vulnerability》完整說明；GitHub 最終頒發 **\$100,000** 給 Wiz 團隊，寫下計畫 12 年來最高單筆獎金紀錄。

---

## 4. 抬高 AI 時代報告品質門檻，並全面重整 VIP 機制

通報量暴增 **+119%** 至 **4,100+ 件**，也反映出整個資安產業正面臨的新挑戰。AI 工具確實能幫助優秀研究者更快閱讀大型程式碼庫、深入複雜功能；但同時也催生大量未經驗證、純屬假設，甚至由 LLM 直接產出卻不理解底層機制的低品質報告，每一件都在消耗安全團隊寶貴的 Triage 審查時間。

為此，GitHub 在 2026 年中接連推出兩項重大政策調整：

- **2026 年 5 月——確立品質標準與共同責任**：發布《Raising the bar: Quality, shared responsibility, and the future of GitHub's bug bounty program》，明確指出任何工具都能使用，但研究人員必須**親自驗證發現並證明真實的安全影響力**（可重現的實際危害），同時釐清低風險問題的評估與責任邊界。
- **2026 年 7 月——計畫重整與 VIP 新獎金表**：發布《Next chapter: Restructuring GitHub's bug bounty program》，將計畫重心全面轉向 **VIP 專案**，推出全新獎金級距表，為持續產出深度、高影響力研究的人員提供更高報酬，並承諾更快的回應速度、更清晰的嚴重性判定說明，以及與 GitHub 團隊更直接的技術交流。

<figure class="mfig">
  <img src="/images/github-bug-bounty-12-years/program-restructure-flow.avif" alt="GitHub 2026 年漏洞懸賞計畫演進流程：從五月品質門檻、七月 VIP 重整到私人預先測試與清晰範圍定義" loading="lazy" />
  <figcaption>圖 3 — GitHub 2026 年計畫演進架構：5 月品質門檻公告、7 月 VIP 制度與獎金表重整、新功能上線前私人測試，以及 <code>bounty.github.com</code> 更明確的範圍定義。來源：<a href="https://blog.github.com/security/2026-12-10-12-years-of-the-github-security-bug-bounty-program/" target="_blank" rel="noopener noreferrer">12 years of the GitHub Security Bug Bounty program</a>。</figcaption>
</figure>

### 公開懸賞計畫 vs. VIP 私人專案對比

| 比較面向 | 公開漏洞懸賞計畫（Public Program） | VIP 私人專案（VIP Private Engagements） |
| :--- | :--- | :--- |
| **參與資格** | 開放全球所有資安研究人員 | 採邀請制，頒予長期穩定提供高影響力報告的研究者 |
| **測試目標** | `bounty.github.com` 公告之已上線資產 | **即將推出或尚未全面公開的新功能** |
| **競爭程度** | 高（2026 年累積逾 4,100 件通報） | 範圍聚焦、參與人數精簡，競爭壓力顯著較低 |
| **工程團隊互動** | 標準 Triage 審查與嚴重度說明 | 與 GitHub 安全團隊及該功能開發工程師直接對話 |
| **獎勵機制** | 公開標準獎金表 | **加碼獎勵**與 2026 年 7 月升級版 VIP 獎金表 |

同時，GitHub 也全面翻新 **`bounty.github.com`** 的 **In-Scope / Out-of-Scope** 說明，讓研究人員能更精準地將時間投入真正重要的目標。

---

## 5. 社群活動、DEF CON 34、Glass Firewall 與研究者專訪

除了獎金與制度改革，GitHub 在 2026 年也積極走入線下社群，深化與駭客社群的連結：

- **DEF CON 34（拉斯維加斯，全球規模最大的年度資安大會之一）**：GitHub 在 **Meow Wolf** 舉辦首場官方研究人員感謝之夜，約 **40 位研究人員與 Hubbers（GitHub 員工）**齊聚交流。GitHub 團隊成員 **`@plutonianfern`** 亦受邀參與 DEF CON 34 Bug Bounty Village 座談《The Future of Bug Bounty: Program Manager Perspective》，探討 AI 對通報量、LLM 生成報告以及新興 AI 資產納入懸賞範圍的長遠影響。
- **Glass Firewall 2026（紐約）**：GitHub 與業界夥伴共同支持這場專為女性及多元性別族群打造的資安實作活動，在現場主導了 **AI 輔助駭客實戰課程**與結合焊接、**Raspberry Pi**（信用卡大小的單板電腦）及 **硬體 CTF** 的工作坊。
- **網路安全意識月（2026 年 10 月）**：GitHub 專訪了兩位 VIP 研究人員——**`@vaib25vicky`**（《How one bug bounty researcher chooses the features they investigate》）與 **`@r31n`**（《How bug bounty sharpens one researcher's security skills》），公開他們挑選測試功能的方法論與 AI 輔助研究心法。
- **官方周邊商店更新**：GitHub 亦同步更新了 **Bug Bounty Swag Store**，推出多款全新紀念品。

---

## 6. 給資安研究人員與安全團隊的啟示

1. **AI 是加速器，但無法取代「可重現的證明」**：當總通報量翻倍（+119%）時，未經驗證的 LLM 報告反而成了最大雜訊來源。具備清晰複現步驟與實際安全影響的報告，才是取得優先審查與 VIP 邀請的捷徑。
2. **上線前 VIP 私人測試是最高效的防線**：讓頂尖研究人員在功能全面發布前先檢視攻擊面，不僅能讓開發工程師直接理解攻擊者思維，也能把重大漏洞擋在公開上線之前。
3. **深度基礎設施研究依然掌握最高回報**：Wiz 憑藉 `CVE-2026-3854` 拿下 **\$100,000**、GitHub 在兩小時內完成線上修補，再次證明針對核心管線（如 `git push`）的深度研究與高信任協調揭露，仍是漏洞懸賞生態系中最具價值的存在。

<p class="mfig-source-note"><span class="mfig-source-label">PRIMARY SOURCES</span> <a href="https://blog.github.com/security/2026-12-10-12-years-of-the-github-security-bug-bounty-program/" target="_blank" rel="noopener noreferrer">12 years of the GitHub Security Bug Bounty program</a> · <a href="https://bounty.github.com/" target="_blank" rel="noopener noreferrer">GitHub Security Bug Bounty (bounty.github.com)</a></p>
