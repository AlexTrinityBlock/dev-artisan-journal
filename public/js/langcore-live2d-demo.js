(() => {
  const ROOT_ID = 'lc2d-live-demo';
  const root = document.getElementById(ROOT_ID);
  if (!root) return;

  const lang = root.getAttribute('data-lang') || 'en';

  const I18N = {
    en: {
      eyebrow: 'INTERACTIVE LAB // LIVE2DWEBGLRENDERER & NB3 SLICER',
      title: '2.5D Mesh Deformation & 4-Pass Layer Decomposition Sandbox',
      subtitle: 'Drag the head-turn sliders or move your pointer to inspect SkullSurface asymmetric squeeze, tr–bl adaptive grid triangulation, and MultiPendulumChain hair physics—or switch to the Nano Banana 3 4-pass slicer.',
      tabMesh: '1. 2.5D Mesh & Physics',
      tabSlicer: '2. NB3 4-Pass Slicer',
      angleX: 'ParamAngleX (Yaw)',
      angleY: 'ParamAngleY (Pitch)',
      eyeOpen: 'ParamEyeOpen (Blink)',
      mouthOpen: 'ParamMouthOpenY',
      wireframe: 'Show tr–bl Mesh Wireframe',
      pointerTrack: 'Pointer Tracking',
      impulseBtn: 'Hair Physics Impulse',
      resetBtn: 'Reset Pose',
      teleTris: 'Triangles',
      teleVerts: 'Vertices',
      teleSkull: 'Skull Squeeze (Near/Far)',
      telePendulum: 'Hair Pendulum θ',
      slicerStages: [
        { id: 'input', label: 'Input (2K)', title: 'Raw 2K Character Sheet (1024×1536 / 2K)', badge: 'SOURCE', desc: 'Single flat RGBA/RGB character illustration before decomposition. Direct warping without layering tears the neck, occludes eyes behind bangs, and leaves a hollow void behind the face on head turns.', stats: [['Resolution', '2K (gemini-nano-banana-3)'], ['Thinking', 'thinking_level: "high"'], ['Prompt', 'Canvas Lock + Native RGBA'], ['Target', '47 Parts in rig.json (schema: 2)']] },
        { id: 'p1', label: 'Pass 1: Body', title: 'Pass 1 — Body & Torso Decomposition (6 Layers)', badge: 'P1 (SEQUENTIAL)', desc: 'Extracts torso, neck, hips, arm_L, arm_R, and skirt/dress. Neck and torso receive adaptive grid refinement so Body6Dof tilt and gripBinding hand-to-skirt anchors deform smoothly.', stats: [['Parts', '6 Body Layers'], ['Grid', '16×16 → 22×20 (Neck refined)'], ['Binding', 'gripBinding.ts (Hand ↔ Skirt)'], ['Z-Order', 'Behind Head & Front Hair']] },
        { id: 'p2', label: 'Pass 2: Face', title: 'Pass 2 — Face & Expression Base (5 Layers)', badge: 'P2 (PARALLEL)', desc: 'Runs in parallel with Pass 3. Isolates head_base, brow_L, brow_R, nose, and mouth_cavity. Face features sit on the SkullSurface projection plane for asymmetric TURN_NEAR / TURN_FAR yaw squeeze.', stats: [['Parts', '5 Face Layers'], ['Grid', '18×18 (Mouth/Chin refined)'], ['Projection', 'SkullSurface + head9Axis'], ['Mouth', 'Stencil-clipped cavity & lip curve']] },
        { id: 'p3', label: 'Pass 3: Hair + Insert', title: 'Pass 3 — Hair & Shadowed Rear-Hair Insert (5 Layers)', badge: 'P3 (PARALLEL)', desc: 'Extracts hair_front, hair_side_L/R, hair_back, plus the critical independent shadowed inner rear-hair insert that inpaints the face-shaped hole so ±30° head turns never expose a bald gap.', stats: [['Parts', '5 Hair Layers + Rear Insert'], ['Physics', 'MultiPendulumChain (damped FK)'], ['Inpaint', 'Occluded inner-hair shadow patch'], ['Gate', 'check_rear_hair.py verified']] },
        { id: 'p4', label: 'Pass 4: Eyes', title: 'Pass 4 — Eyes & Stencil Masks (6 Layers)', badge: 'P4 (SEQUENTIAL)', desc: 'Extracts sclera_L/R, iris_L/R, and eyelid_L/R. Iris layers bind clipBy: sclera so WebGL2 Stencil/FBO clipping keeps pupils strictly inside the eye opening during blinks and extreme yaw.', stats: [['Parts', '6 Eye Layers'], ['Clipping', 'WebGL2 Stencil / FBO (clipBy)'], ['Grid', '14×14 (Lid Bézier 1D warp)'], ['Follow', 'Eye-line parallax + blink squash']] },
        { id: 'sift', label: 'SIFT + Gate', title: 'SIFT + RANSAC Registration & Rear-Hair Occlusion Gate', badge: 'VERIFICATION', desc: 'Aligns every generated pass back to the original 2K canvas using OpenCV SIFT (6000 features, Lowe ratio 0.75, RANSAC 3.0px, >=10 inliers) and premultiplied float32 INTER_CUBIC warping.', stats: [['Features', 'SIFT_create(nfeatures=6000)'], ['Match', 'Lowe 0.75 · RANSAC 3.0px (≥10)'], ['Warp', 'Premultiplied float32 INTER_CUBIC'], ['Alpha Check', 'hasNativeAlpha + Fake-Checkerboard Gate']] },
        { id: 'rig', label: 'rig.json (47P)', title: 'rigkit Atomic Pack Output (rig.json schema: 2)', badge: 'PACKED', desc: 'Packs all 47 verified RGBA parts, meshCols × meshRows dimensions, clipBy masks, and 11 coupled physics pendulums atomically into rig.json via createAtomicPackWriter.', stats: [['Schema', 'rig.json (schema: 2)'], ['Total Parts', '47 Parts (55 PartRole enum)'], ['Physics', '11 Coupled Pendulums'], ['Writer', 'createAtomicPackWriter (Atomic)']] }
      ],
      footLeft: 'CLIENT-SIDE CANVAS2D MESH ENGINE · ZERO EXTERNAL DEPS',
      footRight: 'INSPIRED BY MISAKAGO/LANGCORE-LIVE2D-STUDIO'
    },
    'zh-hant': {
      eyebrow: '互動實驗室 // LIVE2DWEBGLRENDERER & NB3 分層管線',
      title: '2.5D 網格變形與 Nano Banana 3 四階段拆層沙盒',
      subtitle: '拖曳轉頭滑桿或移動游標，即時觀察 SkullSurface 非對稱擠壓、tr–bl 自適應網格三角化與 MultiPendulumChain 頭髮物理擺動；或切換至 NB3 四階段拆層檢視器。',
      tabMesh: '1. 2.5D 網格與物理沙盒',
      tabSlicer: '2. NB3 四階段拆層檢視',
      angleX: 'ParamAngleX (水平轉頭)',
      angleY: 'ParamAngleY (上下點頭)',
      eyeOpen: 'ParamEyeOpen (眨眼開合)',
      mouthOpen: 'ParamMouthOpenY (張嘴幅度)',
      wireframe: '顯示 tr–bl 網格線框',
      pointerTrack: '游標視線追蹤',
      impulseBtn: '觸發頭髮物理脈衝',
      resetBtn: '重置姿態',
      teleTris: '三角形總數',
      teleVerts: '頂點總數',
      teleSkull: '顱骨近/遠側縮放',
      telePendulum: '髮束擺角 θ',
      slicerStages: [
        { id: 'input', label: 'Input (2K)', title: '原始 2K 角色立繪 (未拆層)', badge: 'SOURCE', desc: '未經拆層的單張 RGBA/RGB 角色原畫。若直接對整張圖做網格變形，轉頭時會撕裂脖子、瀏海遮擋眼睛，並在臉部後方露出空洞。', stats: [['解析度', '2K (gemini-nano-banana-3)'], ['推理深度', 'thinking_level: "high"'], ['提示工程', 'Canvas Lock + Native RGBA'], ['輸出目標', 'rig.json 47 個組件 (schema: 2)']] },
        { id: 'p1', label: 'Pass 1: Body', title: 'Pass 1 — 身體與軀幹拆層 (6 層)', badge: 'P1 (SEQUENTIAL)', desc: '拆出 torso、neck、hips、arm_L/R 與 skirt/dress。頸部與軀幹套用局部自適應網格加密，讓 Body6Dof 傾斜與 gripBinding 手部貼裙錨點平滑變形。', stats: [['組件數', '6 個身體圖層'], ['網格', '16×16 → 22×20 (頸部加密)'], ['綁定', 'gripBinding.ts (手部 ↔ 裙擺)'], ['層序', '位於頭部與前髮後方']] },
        { id: 'p2', label: 'Pass 2: Face', title: 'Pass 2 — 臉部與五官基底 (5 層)', badge: 'P2 (PARALLEL)', desc: '與 Pass 3 並行執行。拆出 head_base、brow_L/R、nose 與 mouth_cavity。五官貼合 SkullSurface 投影面，於左右轉頭時產生非對稱的 TURN_NEAR / TURN_FAR 擠壓。', stats: [['組件數', '5 個臉部圖層'], ['網格', '18×18 (嘴部/下巴加密)'], ['投影', 'SkullSurface + head9Axis'], ['口腔', 'Stencil 遮罩裁切口內與唇線']] },
        { id: 'p3', label: 'Pass 3: Hair + Insert', title: 'Pass 3 — 頭髮與後髮陰影補片 (5 層)', badge: 'P3 (PARALLEL)', desc: '拆出 hair_front、hair_side_L/R、hair_back，以及關鍵的「獨立陰影內層後髮補片」——專門填補臉部遮擋造成的空洞，確保 ±30° 轉頭不露餡。', stats: [['組件數', '5 個髮層 + 後髮補片'], ['物理', 'MultiPendulumChain (阻尼 FK)'], ['補繪', '被遮擋的內層後髮陰影補片'], ['閘門', 'check_rear_hair.py 覆蓋驗證']] },
        { id: 'p4', label: 'Pass 4: Eyes', title: 'Pass 4 — 眼部與 Stencil 遮罩 (6 層)', badge: 'P4 (SEQUENTIAL)', desc: '拆出 sclera_L/R、iris_L/R 與 eyelid_L/R。虹膜圖層透過 clipBy: sclera 綁定 WebGL2 Stencil / FBO 裁切，確保眨眼與大角度轉頭時瞳孔不溢出眼白。', stats: [['組件數', '6 個眼部圖層'], ['裁切', 'WebGL2 Stencil / FBO (clipBy)'], ['網格', '14×14 (眼瞼 1D 貝茲彎曲)'], ['跟隨', '眼線視差 + 眨眼壓縮']] },
        { id: 'sift', label: 'SIFT + Gate', title: 'SIFT + RANSAC 對齊與後髮遮擋檢查閘門', badge: 'VERIFICATION', desc: '使用 OpenCV SIFT (6000 特徵點、Lowe 比率 0.75、RANSAC 3.0px、≥10 內點) 與預乘 float32 INTER_CUBIC 仿射變換將各 Pass 對齊回 2K 原畫，並執行偽棋盤格與後髮缺口檢查。', stats: [['特徵提取', 'SIFT_create(nfeatures=6000)'], ['匹配過濾', 'Lowe 0.75 · RANSAC 3.0px (≥10)'], ['重採樣', 'Premultiplied float32 INTER_CUBIC'], ['透明檢查', 'hasNativeAlpha + 偽棋盤格攔截']] },
        { id: 'rig', label: 'rig.json (47P)', title: 'rigkit 原子化打包輸出 (rig.json schema: 2)', badge: 'PACKED', desc: '透過 createAtomicPackWriter 將全部 47 個驗證通過的 RGBA 圖層、meshCols × meshRows 網格規格、clipBy 遮罩關係與 11 條耦合鐘擺物理鏈原子寫入 rig.json。', stats: [['格式', 'rig.json (schema: 2)'], ['總組件', '47 個組件 (55 種 PartRole)'], ['物理鏈', '11 條耦合鐘擺鏈'], ['寫入器', 'createAtomicPackWriter (原子寫入)']] }
      ],
      footLeft: '純前端 CANVAS2D 網格引擎 · 零外部相依',
      footRight: '靈感與參數源自 MISAKAGO/LANGCORE-LIVE2D-STUDIO'
    },
    'zh-hans': {
      eyebrow: '互动实验室 // LIVE2DWEBGLRENDERER & NB3 分层管线',
      title: '2.5D 网格变形与 Nano Banana 3 四阶段拆层沙盒',
      subtitle: '拖动转头滑杆或移动光标，实时观察 SkullSurface 非对称挤压、tr–bl 自适应网格三角化与 MultiPendulumChain 头发物理摆动；或切换至 NB3 四阶段拆层查看器。',
      tabMesh: '1. 2.5D 网格与物理沙盒',
      tabSlicer: '2. NB3 四阶段拆层查看',
      angleX: 'ParamAngleX (水平转头)',
      angleY: 'ParamAngleY (上下点头)',
      eyeOpen: 'ParamEyeOpen (眨眼开合)',
      mouthOpen: 'ParamMouthOpenY (张嘴幅度)',
      wireframe: '显示 tr–bl 网格线框',
      pointerTrack: '光标视线追踪',
      impulseBtn: '触发头发物理脉冲',
      resetBtn: '重置姿态',
      teleTris: '三角形总数',
      teleVerts: '顶点总数',
      teleSkull: '颅骨近/远侧缩放',
      telePendulum: '发束摆角 θ',
      slicerStages: [
        { id: 'input', label: 'Input (2K)', title: '原始 2K 角色立绘 (未拆层)', badge: 'SOURCE', desc: '未经拆层的单张 RGBA/RGB 角色原画。若直接对整张图做网格变形，转头时会撕裂脖子、刘海遮挡眼睛，并在脸部后方露出空洞。', stats: [['分辨率', '2K (gemini-nano-banana-3)'], ['推理深度', 'thinking_level: "high"'], ['提示工程', 'Canvas Lock + Native RGBA'], ['输出目标', 'rig.json 47 个组件 (schema: 2)']] },
        { id: 'p1', label: 'Pass 1: Body', title: 'Pass 1 — 身体与躯干拆层 (6 层)', badge: 'P1 (SEQUENTIAL)', desc: '拆出 torso、neck、hips、arm_L/R 与 skirt/dress。颈部与躯干应用局部自适应网格加密，让 Body6Dof 倾斜与 gripBinding 手部贴裙锚点平滑变形。', stats: [['组件数', '6 个身体图层'], ['网格', '16×16 → 22×20 (颈部加密)'], ['绑定', 'gripBinding.ts (手部 ↔ 裙摆)'], ['层序', '位于头部与前发后方']] },
        { id: 'p2', label: 'Pass 2: Face', title: 'Pass 2 — 脸部与五官基底 (5 层)', badge: 'P2 (PARALLEL)', desc: '与 Pass 3 并行执行。拆出 head_base、brow_L/R、nose 与 mouth_cavity。五官贴合 SkullSurface 投影面，在左右转头时产生非对称的 TURN_NEAR / TURN_FAR 挤压。', stats: [['组件数', '5 个脸部图层'], ['网格', '18×18 (嘴部/下巴加密)'], ['投影', 'SkullSurface + head9Axis'], ['口腔', 'Stencil 遮罩裁切口内与唇线']] },
        { id: 'p3', label: 'Pass 3: Hair + Insert', title: 'Pass 3 — 头发与后发阴影补片 (5 层)', badge: 'P3 (PARALLEL)', desc: '拆出 hair_front、hair_side_L/R、hair_back，以及关键的“独立阴影内层后发补片”——专门填补脸部遮挡造成的空洞，确保 ±30° 转头不露馅。', stats: [['组件数', '5 个发层 + 后发补片'], ['物理', 'MultiPendulumChain (阻尼 FK)'], ['补绘', '被遮挡的内层后发阴影补片'], ['闸门', 'check_rear_hair.py 覆盖验证']] },
        { id: 'p4', label: 'Pass 4: Eyes', title: 'Pass 4 — 眼部与 Stencil 遮罩 (6 层)', badge: 'P4 (SEQUENTIAL)', desc: '拆出 sclera_L/R、iris_L/R 与 eyelid_L/R。虹膜图层通过 clipBy: sclera 绑定 WebGL2 Stencil / FBO 裁切，确保眨眼与大角度转头时瞳孔不溢出眼白。', stats: [['组件数', '6 个眼部图层'], ['裁切', 'WebGL2 Stencil / FBO (clipBy)'], ['网格', '14×14 (眼睑 1D 贝兹弯曲)'], ['跟随', '眼线视差 + 眨眼压缩']] },
        { id: 'sift', label: 'SIFT + Gate', title: 'SIFT + RANSAC 对齐与后发遮挡检查闸门', badge: 'VERIFICATION', desc: '使用 OpenCV SIFT (6000 特征点、Lowe 比率 0.75、RANSAC 3.0px、≥10 内点) 与预乘 float32 INTER_CUBIC 仿射变换将各 Pass 对齐回 2K 原画，并执行伪棋盘格与后发缺口检查。', stats: [['特征提取', 'SIFT_create(nfeatures=6000)'], ['匹配过滤', 'Lowe 0.75 · RANSAC 3.0px (≥10)'], ['重采样', 'Premultiplied float32 INTER_CUBIC'], ['透明检查', 'hasNativeAlpha + 伪棋盘格拦截']] },
        { id: 'rig', label: 'rig.json (47P)', title: 'rigkit 原子化打包输出 (rig.json schema: 2)', badge: 'PACKED', desc: '通过 createAtomicPackWriter 将全部 47 个验证通过的 RGBA 图层、meshCols × meshRows 网格规格、clipBy 遮罩关系与 11 条耦合钟摆物理链原子写入 rig.json。', stats: [['格式', 'rig.json (schema: 2)'], ['总组件', '47 个组件 (55 种 PartRole)'], ['物理链', '11 条耦合钟摆链'], ['写入器', 'createAtomicPackWriter (原子写入)']] }
      ],
      footLeft: '纯前端 CANVAS2D 网格引擎 · 零外部依赖',
      footRight: '灵感与参数源自 MISAKAGO/LANGCORE-LIVE2D-STUDIO'
    }
  };

  const t = I18N[lang] || I18N.en;

  // Build DOM
  root.innerHTML = `
    <div class="lc2d-shell">
      <div class="lc2d-head">
        <div class="lc2d-head-meta">
          <div class="lc2d-eyebrow">${t.eyebrow}</div>
          <h3 class="lc2d-title">${t.title}</h3>
          <p class="lc2d-sub">${t.subtitle}</p>
        </div>
        <div class="lc2d-tabs" role="tablist">
          <button type="button" role="tab" data-tab="mesh" aria-selected="true">${t.tabMesh}</button>
          <button type="button" role="tab" data-tab="slicer" aria-selected="false">${t.tabSlicer}</button>
        </div>
      </div>

      <div class="lc2d-panel is-active" data-panel="mesh">
        <div class="lc2d-grid">
          <div class="lc2d-stage-wrap">
            <canvas class="lc2d-canvas" id="lc2d-mesh-canvas" width="640" height="520"></canvas>
            <div class="lc2d-telemetry" id="lc2d-telemetry">
              <div><span>${t.teleTris}</span><strong id="lc2d-val-tris">0</strong></div>
              <div><span>${t.teleVerts}</span><strong id="lc2d-val-verts">0</strong></div>
              <div><span>${t.teleSkull}</span><strong id="lc2d-val-skull">1.00 / 1.00</strong></div>
              <div><span>${t.telePendulum}</span><strong id="lc2d-val-pend">0.0°</strong></div>
            </div>
          </div>
          <div class="lc2d-controls">
            <label class="lc2d-ctrl">
              <div class="lc2d-ctrl-top"><span>${t.angleX}</span><code id="lc2d-lbl-ax">0.0°</code></div>
              <input type="range" id="lc2d-in-ax" min="-30" max="30" step="0.5" value="0" />
            </label>
            <label class="lc2d-ctrl">
              <div class="lc2d-ctrl-top"><span>${t.angleY}</span><code id="lc2d-lbl-ay">0.0°</code></div>
              <input type="range" id="lc2d-in-ay" min="-30" max="30" step="0.5" value="0" />
            </label>
            <label class="lc2d-ctrl">
              <div class="lc2d-ctrl-top"><span>${t.eyeOpen}</span><code id="lc2d-lbl-eye">1.00</code></div>
              <input type="range" id="lc2d-in-eye" min="0" max="1" step="0.02" value="1" />
            </label>
            <label class="lc2d-ctrl">
              <div class="lc2d-ctrl-top"><span>${t.mouthOpen}</span><code id="lc2d-lbl-mouth">0.12</code></div>
              <input type="range" id="lc2d-in-mouth" min="0" max="1" step="0.02" value="0.12" />
            </label>
            <div class="lc2d-toggles">
              <label class="lc2d-check"><input type="checkbox" id="lc2d-chk-wire" checked /><span>${t.wireframe}</span></label>
              <label class="lc2d-check"><input type="checkbox" id="lc2d-chk-track" /><span>${t.pointerTrack}</span></label>
            </div>
            <div class="lc2d-actions">
              <button type="button" class="lc2d-btn lc2d-btn-primary" id="lc2d-btn-impulse">${t.impulseBtn}</button>
              <button type="button" class="lc2d-btn" id="lc2d-btn-reset">${t.resetBtn}</button>
            </div>
          </div>
        </div>
      </div>

      <div class="lc2d-panel" data-panel="slicer">
        <div class="lc2d-stage-bar" id="lc2d-slicer-bar">
          ${t.slicerStages.map((s, idx) => `<button type="button" data-stage="${s.id}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${s.label}</button>`).join('')}
        </div>
        <div class="lc2d-grid">
          <div class="lc2d-stage-wrap">
            <canvas class="lc2d-canvas" id="lc2d-slicer-canvas" width="640" height="520"></canvas>
          </div>
          <div class="lc2d-slicer-info" id="lc2d-slicer-info"></div>
        </div>
      </div>

      <div class="lc2d-foot">
        <span>${t.footLeft}</span>
        <span>${t.footRight}</span>
      </div>
    </div>
  `;

  // Tab switching
  const tabBtns = root.querySelectorAll('.lc2d-tabs button');
  const panels = root.querySelectorAll('.lc2d-panel');
  let activeTab = 'mesh';
  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      activeTab = btn.getAttribute('data-tab');
      tabBtns.forEach(b => b.setAttribute('aria-selected', b === btn ? 'true' : 'false'));
      panels.forEach(p => p.classList.toggle('is-active', p.getAttribute('data-panel') === activeTab));
      if (activeTab === 'slicer') drawSlicerStage();
    });
  });

  // =========================================================================
  // PART 1: REAL-TIME 2.5D MESH & PHYSICS SANDBOX
  // =========================================================================
  const meshCanvas = document.getElementById('lc2d-mesh-canvas');
  const mctx = meshCanvas.getContext('2d');

  const inAx = document.getElementById('lc2d-in-ax');
  const inAy = document.getElementById('lc2d-in-ay');
  const inEye = document.getElementById('lc2d-in-eye');
  const inMouth = document.getElementById('lc2d-in-mouth');
  const chkWire = document.getElementById('lc2d-chk-wire');
  const chkTrack = document.getElementById('lc2d-chk-track');
  const btnImpulse = document.getElementById('lc2d-btn-impulse');
  const btnReset = document.getElementById('lc2d-btn-reset');

  const lblAx = document.getElementById('lc2d-lbl-ax');
  const lblAy = document.getElementById('lc2d-lbl-ay');
  const lblEye = document.getElementById('lc2d-lbl-eye');
  const lblMouth = document.getElementById('lc2d-lbl-mouth');
  const valTris = document.getElementById('lc2d-val-tris');
  const valVerts = document.getElementById('lc2d-val-verts');
  const valSkull = document.getElementById('lc2d-val-skull');
  const valPend = document.getElementById('lc2d-val-pend');

  const state = {
    ax: 0, ay: 0, eyeOpen: 1.0, mouthOpen: 0.12,
    targetAx: 0, targetAy: 0,
    wireframe: true,
    track: false,
    // 2-segment damped pendulum chain for hair physics (MultiPendulumChain style)
    hairTheta1: 0, hairOmega1: 0,
    hairTheta2: 0, hairOmega2: 0,
    prevAx: 0,
    blinkTimer: 0
  };

  // Mirrors webglRenderer.ts buildAxisBreaks() + refineAxisBreaks()
  function buildAxisBreaks(count) {
    const arr = [];
    for (let i = 0; i <= count; i++) arr.push(i / count);
    return arr;
  }
  function refineAxisBreaks(breaks, uMin, uMax, factor = 2) {
    const out = [breaks[0]];
    for (let i = 0; i < breaks.length - 1; i++) {
      const a = breaks[i];
      const b = breaks[i + 1];
      const mid = 0.5 * (a + b);
      if (mid >= uMin && mid <= uMax) {
        for (let k = 1; k < factor; k++) out.push(a + (b - a) * (k / factor));
      }
      out.push(b);
    }
    return out;
  }

  // Build locally refined grids for each anatomical part
  const headX = refineAxisBreaks(buildAxisBreaks(10), 0.22, 0.78, 2);
  const headY = refineAxisBreaks(buildAxisBreaks(10), 0.35, 0.85, 2);
  const hairX = buildAxisBreaks(10);
  const hairY = refineAxisBreaks(buildAxisBreaks(10), 0.45, 0.95, 2);
  const torsoX = refineAxisBreaks(buildAxisBreaks(8), 0.3, 0.7, 2);
  const torsoY = refineAxisBreaks(buildAxisBreaks(8), 0.0, 0.35, 2);

  // SkullSurface horizontal asymmetric squeeze (TURN_NEAR / TURN_FAR)
  function skullProject(nx, ny, yawDeg, pitchDeg, depthBias = 0) {
    const yaw = yawDeg / 30; // -1..1
    const pitch = pitchDeg / 30;
    // Asymmetric squeeze: far side compresses more than near side
    const side = nx * yaw;
    const scaleX = side >= 0 ? (1 - 0.10 * Math.abs(yaw)) : (1 - 0.26 * Math.abs(yaw));
    const shiftX = yaw * (24 + depthBias * 14);
    const shiftY = pitch * (16 + depthBias * 8);
    // Slight cylindrical curvature on Y during yaw
    const curveY = (1 - nx * nx) * pitch * -7 + Math.abs(nx) * Math.abs(yaw) * 3;
    return {
      x: nx * scaleX + shiftX / 120,
      y: ny + (shiftY + curveY) / 140,
      nearScale: (1 - 0.10 * Math.abs(yaw)).toFixed(2),
      farScale: (1 - 0.26 * Math.abs(yaw)).toFixed(2)
    };
  }

  function createGridVerts(xs, ys, box, deformFn) {
    const rows = ys.length;
    const cols = xs.length;
    const verts = new Array(rows * cols);
    for (let r = 0; r < rows; r++) {
      const v = ys[r];
      for (let c = 0; c < cols; c++) {
        const u = xs[c];
        const px = box.x + u * box.w;
        const py = box.y + v * box.h;
        verts[r * cols + c] = deformFn(px, py, u, v);
      }
    }
    return { verts, rows, cols };
  }

  // Draw deformed mesh with tr–bl diagonal triangulation (matching webglRenderer.ts)
  function drawMeshGrid(ctx, grid, fillStyle, strokeWire, alpha = 1.0) {
    const { verts, rows, cols } = grid;
    ctx.save();
    ctx.globalAlpha = alpha;
    // Render filled quads/triangles
    for (let r = 0; r < rows - 1; r++) {
      for (let c = 0; c < cols - 1; c++) {
        const tl = verts[r * cols + c];
        const tr = verts[r * cols + (c + 1)];
        const bl = verts[(r + 1) * cols + c];
        const br = verts[(r + 1) * cols + (c + 1)];

        // Triangle 1: tl - tr - bl (tr-bl diagonal split)
        ctx.beginPath();
        ctx.moveTo(tl.x, tl.y);
        ctx.lineTo(tr.x, tr.y);
        ctx.lineTo(bl.x, bl.y);
        ctx.closePath();
        ctx.fillStyle = fillStyle;
        ctx.fill();

        // Triangle 2: tr - br - bl
        ctx.beginPath();
        ctx.moveTo(tr.x, tr.y);
        ctx.lineTo(br.x, br.y);
        ctx.lineTo(bl.x, bl.y);
        ctx.closePath();
        ctx.fill();
      }
    }
    if (strokeWire) {
      ctx.strokeStyle = 'rgba(56, 189, 248, 0.52)';
      ctx.lineWidth = 0.75;
      ctx.beginPath();
      for (let r = 0; r < rows - 1; r++) {
        for (let c = 0; c < cols - 1; c++) {
          const tl = verts[r * cols + c];
          const tr = verts[r * cols + (c + 1)];
          const bl = verts[(r + 1) * cols + c];
          const br = verts[(r + 1) * cols + (c + 1)];
          ctx.moveTo(tl.x, tl.y);
          ctx.lineTo(tr.x, tr.y);
          ctx.lineTo(bl.x, bl.y);
          ctx.lineTo(tl.x, tl.y);
          ctx.moveTo(tr.x, tr.y);
          ctx.lineTo(br.x, br.y);
          ctx.lineTo(bl.x, bl.y);
        }
      }
      ctx.stroke();
    }
    ctx.restore();
    return (rows - 1) * (cols - 1) * 2;
  }

  function stepPhysics(dt) {
    // Impulse from angular velocity of head yaw
    const dAx = (state.ax - state.prevAx) / Math.max(dt, 0.008);
    state.prevAx = state.ax;

    const k1 = 38.0, damp1 = 4.2;
    const k2 = 28.0, damp2 = 3.6;
    const target1 = -state.ax * 0.012;
    const acc1 = -k1 * (state.hairTheta1 - target1) - damp1 * state.hairOmega1 - dAx * 0.006;
    state.hairOmega1 += acc1 * dt;
    state.hairTheta1 += state.hairOmega1 * dt;

    const acc2 = -k2 * (state.hairTheta2 - state.hairTheta1 * 1.15) - damp2 * state.hairOmega2;
    state.hairOmega2 += acc2 * dt;
    state.hairTheta2 += state.hairOmega2 * dt;

    if (state.track) {
      state.ax += (state.targetAx - state.ax) * 0.16;
      state.ay += (state.targetAy - state.ay) * 0.16;
      inAx.value = state.ax.toFixed(1);
      inAy.value = state.ay.toFixed(1);
    }
  }

  function renderCharacter() {
    const W = meshCanvas.width;
    const H = meshCanvas.height;
    const isDark = document.documentElement.classList.contains('dark') || document.documentElement.getAttribute('data-theme') === 'dark';

    mctx.clearRect(0, 0, W, H);
    // Subtle blueprint grid background
    mctx.fillStyle = isDark ? '#141518' : '#f8fafc';
    mctx.fillRect(0, 0, W, H);
    mctx.strokeStyle = isDark ? 'rgba(148,163,184,0.08)' : 'rgba(15,23,42,0.06)';
    mctx.lineWidth = 1;
    for (let x = 32; x < W; x += 32) { mctx.beginPath(); mctx.moveTo(x, 0); mctx.lineTo(x, H); mctx.stroke(); }
    for (let y = 32; y < H; y += 32) { mctx.beginPath(); mctx.moveTo(0, y); mctx.lineTo(W, y); mctx.stroke(); }

    const cx = W * 0.5;
    const cy = H * 0.43;
    const yaw = state.ax;
    const pitch = state.ay;
    let totalTris = 0;
    let totalVerts = 0;

    // 1. Rear Hair (Back Hair + Shadowed Inner Rear-Hair Insert) - opposite parallax
    const rearGrid = createGridVerts(hairX, hairY, { x: cx - 115, y: cy - 110, w: 230, h: 310 }, (px, py, u, v) => {
      const nx = (px - cx) / 115;
      const ny = (py - cy) / 155;
      const p = skullProject(nx, ny, yaw, pitch, -0.85);
      const sway = Math.sin(state.hairTheta2) * Math.pow(v, 1.4) * 44;
      const taper = 1 - Math.pow(Math.max(0, v - 0.55), 1.3) * 0.22;
      return {
        x: cx + p.x * 115 * taper + sway - yaw * 0.55,
        y: cy + p.y * 155 - pitch * 0.25
      };
    });
    totalTris += drawMeshGrid(mctx, rearGrid, isDark ? '#273043' : '#334155', state.wireframe, 0.96);
    totalVerts += rearGrid.verts.length;

    // 2. Torso & Neck (Body6Dof counter-tilt)
    const torsoGrid = createGridVerts(torsoX, torsoY, { x: cx - 105, y: cy + 88, w: 210, h: 175 }, (px, py, u, v) => {
      const nx = (px - cx) / 105;
      const neckPinch = v < 0.28 ? (0.34 + v * 1.4) : (0.72 + (v - 0.28) * 0.45);
      const swayX = yaw * 0.28 * (1 - v * 0.7);
      const tiltY = pitch * 0.14 * (1 - v);
      return {
        x: cx + nx * 105 * neckPinch + swayX,
        y: py + tiltY
      };
    });
    totalTris += drawMeshGrid(mctx, torsoGrid, isDark ? '#1e293b' : '#475569', state.wireframe, 0.95);
    totalVerts += torsoGrid.verts.length;

    // Collar / Neck skin highlight
    const neckP = skullProject(0, 0.65, yaw * 0.4, pitch * 0.3, 0);
    mctx.fillStyle = '#f5d6c3';
    mctx.beginPath();
    mctx.ellipse(cx + neckP.x * 40, cy + 92, 22, 24, 0, 0, Math.PI * 2);
    mctx.fill();

    // 3. Head Base (SkullSurface Asymmetric Projection)
    const headBox = { x: cx - 84, y: cy - 88, w: 168, h: 184 };
    const headGrid = createGridVerts(headX, headY, headBox, (px, py, u, v) => {
      const nx = (px - cx) / 84;
      const ny = (py - cy) / 92;
      // Taper chin at bottom
      const chinTaper = v > 0.62 ? (1 - Math.pow((v - 0.62) / 0.38, 1.45) * 0.48) : (1 - Math.pow(Math.max(0, 0.25 - v) / 0.25, 1.5) * 0.2);
      const p = skullProject(nx * chinTaper, ny, yaw, pitch, 0.15);
      return { x: cx + p.x * 84, y: cy + p.y * 92 };
    });
    totalTris += drawMeshGrid(mctx, headGrid, '#fce4d6', state.wireframe, 0.98);
    totalVerts += headGrid.verts.length;

    // 4. Eyes (Stencil-clipped iris inside sclera + 1D Bezier eyelid)
    [-1, 1].forEach(side => {
      const eyeNx = side * 0.38;
      const eyeNy = 0.04;
      const ep = skullProject(eyeNx, eyeNy, yaw, pitch, 0.28);
      const ex = cx + ep.x * 84;
      const ey = cy + ep.y * 92;
      // Far eye squeezes horizontally more
      const sideFactor = (side * yaw < 0) ? 0.82 : 1.0;
      const ew = 22 * sideFactor;
      const eh = Math.max(2, 16 * state.eyeOpen);

      // Sclera clip path
      mctx.save();
      mctx.beginPath();
      mctx.ellipse(ex, ey, ew, eh, 0, 0, Math.PI * 2);
      mctx.fillStyle = '#ffffff';
      mctx.fill();
      mctx.clip();

      // Iris (clipped by sclera!)
      const gazeX = (yaw / 30) * 5;
      const gazeY = (pitch / 30) * 3;
      mctx.fillStyle = '#0ea5e9';
      mctx.beginPath();
      mctx.ellipse(ex + gazeX, ey + gazeY, 11 * sideFactor, 13, 0, 0, Math.PI * 2);
      mctx.fill();
      mctx.fillStyle = '#0f172a';
      mctx.beginPath();
      mctx.ellipse(ex + gazeX, ey + gazeY, 5 * sideFactor, 6.5, 0, 0, Math.PI * 2);
      mctx.fill();
      mctx.fillStyle = '#ffffff';
      mctx.beginPath();
      mctx.arc(ex + gazeX - 3.5, ey + gazeY - 4, 2.5, 0, Math.PI * 2);
      mctx.fill();
      mctx.restore();

      // Upper Eyelid 1D Bezier curve
      mctx.strokeStyle = '#0f172a';
      mctx.lineWidth = 3.2;
      mctx.lineCap = 'round';
      mctx.beginPath();
      mctx.moveTo(ex - ew - 2, ey + (1 - state.eyeOpen) * 4);
      mctx.quadraticCurveTo(ex, ey - eh * 1.15, ex + ew + 2, ey + (1 - state.eyeOpen) * 4);
      mctx.stroke();

      // Brow
      const bp = skullProject(eyeNx, -0.22, yaw, pitch, 0.32);
      mctx.strokeStyle = '#475569';
      mctx.lineWidth = 2.2;
      mctx.beginPath();
      mctx.moveTo(cx + bp.x * 84 - 16 * sideFactor, cy + bp.y * 92 + 2);
      mctx.quadraticCurveTo(cx + bp.x * 84, cy + bp.y * 92 - 4, cx + bp.x * 84 + 16 * sideFactor, cy + bp.y * 92 + 1);
      mctx.stroke();
    });

    // 5. Nose & Stencil-Clipped Mouth Cavity
    const np = skullProject(0, 0.28, yaw, pitch, 0.42);
    mctx.fillStyle = '#d99b82';
    mctx.beginPath();
    mctx.arc(cx + np.x * 84, cy + np.y * 92, 2.4, 0, Math.PI * 2);
    mctx.fill();

    const mp = skullProject(0, 0.54, yaw, pitch, 0.36);
    const mx = cx + mp.x * 84;
    const my = cy + mp.y * 92;
    const mw = 14 * (1 - 0.14 * Math.abs(yaw / 30));
    const mh = 2 + state.mouthOpen * 13;
    mctx.save();
    mctx.beginPath();
    mctx.ellipse(mx, my, mw, mh, 0, 0, Math.PI * 2);
    mctx.fillStyle = '#7f1d1d';
    mctx.fill();
    mctx.clip();
    mctx.fillStyle = '#f87171';
    mctx.beginPath();
    mctx.ellipse(mx, my + mh * 0.65, mw * 0.75, mh * 0.65, 0, 0, Math.PI * 2);
    mctx.fill();
    mctx.restore();
    mctx.strokeStyle = '#9f1239';
    mctx.lineWidth = 1.6;
    mctx.beginPath();
    mctx.moveTo(mx - mw, my - 1);
    mctx.quadraticCurveTo(mx, my + mh * 0.25, mx + mw, my - 1);
    mctx.stroke();

    // 6. Front Bangs + Side Hair (MultiPendulumChain driven)
    const frontHairGrid = createGridVerts(buildAxisBreaks(8), buildAxisBreaks(6), { x: cx - 94, y: cy - 114, w: 188, h: 122 }, (px, py, u, v) => {
      const nx = (px - cx) / 94;
      const ny = (py - cy) / 114;
      const p = skullProject(nx, ny, yaw, pitch, 0.58);
      const sway = Math.sin(state.hairTheta1) * v * 22;
      const tipWave = Math.sin(u * Math.PI * 3) * (v > 0.7 ? 14 : 0);
      return { x: cx + p.x * 94 + sway, y: cy + p.y * 114 + tipWave };
    });
    totalTris += drawMeshGrid(mctx, frontHairGrid, isDark ? '#38bdf8' : '#0284c7', state.wireframe, 0.88);
    totalVerts += frontHairGrid.verts.length;

    // Telemetry updates
    const skullInfo = skullProject(0, 0, yaw, pitch, 0);
    lblAx.textContent = `${state.ax.toFixed(1)}°`;
    lblAy.textContent = `${state.ay.toFixed(1)}°`;
    lblEye.textContent = state.eyeOpen.toFixed(2);
    lblMouth.textContent = state.mouthOpen.toFixed(2);
    valTris.textContent = String(totalTris);
    valVerts.textContent = String(totalVerts);
    valSkull.textContent = `${skullInfo.nearScale} / ${skullInfo.farScale}`;
    valPend.textContent = `${(state.hairTheta2 * 57.3).toFixed(1)}°`;
  }

  let lastTs = performance.now();
  function loop(now) {
    const dt = Math.min(0.05, (now - lastTs) / 1000);
    lastTs = now;
    if (activeTab === 'mesh') {
      stepPhysics(dt);
      renderCharacter();
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Input listeners
  inAx.addEventListener('input', e => { state.ax = parseFloat(e.target.value); });
  inAy.addEventListener('input', e => { state.ay = parseFloat(e.target.value); });
  inEye.addEventListener('input', e => { state.eyeOpen = parseFloat(e.target.value); });
  inMouth.addEventListener('input', e => { state.mouthOpen = parseFloat(e.target.value); });
  chkWire.addEventListener('change', e => { state.wireframe = e.target.checked; });
  chkTrack.addEventListener('change', e => { state.track = e.target.checked; });

  meshCanvas.addEventListener('pointermove', e => {
    if (!state.track) return;
    const rect = meshCanvas.getBoundingClientRect();
    const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
    state.targetAx = Math.max(-30, Math.min(30, nx * 30));
    state.targetAy = Math.max(-30, Math.min(30, ny * 26));
  });

  btnImpulse.addEventListener('click', () => {
    const dir = state.hairOmega1 >= 0 ? 1 : -1;
    state.hairOmega1 += (Math.random() > 0.5 ? 1 : -1) * 5.2 * (dir === 0 ? 1 : 1);
    state.hairOmega2 -= 3.8;
  });

  btnReset.addEventListener('click', () => {
    state.ax = 0; state.ay = 0; state.targetAx = 0; state.targetAy = 0;
    state.eyeOpen = 1.0; state.mouthOpen = 0.12;
    state.hairTheta1 = 0; state.hairOmega1 = 0; state.hairTheta2 = 0; state.hairOmega2 = 0;
    inAx.value = '0'; inAy.value = '0'; inEye.value = '1'; inMouth.value = '0.12';
  });

  // =========================================================================
  // PART 2: NANO BANANA 3 4-PASS SLICER & SIFT/REAR-HAIR INSPECTOR
  // =========================================================================
  const slicerCanvas = document.getElementById('lc2d-slicer-canvas');
  const sctx = slicerCanvas.getContext('2d');
  const slicerBar = document.getElementById('lc2d-slicer-bar');
  const slicerInfo = document.getElementById('lc2d-slicer-info');
  let activeStage = 'input';

  slicerBar.querySelectorAll('button').forEach(btn => {
    btn.addEventListener('click', () => {
      activeStage = btn.getAttribute('data-stage');
      slicerBar.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b === btn ? 'true' : 'false'));
      drawSlicerStage();
    });
  });

  function drawBBox(ctx, x, y, w, h, color, label, dashed = false) {
    ctx.save();
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    if (dashed) ctx.setLineDash([5, 4]);
    ctx.strokeRect(x, y, w, h);
    ctx.setLineDash([]);
    ctx.fillStyle = color;
    const tw = ctx.measureText(label).width + 10;
    ctx.fillRect(x, y - 16, tw, 16);
    ctx.fillStyle = '#ffffff';
    ctx.font = '600 10px ui-monospace, monospace';
    ctx.fillText(label, x + 5, y - 4);
    ctx.restore();
  }

  function drawSlicerStage() {
    const stageObj = t.slicerStages.find(s => s.id === activeStage) || t.slicerStages[0];
    slicerInfo.innerHTML = `
      <div class="lc2d-slicer-badge">${stageObj.badge}</div>
      <h4 class="lc2d-slicer-h">${stageObj.title}</h4>
      <p class="lc2d-slicer-desc">${stageObj.desc}</p>
      <div class="lc2d-slicer-stats">
        ${stageObj.stats.map(([k, v]) => `<div><span>${k}</span><code>${v}</code></div>`).join('')}
      </div>
    `;

    const W = slicerCanvas.width;
    const H = slicerCanvas.height;
    const isDark = document.documentElement.classList.contains('dark') || document.documentElement.getAttribute('data-theme') === 'dark';
    sctx.clearRect(0, 0, W, H);
    sctx.fillStyle = isDark ? '#141518' : '#f8fafc';
    sctx.fillRect(0, 0, W, H);

    // Draw checkerboard transparency indicator in background
    const sq = 16;
    sctx.fillStyle = isDark ? 'rgba(255,255,255,0.03)' : 'rgba(15,23,42,0.03)';
    for (let y = 0; y < H; y += sq) {
      for (let x = ((y / sq) % 2) * sq; x < W; x += sq * 2) {
        sctx.fillRect(x, y, sq, sq);
      }
    }

    const cx = W * 0.5;
    const cy = H * 0.44;
    const dimAlpha = activeStage === 'input' || activeStage === 'rig' ? 1.0 : 0.22;

    // Schematic Silhouette: Rear Hair
    sctx.save();
    sctx.globalAlpha = activeStage === 'p3' || activeStage === 'sift' ? 0.95 : dimAlpha;
    sctx.fillStyle = '#334155';
    sctx.beginPath();
    sctx.roundRect(cx - 95, cy - 110, 190, 270, 48);
    sctx.fill();
    sctx.restore();

    // Pass 3 Shadowed Inner Rear-Hair Insert (callout)
    if (activeStage === 'p3' || activeStage === 'sift') {
      sctx.save();
      sctx.fillStyle = 'rgba(245, 158, 11, 0.32)';
      sctx.strokeStyle = '#f59e0b';
      sctx.lineWidth = 2;
      sctx.beginPath();
      sctx.ellipse(cx, cy - 4, 64, 74, 0, 0, Math.PI * 2);
      sctx.fill();
      sctx.stroke();
      sctx.restore();
    }

    // Body / Torso
    sctx.save();
    sctx.globalAlpha = activeStage === 'p1' ? 1.0 : dimAlpha;
    sctx.fillStyle = '#475569';
    sctx.beginPath();
    sctx.roundRect(cx - 82, cy + 84, 164, 145, 24);
    sctx.fill();
    sctx.restore();

    // Head Base
    sctx.save();
    sctx.globalAlpha = activeStage === 'p2' ? 1.0 : dimAlpha;
    sctx.fillStyle = '#fce4d6';
    sctx.beginPath();
    sctx.ellipse(cx, cy - 6, 70, 82, 0, 0, Math.PI * 2);
    sctx.fill();
    sctx.restore();

    // Eyes
    sctx.save();
    sctx.globalAlpha = activeStage === 'p4' ? 1.0 : dimAlpha;
    [-30, 30].forEach(dx => {
      sctx.fillStyle = '#ffffff';
      sctx.beginPath();
      sctx.ellipse(cx + dx, cy - 4, 18, 12, 0, 0, Math.PI * 2);
      sctx.fill();
      sctx.fillStyle = '#0ea5e9';
      sctx.beginPath();
      sctx.ellipse(cx + dx, cy - 4, 9, 10, 0, 0, Math.PI * 2);
      sctx.fill();
    });
    sctx.restore();

    // Front Hair
    sctx.save();
    sctx.globalAlpha = activeStage === 'p3' ? 0.92 : dimAlpha;
    sctx.fillStyle = '#0284c7';
    sctx.beginPath();
    sctx.roundRect(cx - 80, cy - 102, 160, 74, 32);
    sctx.fill();
    sctx.restore();

    // Overlay technical bounding boxes & annotations per stage
    if (activeStage === 'p1') {
      drawBBox(sctx, cx - 22, cy + 68, 44, 36, '#10b981', 'neck (22×20 refined)');
      drawBBox(sctx, cx - 86, cy + 84, 172, 145, '#3b82f6', 'torso + hips + arm_L/R + skirt (6L)');
    } else if (activeStage === 'p2') {
      drawBBox(sctx, cx - 72, cy - 88, 144, 164, '#ec4899', 'head_base (18×18)');
      drawBBox(sctx, cx - 18, cy + 36, 36, 22, '#f43f5e', 'mouth_cavity (clipBy)');
    } else if (activeStage === 'p3') {
      drawBBox(sctx, cx - 98, cy - 114, 196, 276, '#0ea5e9', 'hair_back + hair_side_L/R');
      drawBBox(sctx, cx - 66, cy - 78, 132, 148, '#f59e0b', 'rear_hair_insert (occluded inpaint)', true);
    } else if (activeStage === 'p4') {
      drawBBox(sctx, cx - 54, cy - 22, 46, 34, '#8b5cf6', 'eye_L (clipBy: sclera_L)');
      drawBBox(sctx, cx + 8, cy - 22, 46, 34, '#8b5cf6', 'eye_R (clipBy: sclera_R)');
    } else if (activeStage === 'sift') {
      // Draw SIFT keypoints & RANSAC inlier vectors
      const pts = [
        [cx - 58, cy - 60], [cx + 52, cy - 55], [cx - 44, cy + 120],
        [cx + 48, cy + 125], [cx - 72, cy + 20], [cx + 72, cy + 18],
        [cx - 12, cy - 88], [cx + 15, cy + 165], [cx - 60, cy + 190], [cx + 58, cy + 185]
      ];
      sctx.strokeStyle = '#22c55e';
      sctx.fillStyle = '#22c55e';
      pts.forEach(([px, py]) => {
        sctx.beginPath();
        sctx.arc(px, py, 3.5, 0, Math.PI * 2);
        sctx.fill();
        sctx.beginPath();
        sctx.moveTo(px, py);
        sctx.lineTo(px + 8, py - 5);
        sctx.stroke();
      });
      drawBBox(sctx, cx - 104, cy - 116, 208, 350, '#22c55e', 'SIFT 6000 · RANSAC 3.0px (≥10 inliers)');
    } else if (activeStage === 'rig') {
      drawBBox(sctx, cx - 104, cy - 116, 208, 350, '#0ea5e9', 'rig.json · schema: 2 · 47 Parts · 11 Pendulums');
    }
  }
})();
