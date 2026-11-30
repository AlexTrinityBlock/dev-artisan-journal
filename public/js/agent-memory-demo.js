/* 4 Core Agent Memory System Elements — Interactive Router Simulator
 * Zero dependencies, localized via data-lang="en" | "zh-hant" | "zh-hans"
 */
(function () {
  'use strict';

  var ELEMENT_ORDER = ['rag', 'sql', 'graph', 'line'];

  var UI = {
    en: {
      kicker: 'Interactive Memory Router',
      title: '4 Core Agent Memory Elements in Action',
      sub: 'Select a user task to inspect how an agent routes across RAG, SQL, Graph, and Line memory.',
      badge: 'RAG · SQL · GRAPH · LINE',
      scenarioLabel: 'Scenario',
      promptLabel: 'Agent Task',
      queryLabel: 'Tool Call / Query',
      signalLabel: 'Retrieved Signal',
      synthesisLabel: 'Synthesized Grounding',
      active: 'Active',
      standby: 'Standby',
      elements: {
        rag: { name: 'RAG', role: 'Semantic / Vector' },
        sql: { name: 'SQL', role: 'Structured / Exact' },
        graph: { name: 'Graph', role: 'Entity / Relation' },
        line: { name: 'Line', role: 'Temporal / Event Log' }
      },
      scenarios: {
        fuzzy: {
          chip: '1. Fuzzy Recall',
          prompt: "Find past troubleshooting notes similar to 'connection reset by peer'",
          route: 'RAG (Primary) + Line',
          synthesis: 'RAG surfaces semantically similar incident write-ups even when wording differs ("ECONNRESET", "TLS socket drop"), while Line pins the exact recent runbook revision used in last month\'s fix.',
          cards: {
            rag: {
              active: true,
              query: "vector_search(index='runbooks', query='connection reset by peer', top_k=3)",
              signal: 'Matched 3 postmortems (cosine 0.89): "Upstream Keep-Alive idle timeout mismatch" & "ECONNRESET under burst".'
            },
            sql: {
              active: false,
              query: '-- skipped (no exact aggregate or schema filter needed)',
              signal: 'Standby: exact row counts are not required for semantic similarity recall.'
            },
            graph: {
              active: false,
              query: '// skipped (no multi-hop dependency traversal requested)',
              signal: 'Standby: service ownership hops are not needed to locate troubleshooting prose.'
            },
            line: {
              active: true,
              query: "timeline.slice(tag='tls-reset', window='last_30d', limit=2)",
              signal: 'Confirmed 2026-10-18 config patch: keepAliveTimeout raised from 5s to 65s.'
            }
          }
        },
        analytics: {
          chip: '2. Exact Analytics',
          prompt: 'Count failed checkouts by region in Q3 (read-only SQL)',
          route: 'SQL (Primary) + Line',
          synthesis: 'SQL computes exact, reproducible aggregates without hallucinated math, while Line provides the Q3 deploy boundary marker so the spike in eu-west-1 is tied to a concrete release window.',
          cards: {
            rag: {
              active: false,
              query: '# skipped (semantic chunking cannot sum tabular rows)',
              signal: 'Standby: vector similarity risks dropping or double-counting numerical records.'
            },
            sql: {
              active: true,
              query: "SELECT region, COUNT(*) AS fails FROM orders WHERE status='FAILED' AND q='2026-Q3' GROUP BY region;",
              signal: 'Exact result: us-east-1 (142), eu-west-1 (1,284), ap-northeast-1 (67).'
            },
            graph: {
              active: false,
              query: '// skipped (flat regional grouping needs no graph hops)',
              signal: 'Standby: relational GROUP BY already satisfies the single-table aggregation.'
            },
            line: {
              active: true,
              query: "timeline.markers(range='2026-Q3', type='deploy', region='eu-west-1')",
              signal: 'Cross-referenced spike start: 2026-08-14 checkout-v4.2 rollout in eu-west-1.'
            }
          }
        },
        impact: {
          chip: '3. Dependency Impact',
          prompt: 'Which downstream services and owners depend on Auth-Token-v2?',
          route: 'Graph (Primary) + RAG',
          synthesis: 'Graph traverses multi-hop service-to-team edges deterministically, while RAG attaches the migration caveats written in team RFCs so the agent can warn owners with context.',
          cards: {
            rag: {
              active: true,
              query: "vector_search(index='rfcs', query='Auth-Token-v2 deprecation caveat', top_k=2)",
              signal: 'Found RFC-114 note: mobile-gateway caches JWKS for 15m after key rotation.'
            },
            sql: {
              active: false,
              query: '-- skipped (recursive joins are brittle vs native graph)',
              signal: 'Standby: variable-depth dependency chains map cleanly to Graph edges.'
            },
            graph: {
              active: true,
              query: "MATCH (s:Service)-[:DEPENDS_ON*1..3]->(:Artifact {id:'Auth-Token-v2'})<-[:OWNS]-(t:Team) RETURN s, t;",
              signal: '3 downstream services: billing-api (FinOps), order-worker (Core), mobile-gw (Edge).'
            },
            line: {
              active: false,
              query: '// skipped (current topology snapshot requested)',
              signal: 'Standby: question asks for present ownership topology rather than event sequence.'
            }
          }
        },
        timeline: {
          chip: '4. Incident Timeline',
          prompt: 'What changed right before and after the 14:05 alert?',
          route: 'Line (Primary) + SQL',
          synthesis: 'Line orders heterogeneous events along a strict causal clock around 14:05 UTC, while SQL verifies the exact error-rate jump in the minute buckets immediately following the feature-flag flip.',
          cards: {
            rag: {
              active: false,
              query: '# skipped (similarity search ignores strict chronological order)',
              signal: 'Standby: semantic chunks lack precise before/after sequence guarantees.'
            },
            sql: {
              active: true,
              query: "SELECT minute_bucket, err_count FROM metrics WHERE ts BETWEEN '14:00' AND '14:15';",
              signal: 'Error count jumped from 2/min (14:03) to 318/min (14:04) right before the 14:05 page.'
            },
            graph: {
              active: false,
              query: '// skipped (causal sequence is temporal, not structural)',
              signal: 'Standby: topology is fixed; the decisive signal is what mutated over time.'
            },
            line: {
              active: true,
              query: "timeline.around(anchor='2026-11-30T14:05:00Z', before='10m', after='10m')",
              signal: '14:02 flag_set(strict_vat=true) -> 14:04 502 spike -> 14:05 alert -> 14:09 rollback.'
            }
          }
        },
        hybrid: {
          chip: '5. Hybrid Root Cause',
          prompt: "Why did VIP Order #8421 fail after Tuesday's deploy, and how do we fix it?",
          route: 'RAG + SQL + Graph + Line (All 4)',
          synthesis: 'Line isolates Tuesday\'s deploy sequence; SQL confirms Order #8421\'s exact failure code; Graph traces the affected payment microservice and on-call owner; RAG retrieves the verified rollback procedure. Together they form a complete, actionable diagnosis.',
          cards: {
            rag: {
              active: true,
              query: "vector_search(index='runbooks', query='VIP tax-exempt 422 rollback', top_k=2)",
              signal: 'Retrieved Runbook #29: disable strict_vat_check for VIP tier & replay dead-letter queue.'
            },
            sql: {
              active: true,
              query: 'SELECT order_id, http_code, err_msg FROM order_events WHERE order_id = 8421;',
              signal: 'Order #8421 failed at 14:04:19Z with HTTP 422 (MISSING_EU_VAT_ID) for VIP account.'
            },
            graph: {
              active: true,
              query: "MATCH (o:Order {id:8421})-[:ROUTED_BY]->(s:Service)<-[:ONCALL]-(u:Engineer) RETURN s, u;",
              signal: 'Routed through tax-validator-svc -> dependency checkout-v4.2 (On-call: @lin-chen).'
            },
            line: {
              active: true,
              query: "timeline.around(anchor='Tue-14:04:19Z', before='30m', after='15m')",
              signal: '13:58 deploy checkout-v4.2 -> 14:02 flag strict_vat=true -> 14:04:19 Order #8421 fails.'
            }
          }
        }
      }
    },
    'zh-hant': {
      kicker: '互動式記憶路由模擬器',
      title: 'Agent 記憶系統四大核心元件實戰',
      sub: '點選不同任務情境，觀察 Agent 如何在 RAG、SQL、Graph 與 Line 之間分配查詢並彙整線索。',
      badge: 'RAG · SQL · GRAPH · LINE',
      scenarioLabel: '測試情境',
      promptLabel: 'Agent 任務',
      queryLabel: '工具呼叫 / 查詢語法',
      signalLabel: '檢索回傳訊號',
      synthesisLabel: '最終綜合推理',
      active: '啟用中',
      standby: '待命',
      elements: {
        rag: { name: 'RAG', role: '語意 / 向量檢索' },
        sql: { name: 'SQL', role: '結構化 / 精確查詢' },
        graph: { name: 'Graph', role: '實體 / 關聯拓樸' },
        line: { name: 'Line', role: '時序 / 事件軸線' }
      },
      scenarios: {
        fuzzy: {
          chip: '1. 模糊語意召回',
          prompt: "找出與「connection reset by peer」相似的歷史排錯筆記",
          route: 'RAG（主導）+ Line',
          synthesis: '即使過去文件用字不同（如 "ECONNRESET" 或「TLS 連線中斷」），RAG 仍能透過語意相似度精準召回；再由 Line 確認上個月實際套用的修補時間點與設定版本。',
          cards: {
            rag: {
              active: true,
              query: "vector_search(index='runbooks', query='connection reset by peer', top_k=3)",
              signal: '命中 3 份事後檢討（相似度 0.89）：〈上游 Keep-Alive 逾時不匹配〉與〈突發流量下的 ECONNRESET〉。'
            },
            sql: {
              active: false,
              query: '-- 略過（此任務不需要精確彙總或欄位過濾）',
              signal: '待命：語意相似度搜尋不需要對結構化資料表做計數。'
            },
            graph: {
              active: false,
              query: '// 略過（未要求跨層依賴追蹤）',
              signal: '待命：尋找歷史排錯文本不需要遍歷服務依賴圖。'
            },
            line: {
              active: true,
              query: "timeline.slice(tag='tls-reset', window='last_30d', limit=2)",
              signal: '確認 2026-10-18 曾將 keepAliveTimeout 由 5s 調升至 65s。'
            }
          }
        },
        analytics: {
          chip: '2. 精確統計分析',
          prompt: '統計 Q3 各區域結帳失敗的筆數（唯讀 SQL）',
          route: 'SQL（主導）+ Line',
          synthesis: 'SQL 提供零幻覺、可重現的精確聚合數字；Line 則補上 Q3 期間的部署時間標記，將 eu-west-1 的異常高峰直接對應到特定發版視窗。',
          cards: {
            rag: {
              active: false,
              query: '# 略過（向量切塊無法正確加總表格數據）',
              signal: '待命：語意檢索容易漏算或重複計算數值紀錄。'
            },
            sql: {
              active: true,
              query: "SELECT region, COUNT(*) AS fails FROM orders WHERE status='FAILED' AND q='2026-Q3' GROUP BY region;",
              signal: '精確結果：us-east-1 (142)、eu-west-1 (1,284)、ap-northeast-1 (67)。'
            },
            graph: {
              active: false,
              query: '// 略過（單表區域分組不需圖遍歷）',
              signal: '待命：關聯式 GROUP BY 已能完整解答單一維度統計。'
            },
            line: {
              active: true,
              query: "timeline.markers(range='2026-Q3', type='deploy', region='eu-west-1')",
              signal: '交叉比對異常起點：2026-08-14 eu-west-1 上線 checkout-v4.2。'
            }
          }
        },
        impact: {
          chip: '3. 依賴影響範圍',
          prompt: '哪些下游服務與負責團隊依賴 Auth-Token-v2？',
          route: 'Graph（主導）+ RAG',
          synthesis: 'Graph 沿著服務與團隊的邊界做多跳遍歷，確保不遺漏間接依賴；RAG 則補上 RFC 文件中的快取注意事項，讓通知內容具備實務脈絡。',
          cards: {
            rag: {
              active: true,
              query: "vector_search(index='rfcs', query='Auth-Token-v2 deprecation caveat', top_k=2)",
              signal: '檢索到 RFC-114 備註：mobile-gateway 會在金鑰輪替後快取 JWKS 達 15 分鐘。'
            },
            sql: {
              active: false,
              query: '-- 略過（遞迴 JOIN 較圖查詢繁瑣且脆弱）',
              signal: '待命：不定深度的上下游依賴鏈最適合由 Graph 處理。'
            },
            graph: {
              active: true,
              query: "MATCH (s:Service)-[:DEPENDS_ON*1..3]->(:Artifact {id:'Auth-Token-v2'})<-[:OWNS]-(t:Team) RETURN s, t;",
              signal: '影響 3 個下游服務：billing-api (FinOps)、order-worker (Core)、mobile-gw (Edge)。'
            },
            line: {
              active: false,
              query: '// 略過（詢問的是當前拓樸而非時間序列）',
              signal: '待命：此問題聚焦於現有架構擁有權，而非歷史事件順序。'
            }
          }
        },
        timeline: {
          chip: '4. 事故時間軸回溯',
          prompt: '14:05 告警前後系統發生了什麼變化？',
          route: 'Line（主導）+ SQL',
          synthesis: 'Line 依嚴格時鐘順序串聯 14:05 前後的異構事件（開關切換、指標飆升、告警與回滾）；SQL 則精確驗證該分鐘區間的錯誤率跳升幅度。',
          cards: {
            rag: {
              active: false,
              query: '# 略過（語意相似度無法保證嚴格先後順序）',
              signal: '待命：純向量片段缺乏精確的時間前後因果序。'
            },
            sql: {
              active: true,
              query: "SELECT minute_bucket, err_count FROM metrics WHERE ts BETWEEN '14:00' AND '14:15';",
              signal: '錯誤數於 14:03 的 2 筆/分，在 14:04 驟升至 318 筆/分，緊接著觸發 14:05 告警。'
            },
            graph: {
              active: false,
              query: '// 略過（問題核心為時間變化而非靜態拓樸）',
              signal: '待命：架構拓樸未變，關鍵在於時間軸上的狀態異動。'
            },
            line: {
              active: true,
              query: "timeline.around(anchor='2026-11-30T14:05:00Z', before='10m', after='10m')",
              signal: '14:02 開啟 strict_vat=true -> 14:04 502 暴增 -> 14:05 告警 -> 14:09 回滾。'
            }
          }
        },
        hybrid: {
          chip: '5. 混合根因與修復',
          prompt: '為什麼 VIP 訂單 #8421 在週二部署後失敗，該如何修復？',
          route: 'RAG + SQL + Graph + Line（全系統協同）',
          synthesis: 'Line 鎖定週二部署與旗標切換順序；SQL 查明訂單 #8421 的確切失敗代碼；Graph 追蹤負責服務與值班人員；RAG 取出已驗證的回滾與重放手冊。四者缺一不可，直接產出可執行解方。',
          cards: {
            rag: {
              active: true,
              query: "vector_search(index='runbooks', query='VIP tax-exempt 422 rollback', top_k=2)",
              signal: '取得 Runbook #29：針對 VIP 層級關閉 strict_vat_check 並重放死信佇列。'
            },
            sql: {
              active: true,
              query: 'SELECT order_id, http_code, err_msg FROM order_events WHERE order_id = 8421;',
              signal: '訂單 #8421 於 14:04:19Z 失敗，回傳 HTTP 422 (MISSING_EU_VAT_ID)。'
            },
            graph: {
              active: true,
              query: "MATCH (o:Order {id:8421})-[:ROUTED_BY]->(s:Service)<-[:ONCALL]-(u:Engineer) RETURN s, u;",
              signal: '經由 tax-validator-svc 路由至 checkout-v4.2（值班工程師：@lin-chen）。'
            },
            line: {
              active: true,
              query: "timeline.around(anchor='Tue-14:04:19Z', before='30m', after='15m')",
              signal: '13:58 部署 checkout-v4.2 -> 14:02 開啟 strict_vat=true -> 14:04:19 訂單 #8421 失敗。'
            }
          }
        }
      }
    },
    'zh-hans': {
      kicker: '交互式记忆路由模拟器',
      title: 'Agent 记忆系统四大核心组件实战',
      sub: '点击不同任务场景，观察 Agent 如何在 RAG、SQL、Graph 与 Line 之间分配查询并汇总线索。',
      badge: 'RAG · SQL · GRAPH · LINE',
      scenarioLabel: '测试场景',
      promptLabel: 'Agent 任务',
      queryLabel: '工具调用 / 查询语法',
      signalLabel: '检索返回信号',
      synthesisLabel: '最终综合推理',
      active: '启用中',
      standby: '待命',
      elements: {
        rag: { name: 'RAG', role: '语义 / 向量检索' },
        sql: { name: 'SQL', role: '结构化 / 精确查询' },
        graph: { name: 'Graph', role: '实体 / 关联拓扑' },
        line: { name: 'Line', role: '时序 / 事件轴线' }
      },
      scenarios: {
        fuzzy: {
          chip: '1. 模糊语义召回',
          prompt: "找出与「connection reset by peer」相似的历史排错笔记",
          route: 'RAG（主导）+ Line',
          synthesis: '即使过去文档措辞不同（如 "ECONNRESET" 或「TLS 连接中断」），RAG 仍能通过语义相似度精准召回；再由 Line 确认上个月实际应用的修补时间点与配置版本。',
          cards: {
            rag: {
              active: true,
              query: "vector_search(index='runbooks', query='connection reset by peer', top_k=3)",
              signal: '命中 3 份事后复盘（相似度 0.89）：《上游 Keep-Alive 超时不匹配》与《突发流量下的 ECONNRESET》。'
            },
            sql: {
              active: false,
              query: '-- 跳过（此任务不需要精确汇总或字段过滤）',
              signal: '待命：语义相似度搜索不需要对结构化数据表做计数。'
            },
            graph: {
              active: false,
              query: '// 跳过（未要求跨层依赖追踪）',
              signal: '待命：查找历史排错文本不需要遍历服务依赖图。'
            },
            line: {
              active: true,
              query: "timeline.slice(tag='tls-reset', window='last_30d', limit=2)",
              signal: '确认 2026-10-18 曾将 keepAliveTimeout 由 5s 调升至 65s。'
            }
          }
        },
        analytics: {
          chip: '2. 精确统计分析',
          prompt: '统计 Q3 各区域结账失败的笔数（只读 SQL）',
          route: 'SQL（主导）+ Line',
          synthesis: 'SQL 提供零幻觉、可复现的精确聚合数字；Line 则补上 Q3 期间的部署时间标记，将 eu-west-1 的异常高峰直接对应到特定发布窗口。',
          cards: {
            rag: {
              active: false,
              query: '# 跳过（向量切块无法正确加总表格数据）',
              signal: '待命：语义检索容易漏算或重复计算数值记录。'
            },
            sql: {
              active: true,
              query: "SELECT region, COUNT(*) AS fails FROM orders WHERE status='FAILED' AND q='2026-Q3' GROUP BY region;",
              signal: '精确结果：us-east-1 (142)、eu-west-1 (1,284)、ap-northeast-1 (67)。'
            },
            graph: {
              active: false,
              query: '// 跳过（单表区域分组不需图遍历）',
              signal: '待命：关系型 GROUP BY 已能完整解答单一维度统计。'
            },
            line: {
              active: true,
              query: "timeline.markers(range='2026-Q3', type='deploy', region='eu-west-1')",
              signal: '交叉比对异常起点：2026-08-14 eu-west-1 上线 checkout-v4.2。'
            }
          }
        },
        impact: {
          chip: '3. 依赖影响范围',
          prompt: '哪些下游服务与负责团队依赖 Auth-Token-v2？',
          route: 'Graph（主导）+ RAG',
          synthesis: 'Graph 沿着服务与团队的边界做多跳遍历，确保不遗漏间接依赖；RAG 则补上 RFC 文档中的缓存注意事项，让通知内容具备实战上下文。',
          cards: {
            rag: {
              active: true,
              query: "vector_search(index='rfcs', query='Auth-Token-v2 deprecation caveat', top_k=2)",
              signal: '检索到 RFC-114 备注：mobile-gateway 会在密钥轮换后缓存 JWKS 达 15 分钟。'
            },
            sql: {
              active: false,
              query: '-- 跳过（递归 JOIN 较图查询繁琐且脆弱）',
              signal: '待命：不定深度的上下游依赖链最适合由 Graph 处理。'
            },
            graph: {
              active: true,
              query: "MATCH (s:Service)-[:DEPENDS_ON*1..3]->(:Artifact {id:'Auth-Token-v2'})<-[:OWNS]-(t:Team) RETURN s, t;",
              signal: '影响 3 个下游服务：billing-api (FinOps)、order-worker (Core)、mobile-gw (Edge)。'
            },
            line: {
              active: false,
              query: '// 跳过（询问的是当前拓扑而非时间序列）',
              signal: '待命：此问题聚焦于现有架构所有权，而非历史事件顺序。'
            }
          }
        },
        timeline: {
          chip: '4. 事故时间轴回溯',
          prompt: '14:05 告警前后系统发生了什么变化？',
          route: 'Line（主导）+ SQL',
          synthesis: 'Line 按严格时钟顺序串联 14:05 前后的异构事件（开关切换、指标飙升、告警与回滚）；SQL 则精确验证该分钟区间的错误率跳升幅度。',
          cards: {
            rag: {
              active: false,
              query: '# 跳过（语义相似度无法保证严格先后顺序）',
              signal: '待命：纯向量片段缺乏精确的时间前后因果序。'
            },
            sql: {
              active: true,
              query: "SELECT minute_bucket, err_count FROM metrics WHERE ts BETWEEN '14:00' AND '14:15';",
              signal: '错误数于 14:03 的 2 笔/分，在 14:04 骤升至 318 笔/分，紧接着触发 14:05 告警。'
            },
            graph: {
              active: false,
              query: '// 跳过（问题核心为时间变化而非静态拓扑）',
              signal: '待命：架构拓扑未变，关键在于时间轴上的状态异动。'
            },
            line: {
              active: true,
              query: "timeline.around(anchor='2026-11-30T14:05:00Z', before='10m', after='10m')",
              signal: '14:02 开启 strict_vat=true -> 14:04 502 暴增 -> 14:05 告警 -> 14:09 回滚。'
            }
          }
        },
        hybrid: {
          chip: '5. 混合根因与修复',
          prompt: '为什么 VIP 订单 #8421 在周二部署后失败，该如何修复？',
          route: 'RAG + SQL + Graph + Line（全系统协同）',
          synthesis: 'Line 锁定周二部署与开关切换顺序；SQL 查明订单 #8421 的确切失败代码；Graph 追踪负责服务与值班人员；RAG 取出已验证的回滚与重放手册。四者缺一不可，直接产出可执行方案。',
          cards: {
            rag: {
              active: true,
              query: "vector_search(index='runbooks', query='VIP tax-exempt 422 rollback', top_k=2)",
              signal: '取得 Runbook #29：针对 VIP 层级关闭 strict_vat_check 并重放死信队列。'
            },
            sql: {
              active: true,
              query: 'SELECT order_id, http_code, err_msg FROM order_events WHERE order_id = 8421;',
              signal: '订单 #8421 于 14:04:19Z 失败，返回 HTTP 422 (MISSING_EU_VAT_ID)。'
            },
            graph: {
              active: true,
              query: "MATCH (o:Order {id:8421})-[:ROUTED_BY]->(s:Service)<-[:ONCALL]-(u:Engineer) RETURN s, u;",
              signal: '经由 tax-validator-svc 路由至 checkout-v4.2（值班工程师：@lin-chen）。'
            },
            line: {
              active: true,
              query: "timeline.around(anchor='Tue-14:04:19Z', before='30m', after='15m')",
              signal: '13:58 部署 checkout-v4.2 -> 14:02 开启 strict_vat=true -> 14:04:19 订单 #8421 失败。'
            }
          }
        }
      }
    }
  };

  function el(tag, className, text) {
    var node = document.createElement(tag);
    if (className) node.className = className;
    if (typeof text === 'string') node.textContent = text;
    return node;
  }

  function initLab(root) {
    if (!root || root.getAttribute('data-am4-ready') === 'true') return;
    root.setAttribute('data-am4-ready', 'true');

    var lang = root.getAttribute('data-lang') || 'en';
    var t = UI[lang] || UI.en;
    var scenarioKeys = ['fuzzy', 'analytics', 'impact', 'timeline', 'hybrid'];
    var activeKey = 'fuzzy';

    root.innerHTML = '';

    // Header
    var head = el('div', 'am4-head');
    var headText = el('div', 'am4-head-text');
    headText.appendChild(el('span', 'am4-kicker', t.kicker));
    headText.appendChild(el('h3', 'am4-title', t.title));
    headText.appendChild(el('p', 'am4-sub', t.sub));
    head.appendChild(headText);
    head.appendChild(el('span', 'am4-badge', t.badge));
    root.appendChild(head);

    // Controls / Scenario Chips
    var controls = el('div', 'am4-controls');
    controls.appendChild(el('span', 'am4-controls-label', t.scenarioLabel));
    var chipsWrap = el('div', 'am4-chips');
    chipsWrap.setAttribute('role', 'group');
    chipsWrap.setAttribute('aria-label', t.scenarioLabel);

    var chipBtns = {};
    scenarioKeys.forEach(function (key) {
      var sc = t.scenarios[key];
      if (!sc) return;
      var btn = el('button', 'am4-chip', sc.chip);
      btn.type = 'button';
      btn.setAttribute('data-am4-scenario', key);
      btn.setAttribute('aria-pressed', key === activeKey ? 'true' : 'false');
      btn.addEventListener('click', function () {
        selectScenario(key);
      });
      chipBtns[key] = btn;
      chipsWrap.appendChild(btn);
    });
    controls.appendChild(chipsWrap);
    root.appendChild(controls);

    // Active Prompt Bar
    var promptBar = el('div', 'am4-prompt');
    promptBar.appendChild(el('span', 'am4-prompt-label', t.promptLabel));
    var promptText = el('p', 'am4-prompt-text', '');
    promptBar.appendChild(promptText);
    root.appendChild(promptBar);

    // 4-Card Grid
    var grid = el('div', 'am4-grid');
    var cardRefs = {};

    ELEMENT_ORDER.forEach(function (elemKey) {
      var meta = t.elements[elemKey];
      var card = el('article', 'am4-card');
      card.setAttribute('data-am4-card', elemKey);

      var top = el('div', 'am4-card-top');
      var idBox = el('div', 'am4-card-id');
      idBox.appendChild(el('h4', 'am4-card-name', meta.name));
      idBox.appendChild(el('span', 'am4-card-role', meta.role));
      top.appendChild(idBox);

      var statusBadge = el('span', 'am4-status', t.standby);
      top.appendChild(statusBadge);
      card.appendChild(top);

      var querySec = el('div', 'am4-card-section');
      querySec.appendChild(el('span', 'am4-field-label', t.queryLabel));
      var queryPre = el('pre', 'am4-query', '');
      querySec.appendChild(queryPre);
      card.appendChild(querySec);

      var signalSec = el('div', 'am4-card-section');
      signalSec.appendChild(el('span', 'am4-field-label', t.signalLabel));
      var signalP = el('p', 'am4-signal', '');
      signalSec.appendChild(signalP);
      card.appendChild(signalSec);

      cardRefs[elemKey] = {
        card: card,
        status: statusBadge,
        query: queryPre,
        signal: signalP
      };
      grid.appendChild(card);
    });
    root.appendChild(grid);

    // Synthesis Summary Box
    var synthesis = el('div', 'am4-synthesis');
    var synHead = el('div', 'am4-synthesis-head');
    synHead.appendChild(el('span', 'am4-synthesis-label', t.synthesisLabel));
    var synRoute = el('span', 'am4-synthesis-route', '');
    synHead.appendChild(synRoute);
    synthesis.appendChild(synHead);
    var synText = el('p', 'am4-synthesis-text', '');
    synthesis.appendChild(synText);
    root.appendChild(synthesis);

    function selectScenario(key) {
      var sc = t.scenarios[key];
      if (!sc) return;
      activeKey = key;

      scenarioKeys.forEach(function (k) {
        if (chipBtns[k]) {
          chipBtns[k].setAttribute('aria-pressed', k === key ? 'true' : 'false');
        }
      });

      promptText.textContent = sc.prompt;
      synRoute.textContent = sc.route;
      synText.textContent = sc.synthesis;

      ELEMENT_ORDER.forEach(function (elemKey) {
        var ref = cardRefs[elemKey];
        var data = sc.cards[elemKey];
        if (!ref || !data) return;

        ref.card.classList.toggle('is-active', Boolean(data.active));
        ref.card.classList.toggle('is-dim', !data.active);
        ref.status.textContent = data.active ? t.active : t.standby;
        ref.query.textContent = data.query;
        ref.signal.textContent = data.signal;
      });
    }

    selectScenario(activeKey);
  }

  function boot() {
    var labs = document.querySelectorAll('[data-am4-lab]');
    if (!labs || !labs.length) return;
    for (var i = 0; i < labs.length; i++) {
      initLab(labs[i]);
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
