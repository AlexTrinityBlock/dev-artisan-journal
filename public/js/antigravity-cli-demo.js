(() => {
  const prefersReduced = () =>
    window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ═══════════════════════════════════════════════════════════════
     LAB #1 — Interactive agy Slash-Command Terminal Simulator
     Supports zh-hant, zh-hans, and en via data-lang on root element.
     ═══════════════════════════════════════════════════════════════ */
  const TERMINAL_DATA = {
    'zh-hant': {
      modeLabel: 'AUTO · SANDBOX',
      unknown: (raw) => ({
        lines: [
          { cls: 'cmd', text: `> ${raw}` },
          { cls: 'warn', text: '[agy] 未辨識的模擬指令。' },
          { cls: 'meta', text: '可用指令：/plan、/grill-me、/learn、/compact、/goal、/schedule、/teamwork、/boost、/browser、/diff、/rewind、/fork、agy --help、clear' }
        ],
        tools: '指令解析器（輸入 / 可展開即時自動補全）',
        context: '0 tokens（未送出模型請求）',
        when: '想查完整清單時，在真實終端輸入 /help 或 agy --help。'
      }),
      commands: {
        '/plan': {
          lines: [
            { cls: 'cmd', text: '> /plan 重構登入驗證並補齊整合測試' },
            { cls: 'meta', text: '[intent] 探索程式碼庫 → 釐清邊界 → 產出可審核的實作計畫' },
            { cls: 'out', text: '  ├─ research subagent：唯讀掃描 src/auth/ 與 tests/（共 18 檔）' },
            { cls: 'out', text: '  ├─ 產出 Artifact：implementation_plan.md（列出目標檔與風險）' },
            { cls: 'ok', text: '  └─ 等待審核：按 Ctrl+R 檢視計畫，確認後按 y 開始修改' }
          ],
          tools: 'read_file · grep_search · write_file (Artifact)',
          context: '低～中（探索完先對齊藍圖，避免寫錯方向重工）',
          when: '跨檔案重構、新功能開發，或你不希望代理直接動手改檔時。'
        },
        '/grill-me': {
          lines: [
            { cls: 'cmd', text: '> /grill-me 設計一套多語系圖片管線' },
            { cls: 'meta', text: '[intent] 一次一題互動訪談，每題附建議選項，先收斂規格' },
            { cls: 'out', text: '  Q1/3：目標格式要以 WebP 為主，還是同時輸出 AVIF？' },
            { cls: 'out', text: '       (Recommended) AVIF 優先 + WebP 回退，體積再省 20–35%' },
            { cls: 'ok', text: '  └─ 收斂所有設計決策後，才進入撰碼階段' }
          ],
          tools: 'ask_question（逐題單選／多選）',
          context: '極低（只交換關鍵決策，省去後續大幅返工）',
          when: '需求還很模糊、有多種架構取捨，想讓代理主動逼問盲點時。'
        },
        '/learn': {
          lines: [
            { cls: 'cmd', text: '> /learn 本專案一律用 Bun 與 AVIF，提交前必跑 bun run build' },
            { cls: 'meta', text: '[intent] 將本次對話的修正提煉為持久規則或 Skill 提案' },
            { cls: 'out', text: '  ├─ 掃描既有 AGENTS.md 與 .agents/skills/ 避免重複' },
            { cls: 'out', text: '  ├─ 產生差異提案：更新 AGENTS.md（+4 行）' },
            { cls: 'ok', text: '  └─ 核准後永久生效，下次開啟 agy 自動遵守' }
          ],
          tools: 'read_file · edit_file (AGENTS.md / SKILL.md)',
          context: '極低（把一次性口頭糾正轉成長期資產）',
          when: '剛糾正完代理的習慣，或剛解決一個複雜環境設定不想再講第二次時。'
        },
        '/compact': {
          lines: [
            { cls: 'cmd', text: '> /compact 繼續補完第 4 節的單元測試' },
            { cls: 'meta', text: '[intent] 把冗長歷史壓縮成精煉檢查點，釋放上下文視窗' },
            { cls: 'out', text: '  ├─ 摘要前 42 輪對話 → 保留決策、已改檔案與待辦清單' },
            { cls: 'out', text: '  ├─ Context 使用量：78% ──► 14%（釋放 64% 空間）' },
            { cls: 'ok', text: '  └─ 立刻銜接下一句指令繼續執行' }
          ],
          tools: 'Compaction Checkpoint Engine',
          context: '大幅下降（清掉舊工具輸出雜訊，恢復推理銳利度）',
          when: '完成探索階段、跑完一個里程碑，或 `/context` 顯示視窗變擁擠時。'
        },
        '/goal': {
          lines: [
            { cls: 'cmd', text: '> /goal 修復所有 TypeScript 型別錯誤並讓全套測試綠燈' },
            { cls: 'meta', text: '[intent] 自主長程閉環：修改 → 驗證 → 修正，直到驗證通過' },
            { cls: 'out', text: '  ├─ Iteration 1：修正 6 處型別錯誤 → 執行 bun test（剩 1 失敗）' },
            { cls: 'out', text: '  ├─ Iteration 2：修正邊界條件 → 執行 bun test（48/48 通過）' },
            { cls: 'ok', text: '  └─ 目標已驗證完成，自動停止並回報完整摘要' }
          ],
          tools: 'run_command · edit_file · 自主驗證迴圈',
          context: '中～高（長程任務建議搭配明確的測試或 build 驗證指令）',
          when: '有明確「可驗證完成標準」（測試通過、build 成功）且不想每步手動推一把時。'
        },
        '/schedule': {
          lines: [
            { cls: 'cmd', text: '> /schedule "*/15 * * * *" 檢查 GitHub Actions 部署狀態' },
            { cls: 'meta', text: '[intent] 建立一次性倒數計時器或 Cron 排程（取代 shell sleep）' },
            { cls: 'out', text: '  ├─ 註冊背景排程：cron="*/15 * * * *"（預設含防尖峰抖動）' },
            { cls: 'out', text: '  ├─ 立即釋放主會話，不阻塞你的日常操作' },
            { cls: 'ok', text: '  └─ 到點自動喚醒代理執行檢查，可用 manage_task 隨時取消' }
          ],
          tools: 'schedule · manage_task',
          context: '極低（休眠期零消耗，觸發時才送入高優先通知）',
          when: '定時巡檢部署、輪詢遠端建置，或設定一段時間後的提醒任務時。'
        },
        '/teamwork': {
          lines: [
            { cls: 'cmd', text: '> /teamwork 遷移舊版 API 並同步更新前端與文件' },
            { cls: 'meta', text: '[intent] 啟動多代理協作團隊處理大型長程專案（付費方案）' },
            { cls: 'out', text: '  ├─ 協調者拆解模組並建立共享任務板' },
            { cls: 'out', text: '  ├─ 後端代理、前端代理與驗證代理並行推進' },
            { cls: 'ok', text: '  └─ 所有模組整合驗證通過後統一回報交付清單' }
          ],
          tools: 'Multi-Agent Team Orchestrator',
          context: '各自獨立（每位隊員享有乾淨視窗，互不汙染）',
          when: '橫跨前後端、測試與文件的大型里程碑，需要多角色並行分工時。'
        },
        '/boost': {
          lines: [
            { cls: 'cmd', text: '> /boost 排查分散式快取在高併發下的偶發競態條件' },
            { cls: 'meta', text: '[intent] 啟動隨選多代理深度推理迴圈（付費方案）' },
            { cls: 'out', text: '  ├─ 多視角假設生成：鎖順序、TTL 雪崩、序列化重試' },
            { cls: 'out', text: '  ├─ 交叉審核與反例推演 → 鎖定根因與最小修補方案' },
            { cls: 'ok', text: '  └─ 輸出高信心診斷報告與可重現驗證步驟' }
          ],
          tools: 'Multi-Agent Deep Reasoning Loop',
          context: '中～高（專注於高難度架構設計與頑固 Bug 根因分析）',
          when: '遇到棘手架構決策、演算法瓶頸或深層併發 Bug，需要多角度嚴謹審查時。'
        },
        '/browser': {
          lines: [
            { cls: 'cmd', text: '> /browser 檢查 /blog/ 頁面在手機與桌面版是否破版' },
            { cls: 'meta', text: '[intent] 委派獨立 browser SubAgent 透過 Chrome DevTools MCP 實測' },
            { cls: 'out', text: '  ├─ 連接本機 Chrome（v144+）開啟目標頁面並監聽 Console / Network' },
            { cls: 'out', text: '  ├─ 擷取 1440×900 與 390×844 截圖，確認零水平溢位與零 404' },
            { cls: 'ok', text: '  └─ 回傳截圖與驗證報告給主代理' }
          ],
          tools: 'browser SubAgent · Chrome DevTools MCP',
          context: '獨立隔離（瀏覽器 DOM 與截圖紀錄留在 SubAgent 內）',
          when: '修改 UI 版面、驗證互動元件、抓 Console 錯誤或做真實瀏覽器端到端檢查時。'
        },
        '/diff': {
          lines: [
            { cls: 'cmd', text: '> /diff' },
            { cls: 'meta', text: '[intent] 開啟互動式 Diff 檢視器，逐檔、逐輪檢視修改' },
            { cls: 'out', text: '  M  src/styles/mfig.css           (+148 / -0)' },
            { cls: 'out', text: '  A  public/js/antigravity-cli-demo.js (+312)' },
            { cls: 'ok', text: '  └─ 按 Esc 返回主對話框' }
          ],
          tools: 'TUI Interactive Diff Viewer',
          context: '0 tokens（純本地 TUI 檢視）',
          when: '提交 Git 前快速審查代理到底改了哪些行。'
        },
        '/rewind': {
          lines: [
            { cls: 'cmd', text: '> /rewind' },
            { cls: 'meta', text: '[intent] 將對話與狀態回捲至先前的穩定檢查點（別名 /undo）' },
            { cls: 'out', text: '  ├─ 列出歷史回合清單：#4（重構前穩定版）、#5、#6' },
            { cls: 'ok', text: '  └─ 選取 #4 即可安全倒帶，不必重開整個工作階段' }
          ],
          tools: 'Conversation History Rewind',
          context: '立即恢復至檢查點當下的乾淨上下文',
          when: '代理連改幾步改歪了或把建置弄壞，想一秒回到上一版健康狀態時。'
        },
        '/fork': {
          lines: [
            { cls: 'cmd', text: '> /fork' },
            { cls: 'meta', text: '[intent] 將目前穩定對話複製出一條平行分支（別名 /branch）' },
            { cls: 'out', text: '  ├─ 已建立分支工作階段：conv-branch-02' },
            { cls: 'ok', text: '  └─ 放心做高風險實驗；不滿意隨時用 /resume 切回主線' }
          ],
          tools: 'Session Fork / Branch',
          context: '複製目前基線，原主線完全不受影響',
          when: '不確定架構方案 A 還是方案 B 比較好，想開分支實測比較時。'
        },
        'agy --help': {
          lines: [
            { cls: 'cmd', text: '$ agy --help' },
            { cls: 'out', text: 'Usage: agy [flags]' },
            { cls: 'out', text: '  --mode <accept-edits|auto|plan>   設定本次啟動執行模式' },
            { cls: 'out', text: '  -p, --prompt <text>               非互動 Headless 單次執行' },
            { cls: 'out', text: '  -c, --continue                    接續最近一次對話' },
            { cls: 'out', text: '  --sandbox                         強制在作業系統終端沙箱執行' },
            { cls: 'ok', text: '  --output-format <text|json|stream-json>  腳本化輸出格式' }
          ],
          tools: 'CLI Startup Flags',
          context: '適合放進 CI/CD、Git Hooks 或 Shell Pipeline',
          when: '需要自動審查 git diff、批次產生摘要或指定啟動模式時。'
        }
      }
    },
    'zh-hans': {
      modeLabel: 'AUTO · SANDBOX',
      unknown: (raw) => ({
        lines: [
          { cls: 'cmd', text: `> ${raw}` },
          { cls: 'warn', text: '[agy] 未识别的模拟命令。' },
          { cls: 'meta', text: '可用命令：/plan、/grill-me、/learn、/compact、/goal、/schedule、/teamwork、/boost、/browser、/diff、/rewind、/fork、agy --help、clear' }
        ],
        tools: '命令解析器（输入 / 可展开实时自动补全）',
        context: '0 tokens（未发送模型请求）',
        when: '想查完整清单时，在真实终端输入 /help 或 agy --help。'
      }),
      commands: {
        '/plan': {
          lines: [
            { cls: 'cmd', text: '> /plan 重构登录鉴权并补齐集成测试' },
            { cls: 'meta', text: '[intent] 探索代码库 → 澄清边界 → 生成可审核的实施计划' },
            { cls: 'out', text: '  ├─ research subagent：只读扫描 src/auth/ 与 tests/（共 18 个文件）' },
            { cls: 'out', text: '  ├─ 生成 Artifact：implementation_plan.md（列出目标文件与风险）' },
            { cls: 'ok', text: '  └─ 等待审核：按 Ctrl+R 查看计划，确认后按 y 开始修改' }
          ],
          tools: 'read_file · grep_search · write_file (Artifact)',
          context: '低～中（探索完先对齐蓝图，避免写偏方向返工）',
          when: '跨文件重构、新功能开发，或不希望代理直接动手改文件时。'
        },
        '/grill-me': {
          lines: [
            { cls: 'cmd', text: '> /grill-me 设计一套多语言图片管线' },
            { cls: 'meta', text: '[intent] 一次一题交互访谈，每题附推荐选项，先收敛规格' },
            { cls: 'out', text: '  Q1/3：目标格式以 WebP 为主，还是同时输出 AVIF？' },
            { cls: 'out', text: '       (Recommended) AVIF 优先 + WebP 回退，体积再省 20–35%' },
            { cls: 'ok', text: '  └─ 收敛所有设计决策后，再进入编码阶段' }
          ],
          tools: 'ask_question（逐题单选／多选）',
          context: '极低（只交换关键决策，省去后续大幅返工）',
          when: '需求还比较模糊、存在多种架构取舍，想让代理主动追问盲点时。'
        },
        '/learn': {
          lines: [
            { cls: 'cmd', text: '> /learn 本项目统一使用 Bun 与 AVIF，提交前必跑 bun run build' },
            { cls: 'meta', text: '[intent] 将本轮对话的纠正沉淀为持久规则或 Skill 提案' },
            { cls: 'out', text: '  ├─ 扫描现有 AGENTS.md 与 .agents/skills/ 避免重复' },
            { cls: 'out', text: '  ├─ 生成变更提案：更新 AGENTS.md（+4 行）' },
            { cls: 'ok', text: '  └─ 批准后永久生效，下次启动 agy 自动遵守' }
          ],
          tools: 'read_file · edit_file (AGENTS.md / SKILL.md)',
          context: '极低（把一次性口头纠正转化为长期资产）',
          when: '刚纠正完代理习惯，或刚搞定复杂环境配置不想再讲第二遍时。'
        },
        '/compact': {
          lines: [
            { cls: 'cmd', text: '> /compact 继续补全第 4 节的单元测试' },
            { cls: 'meta', text: '[intent] 把冗长历史压缩成精炼检查点，释放上下文窗口' },
            { cls: 'out', text: '  ├─ 摘要前 42 轮对话 → 保留决策、已改文件与待办列表' },
            { cls: 'out', text: '  ├─ Context 占用：78% ──► 14%（释放 64% 空间）' },
            { cls: 'ok', text: '  └─ 立刻衔接下一句指令继续执行' }
          ],
          tools: 'Compaction Checkpoint Engine',
          context: '大幅下降（清掉旧工具输出噪声，恢复推理敏锐度）',
          when: '完成探索阶段、跑完一个里程碑，或 `/context` 显示窗口拥挤时。'
        },
        '/goal': {
          lines: [
            { cls: 'cmd', text: '> /goal 修复所有 TypeScript 类型错误并让全部测试通过' },
            { cls: 'meta', text: '[intent] 自主长程闭环：修改 → 验证 → 修正，直到验证通过' },
            { cls: 'out', text: '  ├─ Iteration 1：修复 6 处类型错误 → 运行 bun test（剩 1 项失败）' },
            { cls: 'out', text: '  ├─ Iteration 2：修复边界条件 → 运行 bun test（48/48 通过）' },
            { cls: 'ok', text: '  └─ 目标已验证完成，自动停止并汇报完整摘要' }
          ],
          tools: 'run_command · edit_file · 自主验证循环',
          context: '中～高（长程任务建议搭配明确的测试或 build 验证命令）',
          when: '有清晰「可验证完成标准」（测试全绿、build 通过）且不想每步手动催促时。'
        },
        '/schedule': {
          lines: [
            { cls: 'cmd', text: '> /schedule "*/15 * * * *" 检查 GitHub Actions 部署状态' },
            { cls: 'meta', text: '[intent] 创建一次性计时器或 Cron 定时任务（取代 shell sleep）' },
            { cls: 'out', text: '  ├─ 注册后台调度：cron="*/15 * * * *"（默认带防峰值抖动）' },
            { cls: 'out', text: '  ├─ 立即释放主会话，不阻塞你的日常操作' },
            { cls: 'ok', text: '  └─ 到点自动唤醒代理执行检查，可用 manage_task 随时取消' }
          ],
          tools: 'schedule · manage_task',
          context: '极低（休眠期零消耗，触发时才送入高优先通知）',
          when: '定时巡检部署、轮询远程构建，或设定一段时间后的提醒任务时。'
        },
        '/teamwork': {
          lines: [
            { cls: 'cmd', text: '> /teamwork 迁移旧版 API 并同步更新前端与文档' },
            { cls: 'meta', text: '[intent] 启动多代理协作团队处理大型长程项目（付费方案）' },
            { cls: 'out', text: '  ├─ 协调者拆解模块并建立共享任务板' },
            { cls: 'out', text: '  ├─ 后端代理、前端代理与验证代理并行推进' },
            { cls: 'ok', text: '  └─ 所有模块集成验证通过后统一汇报交付清单' }
          ],
          tools: 'Multi-Agent Team Orchestrator',
          context: '各自独立（每位成员拥有干净窗口，互不污染）',
          when: '横跨前后端、测试与文档的大型里程碑，需要多角色并行分工时。'
        },
        '/boost': {
          lines: [
            { cls: 'cmd', text: '> /boost 排查分布式缓存在高并发下的偶发竞态条件' },
            { cls: 'meta', text: '[intent] 启动按需多代理深度推理循环（付费方案）' },
            { cls: 'out', text: '  ├─ 多视角假设生成：锁顺序、TTL 雪崩、序列化重试' },
            { cls: 'out', text: '  ├─ 交叉评审与反例推演 → 锁定根因与最小修补方案' },
            { cls: 'ok', text: '  └─ 输出高置信度诊断报告与可复现验证步骤' }
          ],
          tools: 'Multi-Agent Deep Reasoning Loop',
          context: '中～高（专注于高难度架构设计与顽固 Bug 根因分析）',
          when: '遇到棘手架构决策、算法瓶颈或深层并发 Bug，需要多角度严谨审查时。'
        },
        '/browser': {
          lines: [
            { cls: 'cmd', text: '> /browser 检查 /blog/ 页面在手机与桌面端是否错位' },
            { cls: 'meta', text: '[intent] 委派独立 browser SubAgent 通过 Chrome DevTools MCP 实测' },
            { cls: 'out', text: '  ├─ 连接本机 Chrome（v144+）打开目标页面并监听 Console / Network' },
            { cls: 'out', text: '  ├─ 截取 1440×900 与 390×844 截图，确认零水平溢出与零 404' },
            { cls: 'ok', text: '  └─ 返回截图与验证报告给主代理' }
          ],
          tools: 'browser SubAgent · Chrome DevTools MCP',
          context: '独立隔离（浏览器 DOM 与截图记录留在 SubAgent 内）',
          when: '调整 UI 布局、验证交互组件、抓取 Console 报错或做真实浏览器端到端检查时。'
        },
        '/diff': {
          lines: [
            { cls: 'cmd', text: '> /diff' },
            { cls: 'meta', text: '[intent] 打开交互式 Diff 查看器，按文件或回合审阅改动' },
            { cls: 'out', text: '  M  src/styles/mfig.css           (+148 / -0)' },
            { cls: 'out', text: '  A  public/js/antigravity-cli-demo.js (+312)' },
            { cls: 'ok', text: '  └─ 按 Esc 返回主输入框' }
          ],
          tools: 'TUI Interactive Diff Viewer',
          context: '0 tokens（纯本地 TUI 查看）',
          when: 'Git 提交前快速核查代理具体改动了哪些代码行。'
        },
        '/rewind': {
          lines: [
            { cls: 'cmd', text: '> /rewind' },
            { cls: 'meta', text: '[intent] 将对话与状态回滚至先前的稳定检查点（别名 /undo）' },
            { cls: 'out', text: '  ├─ 列出历史回合：#4（重构前稳定版）、#5、#6' },
            { cls: 'ok', text: '  └─ 选择 #4 即可安全倒带，无需重开整个会话' }
          ],
          tools: 'Conversation History Rewind',
          context: '立即恢复至检查点当时的干净上下文',
          when: '代理连改几步走偏或把构建改坏，想一秒回到上一个健康版本时。'
        },
        '/fork': {
          lines: [
            { cls: 'cmd', text: '> /fork' },
            { cls: 'meta', text: '[intent] 将当前稳定对话克隆为一条平行分支（别名 /branch）' },
            { cls: 'out', text: '  ├─ 已创建分支会话：conv-branch-02' },
            { cls: 'ok', text: '  └─ 放心做高风险实验；不满意随时用 /resume 切回主线' }
          ],
          tools: 'Session Fork / Branch',
          context: '复制当前基线，原主线完全不受影响',
          when: '不确定架构方案 A 还是方案 B 更好，想开分支实测对比时。'
        },
        'agy --help': {
          lines: [
            { cls: 'cmd', text: '$ agy --help' },
            { cls: 'out', text: 'Usage: agy [flags]' },
            { cls: 'out', text: '  --mode <accept-edits|auto|plan>   设定本次启动执行模式' },
            { cls: 'out', text: '  -p, --prompt <text>               非交互 Headless 单次执行' },
            { cls: 'out', text: '  -c, --continue                    续接最近一次对话' },
            { cls: 'out', text: '  --sandbox                         强制在操作系统终端沙箱运行' },
            { cls: 'ok', text: '  --output-format <text|json|stream-json>  脚本化输出格式' }
          ],
          tools: 'CLI Startup Flags',
          context: '适合嵌入 CI/CD、Git Hooks 或 Shell Pipeline',
          when: '需要自动审查 git diff、批量生成摘要或指定启动模式时。'
        }
      }
    },
    en: {
      modeLabel: 'AUTO · SANDBOX',
      unknown: (raw) => ({
        lines: [
          { cls: 'cmd', text: `> ${raw}` },
          { cls: 'warn', text: '[agy] Unrecognized simulated command.' },
          { cls: 'meta', text: 'Try: /plan, /grill-me, /learn, /compact, /goal, /schedule, /teamwork, /boost, /browser, /diff, /rewind, /fork, agy --help, clear' }
        ],
        tools: 'Command parser (type / in real agy for live autocomplete)',
        context: '0 tokens (no model request sent)',
        when: 'Run /help inside agy or agy --help in your shell for the full list.'
      }),
      commands: {
        '/plan': {
          lines: [
            { cls: 'cmd', text: '> /plan Refactor auth middleware and add integration tests' },
            { cls: 'meta', text: '[intent] Explore codebase → clarify scope → draft reviewable plan' },
            { cls: 'out', text: '  ├─ research subagent: read-only scan of src/auth/ & tests/ (18 files)' },
            { cls: 'out', text: '  ├─ Artifact written: implementation_plan.md (files, risks, steps)' },
            { cls: 'ok', text: '  └─ Awaiting review: press Ctrl+R to inspect, then y to execute' }
          ],
          tools: 'read_file · grep_search · write_file (Artifact)',
          context: 'Low–Medium (aligns architecture before any edit happens)',
          when: 'Multi-file refactors, new features, or whenever you want approval before edits.'
        },
        '/grill-me': {
          lines: [
            { cls: 'cmd', text: '> /grill-me Design a trilingual image optimization pipeline' },
            { cls: 'meta', text: '[intent] Interactive interview — one question at a time with recommendations' },
            { cls: 'out', text: '  Q1/3: Should inline assets ship as WebP only, or AVIF with WebP fallback?' },
            { cls: 'out', text: '       (Recommended) AVIF first + WebP fallback (20–35% smaller payload)' },
            { cls: 'ok', text: '  └─ Converges on concrete decisions before writing a single line of code' }
          ],
          tools: 'ask_question (structured single / multi-select)',
          context: 'Minimal (surfaces hidden trade-offs upfront, prevents rework)',
          when: 'Requirements are still fuzzy and you want the agent to interrogate edge cases.'
        },
        '/learn': {
          lines: [
            { cls: 'cmd', text: '> /learn Always use Bun + AVIF and run bun run build before finishing' },
            { cls: 'meta', text: '[intent] Convert session corrections into persistent rules or skills' },
            { cls: 'out', text: '  ├─ Inspects existing AGENTS.md & .agents/skills/ to avoid duplicates' },
            { cls: 'out', text: '  ├─ Drafts reviewable diff: update AGENTS.md (+4 lines)' },
            { cls: 'ok', text: '  └─ Persisted across all future agy sessions once approved' }
          ],
          tools: 'read_file · edit_file (AGENTS.md / SKILL.md)',
          context: 'Minimal (turns one-off feedback into permanent team memory)',
          when: 'Right after correcting the agent or solving a tricky local setup once.'
        },
        '/compact': {
          lines: [
            { cls: 'cmd', text: '> /compact Continue implementing section 4 unit tests' },
            { cls: 'meta', text: '[intent] Summarize long history into a crisp compaction checkpoint' },
            { cls: 'out', text: '  ├─ Condenses 42 prior turns → keeps decisions, edited files, next steps' },
            { cls: 'out', text: '  ├─ Context window: 78% ──► 14% (64% reclaimed)' },
            { cls: 'ok', text: '  └─ Immediately resumes with the optional continuation prompt' }
          ],
          tools: 'Compaction Checkpoint Engine',
          context: 'Sharp reduction (drops stale tool logs, restores reasoning focus)',
          when: 'Between exploration and execution, after milestones, or when /context gets crowded.'
        },
        '/goal': {
          lines: [
            { cls: 'cmd', text: '> /goal Fix all TypeScript errors and get the entire test suite green' },
            { cls: 'meta', text: '[intent] Autonomous verification loop until objective is proven complete' },
            { cls: 'out', text: '  ├─ Iteration 1: patched 6 type errors → bun test (1 failure left)' },
            { cls: 'out', text: '  ├─ Iteration 2: fixed edge case → bun test (48/48 passing)' },
            { cls: 'ok', text: '  └─ Goal verified complete; stops cleanly with full diff summary' }
          ],
          tools: 'run_command · edit_file · autonomous verify loop',
          context: 'Medium–High (pair with deterministic tests or build checks)',
          when: 'You have an objective pass/fail check (tests, build) and want hands-free execution.'
        },
        '/schedule': {
          lines: [
            { cls: 'cmd', text: '> /schedule "*/15 * * * *" Check GitHub Actions deploy status' },
            { cls: 'meta', text: '[intent] Register one-shot timer or recurring cron (never shell sleep)' },
            { cls: 'out', text: '  ├─ Scheduled background trigger: cron="*/15 * * * *" (jittered)' },
            { cls: 'out', text: '  ├─ Main session stays free while the timer waits silently' },
            { cls: 'ok', text: '  └─ Wakes agent automatically on trigger; cancel anytime via manage_task' }
          ],
          tools: 'schedule · manage_task',
          context: 'Minimal (zero cost while waiting; high-priority wakeup on trigger)',
          when: 'Monitoring deployments, polling long CI runs, or scheduling recurring checks.'
        },
        '/teamwork': {
          lines: [
            { cls: 'cmd', text: '> /teamwork Migrate legacy API and update frontend + docs in sync' },
            { cls: 'meta', text: '[intent] Launch collaborative multi-agent team for long-horizon work (paid)' },
            { cls: 'out', text: '  ├─ Coordinator partitions deliverables on a shared task board' },
            { cls: 'out', text: '  ├─ Backend, frontend, and verifier agents execute concurrently' },
            { cls: 'ok', text: '  └─ Integrates verified changes into one cohesive release report' }
          ],
          tools: 'Multi-Agent Team Orchestrator',
          context: 'Isolated per teammate (clean windows, zero cross-talk clutter)',
          when: 'Large cross-cutting projects spanning backend, UI, tests, and documentation.'
        },
        '/boost': {
          lines: [
            { cls: 'cmd', text: '> /boost Diagnose rare race condition in distributed cache under load' },
            { cls: 'meta', text: '[intent] On-demand multi-agent deep reasoning loop (paid plans)' },
            { cls: 'out', text: '  ├─ Explores competing hypotheses: lock ordering, TTL stampede, retries' },
            { cls: 'out', text: '  ├─ Cross-examines counterexamples → isolates root cause & minimal fix' },
            { cls: 'ok', text: '  └─ Delivers high-confidence root-cause analysis and reproducer' }
          ],
          tools: 'Multi-Agent Deep Reasoning Loop',
          context: 'Medium–High (built for hard architecture & subtle bug analysis)',
          when: 'Stuck on a gnarly concurrency bug, deep architecture choice, or subtle regression.'
        },
        '/browser': {
          lines: [
            { cls: 'cmd', text: '> /browser Audit /blog/ layout on desktop and mobile viewports' },
            { cls: 'meta', text: '[intent] Delegate live browser audit to isolated browser subagent' },
            { cls: 'out', text: '  ├─ Connects to local Chrome (v144+) via Chrome DevTools MCP' },
            { cls: 'out', text: '  ├─ Captures 1440×900 & 390×844 screenshots; checks console & network' },
            { cls: 'ok', text: '  └─ Returns visual verification artifacts to main session' }
          ],
          tools: 'browser SubAgent · Chrome DevTools MCP',
          context: 'Isolated (DOM snapshots and traces stay inside subagent)',
          when: 'Verifying CSS layout fixes, interactive widgets, console errors, or E2E flows.'
        },
        '/diff': {
          lines: [
            { cls: 'cmd', text: '> /diff' },
            { cls: 'meta', text: '[intent] Open interactive diff viewer across files, turns, and commits' },
            { cls: 'out', text: '  M  src/styles/mfig.css               (+148 / -0)' },
            { cls: 'out', text: '  A  public/js/antigravity-cli-demo.js (+312)' },
            { cls: 'ok', text: '  └─ Press Esc to return to prompt' }
          ],
          tools: 'TUI Interactive Diff Viewer',
          context: '0 tokens (pure local TUI overlay)',
          when: 'Auditing every changed line right before staging or committing.'
        },
        '/rewind': {
          lines: [
            { cls: 'cmd', text: '> /rewind' },
            { cls: 'meta', text: '[intent] Roll back conversation history to a prior stable turn (/undo)' },
            { cls: 'out', text: '  ├─ Turn list: #4 (green build baseline), #5, #6' },
            { cls: 'ok', text: '  └─ Restores turn #4 cleanly without discarding the whole session' }
          ],
          tools: 'Conversation History Rewind',
          context: 'Instant rollback to clean baseline state',
          when: 'A multi-step experiment broke the build and you want to rewind cleanly.'
        },
        '/fork': {
          lines: [
            { cls: 'cmd', text: '> /fork' },
            { cls: 'meta', text: '[intent] Clone current thread into a parallel experimental branch (/branch)' },
            { cls: 'out', text: '  ├─ Created parallel session: conv-branch-02' },
            { cls: 'ok', text: '  └─ Test risky ideas freely; switch back anytime with /resume' }
          ],
          tools: 'Session Fork / Branch',
          context: 'Duplicates baseline while leaving main thread untouched',
          when: 'Comparing two competing implementation approaches without polluting main.'
        },
        'agy --help': {
          lines: [
            { cls: 'cmd', text: '$ agy --help' },
            { cls: 'out', text: 'Usage: agy [flags]' },
            { cls: 'out', text: '  --mode <accept-edits|auto|plan>   Set startup execution mode' },
            { cls: 'out', text: '  -p, --prompt <text>               Run headless one-shot prompt' },
            { cls: 'out', text: '  -c, --continue                    Resume most recent conversation' },
            { cls: 'out', text: '  --sandbox                         Enforce OS terminal sandbox' },
            { cls: 'ok', text: '  --output-format <text|json|stream-json>  Scriptable output format' }
          ],
          tools: 'CLI Startup Flags',
          context: 'Built for CI/CD scripts, Git hooks, and shell pipelines',
          when: 'Automating diff reviews, batch summaries, or custom startup modes.'
        }
      }
    }
  };

  document.querySelectorAll('[data-agy-terminal]').forEach((root) => {
    const lang = root.dataset.lang || 'en';
    const dict = TERMINAL_DATA[lang] || TERMINAL_DATA.en;
    const screen = root.querySelector('[data-agy-screen]');
    const chips = root.querySelectorAll('[data-agy-cmd]');
    const form = root.querySelector('[data-agy-form]');
    const input = root.querySelector('[data-agy-input]');
    const toolsOut = root.querySelector('[data-agy-out="tools"]');
    const ctxOut = root.querySelector('[data-agy-out="context"]');
    const whenOut = root.querySelector('[data-agy-out="when"]');

    let timers = [];
    const clearTimers = () => {
      timers.forEach((id) => clearTimeout(id));
      timers = [];
    };

    const renderCommand = (rawInput) => {
      const trimmed = (rawInput || '').trim();
      if (!trimmed) return;
      clearTimers();

      if (trimmed.toLowerCase() === 'clear') {
        if (screen) screen.innerHTML = '';
        chips.forEach((btn) => btn.setAttribute('aria-pressed', 'false'));
        return;
      }

      const key = trimmed.startsWith('agy')
        ? 'agy --help'
        : trimmed.split(/\s+/)[0].toLowerCase();
      const entry = dict.commands[key] || dict.unknown(trimmed);

      chips.forEach((btn) => {
        btn.setAttribute('aria-pressed', String(btn.dataset.agyCmd === key));
      });

      if (screen) {
        screen.innerHTML = '';
        const instant = prefersReduced();
        entry.lines.forEach((line, idx) => {
          const appendLine = () => {
            const p = document.createElement('p');
            p.className = `agy-line agy-line--${line.cls}`;
            p.textContent = line.text;
            screen.appendChild(p);
            screen.scrollTop = screen.scrollHeight;
          };
          if (instant) {
            appendLine();
          } else {
            timers.push(setTimeout(appendLine, idx * 75));
          }
        });
      }

      if (toolsOut) toolsOut.textContent = entry.tools;
      if (ctxOut) ctxOut.textContent = entry.context;
      if (whenOut) whenOut.textContent = entry.when;
    };

    chips.forEach((btn) => {
      btn.addEventListener('click', () => {
        const cmd = btn.dataset.agyCmd;
        if (input) input.value = cmd;
        renderCommand(cmd);
      });
    });

    if (form && input) {
      form.addEventListener('submit', (ev) => {
        ev.preventDefault();
        renderCommand(input.value);
      });
    }

    renderCommand('/plan');
  });

  /* ═══════════════════════════════════════════════════════════════
     LAB #2 — Customization Precedence & Discovery Inspector
     Matches agy-customizations/SKILL.md loading priority (1 → 5)
     ═══════════════════════════════════════════════════════════════ */
  const PRECEDENCE_META = {
    'zh-hant': {
      winnerTag: '最高優先（衝突時勝出）',
      emptyStack: '目前未啟用任何客製化層：agy 將僅以預設通用行為運作。',
      emptyPaths: '# 尚未啟用任何層級 — 請在左側勾選至少一個客製化來源。',
      budgetLabel: (tok) => `規則上下文預算估算：${tok.toLocaleString()} / 20,000 tokens`,
      layers: {
        agentsMd: {
          rankWeight: 1,
          name: 'Workspace AGENTS.md / GEMINI.md',
          mode: 'INLINE · always_on',
          tokens: 1850,
          paths: ['./AGENTS.md', './GEMINI.md  (由 CWD 一路向上遍歷至 .git 根目錄)'],
          note: '# [P1] 強制載入：單檔上限 24 KB，依解析路徑自動去重'
        },
        workspaceRules: {
          rankWeight: 2,
          name: 'Workspace Rules (.agents/rules/*.md)',
          mode: 'always_on / model_decision',
          tokens: 1400,
          paths: ['.agents/rules/*.md', '.agents/rules.json'],
          note: '# [P1] 團隊共用規則：可設 model_decision 按需觸發，不撐爆上下文'
        },
        projectSkills: {
          rankWeight: 3,
          name: 'Project Skills (.agents/skills/*/SKILL.md)',
          mode: 'PROGRESSIVE · metadata',
          tokens: 320,
          paths: ['.agents/skills/<name>/SKILL.md', '.agents/skills.json (顯式宣告 P2)'],
          note: '# [P1–P2] 漸進揭露：平時僅注入 name + description，觸發才讀全文'
        },
        globalConfig: {
          rankWeight: 4,
          name: 'User Global Config (~/.gemini/config/)',
          mode: 'MACHINE-LOCAL · P3',
          tokens: 900,
          paths: ['~/.gemini/config/', '~/.gemini/antigravity-cli/settings.json'],
          note: '# [P3] 本機全域設定：套用至所有專案，若與專案同名會被 P1/P2 覆寫'
        },
        builtinSkills: {
          rankWeight: 5,
          name: 'Built-in Skills & Plugins',
          mode: 'MOUNTED · 免計預算',
          tokens: 0,
          paths: ['builtin:antigravity-guide', 'builtin:agy-customizations'],
          note: '# [P4] 內建技能以名稱掛載，內建規則不扣減 20,000-token 規則預算'
        },
        mcpServers: {
          rankWeight: 6,
          name: 'MCP Servers (mcp_config.json)',
          mode: 'EXTERNAL TOOLS',
          tokens: 650,
          paths: ['.agents/mcp_config.json', '~/.gemini/config/mcp_config.json'],
          note: '# [TOOLS] 透過 MCP 連接外部資料庫、瀏覽器 DevTools 與企業 API'
        }
      }
    },
    'zh-hans': {
      winnerTag: '最高优先（冲突时胜出）',
      emptyStack: '当前未启用任何自定义层：agy 将仅以默认通用行为运行。',
      emptyPaths: '# 尚未启用任何层级 — 请在左侧勾选至少一个自定义来源。',
      budgetLabel: (tok) => `规则上下文预算估算：${tok.toLocaleString()} / 20,000 tokens`,
      layers: {
        agentsMd: {
          rankWeight: 1,
          name: 'Workspace AGENTS.md / GEMINI.md',
          mode: 'INLINE · always_on',
          tokens: 1850,
          paths: ['./AGENTS.md', './GEMINI.md  (从 CWD 向上遍历至 .git 根目录)'],
          note: '# [P1] 强制加载：单文件上限 24 KB，按解析路径自动去重'
        },
        workspaceRules: {
          rankWeight: 2,
          name: 'Workspace Rules (.agents/rules/*.md)',
          mode: 'always_on / model_decision',
          tokens: 1400,
          paths: ['.agents/rules/*.md', '.agents/rules.json'],
          note: '# [P1] 团队共享规则：可设 model_decision 按需触发，避免撑爆上下文'
        },
        projectSkills: {
          rankWeight: 3,
          name: 'Project Skills (.agents/skills/*/SKILL.md)',
          mode: 'PROGRESSIVE · metadata',
          tokens: 320,
          paths: ['.agents/skills/<name>/SKILL.md', '.agents/skills.json (显式声明 P2)'],
          note: '# [P1–P2] 渐进披露：平时仅注入 name + description，触发才读全文'
        },
        globalConfig: {
          rankWeight: 4,
          name: 'User Global Config (~/.gemini/config/)',
          mode: 'MACHINE-LOCAL · P3',
          tokens: 900,
          paths: ['~/.gemini/config/', '~/.gemini/antigravity-cli/settings.json'],
          note: '# [P3] 本机全局配置：作用于所有项目，同名冲突时会被 P1/P2 覆盖'
        },
        builtinSkills: {
          rankWeight: 5,
          name: 'Built-in Skills & Plugins',
          mode: 'MOUNTED · 免计预算',
          tokens: 0,
          paths: ['builtin:antigravity-guide', 'builtin:agy-customizations'],
          note: '# [P4] 内置技能按名称挂载，内置规则不扣减 20,000-token 规则预算'
        },
        mcpServers: {
          rankWeight: 6,
          name: 'MCP Servers (mcp_config.json)',
          mode: 'EXTERNAL TOOLS',
          tokens: 650,
          paths: ['.agents/mcp_config.json', '~/.gemini/config/mcp_config.json'],
          note: '# [TOOLS] 通过 MCP 接入外部数据库、浏览器 DevTools 与企业 API'
        }
      }
    },
    en: {
      winnerTag: 'HIGHEST · WINS CONFLICTS',
      emptyStack: 'No customization layers enabled: agy runs with default general-purpose behavior.',
      emptyPaths: '# No layers enabled — toggle at least one source on the left.',
      budgetLabel: (tok) => `Estimated Context Footprint: ${tok.toLocaleString()} / 20,000 rules budget`,
      layers: {
        agentsMd: {
          rankWeight: 1,
          name: 'Workspace AGENTS.md / GEMINI.md',
          mode: 'INLINE · always_on',
          tokens: 1850,
          paths: ['./AGENTS.md', './GEMINI.md  (walks up from CWD to .git root)'],
          note: '# [P1] Always loaded: 24 KB per-file cap, deduplicated by resolved path'
        },
        workspaceRules: {
          rankWeight: 2,
          name: 'Workspace Rules (.agents/rules/*.md)',
          mode: 'always_on / model_decision',
          tokens: 1400,
          paths: ['.agents/rules/*.md', '.agents/rules.json'],
          note: '# [P1] Team rules checked into Git; model_decision loads only when relevant'
        },
        projectSkills: {
          rankWeight: 3,
          name: 'Project Skills (.agents/skills/*/SKILL.md)',
          mode: 'PROGRESSIVE · metadata',
          tokens: 320,
          paths: ['.agents/skills/<name>/SKILL.md', '.agents/skills.json (Declared P2)'],
          note: '# [P1–P2] Progressive disclosure: injects name + description until activated'
        },
        globalConfig: {
          rankWeight: 4,
          name: 'User Global Config (~/.gemini/config/)',
          mode: 'MACHINE-LOCAL · P3',
          tokens: 900,
          paths: ['~/.gemini/config/', '~/.gemini/antigravity-cli/settings.json'],
          note: '# [P3] Machine-wide defaults; overridden by workspace P1/P2 on name clash'
        },
        builtinSkills: {
          rankWeight: 5,
          name: 'Built-in Skills & Plugins',
          mode: 'MOUNTED · budget-exempt',
          tokens: 0,
          paths: ['builtin:antigravity-guide', 'builtin:agy-customizations'],
          note: '# [P4] Mounted by name; built-in rules do not count toward the 20k budget'
        },
        mcpServers: {
          rankWeight: 6,
          name: 'MCP Servers (mcp_config.json)',
          mode: 'EXTERNAL TOOLS',
          tokens: 650,
          paths: ['.agents/mcp_config.json', '~/.gemini/config/mcp_config.json'],
          note: '# [TOOLS] Connects external databases, Chrome DevTools, and internal APIs'
        }
      }
    }
  };

  document.querySelectorAll('[data-agy-precedence]').forEach((root) => {
    const lang = root.dataset.lang || 'en';
    const meta = PRECEDENCE_META[lang] || PRECEDENCE_META.en;
    const checks = root.querySelectorAll('input[data-agy-layer]');
    const stackEl = root.querySelector('[data-agy-stack]');
    const winnerEl = root.querySelector('[data-agy-winner]');
    const pathsPre = root.querySelector('[data-agy-paths]');
    const budgetText = root.querySelector('[data-agy-budget-text]');
    const budgetFill = root.querySelector('[data-agy-budget-fill]');
    const presetBtns = root.querySelectorAll('[data-agy-preset]');

    const render = () => {
      const active = [];
      checks.forEach((input) => {
        const key = input.dataset.agyLayer;
        const row = input.closest('.agy-toggle-row');
        if (row) row.classList.toggle('is-active', input.checked);
        if (input.checked && meta.layers[key]) {
          active.push({ key, ...meta.layers[key] });
        }
      });

      active.sort((a, b) => a.rankWeight - b.rankWeight);

      if (stackEl) {
        stackEl.innerHTML = '';
        if (active.length === 0) {
          const empty = document.createElement('div');
          empty.className = 'agy-stack-item';
          empty.textContent = meta.emptyStack;
          stackEl.appendChild(empty);
        } else {
          active.forEach((item, idx) => {
            const div = document.createElement('div');
            div.className = `agy-stack-item${idx === 0 ? ' agy-stack-item--winner' : ''}`;
            const rank = document.createElement('span');
            rank.className = 'agy-stack-rank';
            rank.textContent = `#${idx + 1}`;
            const name = document.createElement('span');
            name.className = 'agy-stack-name';
            name.textContent = item.name;
            const mode = document.createElement('span');
            mode.className = 'agy-stack-mode';
            mode.textContent = item.mode;
            div.appendChild(rank);
            div.appendChild(name);
            div.appendChild(mode);
            stackEl.appendChild(div);
          });
        }
      }

      if (winnerEl) {
        winnerEl.textContent = active.length > 0 ? meta.winnerTag : '—';
      }

      if (pathsPre) {
        if (active.length === 0) {
          pathsPre.textContent = meta.emptyPaths;
        } else {
          const lines = [];
          active.forEach((item) => {
            lines.push(item.note);
            item.paths.forEach((p) => lines.push(`  → ${p}`));
          });
          pathsPre.textContent = lines.join('\n');
        }
      }

      const totalTokens = active.reduce((sum, item) => sum + item.tokens, 0);
      const pct = Math.min(100, Math.round((totalTokens / 20000) * 100));
      if (budgetText) budgetText.textContent = meta.budgetLabel(totalTokens);
      if (budgetFill) budgetFill.style.width = `${pct}%`;
    };

    checks.forEach((input) => input.addEventListener('change', render));

    presetBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        const preset = btn.dataset.agyPreset;
        checks.forEach((input) => {
          const k = input.dataset.agyLayer;
          if (preset === 'full') {
            input.checked = true;
          } else if (preset === 'solo') {
            input.checked = k === 'agentsMd' || k === 'projectSkills' || k === 'builtinSkills';
          }
        });
        render();
      });
    });

    render();
  });
})();
