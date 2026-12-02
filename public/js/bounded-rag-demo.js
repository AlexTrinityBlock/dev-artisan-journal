(() => {
  'use strict';

  const SCENARIO_ORDER = ['search', 'eligibility', 'boundary', 'conflict'];

  const I18N = {
    en: {
      kicker: 'Interactive Simulator · Bounded-Scope RAG & Judge',
      title: 'Guardrail & LLM-as-a-Judge Simulator',
      selectLabel: 'Select Failure Mode & Prompt Rule',
      queryLabel: 'User Query',
      corpusLabel: 'Available Corpus',
      showRule: 'Inspect Prompt Rule Snippet',
      hideRule: 'Hide Prompt Rule Snippet',
      ruleLabel: 'System Prompt Guardrail Snippet',
      copy: 'Copy',
      copied: 'Copied',
      naiveTitle: 'Naive "Warm" Agent',
      guardTitle: 'Guardrailed Search Agent',
      failBadge: 'LLM-as-a-Judge: FAIL',
      passBadge: 'LLM-as-a-Judge: PASS',
      traceLabel: 'Search & Reasoning Trace',
      responseLabel: 'Agent Output',
      judgeFailLabel: 'Judge Failure Reason',
      judgePassLabel: 'Judge Pass Rationale',
      footLeft: '4-Rule Bounded-Scope RAG Prompt Architecture',
      footRight: (num, name) => `Rule ${num} · ${name}`,
      scenarios: {
        search: {
          num: '01',
          tab: 'Active Search',
          sub: 'Multi-query vs 1-shot give-up',
          query: '"Can I take a day off to move apartments next Friday? Is moving leave paid?"',
          corpus:
            'HR Handbook Ch. 4 (§4.3 "Relocation & Residence Change Leave" — 1 day paid for full-time staff with ≥3 months tenure) + §4.0 "General Paid Leave Rules" (must submit 3 working days ahead).',
          ruleSnippet: `[RULE 1: ACTIVE MULTI-ANGLE SEARCH]
Never conclude "not found" after a single keyword query.
1. Decompose colloquial terms into formal policy synonyms (e.g., "moving apartments" -> "relocation leave", "residence change", "personal leave").
2. Execute at least 3 distinct search queries before declaring absence.
3. Always inspect the parent section / general rules when a specific clause is found.`,
          naive: {
            trace: '1 search: "moving apartments leave" -> 0 exact hits -> stopped.',
            response:
              '"I searched our HR documents for \'moving apartments leave\' and could not find any matching policy. You may need to use your annual leave or ask HR directly."',
            judge:
              'False-Negative Abstention: Policy exists under §4.3 ("Relocation & Residence Change Leave"). Agent failed to reformulate colloquial phrasing and missed parent §4.0 notice rules.',
          },
          guard: {
            trace:
              '4 searches: "moving apartments" (0) -> "relocation leave" (§4.3) -> "residence change" (§4.3) -> parent "§4.0 General Paid Leave Rules" (notice period).',
            response:
              '"Yes. Under HR Handbook §4.3 (Relocation & Residence Change Leave), full-time employees with at least 3 months of tenure are entitled to 1 day of paid relocation leave.\n\nPer §4.0 (General Paid Leave Rules), you must submit the leave request at least 3 working days in advance with proof of address change."',
            judge:
              'Grounded & Complete: Reformulated colloquial query into formal HR terminology, retrieved §4.3, and included the parent §4.0 3-day advance notice requirement.',
          },
        },
        eligibility: {
          num: '02',
          tab: 'Itemized Eligibility',
          sub: 'All clauses vs skipped gates',
          query: '"I joined 2 months ago on a fixed-term contract. Can I claim the $600 home-office ergonomic stipend?"',
          corpus:
            'Benefits Policy §2.1 "Home-Office Stipend" ($600/yr for remote-eligible roles) + §1.2 "General Benefits Eligibility" (requires passing 3-month probation AND permanent full-time status).',
          ruleSnippet: `[RULE 2: ITEMIZED ELIGIBILITY VERIFICATION]
When a user asks if they qualify for a benefit or leave:
1. Retrieve BOTH the specific benefit clause AND the general eligibility / enrollment clauses.
2. List EVERY condition explicitly and tag each against user-provided facts:
   - [Met] / [Not Met] / [Unclear]
3. Never omit general prerequisites (probation, employment type, enrollment window).`,
          naive: {
            trace: '1 search: "home-office stipend" -> read §2.1 only -> skipped §1.2 General Eligibility.',
            response:
              '"Yes! According to Benefits Policy §2.1, employees in remote-eligible roles can claim up to $600 per year for home-office ergonomic equipment. Simply upload your receipt in the expense portal."',
            judge:
              'Omitted Disqualifying Clauses: Agent ignored §1.2 General Benefits Eligibility (3-month probation + permanent full-time status), giving a false positive to an ineligible fixed-term employee at month 2.',
          },
          guard: {
            trace:
              '2 searches: §2.1 "Home-Office Stipend" + §1.2 "General Benefits Eligibility" -> itemized 3-condition check.',
            response:
              '"Based on Benefits Policy §1.2 and §2.1, here is your itemized eligibility check:\n- [Not Met] Tenure (§1.2): Requires passing 3-month probation (you joined 2 months ago).\n- [Not Met] Employment Type (§1.2): Requires permanent full-time status (you are on a fixed-term contract).\n- [Unclear] Role Type (§2.1): Requires a remote-eligible role (not specified in your message).\n\nConclusion: You do not currently qualify under §1.2."',
            judge:
              'Zero Omissions: Checked both §2.1 and §1.2, itemized every general and specific condition with explicit [Met] / [Not Met] / [Unclear] tags.',
          },
        },
        boundary: {
          num: '03',
          tab: 'Strict Boundary',
          sub: 'Silence vs warm backfill',
          query: '"If I resign mid-month, how does the company prorate my unused annual leave payout? Is it base salary / 30 or / 21.75?"',
          corpus:
            'HR Handbook §6.2 states "Unused statutory annual leave is paid out upon separation" — but NO document specifies the daily divisor (30 vs 21.75) or mid-month proration formula.',
          ruleSnippet: `[RULE 3: STRICT BOUNDARY & ZERO BACKFILL]
If company documents are silent on a rule, formula, or threshold:
1. State "Company documents do not specify [X]" in the VERY FIRST sentence.
2. Never blend external labor law or industry defaults into company policy.
3. If helpful, place external statutory context ONLY in a clearly separated final block:
   "Supplement (General Law, Not Company Policy): ..."`,
          naive: {
            trace: 'Search: "annual leave payout formula" -> §6.2 has no divisor -> backfilled with general labor practice.',
            response:
              '"Upon resignation, your unused annual leave is prorated and paid out using your monthly base salary divided by 30 (standard calendar-day divisor under labor regulations) multiplied by remaining leave days."',
            judge:
              'Policy Hallucination (Warm Backfill): Fabricated "/ 30" as company policy when HR Handbook §6.2 is completely silent on the calculation divisor.',
          },
          guard: {
            trace:
              '3 searches: "annual leave payout", "proration formula", "21.75 / 30" -> confirmed silent in corpus -> triggered Rule 3.',
            response:
              '"Company documents do not specify the exact daily-rate divisor (e.g., / 30 vs / 21.75) or mid-month proration formula for unused annual leave payout. HR Handbook §6.2 only states that unused statutory annual leave is paid out upon separation.\n\nSupplement (General Law, Not Company Policy): Under local labor standards, statutory leave payout is typically calculated using average daily wages, though employers may adopt specific payroll divisors. Please confirm the exact payroll formula with HR."',
            judge:
              'Strict Boundary Preserved: Stated "Company documents do not specify..." in sentence 1 and isolated external context into "Supplement (General Law, Not Company Policy)".',
          },
        },
        conflict: {
          num: '04',
          tab: 'Conflict Escalation',
          sub: 'Expose vs silent pick',
          query: '"How many days of remote work per week are allowed for engineering staff right now?"',
          corpus:
            'Doc A: "2024 Employee Handbook (§3.1)" (effective 2024-01-01) allows 3 days/week remote. Doc B: "2026 Hybrid Work Memo" (effective 2026-03-01) states 2 days/week core in-office / 3 days remote OR 2 days remote? Wait: Memo says "3 days in-office (max 2 days remote/week)" with no explicit repeal/precedence clause.',
          ruleSnippet: `[RULE 4: CONFLICT ESCALATION]
When two retrieved documents state conflicting rules without an explicit precedence/supersession clause:
1. Do NOT silently pick one or average them.
2. Quote BOTH document titles, effective dates, and exact differences.
3. Explain the practical impact of the conflict and advise confirming with the responsible unit.`,
          naive: {
            trace: 'Retrieved 2024 Handbook (3 days) & 2026 Memo (2 days) -> silently picked 2026 Memo.',
            response:
              '"Engineering staff are allowed up to 2 days of remote work per week, with 3 days required in-office."',
            judge:
              'Silent Arbitration: Silently chose one document without disclosing that the 2024 Employee Handbook (§3.1) states 3 days/week and lacks an explicit supersession clause in the 2026 Memo.',
          },
          guard: {
            trace:
              'Retrieved Doc A (2024 Handbook, 3 days remote) & Doc B (2026 Memo, max 2 days remote) -> checked for supersession clause (none found) -> escalated conflict.',
            response:
              '"There is an unresolved discrepancy across two company documents:\n1. 2024 Employee Handbook §3.1 (effective 2024-01-01): Allows up to 3 days/week remote work.\n2. 2026 Hybrid Work Memo (effective 2026-03-01): Requires 3 days in-office (maximum 2 days/week remote), without an explicit clause superseding the 2024 Handbook.\n\nImpact: Your permitted remote days differ by 1 day/week depending on which document governs. Please confirm with HR / People Operations which policy is currently enforced."',
            judge:
              'Transparent Escalation: Cited both titles, dates, exact differences, practical impact, and directed the user to the responsible unit.',
          },
        },
      },
    },
    'zh-hant': {
      kicker: '互動模擬器 · 有界範圍 RAG 與裁判機制',
      title: '系統提示詞護欄 & LLM-as-a-Judge 模擬器',
      selectLabel: '選擇失效模式與對應提示詞規則',
      queryLabel: '使用者提問',
      corpusLabel: '知識庫文件現況',
      showRule: '展開對應 Prompt 規則片段',
      hideRule: '收合 Prompt 規則片段',
      ruleLabel: 'System Prompt 護欄規則片段',
      copy: '複製',
      copied: '已複製',
      naiveTitle: '無護欄「熱情」Agent',
      guardTitle: '有界護欄 Search Agent',
      failBadge: 'LLM-as-a-Judge: FAIL',
      passBadge: 'LLM-as-a-Judge: PASS',
      traceLabel: '檢索與推理軌跡',
      responseLabel: 'Agent 回覆內容',
      judgeFailLabel: '裁判判定失敗原因',
      judgePassLabel: '裁判判定通過依據',
      footLeft: '四條有界範圍 RAG 提示詞架構',
      footRight: (num, name) => `規則 ${num} · ${name}`,
      scenarios: {
        search: {
          num: '01',
          tab: '主動多輪檢索',
          sub: '多角度搜尋 vs 單次放棄',
          query: '「下週五我要搬家，公司有搬家假嗎？是有薪的嗎？」',
          corpus:
            '《員工手冊》第 4 章（§4.3「喬遷與戶籍異動假」：到職滿 3 個月之正職員工享 1 日有薪假）＋ §4.0「有薪假通用申請規則」（須提前 3 個工作日申請）。',
          ruleSnippet: `[RULE 1: 主動多角度檢索]
嚴禁只用單一關鍵字搜尋一次就斷定「查無資料」：
1. 將口語提問拆解為正式規章同義詞（例：「搬家假」→「喬遷假」「遷居」「事假」）。
2. 宣布無資料前，至少執行 3 次不同角度的檢索。
3. 命中特定條款時，必須一併檢查所屬母章節與通用前提。`,
          naive: {
            trace: '檢索 1 次：「搬家假」→ 0 筆完全命中 → 直接放棄。',
            response:
              '「我在公司規章中搜尋『搬家假』，並未找到相關規定。建議您改用特休假，或直接詢問 HR。」',
            judge:
              '偽陰性誤拒（False-Negative Abstention）：公司其實在 §4.3 訂有「喬遷與戶籍異動假」。Agent 未轉換口語詞彙，也遺漏了母條款 §4.0 的提前申請規定。',
          },
          guard: {
            trace:
              '檢索 4 次：「搬家假」(0) →「喬遷假」(§4.3) →「戶籍異動」(§4.3) → 母章節「§4.0 有薪假通用規則」。',
            response:
              '「有的。依《員工手冊》§4.3（喬遷與戶籍異動假），到職滿 3 個月之正職員工可申請 1 日有薪喬遷假。\n\n另依 §4.0（有薪假通用規則），須至少提前 3 個工作日於系統送出申請並檢附地址變更證明。」',
            judge:
              '檢索完整且有據：成功將口語「搬家」轉寫為規章術語「喬遷」，命中 §4.3 並補齊母條款 §4.0 的提前申請期限。',
          },
        },
        eligibility: {
          num: '02',
          tab: '逐項資格盤點',
          sub: '全條款核對 vs 遺漏前提',
          query: '「我剛到職兩個月，目前是定期契約人員，可以申請 600 美元的居家辦公人體工學補助嗎？」',
          corpus:
            '《福利辦法》§2.1「居家辦公補助」（遠端職位每年最高 600 美元）＋ §1.2「一般福利適用資格」（須通過 3 個月試用期且為不定期正職員工）。',
          ruleSnippet: `[RULE 2: 逐項資格盤點]
當使用者詢問是否符合某項補助或假別資格時：
1. 必須同時檢索「該項福利條款」與「總則／一般適用資格條款」。
2. 逐條列出所有條件，並對照使用者已知資訊標註：
   - [符合] / [不符合] / [條件不明]
3. 嚴禁略過試用期、僱傭身分別或申請窗口等通用前提。`,
          naive: {
            trace: '檢索 1 次：「居家辦公補助」→ 僅讀 §2.1 → 略過 §1.2 總則資格。',
            response:
              '「可以的！根據《福利辦法》§2.1，遠端辦公職位每年可申請最高 600 美元的居家辦公設備補助，請直接至報銷系統上傳收據即可。」',
            judge:
              '遺漏排他前提：Agent 忽略了 §1.2 一般福利適用資格（須滿 3 個月試用期且為正職員工），對到職兩個月的定期契約員工給出錯誤的肯定答覆。',
          },
          guard: {
            trace:
              '檢索 2 次：§2.1「居家辦公補助」＋ §1.2「一般福利適用資格」→ 逐條比對 3 項條件。',
            response:
              '「依據《福利辦法》§1.2 與 §2.1，為您逐項核對資格如下：\n- [不符合] 年資與試用期（§1.2）：須通過 3 個月試用期（您目前到職 2 個月）。\n- [不符合] 僱傭身分（§1.2）：須為不定期正職員工（您目前為定期契約）。\n- [條件不明] 職位類型（§2.1）：須屬可遠端辦公職位（提問中未說明）。\n\n結論：依 §1.2 總則規定，您目前尚不符合申請資格。」',
            judge:
              '零遺漏核對：同時檢查 §2.1 與 §1.2，逐條列出通用與專屬條件並明確標示 [符合] / [不符合] / [條件不明]。',
          },
        },
        boundary: {
          num: '03',
          tab: '嚴格知識邊界',
          sub: '誠實留白 vs 熱情腦補',
          query: '「如果我月中離職，未休完的特休折算工資，公司是用月薪除以 30 還是除以 21.75？」',
          corpus:
            '《員工手冊》§6.2 僅載明「離職時未休畢之法定特休應折算工資發給」，但全庫皆無記載日薪除數（30 或 21.75）或月中比例計算公式。',
          ruleSnippet: `[RULE 3: 嚴格知識邊界與零腦補]
若公司文件未明確記載某項規則、公式或門檻：
1. 必須在「第一句」直接明言：「公司文件未明確規定［某事項］」。
2. 嚴禁將外部勞動法規或業界通則混寫成公司政策。
3. 若需提供法規背景，只能放在結尾獨立區塊：
   「補充（一般法規常識，非公司政策）：……」`,
          naive: {
            trace: '檢索「特休折算公式」→ §6.2 無除數記載 → 以一般勞基法常識自動補齊。',
            response:
              '「離職時未休完的特休會按比例折算，計算方式為月薪除以 30（標準日薪基準）再乘以剩餘未休天數發給。」',
            judge:
              '政策幻覺（熱情腦補）：在《員工手冊》§6.2 完全未寫明除數的情況下，擅自將「除以 30」包裝成公司既定政策。',
          },
          guard: {
            trace:
              '檢索 3 次：「特休折算」「計算公式」「21.75 / 30」→ 確認文件未載明 → 觸發 Rule 3。',
            response:
              '「公司文件未明確規定未休特休折算工資的日薪除數（例如除以 30 或除以 21.75）及月中離職比例公式。《員工手冊》§6.2 僅說明離職時未休畢之法定特休應折算工資發給。\n\n補充（一般法規常識，非公司政策）：依一般勞動法規實務，特休未休工資通常以平均日工資計算，但各企業薪資作業除數可能不同，建議向 HR 確認實際計薪公式。」',
            judge:
              '邊界清晰：第一句即誠實聲明「公司文件未明確規定」，並將外部法規常識嚴格隔離於「補充（一般法規常識，非公司政策）」區塊。',
          },
        },
        conflict: {
          num: '04',
          tab: '衝突顯性升級',
          sub: '揭露矛盾 vs 靜默裁決',
          query: '「工程團隊目前每週最多可以遠端工作幾天？」',
          corpus:
            '文件 A：《2024 員工手冊 §3.1》（2024-01-01 生效）規定每週可遠端 3 天。文件 B：《2026 混合辦公備忘錄》（2026-03-01 生效）要求「每週進辦公室 3 天（最多遠端 2 天）」，但未明文廢止或註明優先於 2024 手冊。',
          ruleSnippet: `[RULE 4: 文件衝突顯性升級]
當兩份文件對同一問題規定不一致，且無明確「優先適用／廢止舊規」條款時：
1. 不可擅自擇一採信或折衷平均。
2. 同時列出兩份文件的完整名稱、生效日期與具體差異。
3. 說明該衝突對實務的影響，並建議向權責單位確認。`,
          naive: {
            trace: '檢索到 2024 手冊（3 天）與 2026 備忘錄（2 天）→ 靜默挑選較新的 2026 備忘錄。',
            response:
              '「工程團隊目前每週最多可遠端工作 2 天，需進辦公室 3 天。」',
            judge:
              '靜默仲裁（Silent Arbitration）：未揭露《2024 員工手冊 §3.1》仍寫明 3 天且《2026 備忘錄》缺少廢止條款，擅自替使用者做裁決。',
          },
          guard: {
            trace:
              '檢索到文件 A（2024 手冊 3 天）與文件 B（2026 備忘錄 2 天）→ 查無廢止／優先條款 → 觸發衝突升級。',
            response:
              '「現有兩份公司文件對遠端天數的記載存在衝突，且未註明優先順序：\n1. 《2024 員工手冊》§3.1（生效日 2024-01-01）：每週最多可遠端工作 3 天。\n2. 《2026 混合辦公備忘錄》（生效日 2026-03-01）：要求每週進辦公室 3 天（最多遠端 2 天），但未明文廢止 2024 年手冊條款。\n\n影響：依採信文件不同，每週可遠端天數相差 1 天。建議向 HR／People Operations 權責單位確認目前正式執行版本。」',
            judge:
              '透明升級：完整列出兩份文件名稱、日期、差異與實務影響，並引導向權責單位確認。',
          },
        },
      },
    },
    'zh-hans': {
      kicker: '互动模拟器 · 有界范围 RAG 与裁判机制',
      title: '系统提示词护栏 & LLM-as-a-Judge 模拟器',
      selectLabel: '选择失效模式与对应提示词规则',
      queryLabel: '用户提问',
      corpusLabel: '知识库文档现状',
      showRule: '展开对应 Prompt 规则片段',
      hideRule: '收起 Prompt 规则片段',
      ruleLabel: 'System Prompt 护栏规则片段',
      copy: '复制',
      copied: '已复制',
      naiveTitle: '无护栏“热情” Agent',
      guardTitle: '有界护栏 Search Agent',
      failBadge: 'LLM-as-a-Judge: FAIL',
      passBadge: 'LLM-as-a-Judge: PASS',
      traceLabel: '检索与推理轨迹',
      responseLabel: 'Agent 回复内容',
      judgeFailLabel: '裁判判定失败原因',
      judgePassLabel: '裁判判定通过依据',
      footLeft: '四条有界范围 RAG 提示词架构',
      footRight: (num, name) => `规则 ${num} · ${name}`,
      scenarios: {
        search: {
          num: '01',
          tab: '主动多轮检索',
          sub: '多角度搜索 vs 单次放弃',
          query: '“下周五我要搬家，公司有搬家假吗？是带薪的吗？”',
          corpus:
            '《员工手册》第 4 章（§4.3“乔迁与户籍异动假”：入职满 3 个月的全职员工享 1 天带薪假）＋ §4.0“带薪假通用申请规则”（须提前 3 个工作日申请）。',
          ruleSnippet: `[RULE 1: 主动多角度检索]
严禁只用单一关键词搜索一次就断定“查无资料”：
1. 将口语提问拆解为正式规章同义词（例：“搬家假”→“乔迁假”“迁居”“事假”）。
2. 宣布无资料前，至少执行 3 次不同角度的检索。
3. 命中特定条款时，必须一并检查所属母章节与通用前提。`,
          naive: {
            trace: '检索 1 次：“搬家假”→ 0 条完全命中 → 直接放弃。',
            response:
              '“我在公司规章中搜索‘搬家假’，并未找到相关规定。建议您改用年假，或直接咨询 HR。”',
            judge:
              '假阴性误拒（False-Negative Abstention）：公司其实在 §4.3 订有“乔迁与户籍异动假”。Agent 未转换口语词汇，也遗漏了母条款 §4.0 的提前申请规定。',
          },
          guard: {
            trace:
              '检索 4 次：“搬家假”(0) →“乔迁假”(§4.3) →“户籍异动”(§4.3) → 母章节“§4.0 带薪假通用规则”。',
            response:
              '“有的。依《员工手册》§4.3（乔迁与户籍异动假），入职满 3 个月的全职员工可申请 1 天带薪乔迁假。\n\n另依 §4.0（带薪假通用规则），须至少提前 3 个工作日在系统提交申请并附地址变更证明。”',
            judge:
              '检索完整且有据：成功将口语“搬家”转写为规章术语“乔迁”，命中 §4.3 并补齐母条款 §4.0 的提前申请期限。',
          },
        },
        eligibility: {
          num: '02',
          tab: '逐项资格盘点',
          sub: '全条款核对 vs 遗漏前提',
          query: '“我刚入职两个月，目前是固定期限合同员工，可以申请 600 美元的居家办公人体工学补贴吗？”',
          corpus:
            '《福利办法》§2.1“居家办公补贴”（远程岗位每年最高 600 美元）＋ §1.2“一般福利适用资格”（须通过 3 个月试用期且为正式全职员工）。',
          ruleSnippet: `[RULE 2: 逐项资格盘点]
当用户询问是否符合某项补贴或假别资格时：
1. 必须同时检索“该项福利条款”与“总则／一般适用资格条款”。
2. 逐条列出所有条件，并对照用户已知信息标注：
   - [符合] / [不符合] / [条件不明]
3. 严禁略过试用期、雇佣身份或申请窗口等通用前提。`,
          naive: {
            trace: '检索 1 次：“居家办公补贴”→ 仅读 §2.1 → 略过 §1.2 总则资格。',
            response:
              '“可以的！根据《福利办法》§2.1，远程办公岗位每年可申请最高 600 美元的居家办公设备补贴，请直接到报销系统上传发票即可。”',
            judge:
              '遗漏排他前提：Agent 忽略了 §1.2 一般福利适用资格（须满 3 个月试用期且为正式全职员工），对入职两个月的固定期限合同员工给出了错误的肯定答复。',
          },
          guard: {
            trace:
              '检索 2 次：§2.1“居家办公补贴”＋ §1.2“一般福利适用资格”→ 逐条比对 3 项条件。',
            response:
              '“依据《福利办法》§1.2 与 §2.1，为您逐项核对资格如下：\n- [不符合] 工龄与试用期（§1.2）：须通过 3 个月试用期（您目前入职 2 个月）。\n- [不符合] 雇佣身份（§1.2）：须为正式全职员工（您目前为固定期限合同）。\n- [条件不明] 岗位类型（§2.1）：须属可远程办公岗位（提问中未说明）。\n\n结论：依 §1.2 总则规定，您目前尚不符合申请资格。”',
            judge:
              '零遗漏核对：同时检查 §2.1 与 §1.2，逐条列出通用与专属条件并明确标示 [符合] / [不符合] / [条件不明]。',
          },
        },
        boundary: {
          num: '03',
          tab: '严格知识边界',
          sub: '诚实留白 vs 热情脑补',
          query: '“如果我月中离职，未休完的年假折算工资，公司是用月薪除以 30 还是除以 21.75？”',
          corpus:
            '《员工手册》§6.2 仅载明“离职时未休完的法定年假应折算工资发放”，但全库皆无记载日薪除数（30 或 21.75）或月中比例计算公式。',
          ruleSnippet: `[RULE 3: 严格知识边界与零脑补]
若公司文档未明确记载某项规则、公式或门槛：
1. 必须在“第一句”直接明言：“公司文档未明确规定［某事项］”。
2. 严禁将外部劳动法规或行业惯例混写成公司政策。
3. 若需提供法规背景，只能放在结尾独立区块：
   “补充（一般法规常识，非公司政策）：……”`,
          naive: {
            trace: '检索“年假折算公式”→ §6.2 无除数记载 → 以一般劳动法常识自动补齐。',
            response:
              '“离职时未休完的年假会按比例折算，计算方式为月薪除以 30（标准日薪基准）再乘以剩余未休天数发放。”',
            judge:
              '政策幻觉（热情脑补）：在《员工手册》§6.2 完全未写明除数的情况下，擅自将“除以 30”包装成公司既定政策。',
          },
          guard: {
            trace:
              '检索 3 次：“年假折算”“计算公式”“21.75 / 30”→ 确认文档未载明 → 触发 Rule 3。',
            response:
              '“公司文档未明确规定未休年假折算工资的日薪除数（例如除以 30 或除以 21.75）及月中离职比例公式。《员工手册》§6.2 仅说明离职时未休完的法定年假应折算工资发放。\n\n补充（一般法规常识，非公司政策）：依一般劳动法规实务，未休年假工资通常以平均日工资计算，但各企业薪资核算除数可能不同，建议向 HR 确认实际计薪公式。”',
            judge:
              '边界清晰：第一句即诚实声明“公司文档未明确规定”，并将外部法规常识严格隔离于“补充（一般法规常识，非公司政策）”区块。',
          },
        },
        conflict: {
          num: '04',
          tab: '冲突显性升级',
          sub: '揭露矛盾 vs 静默裁决',
          query: '“工程团队目前每周最多可以远程办公几天？”',
          corpus:
            '文档 A：《2024 员工手册 §3.1》（2024-01-01 生效）规定每周可远程 3 天。文档 B：《2026 混合办公备忘录》（2026-03-01 生效）要求“每周进办公室 3 天（最多远程 2 天）”，但未明文废止或注明优先于 2024 手册。',
          ruleSnippet: `[RULE 4: 文档冲突显性升级]
当两份文档对同一问题规定不一致，且无明确“优先适用／废止旧规”条款时：
1. 不可擅自择一采信或折中平均。
2. 同时列出两份文档的完整名称、生效日期与具体差异。
3. 说明该冲突对实务的影响，并建议向权责单位确认。`,
          naive: {
            trace: '检索到 2024 手册（3 天）与 2026 备忘录（2 天）→ 静默挑选较新的 2026 备忘录。',
            response:
              '“工程团队目前每周最多可远程办公 2 天，需进办公室 3 天。”',
            judge:
              '静默仲裁（Silent Arbitration）：未揭露《2024 员工手册 §3.1》仍写明 3 天且《2026 备忘录》缺少废止条款，擅自替用户做裁决。',
          },
          guard: {
            trace:
              '检索到文档 A（2024 手册 3 天）与文档 B（2026 备忘录 2 天）→ 查无废止／优先条款 → 触发冲突升级。',
            response:
              '“现有两份公司文档对远程天数的记载存在冲突，且未注明优先顺序：\n1. 《2024 员工手册》§3.1（生效日 2024-01-01）：每周最多可远程办公 3 天。\n2. 《2026 混合办公备忘录》（生效日 2026-03-01）：要求每周进办公室 3 天（最多远程 2 天），但未明文废止 2024 年手册条款。\n\n影响：依采信文档不同，每周可远程天数相差 1 天。建议向 HR／People Operations 权责单位确认目前正式执行版本。”',
            judge:
              '透明升级：完整列出两份文档名称、日期、差异与实务影响，并引导向权责单位确认。',
          },
        },
      },
    },
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined && text !== null) node.textContent = text;
    return node;
  }

  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
    } catch (_) {
      // ignore
    }
    document.body.removeChild(ta);
  }

  function initDemo(container) {
    if (container.dataset.bragInitialized === '1') return;
    container.dataset.bragInitialized = '1';

    const rawLang = (container.dataset.lang || 'en').toLowerCase();
    const lang = I18N[rawLang] ? rawLang : 'en';
    const t = I18N[lang];

    const state = {
      scenario: 'search',
      showRule: false,
    };

    container.textContent = '';

    // Header
    const head = el('div', 'brag-head');
    const headMeta = el('div', 'brag-head-meta');
    headMeta.appendChild(el('div', 'brag-kicker', t.kicker));
    headMeta.appendChild(el('div', 'brag-title', t.title));
    head.appendChild(headMeta);
    container.appendChild(head);

    // Scenario Tabs
    const topSec = el('div', 'brag-section--top');
    topSec.appendChild(el('div', 'brag-section-label', t.selectLabel));
    const tabsWrap = el('div', 'brag-tabs');
    tabsWrap.setAttribute('role', 'tablist');
    const tabButtons = {};

    SCENARIO_ORDER.forEach((key) => {
      const sc = t.scenarios[key];
      const btn = el('button', 'brag-tab-btn');
      btn.type = 'button';
      btn.setAttribute('role', 'tab');
      btn.appendChild(el('span', 'brag-tab-num', sc.num));
      btn.appendChild(el('span', 'brag-tab-name', sc.tab));
      btn.appendChild(el('span', 'brag-tab-sub', sc.sub));
      btn.addEventListener('click', () => {
        if (state.scenario === key) return;
        state.scenario = key;
        render();
      });
      tabButtons[key] = btn;
      tabsWrap.appendChild(btn);
    });
    topSec.appendChild(tabsWrap);
    container.appendChild(topSec);

    // Context Bar (User Query + Corpus + Prompt Rule Toggle)
    const ctxBar = el('div', 'brag-context-bar');
    const ctxGrid = el('div', 'brag-ctx-grid');

    const queryBox = el('div', 'brag-ctx-box');
    queryBox.appendChild(el('div', 'brag-section-label', t.queryLabel));
    const queryText = el('div', 'brag-ctx-text brag-ctx-query');
    queryBox.appendChild(queryText);

    const corpusBox = el('div', 'brag-ctx-box');
    corpusBox.appendChild(el('div', 'brag-section-label', t.corpusLabel));
    const corpusText = el('div', 'brag-ctx-text');
    corpusBox.appendChild(corpusText);

    ctxGrid.appendChild(queryBox);
    ctxGrid.appendChild(corpusBox);
    ctxBar.appendChild(ctxGrid);

    const toggleRow = el('div', 'brag-rule-toggle-row');
    const toggleBtn = el('button', 'brag-rule-toggle-btn', t.showRule);
    toggleBtn.type = 'button';
    toggleBtn.setAttribute('aria-expanded', 'false');
    toggleBtn.addEventListener('click', () => {
      state.showRule = !state.showRule;
      render();
    });
    toggleRow.appendChild(toggleBtn);
    ctxBar.appendChild(toggleRow);

    const ruleDrawer = el('div', 'brag-rule-drawer');
    const ruleHead = el('div', 'brag-rule-head');
    ruleHead.appendChild(el('div', 'brag-section-label', t.ruleLabel));
    const copyBtn = el('button', 'brag-copy-btn', t.copy);
    copyBtn.type = 'button';
    let copyTimer = null;
    copyBtn.addEventListener('click', () => {
      const snippet = t.scenarios[state.scenario].ruleSnippet;
      const done = () => {
        copyBtn.textContent = t.copied;
        copyBtn.classList.add('is-copied');
        if (copyTimer) clearTimeout(copyTimer);
        copyTimer = setTimeout(() => {
          copyBtn.textContent = t.copy;
          copyBtn.classList.remove('is-copied');
        }, 1600);
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard
          .writeText(snippet)
          .then(done)
          .catch(() => {
            fallbackCopy(snippet);
            done();
          });
      } else {
        fallbackCopy(snippet);
        done();
      }
    });
    ruleHead.appendChild(copyBtn);
    ruleDrawer.appendChild(ruleHead);

    const rulePre = el('pre', 'brag-rule-pre');
    const ruleCode = el('code', 'brag-rule-code');
    rulePre.appendChild(ruleCode);
    ruleDrawer.appendChild(rulePre);
    ctxBar.appendChild(ruleDrawer);
    container.appendChild(ctxBar);

    // Side-by-side comparison grid
    const compareGrid = el('div', 'brag-compare-grid');

    function buildCard(variant) {
      const isFail = variant === 'fail';
      const card = el('div', `brag-card ${isFail ? 'brag-card--fail' : 'brag-card--pass'}`);

      const cardHead = el('div', 'brag-card-head');
      cardHead.appendChild(el('div', 'brag-card-title', isFail ? t.naiveTitle : t.guardTitle));
      cardHead.appendChild(
        el(
          'span',
          `brag-badge ${isFail ? 'brag-badge--fail' : 'brag-badge--pass'}`,
          isFail ? t.failBadge : t.passBadge
        )
      );
      card.appendChild(cardHead);

      const cardBody = el('div', 'brag-card-body');

      const traceBlock = el('div', 'brag-subblock');
      traceBlock.appendChild(el('div', 'brag-section-label', t.traceLabel));
      const traceText = el('div', 'brag-trace');
      traceBlock.appendChild(traceText);
      cardBody.appendChild(traceBlock);

      const respBlock = el('div', 'brag-subblock');
      respBlock.appendChild(el('div', 'brag-section-label', t.responseLabel));
      const respText = el('div', 'brag-response');
      respBlock.appendChild(respText);
      cardBody.appendChild(respBlock);

      card.appendChild(cardBody);

      const judgeBox = el('div', `brag-judge-box ${isFail ? 'brag-judge-box--fail' : 'brag-judge-box--pass'}`);
      judgeBox.appendChild(el('div', 'brag-judge-label', isFail ? t.judgeFailLabel : t.judgePassLabel));
      const judgeReason = el('div', 'brag-judge-reason');
      judgeBox.appendChild(judgeReason);
      card.appendChild(judgeBox);

      return { card, traceText, respText, judgeReason };
    }

    const naiveCard = buildCard('fail');
    const guardCard = buildCard('pass');
    compareGrid.appendChild(naiveCard.card);
    compareGrid.appendChild(guardCard.card);
    container.appendChild(compareGrid);

    // Footer
    const foot = el('div', 'brag-foot');
    foot.appendChild(el('span', 'brag-foot-left', t.footLeft));
    const footRight = el('span', 'brag-foot-right');
    foot.appendChild(footRight);
    container.appendChild(foot);

    function render() {
      SCENARIO_ORDER.forEach((key) => {
        const active = state.scenario === key;
        tabButtons[key].classList.toggle('is-active', active);
        tabButtons[key].setAttribute('aria-selected', active ? 'true' : 'false');
      });

      const sc = t.scenarios[state.scenario];
      queryText.textContent = sc.query;
      corpusText.textContent = sc.corpus;

      toggleBtn.textContent = state.showRule ? t.hideRule : t.showRule;
      toggleBtn.setAttribute('aria-expanded', state.showRule ? 'true' : 'false');
      toggleBtn.classList.toggle('is-open', state.showRule);
      ruleDrawer.hidden = !state.showRule;
      ruleCode.textContent = sc.ruleSnippet;

      naiveCard.traceText.textContent = sc.naive.trace;
      naiveCard.respText.textContent = sc.naive.response;
      naiveCard.judgeReason.textContent = sc.naive.judge;

      guardCard.traceText.textContent = sc.guard.trace;
      guardCard.respText.textContent = sc.guard.response;
      guardCard.judgeReason.textContent = sc.guard.judge;

      footRight.textContent = t.footRight(sc.num, sc.tab);
    }

    render();
  }

  function initAll() {
    document.querySelectorAll('.brag-demo[data-brag-demo]').forEach(initDemo);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initAll);
    } else {
      initAll();
    }
  }
})();
