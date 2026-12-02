(() => {
  'use strict';

  const SLA_SECONDS = 20.0;
  const SIM_SPEED = 10; // 10x real-time -> 20s SLA runs in ~2.0s wall time

  const SCENARIO_ORDER = ['http_5xx', 'pod_oom', 'cpu_throttle'];
  const AGENT_COUNTS = [1, 3, 5];
  const TIMEOUT_OPTIONS = [12, 15, 18];

  const I18N = {
    en: {
      kicker: 'Interactive Simulator · Speculative Parallelism & Async Distillation',
      badge: '20s SLA · PROMETHEUS VERIFIED',
      title: 'Real-Time Query Agent Simulator',
      sub: 'Compare single-agent sequential execution against speculative parallel agents, live Prometheus verification, timeout straggler dropping, and background KB distillation.',
      scenarioLabel: 'PromQL Scenario',
      agentsLabel: 'Parallel Agents (N)',
      timeoutLabel: 'Per-Agent Timeout',
      kbLabel: 'KB RAG State',
      kbCold: 'Cold (0 examples)',
      kbWarm: (count) => `Warm (${count} Verified KB)`,
      runBtn: 'Run 20s SLA Simulation',
      runningBtn: 'Simulating...',
      resetBtn: 'Reset',
      slaBarTitle: '20.0s SLA Timeline',
      timeoutMarker: (t) => `Timeout ${t}s`,
      statusReady: 'READY',
      statusRunning: 'RUNNING',
      statusMet: 'SLA MET ✓',
      statusBreached: 'SLA BREACHED ✗',
      metricFirstLabel: 'First Verified Answer',
      metricFirstNoteMet: 'Returned to user before 20s SLA',
      metricFirstNoteFail: 'No verified PromQL within SLA',
      metricFirstNoteIdle: 'Waiting for simulation run',
      metricAgentsLabel: 'Agents Verified / Dropped',
      metricAgentsNote: (n) => `${n} speculative lane${n > 1 ? 's' : ''} configured`,
      metricKbLabel: 'Verified KB State',
      metricKbNoteCold: 'No prior PromQL examples in RAG',
      metricKbNoteWarm: (c) => `${c} distilled quer${c === 1 ? 'y' : 'ies'} injected into prompt`,
      lanesTitle: 'Speculative Agent Lanes & Prometheus Verification',
      laneAgent: (i) => `Agent ${i}`,
      laneBadges: {
        IDLE: 'IDLE',
        PENDING: 'PENDING',
        SYNTAX_ERR: 'SYNTAX ERR',
        EMPTY_RESULT: 'EMPTY RESULT',
        TIMEOUT_DROPPED: 'TIMEOUT DROPPED',
        VERIFIED: 'VERIFIED ✓',
      },
      onlineTitle: 'Online Response (Critical Path)',
      onlineIdle: 'Press "Run 20s SLA Simulation" to race speculative agents against the 20s SLA.',
      onlineFail: (t) =>
        `SLA Failure: No agent produced a verified non-empty PromQL result before the ${t}s timeout / 20.0s SLA. Increase N or warm the KB.`,
      onlineSuccess: (agentIdx, sec, promql, preview) =>
        `Agent ${agentIdx} won at ${sec.toFixed(1)}s — verified against Prometheus: ${preview}`,
      bgTitle: 'Background Async Loop (Off Critical Path)',
      bgSteps: [
        { key: 'probe', label: '1. Probe Prometheus Schema & Cardinality' },
        { key: 'validate', label: '2. Validate Optimal Canonical PromQL' },
        { key: 'commit', label: '3. Commit to Verified Query KB' },
      ],
      bgStepStatus: {
        wait: 'QUEUED',
        active: 'RUNNING',
        done: 'COMMITTED ✓',
      },
      kbListTitle: 'Verified Query Knowledge Base',
      kbEmpty: 'Knowledge Base is empty (Cold Start). Run a simulation to trigger background distillation.',
      kbEntryMeta: (lat, hits) => `Canonical · ${lat.toFixed(1)}s verified · ${hits}x distilled`,
      footLeft: 'Speculative Parallelism + Direct Verification + Async Distillation',
      footRight: (n, t, kb) => `N=${n} · Timeout=${t}s · ${kb}`,
      scenarios: {
        http_5xx: {
          title: 'P99 latency & 5xx error rate by service over 5m',
          short: 'P99 + 5xx Rate (5m)',
          preview: 'api-gw p99=412ms (5xx=1.8%), checkout p99=289ms (5xx=0.4%)',
          canonicalPromql:
            'histogram_quantile(0.99, sum by (service, le) (rate(http_request_duration_seconds_bucket[5m])))',
          coldLanes: [
            {
              strategy: 'Naive Histogram',
              promql: 'histogram_quantile(0.99, rate(http_requests_duration_bucket{status=~"5.."}[5m]))',
              finishAt: 16.6,
              outcome: 'EMPTY_RESULT',
              note: '0 series: missing `le` in sum by() & wrong metric name',
            },
            {
              strategy: 'Regex Label Guess',
              promql: 'histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m]))) /',
              finishAt: 7.4,
              outcome: 'SYNTAX_ERR',
              note: 'PromQL 400: unexpected trailing "/" operator',
            },
            {
              strategy: 'Dual-Metric Join',
              promql: 'histogram_quantile(0.99, sum by (service, le) (rate(http_request_duration_seconds_bucket[5m])))',
              finishAt: 9.8,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 18 active service series returned',
            },
            {
              strategy: 'Rate-Window Probe',
              promql: 'sum by (service) (rate(http_requests_total{code=~"5.."}[5m])) / sum by (service) (rate(http_requests_total[5m]))',
              finishAt: 8.1,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 12 error-ratio series returned',
            },
            {
              strategy: 'Full-Range Scan',
              promql: 'histogram_quantile(0.99, sum by (service, pod, le) (rate(http_request_duration_seconds_bucket[30m])))',
              finishAt: 19.4,
              outcome: 'TIMEOUT_DROPPED',
              note: 'High-cardinality pod label scan exceeded timeout — dropped',
            },
          ],
          warmLanes: [
            {
              strategy: 'KB-Guided Quantile',
              promql: 'histogram_quantile(0.99, sum by (service, le) (rate(http_request_duration_seconds_bucket[5m])))',
              finishAt: 4.3,
              outcome: 'VERIFIED',
              note: 'RAG KB hit · Prometheus 200 OK · 18 series in 4.3s',
            },
            {
              strategy: 'KB-Guided 5xx Ratio',
              promql: 'sum by (service) (rate(http_requests_total{code=~"5.."}[5m])) / sum by (service) (rate(http_requests_total[5m]))',
              finishAt: 3.6,
              outcome: 'VERIFIED',
              note: 'RAG KB hit · Prometheus 200 OK · 12 series in 3.6s',
            },
            {
              strategy: 'Sub-Window Check',
              promql: 'histogram_quantile(0.99, sum by (service, le) (irate(http_request_duration_seconds_bucket[2m])))',
              finishAt: 5.2,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 18 series (irate variant)',
            },
            {
              strategy: 'Legacy Label Check',
              promql: 'sum by (app) (rate(http_server_requests_5xx[5m]))',
              finishAt: 5.9,
              outcome: 'EMPTY_RESULT',
              note: '0 series: `app` label deprecated in favor of `service`',
            },
            {
              strategy: 'Wide Cardinality Probe',
              promql: 'histogram_quantile(0.99, sum by (service, instance, le) (rate(http_request_duration_seconds_bucket[15m])))',
              finishAt: 13.8,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · slower per-instance breakdown',
            },
          ],
        },
        pod_oom: {
          title: 'Containers OOMKilled in prod-k8s in the last 1h',
          short: 'OOMKilled Pods (1h)',
          preview: '3 containers OOMKilled: billing-worker (2), redis-cache (1)',
          canonicalPromql:
            'sum by (namespace, pod, container) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[1h])) > 0',
          coldLanes: [
            {
              strategy: 'Naive Status Gauge',
              promql: 'kube_pod_container_status_terminated_reason{reason="OOMKilled", env="prod-k8s"}',
              finishAt: 16.2,
              outcome: 'EMPTY_RESULT',
              note: '0 series: label is `cluster="prod-k8s"`, not `env`',
            },
            {
              strategy: 'Unbalanced Filter',
              promql: 'sum by (pod) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled"}[1h)] > 0',
              finishAt: 6.9,
              outcome: 'SYNTAX_ERR',
              note: 'PromQL 400: mismatched bracket `[1h)]`',
            },
            {
              strategy: 'Cluster-Scoped Increase',
              promql: 'sum by (namespace, pod, container) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[1h])) > 0',
              finishAt: 10.4,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 3 OOMKilled container series',
            },
            {
              strategy: 'Last-State Join',
              promql: 'kube_pod_container_status_last_terminated_reason{reason="OOMKilled", cluster="prod-k8s"} == 1',
              finishAt: 8.6,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 3 active OOMKilled flags',
            },
            {
              strategy: 'Full Cluster Scan',
              promql: 'count_over_time(kube_pod_container_status_terminated_reason{reason=~".*OOM.*"}[6h:1m])',
              finishAt: 19.1,
              outcome: 'TIMEOUT_DROPPED',
              note: 'Subquery regex scan exceeded timeout — dropped',
            },
          ],
          warmLanes: [
            {
              strategy: 'KB-Guided Increase',
              promql: 'sum by (namespace, pod, container) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[1h])) > 0',
              finishAt: 4.1,
              outcome: 'VERIFIED',
              note: 'RAG KB hit · Prometheus 200 OK · 3 series in 4.1s',
            },
            {
              strategy: 'KB-Guided Last-State',
              promql: 'kube_pod_container_status_last_terminated_reason{reason="OOMKilled", cluster="prod-k8s"} == 1',
              finishAt: 3.5,
              outcome: 'VERIFIED',
              note: 'RAG KB hit · Prometheus 200 OK · 3 series in 3.5s',
            },
            {
              strategy: 'Namespace Breakdown',
              promql: 'sum by (namespace) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[1h])) > 0',
              finishAt: 4.8,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 2 namespaces impacted',
            },
            {
              strategy: 'Wrong Reason Case',
              promql: 'kube_pod_container_status_terminated_reason{reason="oomkilled", cluster="prod-k8s"}',
              finishAt: 5.5,
              outcome: 'EMPTY_RESULT',
              note: '0 series: PromQL label match is case-sensitive',
            },
            {
              strategy: '24h Subquery Probe',
              promql: 'max_over_time(kube_pod_container_status_last_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[24h:5m])',
              finishAt: 13.2,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · slower 24h range scan',
            },
          ],
        },
        cpu_throttle: {
          title: 'Top 5 throttled CPU pods excluding kube-system',
          short: 'Top 5 CPU Throttled',
          preview: 'search-idx-7b (42.1%), ml-rerank-2f (31.4%), ingest-09 (19.8%)',
          canonicalPromql:
            'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system", container!=""}[5m])) / sum by (namespace, pod) (rate(container_cpu_cfs_periods_total{namespace!="kube-system", container!=""}[5m])))',
          coldLanes: [
            {
              strategy: 'Unfiltered cAdvisor',
              promql: 'topk(5, rate(container_cpu_cfs_throttled_seconds_total{ns!="kube-system"}[5m]))',
              finishAt: 16.4,
              outcome: 'EMPTY_RESULT',
              note: '0 series: label is `namespace`, not `ns`',
            },
            {
              strategy: 'Missing Paren',
              promql: 'topk(5, sum by (pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system"}[5m])',
              finishAt: 6.5,
              outcome: 'SYNTAX_ERR',
              note: 'PromQL 400: unclosed `topk(` parenthesis',
            },
            {
              strategy: 'CFS Ratio Top-5',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system", container!=""}[5m])) / sum by (namespace, pod) (rate(container_cpu_cfs_periods_total{namespace!="kube-system", container!=""}[5m])))',
              finishAt: 9.4,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · Top 5 throttled pods returned',
            },
            {
              strategy: 'Throttled Seconds Top-5',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_seconds_total{namespace!="kube-system"}[5m])))',
              finishAt: 8.3,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · Top 5 by throttled seconds',
            },
            {
              strategy: 'All-Node Regex Join',
              promql: 'topk(5, sum by (pod, node) (rate(container_cpu_cfs_throttled_periods_total{namespace!~"kube-.*|monitoring"}[15m])))',
              finishAt: 18.9,
              outcome: 'TIMEOUT_DROPPED',
              note: 'Cross-node regex aggregation exceeded timeout — dropped',
            },
          ],
          warmLanes: [
            {
              strategy: 'KB-Guided CFS Ratio',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system", container!=""}[5m])) / sum by (namespace, pod) (rate(container_cpu_cfs_periods_total{namespace!="kube-system", container!=""}[5m])))',
              finishAt: 3.9,
              outcome: 'VERIFIED',
              note: 'RAG KB hit · Prometheus 200 OK · Top 5 in 3.9s',
            },
            {
              strategy: 'KB-Guided Seconds',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_seconds_total{namespace!="kube-system"}[5m])))',
              finishAt: 3.4,
              outcome: 'VERIFIED',
              note: 'RAG KB hit · Prometheus 200 OK · Top 5 in 3.4s',
            },
            {
              strategy: '10m Smooth Window',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system", container!=""}[10m])))',
              finishAt: 5.0,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 10m window variant',
            },
            {
              strategy: 'Deprecated Metric',
              promql: 'topk(5, rate(pod_cpu_throttled_total{namespace!="kube-system"}[5m]))',
              finishAt: 5.7,
              outcome: 'EMPTY_RESULT',
              note: '0 series: `pod_cpu_throttled_total` not exported',
            },
            {
              strategy: 'Per-Container Detail',
              promql: 'topk(5, sum by (namespace, pod, container) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system"}[15m])))',
              finishAt: 13.5,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · container-level breakdown',
            },
          ],
        },
      },
    },
    'zh-hant': {
      kicker: '互動模擬器 · 推測平行執行與非同步知識蒸餾',
      badge: '20s SLA · PROMETHEUS 即時驗證',
      title: '即時查詢 Agent 模擬器',
      sub: '對比單一循序 Agent 與推測平行 Agent（Speculative Parallelism）、Prometheus 即時驗證、逾時斷尾丟棄，以及背景知識庫蒸餾。',
      scenarioLabel: 'PromQL 查詢情境',
      agentsLabel: '平行 Agent 數 (N)',
      timeoutLabel: '單一 Agent 逾時',
      kbLabel: '知識庫 RAG 狀態',
      kbCold: '冷啟動（0 筆範例）',
      kbWarm: (count) => `熱啟動（${count} 筆已驗證 KB）`,
      runBtn: '執行 20s SLA 模擬',
      runningBtn: '模擬執行中...',
      resetBtn: '重設',
      slaBarTitle: '20.0s SLA 時間軸',
      timeoutMarker: (t) => `逾時 ${t}s`,
      statusReady: '就緒',
      statusRunning: '執行中',
      statusMet: '達成 SLA ✓',
      statusBreached: '違反 SLA ✗',
      metricFirstLabel: '首個驗證通過時間',
      metricFirstNoteMet: '於 20s SLA 內回傳有效結果',
      metricFirstNoteFail: 'SLA 內無通過驗證的 PromQL',
      metricFirstNoteIdle: '等待啟動模擬',
      metricAgentsLabel: '通過驗證 / 逾時丟棄',
      metricAgentsNote: (n) => `已配置 ${n} 條推測平行通道`,
      metricKbLabel: '已驗證知識庫狀態',
      metricKbNoteCold: 'RAG 尚無歷史 PromQL 範例',
      metricKbNoteWarm: (c) => `已注入 ${c} 筆蒸餾範例至 Prompt`,
      lanesTitle: '推測平行 Agent 通道與 Prometheus 驗證',
      laneAgent: (i) => `Agent ${i}`,
      laneBadges: {
        IDLE: '待命',
        PENDING: '執行中',
        SYNTAX_ERR: '語法錯誤',
        EMPTY_RESULT: '空結果',
        TIMEOUT_DROPPED: '逾時丟棄',
        VERIFIED: '驗證通過 ✓',
      },
      onlineTitle: '線上即時回應（關鍵路徑）',
      onlineIdle: '點擊「執行 20s SLA 模擬」，觀察多路 Agent 如何在 20 秒 SLA 內競速並驗證 PromQL。',
      onlineFail: (t) =>
        `SLA 失敗：在 ${t}s 逾時與 20.0s SLA 內沒有任何 Agent 產出非空且合法的 PromQL。請提高 N 或預熱知識庫。`,
      onlineSuccess: (agentIdx, sec, promql, preview) =>
        `Agent ${agentIdx} 於 ${sec.toFixed(1)}s 率先勝出 — Prometheus 驗證通過：${preview}`,
      bgTitle: '背景非同步迴圈（非關鍵路徑）',
      bgSteps: [
        { key: 'probe', label: '1. 探測 Prometheus Schema 與基數' },
        { key: 'validate', label: '2. 驗證最佳標準化 PromQL' },
        { key: 'commit', label: '3. 寫入已驗證查詢知識庫' },
      ],
      bgStepStatus: {
        wait: '排隊中',
        active: '處理中',
        done: '已寫入 ✓',
      },
      kbListTitle: '已驗證查詢知識庫（Verified Query KB）',
      kbEmpty: '目前知識庫為空（冷啟動）。執行一次模擬即可觸發背景非同步蒸餾寫入。',
      kbEntryMeta: (lat, hits) => `標準查詢 · 驗證耗時 ${lat.toFixed(1)}s · 蒸餾次數 ${hits}x`,
      footLeft: '推測平行 + 直接驗證 + 背景非同步蒸餾',
      footRight: (n, t, kb) => `N=${n} · 逾時=${t}s · ${kb}`,
      scenarios: {
        http_5xx: {
          title: '過去 5 分鐘各服務的 P99 延遲與 5xx 錯誤率',
          short: 'P99 + 5xx 錯誤率 (5m)',
          preview: 'api-gw p99=412ms (5xx=1.8%), checkout p99=289ms (5xx=0.4%)',
          canonicalPromql:
            'histogram_quantile(0.99, sum by (service, le) (rate(http_request_duration_seconds_bucket[5m])))',
          coldLanes: [
            {
              strategy: '樸素直方圖',
              promql: 'histogram_quantile(0.99, rate(http_requests_duration_bucket{status=~"5.."}[5m]))',
              finishAt: 16.6,
              outcome: 'EMPTY_RESULT',
              note: '0 條時間序列：sum by() 缺少 le 標籤且指標名稱錯誤',
            },
            {
              strategy: '正則標籤猜測',
              promql: 'histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m]))) /',
              finishAt: 7.4,
              outcome: 'SYNTAX_ERR',
              note: 'PromQL 400：結尾多餘的 "/" 運算子',
            },
            {
              strategy: '雙指標關聯',
              promql: 'histogram_quantile(0.99, sum by (service, le) (rate(http_request_duration_seconds_bucket[5m])))',
              finishAt: 9.8,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 回傳 18 條服務延遲序列',
            },
            {
              strategy: '錯誤率探測',
              promql: 'sum by (service) (rate(http_requests_total{code=~"5.."}[5m])) / sum by (service) (rate(http_requests_total[5m]))',
              finishAt: 8.1,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 回傳 12 條 5xx 比率序列',
            },
            {
              strategy: '全量高基數掃描',
              promql: 'histogram_quantile(0.99, sum by (service, pod, le) (rate(http_request_duration_seconds_bucket[30m])))',
              finishAt: 19.4,
              outcome: 'TIMEOUT_DROPPED',
              note: '包含 pod 高基數標籤掃描超過逾時門檻 — 已丟棄',
            },
          ],
          warmLanes: [
            {
              strategy: 'KB 引導分位數',
              promql: 'histogram_quantile(0.99, sum by (service, le) (rate(http_request_duration_seconds_bucket[5m])))',
              finishAt: 4.3,
              outcome: 'VERIFIED',
              note: '命中 RAG 知識庫 · Prometheus 200 OK · 4.3s 完成',
            },
            {
              strategy: 'KB 引導 5xx 比率',
              promql: 'sum by (service) (rate(http_requests_total{code=~"5.."}[5m])) / sum by (service) (rate(http_requests_total[5m]))',
              finishAt: 3.6,
              outcome: 'VERIFIED',
              note: '命中 RAG 知識庫 · Prometheus 200 OK · 3.6s 完成',
            },
            {
              strategy: '短視窗變體',
              promql: 'histogram_quantile(0.99, sum by (service, le) (irate(http_request_duration_seconds_bucket[2m])))',
              finishAt: 5.2,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 18 條序列（irate 變體）',
            },
            {
              strategy: '舊版標籤嘗試',
              promql: 'sum by (app) (rate(http_server_requests_5xx[5m]))',
              finishAt: 5.9,
              outcome: 'EMPTY_RESULT',
              note: '0 條序列：app 標籤已棄用，現改為 service',
            },
            {
              strategy: '實例細粒度探測',
              promql: 'histogram_quantile(0.99, sum by (service, instance, le) (rate(http_request_duration_seconds_bucket[15m])))',
              finishAt: 13.8,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 較慢的逐實例拆解查詢',
            },
          ],
        },
        pod_oom: {
          title: '過去 1 小時 prod-k8s 發生 OOMKilled 的容器',
          short: 'OOMKilled 容器 (1h)',
          preview: '3 個容器發生 OOMKilled：billing-worker (2)、redis-cache (1)',
          canonicalPromql:
            'sum by (namespace, pod, container) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[1h])) > 0',
          coldLanes: [
            {
              strategy: '樸素狀態查詢',
              promql: 'kube_pod_container_status_terminated_reason{reason="OOMKilled", env="prod-k8s"}',
              finishAt: 16.2,
              outcome: 'EMPTY_RESULT',
              note: '0 條序列：叢集標籤為 cluster="prod-k8s" 而非 env',
            },
            {
              strategy: '括號不匹配',
              promql: 'sum by (pod) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled"}[1h)] > 0',
              finishAt: 6.9,
              outcome: 'SYNTAX_ERR',
              note: 'PromQL 400：括號 [1h)] 語法錯誤',
            },
            {
              strategy: '叢集範圍增量',
              promql: 'sum by (namespace, pod, container) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[1h])) > 0',
              finishAt: 10.4,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 回傳 3 條 OOMKilled 容器序列',
            },
            {
              strategy: '末次終止狀態',
              promql: 'kube_pod_container_status_last_terminated_reason{reason="OOMKilled", cluster="prod-k8s"} == 1',
              finishAt: 8.6,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 回傳 3 條 OOMKilled 狀態標記',
            },
            {
              strategy: '長時段正則掃描',
              promql: 'count_over_time(kube_pod_container_status_terminated_reason{reason=~".*OOM.*"}[6h:1m])',
              finishAt: 19.1,
              outcome: 'TIMEOUT_DROPPED',
              note: '子查詢正則掃描逾時 — 已主動丟棄',
            },
          ],
          warmLanes: [
            {
              strategy: 'KB 引導增量查詢',
              promql: 'sum by (namespace, pod, container) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[1h])) > 0',
              finishAt: 4.1,
              outcome: 'VERIFIED',
              note: '命中 RAG 知識庫 · Prometheus 200 OK · 4.1s 完成',
            },
            {
              strategy: 'KB 引導末次狀態',
              promql: 'kube_pod_container_status_last_terminated_reason{reason="OOMKilled", cluster="prod-k8s"} == 1',
              finishAt: 3.5,
              outcome: 'VERIFIED',
              note: '命中 RAG 知識庫 · Prometheus 200 OK · 3.5s 完成',
            },
            {
              strategy: '命名空間彙總',
              promql: 'sum by (namespace) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[1h])) > 0',
              finishAt: 4.8,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 2 個命名空間受影響',
            },
            {
              strategy: '大小寫錯誤',
              promql: 'kube_pod_container_status_terminated_reason{reason="oomkilled", cluster="prod-k8s"}',
              finishAt: 5.5,
              outcome: 'EMPTY_RESULT',
              note: '0 條序列：PromQL 標籤值區分大小寫',
            },
            {
              strategy: '24h 子查詢探測',
              promql: 'max_over_time(kube_pod_container_status_last_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[24h:5m])',
              finishAt: 13.2,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 較慢的 24 小時範圍掃描',
            },
          ],
        },
        cpu_throttle: {
          title: '排除 kube-system 後 CPU 節流前 5 名 Pod',
          short: 'CPU 節流 Top 5',
          preview: 'search-idx-7b (42.1%), ml-rerank-2f (31.4%), ingest-09 (19.8%)',
          canonicalPromql:
            'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system", container!=""}[5m])) / sum by (namespace, pod) (rate(container_cpu_cfs_periods_total{namespace!="kube-system", container!=""}[5m])))',
          coldLanes: [
            {
              strategy: '簡寫標籤嘗試',
              promql: 'topk(5, rate(container_cpu_cfs_throttled_seconds_total{ns!="kube-system"}[5m]))',
              finishAt: 16.4,
              outcome: 'EMPTY_RESULT',
              note: '0 條序列：標籤名為 namespace 而非 ns',
            },
            {
              strategy: '缺少右括號',
              promql: 'topk(5, sum by (pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system"}[5m])',
              finishAt: 6.5,
              outcome: 'SYNTAX_ERR',
              note: 'PromQL 400：topk( 缺少閉合括號',
            },
            {
              strategy: 'CFS 節流比率 Top-5',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system", container!=""}[5m])) / sum by (namespace, pod) (rate(container_cpu_cfs_periods_total{namespace!="kube-system", container!=""}[5m])))',
              finishAt: 9.4,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 回傳前 5 名節流 Pod',
            },
            {
              strategy: '節流秒數 Top-5',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_seconds_total{namespace!="kube-system"}[5m])))',
              finishAt: 8.3,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 依節流秒數排序前 5 名',
            },
            {
              strategy: '全節點正則聚合',
              promql: 'topk(5, sum by (pod, node) (rate(container_cpu_cfs_throttled_periods_total{namespace!~"kube-.*|monitoring"}[15m])))',
              finishAt: 18.9,
              outcome: 'TIMEOUT_DROPPED',
              note: '跨節點正則聚合逾時 — 已丟棄',
            },
          ],
          warmLanes: [
            {
              strategy: 'KB 引導 CFS 比率',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system", container!=""}[5m])) / sum by (namespace, pod) (rate(container_cpu_cfs_periods_total{namespace!="kube-system", container!=""}[5m])))',
              finishAt: 3.9,
              outcome: 'VERIFIED',
              note: '命中 RAG 知識庫 · Prometheus 200 OK · 3.9s 完成',
            },
            {
              strategy: 'KB 引導節流秒數',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_seconds_total{namespace!="kube-system"}[5m])))',
              finishAt: 3.4,
              outcome: 'VERIFIED',
              note: '命中 RAG 知識庫 · Prometheus 200 OK · 3.4s 完成',
            },
            {
              strategy: '10m 平滑視窗',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system", container!=""}[10m])))',
              finishAt: 5.0,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 10 分鐘視窗變體',
            },
            {
              strategy: '已棄用指標名',
              promql: 'topk(5, rate(pod_cpu_throttled_total{namespace!="kube-system"}[5m]))',
              finishAt: 5.7,
              outcome: 'EMPTY_RESULT',
              note: '0 條序列：未匯出 pod_cpu_throttled_total',
            },
            {
              strategy: '容器細粒度拆解',
              promql: 'topk(5, sum by (namespace, pod, container) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system"}[15m])))',
              finishAt: 13.5,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 容器層級明細',
            },
          ],
        },
      },
    },
    'zh-hans': {
      kicker: '交互模拟器 · 推测并行执行与异步知识蒸馏',
      badge: '20s SLA · PROMETHEUS 实时验证',
      title: '实时查询 Agent 模拟器',
      sub: '对比单一顺序 Agent 与推测并行 Agent（Speculative Parallelism）、Prometheus 实时验证、超时断尾丢弃，以及后台知识库蒸馏。',
      scenarioLabel: 'PromQL 查询场景',
      agentsLabel: '并行 Agent 数 (N)',
      timeoutLabel: '单 Agent 超时',
      kbLabel: '知识库 RAG 状态',
      kbCold: '冷启动（0 条示例）',
      kbWarm: (count) => `热启动（${count} 条已验证 KB）`,
      runBtn: '运行 20s SLA 模拟',
      runningBtn: '模拟运行中...',
      resetBtn: '重置',
      slaBarTitle: '20.0s SLA 时间轴',
      timeoutMarker: (t) => `超时 ${t}s`,
      statusReady: '就绪',
      statusRunning: '运行中',
      statusMet: '达成 SLA ✓',
      statusBreached: '违反 SLA ✗',
      metricFirstLabel: '首个验证通过时间',
      metricFirstNoteMet: '于 20s SLA 内返回有效结果',
      metricFirstNoteFail: 'SLA 内无通过验证的 PromQL',
      metricFirstNoteIdle: '等待启动模拟',
      metricAgentsLabel: '通过验证 / 超时丢弃',
      metricAgentsNote: (n) => `已配置 ${n} 条推测并行通道`,
      metricKbLabel: '已验证知识库状态',
      metricKbNoteCold: 'RAG 尚无历史 PromQL 示例',
      metricKbNoteWarm: (c) => `已注入 ${c} 条蒸馏示例至 Prompt`,
      lanesTitle: '推测并行 Agent 通道与 Prometheus 验证',
      laneAgent: (i) => `Agent ${i}`,
      laneBadges: {
        IDLE: '待命',
        PENDING: '运行中',
        SYNTAX_ERR: '语法错误',
        EMPTY_RESULT: '空结果',
        TIMEOUT_DROPPED: '超时丢弃',
        VERIFIED: '验证通过 ✓',
      },
      onlineTitle: '在线实时响应（关键路径）',
      onlineIdle: '点击“运行 20s SLA 模拟”，观察多路 Agent 如何在 20 秒 SLA 内竞速并验证 PromQL。',
      onlineFail: (t) =>
        `SLA 失败：在 ${t}s 超时与 20.0s SLA 内没有任何 Agent 产出非空且合法的 PromQL。请提高 N 或预热知识库。`,
      onlineSuccess: (agentIdx, sec, promql, preview) =>
        `Agent ${agentIdx} 于 ${sec.toFixed(1)}s 率先胜出 — Prometheus 验证通过：${preview}`,
      bgTitle: '后台异步循环（非关键路径）',
      bgSteps: [
        { key: 'probe', label: '1. 探测 Prometheus Schema 与基数' },
        { key: 'validate', label: '2. 验证最优标准化 PromQL' },
        { key: 'commit', label: '3. 写入已验证查询知识库' },
      ],
      bgStepStatus: {
        wait: '排队中',
        active: '处理中',
        done: '已写入 ✓',
      },
      kbListTitle: '已验证查询知识库（Verified Query KB）',
      kbEmpty: '当前知识库为空（冷启动）。运行一次模拟即可触发后台异步蒸馏写入。',
      kbEntryMeta: (lat, hits) => `标准查询 · 验证耗时 ${lat.toFixed(1)}s · 蒸馏次数 ${hits}x`,
      footLeft: '推测并行 + 直接验证 + 后台异步蒸馏',
      footRight: (n, t, kb) => `N=${n} · 超时=${t}s · ${kb}`,
      scenarios: {
        http_5xx: {
          title: '过去 5 分钟各服务的 P99 延迟与 5xx 错误率',
          short: 'P99 + 5xx 错误率 (5m)',
          preview: 'api-gw p99=412ms (5xx=1.8%), checkout p99=289ms (5xx=0.4%)',
          canonicalPromql:
            'histogram_quantile(0.99, sum by (service, le) (rate(http_request_duration_seconds_bucket[5m])))',
          coldLanes: [
            {
              strategy: '朴素直方图',
              promql: 'histogram_quantile(0.99, rate(http_requests_duration_bucket{status=~"5.."}[5m]))',
              finishAt: 16.6,
              outcome: 'EMPTY_RESULT',
              note: '0 条时间序列：sum by() 缺少 le 标签且指标名称错误',
            },
            {
              strategy: '正则标签猜测',
              promql: 'histogram_quantile(0.99, sum by (le) (rate(http_request_duration_seconds_bucket[5m]))) /',
              finishAt: 7.4,
              outcome: 'SYNTAX_ERR',
              note: 'PromQL 400：结尾多余的 "/" 运算符',
            },
            {
              strategy: '双指标关联',
              promql: 'histogram_quantile(0.99, sum by (service, le) (rate(http_request_duration_seconds_bucket[5m])))',
              finishAt: 9.8,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 返回 18 条服务延迟序列',
            },
            {
              strategy: '错误率探测',
              promql: 'sum by (service) (rate(http_requests_total{code=~"5.."}[5m])) / sum by (service) (rate(http_requests_total[5m]))',
              finishAt: 8.1,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 返回 12 条 5xx 比率序列',
            },
            {
              strategy: '全量高基数扫描',
              promql: 'histogram_quantile(0.99, sum by (service, pod, le) (rate(http_request_duration_seconds_bucket[30m])))',
              finishAt: 19.4,
              outcome: 'TIMEOUT_DROPPED',
              note: '包含 pod 高基数标签扫描超过超时阈值 — 已丢弃',
            },
          ],
          warmLanes: [
            {
              strategy: 'KB 引导分位数',
              promql: 'histogram_quantile(0.99, sum by (service, le) (rate(http_request_duration_seconds_bucket[5m])))',
              finishAt: 4.3,
              outcome: 'VERIFIED',
              note: '命中 RAG 知识库 · Prometheus 200 OK · 4.3s 完成',
            },
            {
              strategy: 'KB 引导 5xx 比率',
              promql: 'sum by (service) (rate(http_requests_total{code=~"5.."}[5m])) / sum by (service) (rate(http_requests_total[5m]))',
              finishAt: 3.6,
              outcome: 'VERIFIED',
              note: '命中 RAG 知识库 · Prometheus 200 OK · 3.6s 完成',
            },
            {
              strategy: '短窗口变体',
              promql: 'histogram_quantile(0.99, sum by (service, le) (irate(http_request_duration_seconds_bucket[2m])))',
              finishAt: 5.2,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 18 条序列（irate 变体）',
            },
            {
              strategy: '旧版标签尝试',
              promql: 'sum by (app) (rate(http_server_requests_5xx[5m]))',
              finishAt: 5.9,
              outcome: 'EMPTY_RESULT',
              note: '0 条序列：app 标签已弃用，现改为 service',
            },
            {
              strategy: '实例细粒度探测',
              promql: 'histogram_quantile(0.99, sum by (service, instance, le) (rate(http_request_duration_seconds_bucket[15m])))',
              finishAt: 13.8,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 较慢的逐实例拆解查询',
            },
          ],
        },
        pod_oom: {
          title: '过去 1 小时 prod-k8s 发生 OOMKilled 的容器',
          short: 'OOMKilled 容器 (1h)',
          preview: '3 个容器发生 OOMKilled：billing-worker (2)、redis-cache (1)',
          canonicalPromql:
            'sum by (namespace, pod, container) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[1h])) > 0',
          coldLanes: [
            {
              strategy: '朴素状态查询',
              promql: 'kube_pod_container_status_terminated_reason{reason="OOMKilled", env="prod-k8s"}',
              finishAt: 16.2,
              outcome: 'EMPTY_RESULT',
              note: '0 条序列：集群标签为 cluster="prod-k8s" 而非 env',
            },
            {
              strategy: '括号不匹配',
              promql: 'sum by (pod) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled"}[1h)] > 0',
              finishAt: 6.9,
              outcome: 'SYNTAX_ERR',
              note: 'PromQL 400：括号 [1h)] 语法错误',
            },
            {
              strategy: '集群范围增量',
              promql: 'sum by (namespace, pod, container) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[1h])) > 0',
              finishAt: 10.4,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 返回 3 条 OOMKilled 容器序列',
            },
            {
              strategy: '末次终止状态',
              promql: 'kube_pod_container_status_last_terminated_reason{reason="OOMKilled", cluster="prod-k8s"} == 1',
              finishAt: 8.6,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 返回 3 条 OOMKilled 状态标记',
            },
            {
              strategy: '长时段正则扫描',
              promql: 'count_over_time(kube_pod_container_status_terminated_reason{reason=~".*OOM.*"}[6h:1m])',
              finishAt: 19.1,
              outcome: 'TIMEOUT_DROPPED',
              note: '子查询正则扫描超时 — 已主动丢弃',
            },
          ],
          warmLanes: [
            {
              strategy: 'KB 引导增量查询',
              promql: 'sum by (namespace, pod, container) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[1h])) > 0',
              finishAt: 4.1,
              outcome: 'VERIFIED',
              note: '命中 RAG 知识库 · Prometheus 200 OK · 4.1s 完成',
            },
            {
              strategy: 'KB 引导末次状态',
              promql: 'kube_pod_container_status_last_terminated_reason{reason="OOMKilled", cluster="prod-k8s"} == 1',
              finishAt: 3.5,
              outcome: 'VERIFIED',
              note: '命中 RAG 知识库 · Prometheus 200 OK · 3.5s 完成',
            },
            {
              strategy: '命名空间汇总',
              promql: 'sum by (namespace) (increase(kube_pod_container_status_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[1h])) > 0',
              finishAt: 4.8,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 2 个命名空间受影响',
            },
            {
              strategy: '大小写错误',
              promql: 'kube_pod_container_status_terminated_reason{reason="oomkilled", cluster="prod-k8s"}',
              finishAt: 5.5,
              outcome: 'EMPTY_RESULT',
              note: '0 条序列：PromQL 标签值区分大小写',
            },
            {
              strategy: '24h 子查询探测',
              promql: 'max_over_time(kube_pod_container_status_last_terminated_reason{reason="OOMKilled", cluster="prod-k8s"}[24h:5m])',
              finishAt: 13.2,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 较慢的 24 小时范围扫描',
            },
          ],
        },
        cpu_throttle: {
          title: '排除 kube-system 后 CPU 节流前 5 名 Pod',
          short: 'CPU 节流 Top 5',
          preview: 'search-idx-7b (42.1%), ml-rerank-2f (31.4%), ingest-09 (19.8%)',
          canonicalPromql:
            'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system", container!=""}[5m])) / sum by (namespace, pod) (rate(container_cpu_cfs_periods_total{namespace!="kube-system", container!=""}[5m])))',
          coldLanes: [
            {
              strategy: '简写标签尝试',
              promql: 'topk(5, rate(container_cpu_cfs_throttled_seconds_total{ns!="kube-system"}[5m]))',
              finishAt: 16.4,
              outcome: 'EMPTY_RESULT',
              note: '0 条序列：标签名为 namespace 而非 ns',
            },
            {
              strategy: '缺少右括号',
              promql: 'topk(5, sum by (pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system"}[5m])',
              finishAt: 6.5,
              outcome: 'SYNTAX_ERR',
              note: 'PromQL 400：topk( 缺少闭合括号',
            },
            {
              strategy: 'CFS 节流比率 Top-5',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system", container!=""}[5m])) / sum by (namespace, pod) (rate(container_cpu_cfs_periods_total{namespace!="kube-system", container!=""}[5m])))',
              finishAt: 9.4,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 返回前 5 名节流 Pod',
            },
            {
              strategy: '节流秒数 Top-5',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_seconds_total{namespace!="kube-system"}[5m])))',
              finishAt: 8.3,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 按节流秒数排序前 5 名',
            },
            {
              strategy: '全节点正则聚合',
              promql: 'topk(5, sum by (pod, node) (rate(container_cpu_cfs_throttled_periods_total{namespace!~"kube-.*|monitoring"}[15m])))',
              finishAt: 18.9,
              outcome: 'TIMEOUT_DROPPED',
              note: '跨节点正则聚合超时 — 已丢弃',
            },
          ],
          warmLanes: [
            {
              strategy: 'KB 引导 CFS 比率',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system", container!=""}[5m])) / sum by (namespace, pod) (rate(container_cpu_cfs_periods_total{namespace!="kube-system", container!=""}[5m])))',
              finishAt: 3.9,
              outcome: 'VERIFIED',
              note: '命中 RAG 知识库 · Prometheus 200 OK · 3.9s 完成',
            },
            {
              strategy: 'KB 引导节流秒数',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_seconds_total{namespace!="kube-system"}[5m])))',
              finishAt: 3.4,
              outcome: 'VERIFIED',
              note: '命中 RAG 知识库 · Prometheus 200 OK · 3.4s 完成',
            },
            {
              strategy: '10m 平滑窗口',
              promql: 'topk(5, sum by (namespace, pod) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system", container!=""}[10m])))',
              finishAt: 5.0,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 10 分钟窗口变体',
            },
            {
              strategy: '已弃用指标名',
              promql: 'topk(5, rate(pod_cpu_throttled_total{namespace!="kube-system"}[5m]))',
              finishAt: 5.7,
              outcome: 'EMPTY_RESULT',
              note: '0 条序列：未导出 pod_cpu_throttled_total',
            },
            {
              strategy: '容器细粒度拆解',
              promql: 'topk(5, sum by (namespace, pod, container) (rate(container_cpu_cfs_throttled_periods_total{namespace!="kube-system"}[15m])))',
              finishAt: 13.5,
              outcome: 'VERIFIED',
              note: 'Prometheus 200 OK · 容器层级明细',
            },
          ],
        },
      },
    },
  };

  function el(tag, className, text) {
    const node = document.createElement(tag);
    if (className) node.className = className;
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function createDefaultWarmKb(t) {
    return [
      {
        id: 'http_5xx',
        title: t.scenarios.http_5xx.short,
        promql: t.scenarios.http_5xx.canonicalPromql,
        latency: 3.6,
        hits: 1,
      },
    ];
  }

  function mountDemo(root) {
    if (!root || root.getAttribute('data-rta-mounted') === '1') return;
    root.setAttribute('data-rta-mounted', '1');

    const rawLang = (root.getAttribute('data-lang') || 'en').toLowerCase();
    const lang = I18N[rawLang] ? rawLang : 'en';
    const t = I18N[lang];

    const state = {
      scenario: 'http_5xx',
      n: 3,
      timeout: 15,
      kbMode: 'cold', // 'cold' | 'warm'
      kbEntries: [],
      running: false,
      phase: 'idle', // 'idle' | 'online' | 'bg' | 'done'
      elapsed: 0,
      bgStage: 0, // 0..3
      rafId: null,
      bgTimerIds: [],
      runSnapshot: null,
    };

    root.innerHTML = '';
    root.classList.add('rta-root');

    // Header
    const head = el('div', 'rta-head');
    const headTop = el('div', 'rta-head-top');
    headTop.appendChild(el('span', 'rta-kicker', t.kicker));
    headTop.appendChild(el('span', 'rta-badge', t.badge));
    head.appendChild(headTop);
    head.appendChild(el('h3', 'rta-title', t.title));
    head.appendChild(el('p', 'rta-sub', t.sub));
    root.appendChild(head);

    // Controls
    const controls = el('div', 'rta-controls');

    const row1 = el('div', 'rta-control-row');
    const scenBlock = el('div', 'rta-control-block');
    scenBlock.appendChild(el('div', 'rta-control-label', t.scenarioLabel));
    const scenGroup = el('div', 'rta-pill-group');
    const scenBtns = {};
    SCENARIO_ORDER.forEach((key) => {
      const btn = el('button', 'rta-pill-btn', t.scenarios[key].short);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        if (state.running) return;
        state.scenario = key;
        resetRunState();
        render();
      });
      scenBtns[key] = btn;
      scenGroup.appendChild(btn);
    });
    scenBlock.appendChild(scenGroup);
    row1.appendChild(scenBlock);

    const actionBlock = el('div', 'rta-action-group');
    const runBtn = el('button', 'rta-btn rta-btn-run', t.runBtn);
    runBtn.type = 'button';
    const resetBtn = el('button', 'rta-btn rta-btn-reset', t.resetBtn);
    resetBtn.type = 'button';
    actionBlock.appendChild(runBtn);
    actionBlock.appendChild(resetBtn);
    row1.appendChild(actionBlock);
    controls.appendChild(row1);

    const row2 = el('div', 'rta-control-row rta-control-row--3');

    // N selector
    const nBlock = el('div', 'rta-control-block');
    nBlock.appendChild(el('div', 'rta-control-label', t.agentsLabel));
    const nGroup = el('div', 'rta-pill-group');
    const nBtns = {};
    AGENT_COUNTS.forEach((nVal) => {
      const btn = el('button', 'rta-pill-btn', `N = ${nVal}`);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        if (state.running) return;
        state.n = nVal;
        resetRunState();
        render();
      });
      nBtns[nVal] = btn;
      nGroup.appendChild(btn);
    });
    nBlock.appendChild(nGroup);
    row2.appendChild(nBlock);

    // Timeout selector
    const tBlock = el('div', 'rta-control-block');
    tBlock.appendChild(el('div', 'rta-control-label', t.timeoutLabel));
    const tGroup = el('div', 'rta-pill-group');
    const tBtns = {};
    TIMEOUT_OPTIONS.forEach((tVal) => {
      const btn = el('button', 'rta-pill-btn', `${tVal}s`);
      btn.type = 'button';
      btn.addEventListener('click', () => {
        if (state.running) return;
        state.timeout = tVal;
        resetRunState();
        render();
      });
      tBtns[tVal] = btn;
      tGroup.appendChild(btn);
    });
    tBlock.appendChild(tGroup);
    row2.appendChild(tBlock);

    // KB state selector
    const kbBlock = el('div', 'rta-control-block');
    kbBlock.appendChild(el('div', 'rta-control-label', t.kbLabel));
    const kbGroup = el('div', 'rta-pill-group');
    const kbColdBtn = el('button', 'rta-pill-btn', t.kbCold);
    kbColdBtn.type = 'button';
    kbColdBtn.addEventListener('click', () => {
      if (state.running) return;
      state.kbMode = 'cold';
      state.kbEntries = [];
      resetRunState();
      render();
    });
    const kbWarmBtn = el('button', 'rta-pill-btn', t.kbWarm(1));
    kbWarmBtn.type = 'button';
    kbWarmBtn.addEventListener('click', () => {
      if (state.running) return;
      state.kbMode = 'warm';
      if (state.kbEntries.length === 0) {
        state.kbEntries = createDefaultWarmKb(t);
      }
      resetRunState();
      render();
    });
    kbGroup.appendChild(kbColdBtn);
    kbGroup.appendChild(kbWarmBtn);
    kbBlock.appendChild(kbGroup);
    row2.appendChild(kbBlock);

    controls.appendChild(row2);
    root.appendChild(controls);

    // SLA Timeline Section
    const slaSection = el('div', 'rta-sla-section');
    const slaHead = el('div', 'rta-sla-head');
    slaHead.appendChild(el('span', 'rta-section-kicker', t.slaBarTitle));
    const slaRight = el('div', 'rta-sla-right');
    const slaClock = el('span', 'rta-sla-clock', '0.0s / 20.0s');
    const slaStatusPill = el('span', 'rta-status-pill', t.statusReady);
    slaRight.appendChild(slaClock);
    slaRight.appendChild(slaStatusPill);
    slaHead.appendChild(slaRight);
    slaSection.appendChild(slaHead);

    const slaTrack = el('div', 'rta-sla-track');
    const slaFill = el('div', 'rta-sla-fill');
    const slaMarker = el('div', 'rta-sla-marker');
    const slaMarkerLabel = el('span', 'rta-sla-marker-label');
    slaMarker.appendChild(slaMarkerLabel);
    slaTrack.appendChild(slaFill);
    slaTrack.appendChild(slaMarker);
    slaSection.appendChild(slaTrack);
    root.appendChild(slaSection);

    // Metrics Strip
    const metrics = el('div', 'rta-metrics');
    const m1 = el('div', 'rta-metric');
    m1.appendChild(el('div', 'rta-metric-label', t.metricFirstLabel));
    const m1Val = el('div', 'rta-metric-val', '—');
    const m1Note = el('div', 'rta-metric-note', t.metricFirstNoteIdle);
    m1.appendChild(m1Val);
    m1.appendChild(m1Note);

    const m2 = el('div', 'rta-metric');
    m2.appendChild(el('div', 'rta-metric-label', t.metricAgentsLabel));
    const m2Val = el('div', 'rta-metric-val', '0 / 0');
    const m2Note = el('div', 'rta-metric-note');
    m2.appendChild(m2Val);
    m2.appendChild(m2Note);

    const m3 = el('div', 'rta-metric');
    m3.appendChild(el('div', 'rta-metric-label', t.metricKbLabel));
    const m3Val = el('div', 'rta-metric-val');
    const m3Note = el('div', 'rta-metric-note');
    m3.appendChild(m3Val);
    m3.appendChild(m3Note);

    metrics.appendChild(m1);
    metrics.appendChild(m2);
    metrics.appendChild(m3);
    root.appendChild(metrics);

    // Agent Lanes
    const lanesSection = el('div', 'rta-lanes-section');
    const lanesHeader = el('div', 'rta-lanes-header');
    lanesHeader.appendChild(el('span', 'rta-section-kicker', t.lanesTitle));
    const scenarioQueryText = el('span', 'rta-scenario-query');
    lanesHeader.appendChild(scenarioQueryText);
    lanesSection.appendChild(lanesHeader);

    const lanesList = el('div', 'rta-lanes-list');
    lanesSection.appendChild(lanesList);
    root.appendChild(lanesSection);

    // Online Response + Background Async Loop
    const asyncSection = el('div', 'rta-async-section');

    const onlineBox = el('div', 'rta-online-box');
    onlineBox.appendChild(el('div', 'rta-section-kicker', t.onlineTitle));
    const onlineMsg = el('div', 'rta-online-msg', t.onlineIdle);
    const onlineCode = el('pre', 'rta-online-code');
    onlineCode.hidden = true;
    onlineBox.appendChild(onlineMsg);
    onlineBox.appendChild(onlineCode);
    asyncSection.appendChild(onlineBox);

    const bgGrid = el('div', 'rta-bg-grid');

    // Left: Background loop steps
    const bgPanel = el('div', 'rta-bg-panel');
    bgPanel.appendChild(el('div', 'rta-section-kicker', t.bgTitle));
    const bgStepsList = el('div', 'rta-bg-steps');
    const bgStepEls = t.bgSteps.map((st) => {
      const row = el('div', 'rta-bg-step');
      const lbl = el('span', 'rta-bg-step-label', st.label);
      const badge = el('span', 'rta-bg-step-badge', t.bgStepStatus.wait);
      row.appendChild(lbl);
      row.appendChild(badge);
      bgStepsList.appendChild(row);
      return { row, badge };
    });
    bgPanel.appendChild(bgStepsList);
    bgGrid.appendChild(bgPanel);

    // Right: Verified KB List
    const kbPanel = el('div', 'rta-kb-panel');
    kbPanel.appendChild(el('div', 'rta-section-kicker', t.kbListTitle));
    const kbList = el('div', 'rta-kb-list');
    kbPanel.appendChild(kbList);
    bgGrid.appendChild(kbPanel);

    asyncSection.appendChild(bgGrid);
    root.appendChild(asyncSection);

    // Footer
    const foot = el('div', 'rta-foot');
    foot.appendChild(el('span', 'rta-foot-left', t.footLeft));
    const footRight = el('span', 'rta-foot-right');
    foot.appendChild(footRight);
    root.appendChild(foot);

    function clearTimers() {
      if (state.rafId !== null) {
        cancelAnimationFrame(state.rafId);
        state.rafId = null;
      }
      state.bgTimerIds.forEach((id) => clearTimeout(id));
      state.bgTimerIds = [];
    }

    function resetRunState() {
      clearTimers();
      state.running = false;
      state.phase = 'idle';
      state.elapsed = 0;
      state.bgStage = 0;
      state.runSnapshot = null;
    }

    function computeEffectiveLane(rawLane, timeoutSec) {
      if (rawLane.finishAt > timeoutSec || rawLane.outcome === 'TIMEOUT_DROPPED') {
        return {
          ...rawLane,
          effectiveFinish: Math.min(rawLane.finishAt, timeoutSec),
          effectiveOutcome: 'TIMEOUT_DROPPED',
        };
      }
      return {
        ...rawLane,
        effectiveFinish: rawLane.finishAt,
        effectiveOutcome: rawLane.outcome,
      };
    }

    function getActiveLanes() {
      if (state.runSnapshot) return state.runSnapshot.lanes;
      const sc = t.scenarios[state.scenario];
      const pool = state.kbMode === 'warm' ? sc.warmLanes : sc.coldLanes;
      return pool.slice(0, state.n).map((lane, idx) => ({
        index: idx + 1,
        ...computeEffectiveLane(lane, state.timeout),
      }));
    }

    function commitToKb(scenarioKey, verifiedLatency) {
      const sc = t.scenarios[scenarioKey];
      const existing = state.kbEntries.find((entry) => entry.id === scenarioKey);
      if (existing) {
        existing.hits += 1;
        existing.latency = Math.min(existing.latency, verifiedLatency);
      } else {
        state.kbEntries.unshift({
          id: scenarioKey,
          title: sc.short,
          promql: sc.canonicalPromql,
          latency: verifiedLatency,
          hits: 1,
        });
      }
      state.kbMode = 'warm';
    }

    function runSimulation() {
      resetRunState();
      const sc = t.scenarios[state.scenario];
      const pool = state.kbMode === 'warm' ? sc.warmLanes : sc.coldLanes;
      const lanes = pool.slice(0, state.n).map((lane, idx) => ({
        index: idx + 1,
        ...computeEffectiveLane(lane, state.timeout),
      }));

      const verifiedLanes = lanes
        .filter((l) => l.effectiveOutcome === 'VERIFIED')
        .sort((a, b) => a.effectiveFinish - b.effectiveFinish);

      const winner = verifiedLanes.length > 0 ? verifiedLanes[0] : null;
      const maxFinish = Math.max(...lanes.map((l) => l.effectiveFinish), 1.0);

      state.runSnapshot = {
        scenario: state.scenario,
        n: state.n,
        timeout: state.timeout,
        kbMode: state.kbMode,
        lanes,
        winner,
        maxFinish: Math.min(SLA_SECONDS, Math.max(maxFinish, winner ? winner.effectiveFinish : state.timeout)),
      };

      state.running = true;
      state.phase = 'online';
      state.elapsed = 0;

      const startPerf = performance.now();

      function tick(now) {
        const wallSec = (now - startPerf) / 1000;
        const simSec = Math.min(SLA_SECONDS, wallSec * SIM_SPEED);
        state.elapsed = simSec;

        render();

        const stopSimAt = Math.min(SLA_SECONDS, state.runSnapshot.maxFinish + 0.8);
        if (simSec < stopSimAt) {
          state.rafId = requestAnimationFrame(tick);
        } else {
          state.elapsed = Math.min(SLA_SECONDS, state.runSnapshot.maxFinish);
          startBackgroundLoop();
        }
      }

      state.rafId = requestAnimationFrame(tick);
    }

    function startBackgroundLoop() {
      state.phase = 'bg';
      state.bgStage = 1;
      render();

      const t1 = setTimeout(() => {
        state.bgStage = 2;
        render();
      }, 280);

      const t2 = setTimeout(() => {
        state.bgStage = 3;
        const snap = state.runSnapshot;
        const bestLat = snap && snap.winner ? snap.winner.effectiveFinish : 4.2;
        commitToKb(snap ? snap.scenario : state.scenario, bestLat);
        state.phase = 'done';
        state.running = false;
        render();
      }, 600);

      state.bgTimerIds.push(t1, t2);
    }

    function render() {
      const sc = t.scenarios[state.scenario];
      const snap = state.runSnapshot;
      const lanes = getActiveLanes();

      // Buttons active state
      SCENARIO_ORDER.forEach((key) => {
        scenBtns[key].classList.toggle('is-active', state.scenario === key);
        scenBtns[key].disabled = state.running;
      });
      AGENT_COUNTS.forEach((val) => {
        nBtns[val].classList.toggle('is-active', state.n === val);
        nBtns[val].disabled = state.running;
      });
      TIMEOUT_OPTIONS.forEach((val) => {
        tBtns[val].classList.toggle('is-active', state.timeout === val);
        tBtns[val].disabled = state.running;
      });

      kbColdBtn.classList.toggle('is-active', state.kbMode === 'cold');
      kbWarmBtn.classList.toggle('is-active', state.kbMode === 'warm');
      kbWarmBtn.textContent = t.kbWarm(Math.max(1, state.kbEntries.length));
      kbColdBtn.disabled = state.running;
      kbWarmBtn.disabled = state.running;

      runBtn.disabled = state.running;
      runBtn.textContent = state.running ? t.runningBtn : t.runBtn;

      // SLA timeline
      const pct = Math.min(100, (state.elapsed / SLA_SECONDS) * 100);
      slaFill.style.width = `${pct.toFixed(1)}%`;
      slaClock.textContent = `${state.elapsed.toFixed(1)}s / ${SLA_SECONDS.toFixed(1)}s`;

      const activeTimeout = snap ? snap.timeout : state.timeout;
      slaMarker.style.left = `${(activeTimeout / SLA_SECONDS) * 100}%`;
      slaMarkerLabel.textContent = t.timeoutMarker(activeTimeout);

      slaStatusPill.className = 'rta-status-pill';
      if (state.phase === 'idle') {
        slaStatusPill.textContent = t.statusReady;
      } else if (state.phase === 'online') {
        if (snap && snap.winner && state.elapsed >= snap.winner.effectiveFinish) {
          slaStatusPill.textContent = t.statusMet;
          slaStatusPill.classList.add('is-pass');
        } else {
          slaStatusPill.textContent = t.statusRunning;
          slaStatusPill.classList.add('is-running');
        }
      } else {
        if (snap && snap.winner) {
          slaStatusPill.textContent = t.statusMet;
          slaStatusPill.classList.add('is-pass');
        } else {
          slaStatusPill.textContent = t.statusBreached;
          slaStatusPill.classList.add('is-fail');
        }
      }

      // Metrics
      if (state.phase === 'idle') {
        m1Val.textContent = '—';
        m1Note.textContent = t.metricFirstNoteIdle;
      } else if (snap && snap.winner && state.elapsed >= snap.winner.effectiveFinish) {
        m1Val.textContent = `${snap.winner.effectiveFinish.toFixed(1)}s`;
        m1Note.textContent = t.metricFirstNoteMet;
      } else if (state.phase === 'online') {
        m1Val.textContent = `${state.elapsed.toFixed(1)}s`;
        m1Note.textContent = t.statusRunning;
      } else {
        m1Val.textContent = 'TIMEOUT';
        m1Note.textContent = t.metricFirstNoteFail;
      }

      let verifiedSoFar = 0;
      let droppedSoFar = 0;
      lanes.forEach((l) => {
        if (state.phase !== 'idle' && state.elapsed >= l.effectiveFinish) {
          if (l.effectiveOutcome === 'VERIFIED') verifiedSoFar += 1;
          if (l.effectiveOutcome === 'TIMEOUT_DROPPED') droppedSoFar += 1;
        }
      });
      m2Val.textContent = `${verifiedSoFar} / ${droppedSoFar}`;
      m2Note.textContent = t.metricAgentsNote(snap ? snap.n : state.n);

      if (state.kbMode === 'cold') {
        m3Val.textContent = 'COLD (0)';
        m3Note.textContent = t.metricKbNoteCold;
      } else {
        const cnt = Math.max(1, state.kbEntries.length);
        m3Val.textContent = `WARM (${cnt})`;
        m3Note.textContent = t.metricKbNoteWarm(cnt);
      }

      // Scenario title
      scenarioQueryText.textContent = sc.title;

      // Render lanes
      lanesList.innerHTML = '';
      lanes.forEach((lane) => {
        let statusKey = 'IDLE';
        let progressSec = 0;

        if (state.phase !== 'idle') {
          if (state.elapsed < lane.effectiveFinish) {
            statusKey = 'PENDING';
            progressSec = state.elapsed;
          } else {
            statusKey = lane.effectiveOutcome;
            progressSec = lane.effectiveFinish;
          }
        }

        const isWinner =
          snap &&
          snap.winner &&
          snap.winner.index === lane.index &&
          state.phase !== 'idle' &&
          state.elapsed >= lane.effectiveFinish;

        const row = el('div', 'rta-lane');
        if (isWinner) row.classList.add('is-winner');
        if (statusKey === 'TIMEOUT_DROPPED') row.classList.add('is-dropped');

        const top = el('div', 'rta-lane-top');
        const leftMeta = el('div', 'rta-lane-meta');
        leftMeta.appendChild(el('span', 'rta-lane-name', t.laneAgent(lane.index)));
        leftMeta.appendChild(el('span', 'rta-lane-strategy', lane.strategy));
        top.appendChild(leftMeta);

        const rightMeta = el('div', 'rta-lane-right');
        const latText =
          state.phase === 'idle'
            ? '—'
            : `${progressSec.toFixed(1)}s`;
        rightMeta.appendChild(el('span', 'rta-lane-lat', latText));
        const badge = el('span', `rta-lane-badge is-${statusKey.toLowerCase()}`, t.laneBadges[statusKey]);
        rightMeta.appendChild(badge);
        top.appendChild(rightMeta);
        row.appendChild(top);

        const code = el('code', 'rta-lane-code', lane.promql);
        row.appendChild(code);

        const barTrack = el('div', 'rta-lane-track');
        const barFill = el('div', `rta-lane-fill is-${statusKey.toLowerCase()}`);
        barFill.style.width = `${Math.min(100, (progressSec / SLA_SECONDS) * 100).toFixed(1)}%`;
        barTrack.appendChild(barFill);
        row.appendChild(barTrack);

        if (state.phase !== 'idle' && state.elapsed >= lane.effectiveFinish) {
          row.appendChild(el('div', 'rta-lane-note', lane.note));
        }

        lanesList.appendChild(row);
      });

      // Online Answer Banner
      onlineBox.classList.remove('is-pass', 'is-fail');
      if (state.phase === 'idle') {
        onlineMsg.textContent = t.onlineIdle;
        onlineCode.hidden = true;
      } else if (snap && snap.winner && state.elapsed >= snap.winner.effectiveFinish) {
        onlineBox.classList.add('is-pass');
        onlineMsg.textContent = t.onlineSuccess(
          snap.winner.index,
          snap.winner.effectiveFinish,
          snap.winner.promql,
          sc.preview
        );
        onlineCode.hidden = false;
        onlineCode.textContent = snap.winner.promql;
      } else if (state.phase === 'online') {
        onlineMsg.textContent = `${t.statusRunning} (${state.elapsed.toFixed(1)}s / ${SLA_SECONDS.toFixed(1)}s)...`;
        onlineCode.hidden = true;
      } else {
        onlineBox.classList.add('is-fail');
        onlineMsg.textContent = t.onlineFail(snap ? snap.timeout : state.timeout);
        onlineCode.hidden = true;
      }

      // Background Loop steps
      bgStepEls.forEach((item, idx) => {
        const stepNum = idx + 1;
        item.row.classList.remove('is-active', 'is-done');
        if (state.bgStage > stepNum || (state.phase === 'done' && state.bgStage === 3)) {
          item.row.classList.add('is-done');
          item.badge.textContent = t.bgStepStatus.done;
        } else if (state.bgStage === stepNum && state.phase === 'bg') {
          item.row.classList.add('is-active');
          item.badge.textContent = t.bgStepStatus.active;
        } else {
          item.badge.textContent = t.bgStepStatus.wait;
        }
      });

      // KB List
      kbList.innerHTML = '';
      if (state.kbEntries.length === 0) {
        kbList.appendChild(el('div', 'rta-kb-empty', t.kbEmpty));
      } else {
        state.kbEntries.forEach((entry) => {
          const item = el('div', 'rta-kb-item');
          const headRow = el('div', 'rta-kb-item-head');
          headRow.appendChild(el('span', 'rta-kb-item-title', entry.title));
          headRow.appendChild(el('span', 'rta-kb-item-meta', t.kbEntryMeta(entry.latency, entry.hits)));
          item.appendChild(headRow);
          item.appendChild(el('code', 'rta-kb-item-code', entry.promql));
          kbList.appendChild(item);
        });
      }

      // Footer
      const kbFootLabel = state.kbMode === 'cold' ? t.kbCold : t.kbWarm(Math.max(1, state.kbEntries.length));
      footRight.textContent = t.footRight(state.n, state.timeout, kbFootLabel);
    }

    runBtn.addEventListener('click', runSimulation);
    resetBtn.addEventListener('click', () => {
      resetRunState();
      render();
    });

    render();
  }

  function initAll() {
    const root = document.getElementById('rta-demo-root');
    if (root) mountDemo(root);
  }

  if (typeof document !== 'undefined') {
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', initAll);
    } else {
      initAll();
    }
    document.addEventListener('astro:page-load', initAll);
  }
})();
