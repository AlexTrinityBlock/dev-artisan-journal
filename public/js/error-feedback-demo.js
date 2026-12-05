(function () {
  const I18N = {
    en: {
      eyebrow: "INTERACTIVE SIMULATOR // 384K CONTEXT & OUTPUT CEILING",
      title: "SVG Room Task: From Blind Retry Loop to Multi-Edit Recovery",
      subtitle: "Compare how an agent behaves under a 384k token ceiling when given opaque API errors, a one-off human prompt warning, or automated tool-message feedback.",
      modes: [
        { id: "opaque", label: "1. Opaque Error + Blind Retry" },
        { id: "prompt", label: "2. Prompt Warning (Giant Write)" },
        { id: "translated", label: "3. Tool-Message + Multi-Edit" }
      ],
      btnStep: "Next Step",
      btnPlay: "Auto Play",
      btnPause: "Pause",
      btnReset: "Reset",
      meterLabel: "384K TOKEN BUDGET METER",
      segContext: "Context",
      segThinking: "Thinking",
      segOutput: "Output",
      ceilingLabel: "384k Limit",
      rawTitle: "RAW VENDOR API PAYLOAD",
      transTitle: "SURFACED TOOL-MESSAGE FEEDBACK (TO AGENT)",
      previewTitle: "LIVE MINI SVG ROOM PREVIEW",
      stepPrefix: "STEP",
      statusRunning: "RUNNING",
      statusCrash: "CRASHED // LOOPING",
      statusOk: "COMPLETED // BOUNDED",
      scenarios: {
        opaque: [
          {
            label: "Turn 1 · Deep Thinking",
            desc: "Agent tries to compute full isometric projection matrices and every desk/bookshelf coordinate inside its thinking block.",
            ctx: 38, think: 346, out: 0, status: "running",
            raw: "Request in flight… thinking tokens climbing toward 384k ceiling.",
            trans: "[No harness feedback yet — agent is unaware of remaining budget.]",
            roomStage: "empty"
          },
          {
            label: "Turn 1 · Opaque API Crash",
            desc: "The 384k budget is exhausted mid-thought. The vendor returns an opaque 400 error; the harness drops it without translating.",
            ctx: 38, think: 346, out: 0, status: "crash",
            raw: "{\n  \"error\": {\n    \"code\": \"API_ERR_400\",\n    \"type\": \"invalid_request_error\",\n    \"message\": \"Upstream context/budget exceeded (384000)\"\n  }\n}",
            trans: "[SILENT FAILURE] Agent receives generic retry signal with ZERO explanation of why it crashed.",
            roomStage: "crash"
          },
          {
            label: "Turn 2 · Blind Retry Loop",
            desc: "Having zero idea why Turn 1 failed, the agent repeats the exact same one-shot isometric plan and crashes again.",
            ctx: 42, think: 342, out: 0, status: "crash",
            raw: "API_ERR_400 (Repeat #2) — identical 384k exhaustion.",
            trans: "[DEADLOCK] 1. Human sees error -> 2. Human must manually intervene -> 3. Agent finally adapts.",
            roomStage: "crash"
          }
        ],
        prompt: [
          {
            label: "Turn 1 · Human Warns Agent",
            desc: "The author tells the agent in the prompt: 'Stop overthinking in thought—write directly to room.svg.'",
            ctx: 44, think: 48, out: 0, status: "running",
            raw: "Prompt injection applied: 'Avoid long thinking, write SVG directly.'",
            trans: "[MANUAL PROMPT] Agent skips heavy thinking and prepares a single giant write_file('room.svg') call.",
            roomStage: "empty"
          },
          {
            label: "Turn 1 · Single Giant Write Overflow",
            desc: "Because it still tries to emit the entire intricate room in one write_file payload, it hits the input/output token ceiling mid-stream.",
            ctx: 44, think: 48, out: 292, status: "crash",
            raw: "{\n  \"error\": {\n    \"code\": \"max_tokens_exceeded\",\n    \"message\": \"Single tool call payload + context exceeded 384k limit\"\n  }\n}",
            trans: "[UNTRANSLATED] Agent stopped overthinking, but wasn't told to split the file into incremental edits.",
            roomStage: "truncated"
          }
        ],
        translated: [
          {
            label: "Turn 1 · Intercept & Translate",
            desc: "Harness catches the overflow, translates the vendor code into plain English, and injects a tool_message recommending multi-edit.",
            ctx: 44, think: 32, out: 18, status: "running",
            raw: "Intercepted: max_tokens_exceeded (384k ceiling)",
            trans: "tool_message: \"384k context/output ceiling hit. Do NOT write the full SVG in one call. First write_file() a structural skeleton, then use edit_file() to add each room object one by one.\"",
            roomStage: "empty"
          },
          {
            label: "Turn 2 · write_file (Skeleton)",
            desc: "Agent reads the translated tool_message and writes a lightweight SVG room skeleton (walls, floor, window frame).",
            ctx: 52, think: 28, out: 46, status: "running",
            raw: "200 OK · write_file('room.svg') -> 46k tokens",
            trans: "tool_message: \"Skeleton saved (126k / 384k used). Proceed with edit_file() for the next object.\"",
            roomStage: "skeleton"
          },
          {
            label: "Turn 3 · edit_file (Desk & Monitor)",
            desc: "Agent patches in the isometric desk and monitor via a focused edit_file diff.",
            ctx: 68, think: 24, out: 34, status: "running",
            raw: "200 OK · edit_file('room.svg', target='<!-- desk -->') -> 34k tokens",
            trans: "tool_message: \"Desk added (126k / 384k active). Budget healthy.\"",
            roomStage: "desk"
          },
          {
            label: "Turn 4 · edit_file (Bookshelf & Lamp)",
            desc: "Agent completes the bookshelf and desk lamp in bounded incremental edits—zero crashes, zero human rescue.",
            ctx: 82, think: 22, out: 38, status: "ok",
            raw: "200 OK · edit_file('room.svg', target='<!-- lighting -->') -> 38k tokens",
            trans: "tool_message: \"All 4 layers complete. Peak usage 142k / 384k (37%). Task succeeded.\"",
            roomStage: "complete"
          }
        ]
      }
    },
    "zh-hant": {
      eyebrow: "互動模擬器 // 384K 上下文與輸出上限",
      title: "SVG 房間繪製任務：從盲目重試死循環到分段編輯恢復",
      subtitle: "對比 Agent 在 384k token 上限下，面對「不透明 API 報錯」、「人工單次提示警告」與「自動化 Tool-Message 翻譯反饋」時的行為差異。",
      modes: [
        { id: "opaque", label: "1. 不透明報錯＋盲目重試" },
        { id: "prompt", label: "2. 僅提示警告（單次寫入爆表）" },
        { id: "translated", label: "3. Tool-Message 翻譯＋分段編輯" }
      ],
      btnStep: "下一步",
      btnPlay: "自動播放",
      btnPause: "暫停",
      btnReset: "重置",
      meterLabel: "384K TOKEN 預算儀表",
      segContext: "上下文",
      segThinking: "思考",
      segOutput: "輸出",
      ceilingLabel: "384k 上限",
      rawTitle: "原始供應商 API 回傳",
      transTitle: "注入給 AGENT 的 TOOL-MESSAGE 反饋",
      previewTitle: "即時 MINI SVG 房間預覽",
      stepPrefix: "步驟",
      statusRunning: "執行中",
      statusCrash: "崩潰 // 死循環",
      statusOk: "完成 // 預算受控",
      scenarios: {
        opaque: [
          {
            label: "第 1 輪 · 過度思考",
            desc: "Agent 試圖在思考階段一次算完等軸測投影數學與複雜書桌細節，思考 token 迅速逼近上限。",
            ctx: 38, think: 346, out: 0, status: "running",
            raw: "請求執行中…思考 token 正逼近 384k 上限。",
            trans: "[尚無環境反饋 — Agent 完全不知道剩餘預算。]",
            roomStage: "empty"
          },
          {
            label: "第 1 輪 · 不透明 API 崩潰",
            desc: "384k 預算在思考途中耗盡，供應商回傳不透明的 400 錯誤，Harness 未做翻譯直接吞掉。",
            ctx: 38, think: 346, out: 0, status: "crash",
            raw: "{\n  \"error\": {\n    \"code\": \"API_ERR_400\",\n    \"type\": \"invalid_request_error\",\n    \"message\": \"Upstream context/budget exceeded (384000)\"\n  }\n}",
            trans: "[靜默失敗] Agent 只收到重試訊號，完全不知道自己為何崩潰。",
            roomStage: "crash"
          },
          {
            label: "第 2 輪 · 盲目重試死循環",
            desc: "因為不知道上次為何失敗，Agent 用完全相同的一步到位計劃重試，再次撞牆崩潰。",
            ctx: 42, think: 342, out: 0, status: "crash",
            raw: "API_ERR_400（第 2 次重複）— 完全相同的 384k 耗盡。",
            trans: "[死循環] 1. 人類看到報錯 -> 2. 人類手動提示 Agent -> 3. Agent 才懂得修正。",
            roomStage: "crash"
          }
        ],
        prompt: [
          {
            label: "第 1 輪 · 人類在 Prompt 提醒",
            desc: "作者在 Prompt 中直接告訴 Agent：「別在思考裡撐爆預算，直接寫入 room.svg。」",
            ctx: 44, think: 48, out: 0, status: "running",
            raw: "已套用人工提示：「避免冗長思考，直接輸出 SVG 檔案。」",
            trans: "[人工提示] Agent 跳過過度思考，改為準備一次巨大的 write_file('room.svg') 呼叫。",
            roomStage: "empty"
          },
          {
            label: "第 1 輪 · 單次巨量寫入再度爆表",
            desc: "雖然不再把內容塞在思考裡，但一次寫入整個精緻房間的 Payload 仍超過輸入/輸出上限而截斷崩潰。",
            ctx: 44, think: 48, out: 292, status: "crash",
            raw: "{\n  \"error\": {\n    \"code\": \"max_tokens_exceeded\",\n    \"message\": \"Single tool call payload + context exceeded 384k limit\"\n  }\n}",
            trans: "[未翻譯錯誤] Agent 停止了過度思考，但沒收到「拆分成多次分段編輯」的明確建議。",
            roomStage: "truncated"
          }
        ],
        translated: [
          {
            label: "第 1 輪 · 攔截並翻譯錯誤",
            desc: "Harness 攔截超限錯誤，將供應商代碼翻譯為白話原因，並透過 tool_message 建議分段編輯策略。",
            ctx: 44, think: 32, out: 18, status: "running",
            raw: "已攔截：max_tokens_exceeded（觸及 384k 上限）",
            trans: "tool_message：「已達 384k 上下文/輸出上限。請勿單次寫入完整 SVG；請先用 write_file() 建立結構骨架，再用 edit_file() 逐一加入房間物件。」",
            roomStage: "empty"
          },
          {
            label: "第 2 輪 · write_file（房間骨架）",
            desc: "Agent 看懂 tool_message 後，先寫入輕量的 SVG 房間骨架（牆面、地板、窗框）。",
            ctx: 52, think: 28, out: 46, status: "running",
            raw: "200 OK · write_file('room.svg') -> 46k tokens",
            trans: "tool_message：「骨架已儲存（目前 126k / 384k）。請繼續用 edit_file() 加入下一個物件。」",
            roomStage: "skeleton"
          },
          {
            label: "第 3 輪 · edit_file（書桌與螢幕）",
            desc: "Agent 透過精簡的 edit_file 差異補丁，在房間內加入等軸測書桌與螢幕。",
            ctx: 68, think: 24, out: 34, status: "running",
            raw: "200 OK · edit_file('room.svg', target='<!-- desk -->') -> 34k tokens",
            trans: "tool_message：「書桌已加入（活躍 126k / 384k），預算充裕。」",
            roomStage: "desk"
          },
          {
            label: "第 4 輪 · edit_file（書架與檯燈）",
            desc: "Agent 在受控預算內完成書架與檯燈照明，全程零崩潰、無需人類介入救援。",
            ctx: 82, think: 22, out: 38, status: "ok",
            raw: "200 OK · edit_file('room.svg', target='<!-- lighting -->') -> 38k tokens",
            trans: "tool_message：「4 個圖層全數完成，峰值僅 142k / 384k（37%）。任務成功。」",
            roomStage: "complete"
          }
        ]
      }
    },
    "zh-hans": {
      eyebrow: "交互模拟器 // 384K 上下文与输出上限",
      title: "SVG 房间绘制任务：从盲目重试死循环到分段编辑恢复",
      subtitle: "对比 Agent 在 384k token 上限下，面对“不透明 API 报错”、“人工单次提示警告”与“自动化 Tool-Message 翻译反馈”时的行为差异。",
      modes: [
        { id: "opaque", label: "1. 不透明报错＋盲目重试" },
        { id: "prompt", label: "2. 仅提示警告（单次写入爆表）" },
        { id: "translated", label: "3. Tool-Message 翻译＋分段编辑" }
      ],
      btnStep: "下一步",
      btnPlay: "自动播放",
      btnPause: "暂停",
      btnReset: "重置",
      meterLabel: "384K TOKEN 预算仪表",
      segContext: "上下文",
      segThinking: "思考",
      segOutput: "输出",
      ceilingLabel: "384k 上限",
      rawTitle: "原始供应商 API 返回",
      transTitle: "注入给 AGENT 的 TOOL-MESSAGE 反馈",
      previewTitle: "实时 MINI SVG 房间预览",
      stepPrefix: "步骤",
      statusRunning: "执行中",
      statusCrash: "崩溃 // 死循环",
      statusOk: "完成 // 预算受控",
      scenarios: {
        opaque: [
          {
            label: "第 1 轮 · 过度思考",
            desc: "Agent 试图在思考阶段一次算完等轴测投影数学与复杂书桌细节，思考 token 迅速逼近上限。",
            ctx: 38, think: 346, out: 0, status: "running",
            raw: "请求执行中…思考 token 正逼近 384k 上限。",
            trans: "[尚无环境反馈 — Agent 完全不知道剩余预算。]",
            roomStage: "empty"
          },
          {
            label: "第 1 轮 · 不透明 API 崩溃",
            desc: "384k 预算在思考途中耗尽，供应商返回不透明的 400 错误，Harness 未做翻译直接吞掉。",
            ctx: 38, think: 346, out: 0, status: "crash",
            raw: "{\n  \"error\": {\n    \"code\": \"API_ERR_400\",\n    \"type\": \"invalid_request_error\",\n    \"message\": \"Upstream context/budget exceeded (384000)\"\n  }\n}",
            trans: "[静默失败] Agent 只收到重试信号，完全不知道自己为何崩溃。",
            roomStage: "crash"
          },
          {
            label: "第 2 轮 · 盲目重试死循环",
            desc: "因为不知道上次为何失败，Agent 用完全相同的一步到位计划重试，再次撞墙崩溃。",
            ctx: 42, think: 342, out: 0, status: "crash",
            raw: "API_ERR_400（第 2 次重复）— 完全相同的 384k 耗尽。",
            trans: "[死循环] 1. 人类看到报错 -> 2. 人类手动提示 Agent -> 3. Agent 才懂得修正。",
            roomStage: "crash"
          }
        ],
        prompt: [
          {
            label: "第 1 轮 · 人类在 Prompt 提醒",
            desc: "作者在 Prompt 中直接告诉 Agent：“别在思考里撑爆预算，直接写入 room.svg。”",
            ctx: 44, think: 48, out: 0, status: "running",
            raw: "已应用人工提示：“避免冗长思考，直接输出 SVG 文件。”",
            trans: "[人工提示] Agent 跳过过度思考，改为准备一次巨大的 write_file('room.svg') 调用。",
            roomStage: "empty"
          },
          {
            label: "第 1 轮 · 单次巨量写入再度爆表",
            desc: "虽然不再把内容塞在思考里，但一次写入整个精致房间的 Payload 仍超过输入/输出上限而截断崩溃。",
            ctx: 44, think: 48, out: 292, status: "crash",
            raw: "{\n  \"error\": {\n    \"code\": \"max_tokens_exceeded\",\n    \"message\": \"Single tool call payload + context exceeded 384k limit\"\n  }\n}",
            trans: "[未翻译错误] Agent 停止了过度思考，但没收到“拆分成多次分段编辑”的明确建议。",
            roomStage: "truncated"
          }
        ],
        translated: [
          {
            label: "第 1 轮 · 拦截并翻译错误",
            desc: "Harness 拦截超限错误，将供应商代码翻译为白话原因，并通过 tool_message 建议分段编辑策略。",
            ctx: 44, think: 32, out: 18, status: "running",
            raw: "已拦截：max_tokens_exceeded（触及 384k 上限）",
            trans: "tool_message：“已达 384k 上下文/输出上限。请勿单次写入完整 SVG；请先用 write_file() 建立结构骨架，再用 edit_file() 逐一加入房间物件。”",
            roomStage: "empty"
          },
          {
            label: "第 2 轮 · write_file（房间骨架）",
            desc: "Agent 看懂 tool_message 后，先写入轻量的 SVG 房间骨架（墙面、地板、窗框）。",
            ctx: 52, think: 28, out: 46, status: "running",
            raw: "200 OK · write_file('room.svg') -> 46k tokens",
            trans: "tool_message：“骨架已保存（目前 126k / 384k）。请继续用 edit_file() 加入下一个物件。”",
            roomStage: "skeleton"
          },
          {
            label: "第 3 轮 · edit_file（书桌与屏幕）",
            desc: "Agent 通过精简的 edit_file 差异补丁，在房间内加入等轴测书桌与屏幕。",
            ctx: 68, think: 24, out: 34, status: "running",
            raw: "200 OK · edit_file('room.svg', target='<!-- desk -->') -> 34k tokens",
            trans: "tool_message：“书桌已加入（活跃 126k / 384k），预算充裕。”",
            roomStage: "desk"
          },
          {
            label: "第 4 轮 · edit_file（书架与台灯）",
            desc: "Agent 在受控预算内完成书架与台灯照明，全程零崩溃、无需人类介入救援。",
            ctx: 82, think: 22, out: 38, status: "ok",
            raw: "200 OK · edit_file('room.svg', target='<!-- lighting -->') -> 38k tokens",
            trans: "tool_message：“4 个图层全数完成，峰值仅 142k / 384k（37%）。任务成功。”",
            roomStage: "complete"
          }
        ]
      }
    }
  };

  function renderRoomSvg(stage) {
    if (stage === "empty") {
      return '<svg viewBox="0 0 260 190" class="tef-room-svg" aria-label="Empty room canvas"><rect x="1" y="1" width="258" height="188" fill="none" stroke="currentColor" stroke-opacity="0.18" stroke-dasharray="4 4"/><text x="130" y="99" text-anchor="middle" font-size="11" font-family="monospace" fill="currentColor" opacity="0.5">WAITING FOR WRITE_FILE…</text></svg>';
    }
    if (stage === "crash") {
      return '<svg viewBox="0 0 260 190" class="tef-room-svg" aria-label="Crashed room generation"><rect x="1" y="1" width="258" height="188" fill="none" stroke="currentColor" stroke-width="1.4" stroke-dasharray="5 3"/><line x1="20" y1="20" x2="240" y2="170" stroke="currentColor" stroke-opacity="0.25" stroke-width="1"/><line x1="240" y1="20" x2="20" y2="170" stroke="currentColor" stroke-opacity="0.25" stroke-width="1"/><text x="130" y="92" text-anchor="middle" font-size="11" font-weight="700" font-family="monospace" fill="currentColor">384K THOUGHT OVERFLOW</text><text x="130" y="110" text-anchor="middle" font-size="10" font-family="monospace" fill="currentColor" opacity="0.7">0 BYTES WRITTEN</text></svg>';
    }
    if (stage === "truncated") {
      return '<svg viewBox="0 0 260 190" class="tef-room-svg" aria-label="Truncated room SVG"><g transform="translate(130, 112) scale(0.45)"><polygon points="0,120 -180,30 0,-60 180,30" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="6 4"/><polyline points="-180,30 -180,-150 0,-240" fill="none" stroke="currentColor" stroke-width="2"/></g><text x="130" y="172" text-anchor="middle" font-size="10" font-weight="700" font-family="monospace" fill="currentColor">TRUNCATED // OUTPUT CEILING</text></svg>';
    }

    const parts = [];
    // Skeleton: floor + walls + window
    parts.push('<polygon points="0,120 -180,30 0,-60 180,30" fill="#F7F6F1" stroke="#141414" stroke-width="2.2"/>');
    parts.push('<polygon points="-180,30 -180,-150 0,-240 0,-60" fill="#E4E3DC" stroke="#141414" stroke-width="2.2"/>');
    parts.push('<polygon points="0,-60 0,-240 180,-150 180,30" fill="#F7F6F1" stroke="#141414" stroke-width="2.2"/>');
    parts.push('<polygon points="55,-165 135,-125 135,-45 55,-85" fill="#F0EFEB" stroke="#141414" stroke-width="1.8"/>');
    parts.push('<line x1="95" y1="-145" x2="95" y2="-65" stroke="#141414" stroke-width="1.4"/>');
    parts.push('<line x1="55" y1="-125" x2="135" y2="-85" stroke="#141414" stroke-width="1.4"/>');

    if (stage === "desk" || stage === "complete") {
      parts.push('<polygon points="-45,45 45,0 95,25 5,70" fill="#141414"/>');
      parts.push('<polygon points="-45,45 5,70 5,82 -45,57" fill="#4A4944"/>');
      parts.push('<polygon points="5,70 95,25 95,37 5,82" fill="#777772"/>');
      parts.push('<line x1="-40" y1="57" x2="-40" y2="95" stroke="#141414" stroke-width="2.6"/>');
      parts.push('<line x1="5" y1="82" x2="5" y2="118" stroke="#141414" stroke-width="2.6"/>');
      parts.push('<line x1="90" y1="37" x2="90" y2="75" stroke="#141414" stroke-width="2.6"/>');
      parts.push('<polygon points="-5,35 35,15 35,-15 -5,5" fill="#F7F6F1" stroke="#141414" stroke-width="2"/>');
    }

    if (stage === "complete") {
      parts.push('<polygon points="-150,-10 -95,-38 -95,-145 -150,-118" fill="#141414" stroke="#141414" stroke-width="1.8"/>');
      parts.push('<line x1="-150" y1="-46" x2="-95" y2="-74" stroke="#F7F6F1" stroke-width="1.8"/>');
      parts.push('<line x1="-150" y1="-82" x2="-95" y2="-110" stroke="#F7F6F1" stroke-width="1.8"/>');
      parts.push('<line x1="55" y1="22" x2="55" y2="-10" stroke="#141414" stroke-width="2.4"/>');
      parts.push('<polygon points="43,-10 67,-10 61,-24 49,-24" fill="#141414"/>');
      parts.push('<line x1="40" y1="-2" x2="28" y2="14" stroke="#141414" stroke-width="1.4" stroke-dasharray="3 3"/>');
      parts.push('<line x1="70" y1="-2" x2="82" y2="14" stroke="#141414" stroke-width="1.4" stroke-dasharray="3 3"/>');
    }

    return '<svg viewBox="0 0 260 190" class="tef-room-svg" aria-label="Progressive isometric SVG room"><g transform="translate(130, 124) scale(0.45)">' + parts.join("") + "</g></svg>";
  }

  function mountDemo(root) {
    const langAttr = root.getAttribute("data-lang") || "en";
    const t = I18N[langAttr] || I18N.en;

    let mode = "opaque";
    let stepIdx = 0;
    let timer = null;

    function stopTimer() {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    }

    function render() {
      const steps = t.scenarios[mode];
      if (stepIdx >= steps.length) stepIdx = steps.length - 1;
      const cur = steps[stepIdx];
      const total = cur.ctx + cur.think + cur.out;
      const pctCtx = Math.min(100, (cur.ctx / 384) * 100);
      const pctThink = Math.min(100 - pctCtx, (cur.think / 384) * 100);
      const pctOut = Math.min(100 - pctCtx - pctThink, (cur.out / 384) * 100);

      const statusText =
        cur.status === "crash"
          ? t.statusCrash
          : cur.status === "ok"
          ? t.statusOk
          : t.statusRunning;

      root.innerHTML =
        '<div class="tef-card">' +
        '  <div class="tef-head">' +
        '    <div>' +
        '      <div class="tef-eyebrow">' + t.eyebrow + "</div>" +
        '      <h3 class="tef-title">' + t.title + "</h3>" +
        '      <p class="tef-sub">' + t.subtitle + "</p>" +
        "    </div>" +
        '    <span class="tef-status is-' + cur.status + '">' + statusText + "</span>" +
        "  </div>" +
        '  <div class="tef-tabs" role="tablist">' +
        t.modes
          .map(function (m) {
            return (
              '<button type="button" class="tef-tab' +
              (m.id === mode ? " is-active" : "") +
              '" data-mode="' +
              m.id +
              '">' +
              m.label +
              "</button>"
            );
          })
          .join("") +
        "  </div>" +
        '  <div class="tef-controls">' +
        '    <div class="tef-step-info">' +
        '      <span class="tef-step-badge">' + t.stepPrefix + " " + (stepIdx + 1) + " / " + steps.length + "</span>" +
        '      <strong class="tef-step-label">' + cur.label + "</strong>" +
        "    </div>" +
        '    <div class="tef-btns">' +
        '      <button type="button" class="tef-btn" data-act="step">' + t.btnStep + "</button>" +
        '      <button type="button" class="tef-btn" data-act="play">' + (timer ? t.btnPause : t.btnPlay) + "</button>" +
        '      <button type="button" class="tef-btn" data-act="reset">' + t.btnReset + "</button>" +
        "    </div>" +
        "  </div>" +
        '  <p class="tef-desc">' + cur.desc + "</p>" +
        '  <div class="tef-meter-wrap">' +
        '    <div class="tef-meter-head">' +
        '      <span>' + t.meterLabel + "</span>" +
        '      <span class="tef-meter-num">' + total + "k / 384k (" + Math.round((total / 384) * 100) + "%)</span>" +
        "    </div>" +
        '    <div class="tef-meter-track">' +
        '      <div class="tef-seg tef-seg-ctx" style="width:' + pctCtx.toFixed(1) + '%"></div>' +
        '      <div class="tef-seg tef-seg-think" style="width:' + pctThink.toFixed(1) + '%"></div>' +
        '      <div class="tef-seg tef-seg-out" style="width:' + pctOut.toFixed(1) + '%"></div>' +
        "    </div>" +
        '    <div class="tef-meter-legend">' +
        '      <span><i class="tef-dot is-ctx"></i>' + t.segContext + ": " + cur.ctx + "k</span>" +
        '      <span><i class="tef-dot is-think"></i>' + t.segThinking + ": " + cur.think + "k</span>" +
        '      <span><i class="tef-dot is-out"></i>' + t.segOutput + ": " + cur.out + "k</span>" +
        '      <span class="tef-ceiling">' + t.ceilingLabel + "</span>" +
        "    </div>" +
        "  </div>" +
        '  <div class="tef-grid">' +
        '    <div class="tef-panel">' +
        '      <div class="tef-panel-head">' + t.rawTitle + "</div>" +
        '      <pre class="tef-pre">' + cur.raw.replace(/</g, "&lt;") + "</pre>" +
        '      <div class="tef-panel-head is-spaced">' + t.transTitle + "</div>" +
        '      <div class="tef-trans-box is-' + cur.status + '">' + cur.trans.replace(/</g, "&lt;") + "</div>" +
        "    </div>" +
        '    <div class="tef-panel tef-preview-panel">' +
        '      <div class="tef-panel-head">' + t.previewTitle + "</div>" +
        '      <div class="tef-room-frame">' + renderRoomSvg(cur.roomStage) + "</div>" +
        "    </div>" +
        "  </div>" +
        "</div>";

      root.querySelectorAll(".tef-tab").forEach(function (btn) {
        btn.addEventListener("click", function () {
          stopTimer();
          mode = btn.getAttribute("data-mode");
          stepIdx = 0;
          render();
        });
      });

      root.querySelectorAll(".tef-btn").forEach(function (btn) {
        btn.addEventListener("click", function () {
          const act = btn.getAttribute("data-act");
          if (act === "step") {
            stopTimer();
            stepIdx = (stepIdx + 1) % steps.length;
            render();
          } else if (act === "reset") {
            stopTimer();
            stepIdx = 0;
            render();
          } else if (act === "play") {
            if (timer) {
              stopTimer();
              render();
            } else {
              timer = setInterval(function () {
                const list = t.scenarios[mode];
                if (stepIdx < list.length - 1) {
                  stepIdx += 1;
                  render();
                } else {
                  stopTimer();
                  render();
                }
              }, 1600);
              render();
            }
          }
        });
      });
    }

    render();
  }

  function init() {
    document.querySelectorAll(".tef-demo").forEach(mountDemo);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
