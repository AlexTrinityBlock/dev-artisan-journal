(function () {
  var root = document.getElementById('pb-interactive-demo');
  if (!root) return;

  var localeAttr = (root.getAttribute('data-locale') || 'en').toLowerCase();
  var locale = localeAttr === 'zh-hant' || localeAttr === 'zh-hans' ? localeAttr : 'en';

  var T = {
    en: {
      kicker: 'INTERACTIVE WIRE LAB // PROTOBUF EDITION 2024',
      title: 'TLV Wire Inspector & Varint / ZigZag Bit Lab',
      subtitle: 'Edit fields, toggle packed encoding, or test signed integers to see exact Base-128 varint bytes.',
      tabs: {
        tlv: 'Live TLV Wire Inspector',
        varint: 'Varint & ZigZag Bit Lab'
      },
      fields: {
        name: 'name (string = 1)',
        id: 'id (int32 = 2)',
        email: 'email (string = 3)',
        delta: 'delta (sint32 = 4)',
        scores: 'scores (repeated int32 = 5)',
        scoresHint: 'Comma-separated integers',
        packedLabel: 'Repeated scores encoding:',
        packedOn: 'Packed (LEN · Default)',
        packedOff: 'Unpacked (Per-item Tag)',
        reset: 'Reset Example'
      },
      comp: {
        pbLabel: 'PROTOBUF BINARY',
        jsonLabel: 'COMPACT JSON',
        bytesUnit: 'bytes',
        smaller: 'smaller',
        larger: 'larger',
        equal: 'same size',
        hexTitle: 'ANNOTATED WIRE BYTES (TAG · LEN · PAYLOAD)',
        legendTag: 'Tag',
        legendLen: 'Len',
        legendVal: 'Payload',
        jsonTitle: 'COMPACT JSON EQUIVALENT',
        emptyWire: 'No fields encoded.'
      },
      bitlab: {
        inputLabel: '32-BIT SIGNED INTEGER (n)',
        presetsLabel: 'Presets:',
        int32Title: 'int32 (Two’s Complement 64-bit Varint)',
        sint32Title: 'sint32 (ZigZag + Base-128 Varint)',
        mappedLabel: 'Unsigned Wire Value',
        formulaLabel: 'ZigZag Formula',
        byteCount: 'Wire Size',
        byteUnit: 'B',
        msbCont: 'MSB=1 (more)',
        msbStop: 'MSB=0 (stop)',
        negNote: 'Negative int32 values sign-extend to 64 bits → always 10 bytes.',
        zigzagNote: 'ZigZag maps small negatives (-1 → 1, -2 → 3) to 1-byte varints.'
      },
      foot: 'EXACT BASE-128 VARINT & ZIGZAG ENCODER · CLIENT-SIDE SIMULATION'
    },
    'zh-hant': {
      kicker: '互動式二進位實驗室 // PROTOBUF EDITION 2024',
      title: 'TLV 線路位元組檢查器 & Varint / ZigZag 位元實驗室',
      subtitle: '即時編輯欄位、切換 Packed 編碼，或測試有號整數以觀察實際 Base-128 Varint 位元組。',
      tabs: {
        tlv: '即時 TLV 線路檢查器',
        varint: 'Varint & ZigZag 位元實驗室'
      },
      fields: {
        name: 'name (string = 1)',
        id: 'id (int32 = 2)',
        email: 'email (string = 3)',
        delta: 'delta (sint32 = 4)',
        scores: 'scores (repeated int32 = 5)',
        scoresHint: '以逗號分隔整數',
        packedLabel: 'repeated scores 編碼方式：',
        packedOn: 'Packed（LEN · 預設）',
        packedOff: 'Unpacked（逐項帶 Tag）',
        reset: '重設範例'
      },
      comp: {
        pbLabel: 'PROTOBUF 二進位',
        jsonLabel: '精簡 JSON',
        bytesUnit: 'bytes',
        smaller: '更小',
        larger: '更大',
        equal: '相同大小',
        hexTitle: '位元組逐欄註解（TAG · LEN · PAYLOAD）',
        legendTag: 'Tag 標籤',
        legendLen: 'Len 長度',
        legendVal: 'Payload 負載',
        jsonTitle: '對應精簡 JSON',
        emptyWire: '目前沒有可編碼欄位。'
      },
      bitlab: {
        inputLabel: '32 位元有號整數 (n)',
        presetsLabel: '快速預設：',
        int32Title: 'int32（64 位元二補數 Varint）',
        sint32Title: 'sint32（ZigZag + Base-128 Varint）',
        mappedLabel: '無號線路整數值',
        formulaLabel: 'ZigZag 公式',
        byteCount: '線路大小',
        byteUnit: 'B',
        msbCont: 'MSB=1（續讀）',
        msbStop: 'MSB=0（結束）',
        negNote: '負數 int32 會符號擴展為 64 位元 → 固定佔用 10 位元組。',
        zigzagNote: 'ZigZag 將小負數（-1 → 1, -2 → 3）映射為 1 位元組 Varint。'
      },
      foot: '精確 BASE-128 VARINT 與 ZIGZAG 編碼器 · 瀏覽器端即時運算'
    },
    'zh-hans': {
      kicker: '交互式二进制实验室 // PROTOBUF EDITION 2024',
      title: 'TLV 线路字节检查器 & Varint / ZigZag 位实验室',
      subtitle: '实时编辑字段、切换 Packed 编码，或测试有符号整数以观察实际 Base-128 Varint 字节。',
      tabs: {
        tlv: '实时 TLV 线路检查器',
        varint: 'Varint & ZigZag 位实验室'
      },
      fields: {
        name: 'name (string = 1)',
        id: 'id (int32 = 2)',
        email: 'email (string = 3)',
        delta: 'delta (sint32 = 4)',
        scores: 'scores (repeated int32 = 5)',
        scoresHint: '以逗号分隔整数',
        packedLabel: 'repeated scores 编码方式：',
        packedOn: 'Packed（LEN · 默认）',
        packedOff: 'Unpacked（逐项带 Tag）',
        reset: '重置示例'
      },
      comp: {
        pbLabel: 'PROTOBUF 二进制',
        jsonLabel: '精简 JSON',
        bytesUnit: 'bytes',
        smaller: '更小',
        larger: '更大',
        equal: '相同大小',
        hexTitle: '字节逐栏注解（TAG · LEN · PAYLOAD）',
        legendTag: 'Tag 标签',
        legendLen: 'Len 长度',
        legendVal: 'Payload 负载',
        jsonTitle: '对应精简 JSON',
        emptyWire: '当前没有可编码字段。'
      },
      bitlab: {
        inputLabel: '32 位有符号整数 (n)',
        presetsLabel: '快速预设：',
        int32Title: 'int32（64 位补码 Varint）',
        sint32Title: 'sint32（ZigZag + Base-128 Varint）',
        mappedLabel: '无符号线路整数值',
        formulaLabel: 'ZigZag 公式',
        byteCount: '线路大小',
        byteUnit: 'B',
        msbCont: 'MSB=1（继续）',
        msbStop: 'MSB=0（结束）',
        negNote: '负数 int32 会符号扩展为 64 位 → 固定占用 10 字节。',
        zigzagNote: 'ZigZag 将小负数（-1 → 1, -2 → 3）映射为 1 字节 Varint。'
      },
      foot: '精确 BASE-128 VARINT 与 ZIGZAG 编码器 · 浏览器端实时计算'
    }
  }[locale];

  var encoder = new TextEncoder();

  function clampInt32(val) {
    var n = Number(val);
    if (!Number.isFinite(n)) return 0;
    n = Math.trunc(n);
    if (n > 2147483647) return 2147483647;
    if (n < -2147483648) return -2147483648;
    return n | 0;
  }

  function encodeVarint64Signed(n) {
    var big = BigInt.asUintN(64, BigInt(n));
    var out = [];
    while (big >= 0x80n) {
      out.push(Number((big & 0x7fn) | 0x80n));
      big >>= 7n;
    }
    out.push(Number(big));
    return out;
  }

  function encodeVarintUint(n) {
    var u = n >>> 0;
    var out = [];
    while (u >= 0x80) {
      out.push((u & 0x7f) | 0x80);
      u >>>= 7;
    }
    out.push(u);
    return out;
  }

  function zigzag32(n) {
    return ((n << 1) ^ (n >> 31)) >>> 0;
  }

  function toHex(b) {
    return (b < 16 ? '0' : '') + b.toString(16).toUpperCase();
  }

  function toBin7(b) {
    var s = (b & 0x7f).toString(2);
    while (s.length < 7) s = '0' + s;
    return s;
  }

  function escHtml(s) {
    return String(s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  var state = {
    tab: 'tlv',
    name: 'John Doe',
    id: 150,
    email: 'jdoe@example.com',
    delta: -2,
    scoresRaw: '1, 2, 3',
    packed: true,
    bitInput: -2
  };

  function parseScores(raw) {
    if (!raw || !raw.trim()) return [];
    return raw
      .split(',')
      .map(function (s) { return s.trim(); })
      .filter(function (s) { return s.length > 0 && !Number.isNaN(Number(s)); })
      .map(clampInt32);
  }

  function encodePerson() {
    var records = [];
    var totalBytes = 0;

    if (state.name.length > 0) {
      var nameBytes = Array.from(encoder.encode(state.name));
      var nameTag = encodeVarintUint((1 << 3) | 2);
      var nameLen = encodeVarintUint(nameBytes.length);
      records.push({
        field: '1: name (LEN)',
        tokens: nameTag.map(function (b) { return { b: b, kind: 'tag' }; })
          .concat(nameLen.map(function (b) { return { b: b, kind: 'len' }; }))
          .concat(nameBytes.map(function (b) { return { b: b, kind: 'val' }; })),
        note: 'UTF-8 "' + state.name + '"'
      });
      totalBytes += nameTag.length + nameLen.length + nameBytes.length;
    }

    var idVal = clampInt32(state.id);
    var idTag = encodeVarintUint((2 << 3) | 0);
    var idBytes = encodeVarint64Signed(idVal);
    records.push({
      field: '2: id (VARINT)',
      tokens: idTag.map(function (b) { return { b: b, kind: 'tag' }; })
        .concat(idBytes.map(function (b) { return { b: b, kind: 'val' }; })),
      note: 'int32 = ' + idVal
    });
    totalBytes += idTag.length + idBytes.length;

    if (state.email.length > 0) {
      var emailBytes = Array.from(encoder.encode(state.email));
      var emailTag = encodeVarintUint((3 << 3) | 2);
      var emailLen = encodeVarintUint(emailBytes.length);
      records.push({
        field: '3: email (LEN)',
        tokens: emailTag.map(function (b) { return { b: b, kind: 'tag' }; })
          .concat(emailLen.map(function (b) { return { b: b, kind: 'len' }; }))
          .concat(emailBytes.map(function (b) { return { b: b, kind: 'val' }; })),
        note: 'UTF-8 "' + state.email + '"'
      });
      totalBytes += emailTag.length + emailLen.length + emailBytes.length;
    }

    var deltaVal = clampInt32(state.delta);
    var deltaTag = encodeVarintUint((4 << 3) | 0);
    var zz = zigzag32(deltaVal);
    var deltaBytes = encodeVarintUint(zz);
    records.push({
      field: '4: delta (VARINT)',
      tokens: deltaTag.map(function (b) { return { b: b, kind: 'tag' }; })
        .concat(deltaBytes.map(function (b) { return { b: b, kind: 'val' }; })),
      note: 'sint32 ' + deltaVal + ' → ZigZag ' + zz
    });
    totalBytes += deltaTag.length + deltaBytes.length;

    var scores = parseScores(state.scoresRaw);
    if (scores.length > 0) {
      if (state.packed) {
        var payload = [];
        scores.forEach(function (v) {
          payload = payload.concat(encodeVarint64Signed(v));
        });
        var sTag = encodeVarintUint((5 << 3) | 2);
        var sLen = encodeVarintUint(payload.length);
        records.push({
          field: '5: scores (PACKED LEN)',
          tokens: sTag.map(function (b) { return { b: b, kind: 'tag' }; })
            .concat(sLen.map(function (b) { return { b: b, kind: 'len' }; }))
            .concat(payload.map(function (b) { return { b: b, kind: 'val' }; })),
          note: '[' + scores.join(', ') + ']'
        });
        totalBytes += sTag.length + sLen.length + payload.length;
      } else {
        var uTag = encodeVarintUint((5 << 3) | 0);
        var uTokens = [];
        scores.forEach(function (v) {
          var vb = encodeVarint64Signed(v);
          uTokens = uTokens
            .concat(uTag.map(function (b) { return { b: b, kind: 'tag' }; }))
            .concat(vb.map(function (b) { return { b: b, kind: 'val' }; }));
          totalBytes += uTag.length + vb.length;
        });
        records.push({
          field: '5: scores (UNPACKED VARINT ×' + scores.length + ')',
          tokens: uTokens,
          note: '[' + scores.join(', ') + ']'
        });
      }
    }

    var jsonObj = {};
    if (state.name.length > 0) jsonObj.name = state.name;
    jsonObj.id = idVal;
    if (state.email.length > 0) jsonObj.email = state.email;
    jsonObj.delta = deltaVal;
    if (scores.length > 0) jsonObj.scores = scores;
    var jsonStr = JSON.stringify(jsonObj);
    var jsonBytes = encoder.encode(jsonStr).length;

    return {
      records: records,
      totalBytes: totalBytes,
      jsonStr: jsonStr,
      jsonBytes: jsonBytes
    };
  }

  function renderByteBreakdown(bytes) {
    return bytes
      .map(function (b, idx) {
        var msb = (b & 0x80) ? 1 : 0;
        var bin7 = toBin7(b);
        return (
          '<div class="pb-bcell' + (msb ? ' is-cont' : ' is-stop') + '">' +
          '<span class="pb-bhex">0x' + toHex(b) + '</span>' +
          '<span class="pb-bbits"><b>' + msb + '</b> ' + bin7 + '</span>' +
          '<span class="pb-bidx">B' + idx + '</span>' +
          '</div>'
        );
      })
      .join('');
  }

  function render() {
    var tlvHtml = '';
    var bitHtml = '';

    if (state.tab === 'tlv') {
      var res = encodePerson();
      var maxB = Math.max(res.totalBytes, res.jsonBytes, 1);
      var pbPct = ((res.totalBytes / maxB) * 100).toFixed(1);
      var jsonPct = ((res.jsonBytes / maxB) * 100).toFixed(1);
      var diffPct = res.jsonBytes > 0
        ? (((res.jsonBytes - res.totalBytes) / res.jsonBytes) * 100).toFixed(1)
        : '0.0';
      var diffText = res.totalBytes < res.jsonBytes
        ? '-' + diffPct + '% ' + T.comp.smaller
        : res.totalBytes > res.jsonBytes
          ? '+' + Math.abs(Number(diffPct)).toFixed(1) + '% ' + T.comp.larger
          : T.comp.equal;

      var recordsHtml = res.records.length
        ? res.records.map(function (r) {
          var chips = r.tokens.map(function (tk) {
            return '<span class="pb-hex is-' + tk.kind + '">' + toHex(tk.b) + '</span>';
          }).join('');
          return (
            '<div class="pb-rec">' +
            '<div class="pb-rec-head">' +
            '<span class="pb-rec-name">' + escHtml(r.field) + '</span>' +
            '<span class="pb-rec-meta">' + r.tokens.length + ' B · ' + escHtml(r.note) + '</span>' +
            '</div>' +
            '<div class="pb-rec-bytes">' + chips + '</div>' +
            '</div>'
          );
        }).join('')
        : '<div class="pb-empty">' + escHtml(T.comp.emptyWire) + '</div>';

      tlvHtml =
        '<div class="pb-tlv-grid">' +
          '<div class="pb-form">' +
            '<div class="pb-field">' +
              '<label for="pb-in-name">' + escHtml(T.fields.name) + '</label>' +
              '<input id="pb-in-name" type="text" value="' + escHtml(state.name) + '" />' +
            '</div>' +
            '<div class="pb-field-row">' +
              '<div class="pb-field">' +
                '<label for="pb-in-id">' + escHtml(T.fields.id) + '</label>' +
                '<input id="pb-in-id" type="number" step="1" value="' + state.id + '" />' +
              '</div>' +
              '<div class="pb-field">' +
                '<label for="pb-in-delta">' + escHtml(T.fields.delta) + '</label>' +
                '<input id="pb-in-delta" type="number" step="1" value="' + state.delta + '" />' +
              '</div>' +
            '</div>' +
            '<div class="pb-field">' +
              '<label for="pb-in-email">' + escHtml(T.fields.email) + '</label>' +
              '<input id="pb-in-email" type="text" value="' + escHtml(state.email) + '" />' +
            '</div>' +
            '<div class="pb-field">' +
              '<label for="pb-in-scores">' + escHtml(T.fields.scores) + ' <small>(' + escHtml(T.fields.scoresHint) + ')</small></label>' +
              '<input id="pb-in-scores" type="text" value="' + escHtml(state.scoresRaw) + '" />' +
            '</div>' +
            '<div class="pb-packed-row">' +
              '<span class="pb-packed-lbl">' + escHtml(T.fields.packedLabel) + '</span>' +
              '<div class="pb-pill-group">' +
                '<button type="button" class="pb-pill' + (state.packed ? ' is-active' : '') + '" data-packed="1">' + escHtml(T.fields.packedOn) + '</button>' +
                '<button type="button" class="pb-pill' + (!state.packed ? ' is-active' : '') + '" data-packed="0">' + escHtml(T.fields.packedOff) + '</button>' +
              '</div>' +
            '</div>' +
            '<div class="pb-actions">' +
              '<button type="button" class="pb-btn-reset" id="pb-reset-btn">' + escHtml(T.fields.reset) + '</button>' +
            '</div>' +
          '</div>' +
          '<div class="pb-output">' +
            '<div class="pb-bars">' +
              '<div class="pb-bar-head">' +
                '<span class="pb-bar-k">' + escHtml(T.comp.pbLabel) + ' vs ' + escHtml(T.comp.jsonLabel) + '</span>' +
                '<span class="pb-bar-delta">' + escHtml(diffText) + '</span>' +
              '</div>' +
              '<div class="pb-bar-item">' +
                '<div class="pb-bar-meta"><span>' + escHtml(T.comp.pbLabel) + '</span><strong>' + res.totalBytes + ' ' + escHtml(T.comp.bytesUnit) + '</strong></div>' +
                '<div class="pb-btrack"><div class="pb-bfill is-pb" style="width:' + pbPct + '%"></div></div>' +
              '</div>' +
              '<div class="pb-bar-item">' +
                '<div class="pb-bar-meta"><span>' + escHtml(T.comp.jsonLabel) + '</span><strong>' + res.jsonBytes + ' ' + escHtml(T.comp.bytesUnit) + '</strong></div>' +
                '<div class="pb-btrack"><div class="pb-bfill is-json" style="width:' + jsonPct + '%"></div></div>' +
              '</div>' +
            '</div>' +
            '<div class="pb-hex-panel">' +
              '<div class="pb-hex-head">' +
                '<span>' + escHtml(T.comp.hexTitle) + '</span>' +
                '<span class="pb-legend">' +
                  '<i class="pb-dot is-tag"></i>' + escHtml(T.comp.legendTag) +
                  '<i class="pb-dot is-len"></i>' + escHtml(T.comp.legendLen) +
                  '<i class="pb-dot is-val"></i>' + escHtml(T.comp.legendVal) +
                '</span>' +
              '</div>' +
              '<div class="pb-rec-list">' + recordsHtml + '</div>' +
            '</div>' +
            '<div class="pb-json-panel">' +
              '<div class="pb-json-head">' + escHtml(T.comp.jsonTitle) + ' (' + res.jsonBytes + ' B)</div>' +
              '<pre class="pb-json-pre">' + escHtml(res.jsonStr) + '</pre>' +
            '</div>' +
          '</div>' +
        '</div>';
    } else {
      var n = clampInt32(state.bitInput);
      var i32Unsigned = BigInt.asUintN(64, BigInt(n)).toString();
      var i32Bytes = encodeVarint64Signed(n);
      var zzVal = zigzag32(n);
      var s32Bytes = encodeVarintUint(zzVal);
      var presets = [1, 150, -1, -2, 16384, 2147483647];

      bitHtml =
        '<div class="pb-bitlab">' +
          '<div class="pb-bit-controls">' +
            '<div class="pb-field pb-bit-input">' +
              '<label for="pb-bit-n">' + escHtml(T.bitlab.inputLabel) + '</label>' +
              '<input id="pb-bit-n" type="number" step="1" value="' + n + '" />' +
            '</div>' +
            '<div class="pb-presets">' +
              '<span class="pb-presets-lbl">' + escHtml(T.bitlab.presetsLabel) + '</span>' +
              presets.map(function (p) {
                return '<button type="button" class="pb-pill' + (n === p ? ' is-active' : '') + '" data-preset="' + p + '">' + p + '</button>';
              }).join('') +
            '</div>' +
          '</div>' +
          '<div class="pb-bit-grid">' +
            '<div class="pb-bit-card">' +
              '<div class="pb-bit-card-head">' +
                '<h4>' + escHtml(T.bitlab.int32Title) + '</h4>' +
                '<span class="pb-badge">' + i32Bytes.length + ' ' + escHtml(T.bitlab.byteUnit) + '</span>' +
              '</div>' +
              '<div class="pb-bit-kv">' +
                '<span>' + escHtml(T.bitlab.mappedLabel) + ': <code>' + i32Unsigned + '</code></span>' +
                '<span>' + escHtml(T.bitlab.byteCount) + ': <b>' + i32Bytes.length + ' B</b></span>' +
              '</div>' +
              '<div class="pb-bcells">' + renderByteBreakdown(i32Bytes) + '</div>' +
              '<p class="pb-bit-note">' + escHtml(T.bitlab.negNote) + '</p>' +
            '</div>' +
            '<div class="pb-bit-card">' +
              '<div class="pb-bit-card-head">' +
                '<h4>' + escHtml(T.bitlab.sint32Title) + '</h4>' +
                '<span class="pb-badge is-dark">' + s32Bytes.length + ' ' + escHtml(T.bitlab.byteUnit) + '</span>' +
              '</div>' +
              '<div class="pb-bit-kv">' +
                '<span>' + escHtml(T.bitlab.formulaLabel) + ': <code>(' + n + ' &lt;&lt; 1) ^ (' + n + ' &gt;&gt; 31) = ' + zzVal + '</code></span>' +
                '<span>' + escHtml(T.bitlab.byteCount) + ': <b>' + s32Bytes.length + ' B</b></span>' +
              '</div>' +
              '<div class="pb-bcells">' + renderByteBreakdown(s32Bytes) + '</div>' +
              '<p class="pb-bit-note">' + escHtml(T.bitlab.zigzagNote) + '</p>' +
            '</div>' +
          '</div>' +
          '<div class="pb-bit-legend">' +
            '<span><b>MSB=1</b>: ' + escHtml(T.bitlab.msbCont) + '</span>' +
            '<span><b>MSB=0</b>: ' + escHtml(T.bitlab.msbStop) + '</span>' +
          '</div>' +
        '</div>';
    }

    root.innerHTML =
      '<div class="pb-card">' +
        '<div class="pb-head">' +
          '<div class="pb-kicker">' + escHtml(T.kicker) + '</div>' +
          '<h3 class="pb-title">' + escHtml(T.title) + '</h3>' +
          '<p class="pb-sub">' + escHtml(T.subtitle) + '</p>' +
        '</div>' +
        '<div class="pb-tabs" role="tablist">' +
          '<button type="button" role="tab" aria-selected="' + (state.tab === 'tlv') + '" class="pb-tab' + (state.tab === 'tlv' ? ' is-active' : '') + '" data-tab="tlv">' + escHtml(T.tabs.tlv) + '</button>' +
          '<button type="button" role="tab" aria-selected="' + (state.tab === 'varint') + '" class="pb-tab' + (state.tab === 'varint' ? ' is-active' : '') + '" data-tab="varint">' + escHtml(T.tabs.varint) + '</button>' +
        '</div>' +
        '<div class="pb-stage">' + (state.tab === 'tlv' ? tlvHtml : bitHtml) + '</div>' +
        '<div class="pb-foot">' + escHtml(T.foot) + '</div>' +
      '</div>';

    bindEvents();
  }

  function bindEvents() {
    root.querySelectorAll('[data-tab]').forEach(function (btn) {
      btn.addEventListener('click', function () {
        state.tab = btn.getAttribute('data-tab');
        render();
      });
    });

    if (state.tab === 'tlv') {
      var inName = document.getElementById('pb-in-name');
      var inId = document.getElementById('pb-in-id');
      var inEmail = document.getElementById('pb-in-email');
      var inDelta = document.getElementById('pb-in-delta');
      var inScores = document.getElementById('pb-in-scores');
      var resetBtn = document.getElementById('pb-reset-btn');

      function preserveFocusAndRender(id, pos) {
        render();
        var el = document.getElementById(id);
        if (el) {
          el.focus();
          if (typeof pos === 'number' && el.setSelectionRange) {
            try { el.setSelectionRange(pos, pos); } catch (_) {}
          }
        }
      }

      if (inName) inName.addEventListener('input', function () {
        state.name = inName.value;
        preserveFocusAndRender('pb-in-name', inName.selectionStart);
      });
      if (inId) inId.addEventListener('input', function () {
        state.id = inId.value === '' ? 0 : inId.value;
        preserveFocusAndRender('pb-in-id');
      });
      if (inEmail) inEmail.addEventListener('input', function () {
        state.email = inEmail.value;
        preserveFocusAndRender('pb-in-email', inEmail.selectionStart);
      });
      if (inDelta) inDelta.addEventListener('input', function () {
        state.delta = inDelta.value === '' ? 0 : inDelta.value;
        preserveFocusAndRender('pb-in-delta');
      });
      if (inScores) inScores.addEventListener('input', function () {
        state.scoresRaw = inScores.value;
        preserveFocusAndRender('pb-in-scores', inScores.selectionStart);
      });
      if (resetBtn) resetBtn.addEventListener('click', function () {
        state.name = 'John Doe';
        state.id = 150;
        state.email = 'jdoe@example.com';
        state.delta = -2;
        state.scoresRaw = '1, 2, 3';
        state.packed = true;
        render();
      });

      root.querySelectorAll('[data-packed]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.packed = btn.getAttribute('data-packed') === '1';
          render();
        });
      });
    } else {
      var bitIn = document.getElementById('pb-bit-n');
      if (bitIn) bitIn.addEventListener('input', function () {
        state.bitInput = bitIn.value === '' || bitIn.value === '-' ? 0 : bitIn.value;
        if (bitIn.value === '-') return;
        render();
        var el = document.getElementById('pb-bit-n');
        if (el) el.focus();
      });

      root.querySelectorAll('[data-preset]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          state.bitInput = Number(btn.getAttribute('data-preset'));
          render();
        });
      });
    }
  }

  render();
})();
