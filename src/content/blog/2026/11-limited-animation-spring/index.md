---
title: "Adding a Draggable Animated Character to Your Website"
description: "A beginner-friendly step-by-step guide starting from sprites and the AI-art + Python pixel-warping pipeline: how to build a floating, breathing, draggable web character with whole-image illustrations, manifest.json, two position: fixed layers, and Pointer Events."
pubDate: 2026-11-28T08:25:57+01:00
updatedDate: 2026-11-29
category: "Web"
tags: ["Sprite", "Animation", "CSS", "Pointer Events", "requestAnimationFrame", "Accessibility", "Web"]
keywords: ["Sprite Animation", "Pointer Events", "requestAnimationFrame", "CSS position fixed", "Web Animation", "Interactive UI", "Accessibility", "Frontend Engineering", "Senior Frontend Engineer", "UI Engineering"]
featured: false
author: "Alex.Hsiao"
readTime: "18 min read"
cardImage: "./cover.webp"
cardImageAlt: "Three poses of Vellum, the floating librarian in Apsor Archive (idle, thinking, greet), alongside subtle motion waveforms"
---

# Adding a Draggable Animated Character to Your Website

If you want to place a character beside your website, blog, or chat interface—one that breathes gently, changes poses, and lets visitors grab, drag, and flick her with a mouse or finger—your first thought might be that you need Live2D, a skeletal rig, segmented body layers, or a heavy game engine.

You don't. In [Apsor Archive](https://github.com/AlexTrinityBlock/apsor-archive), we built a floating librarian companion named **Vellum**—a faceless, matte-ceramic humanoid automaton. She uses **zero body-part cutouts** (we explicitly abandoned SAM segmentation). The frontend animates a single standing PNG/AVIF illustration directly, driven by one `manifest.json`, two nested `position: fixed` layers, two gentle sine waves, and 50 lines of spring physics—with zero animation libraries. Yet visitors consistently describe her as feeling "alive."

<p class="mfig-source-note"><strong>Primary Sources &amp; Code:</strong> Every technique, script, and asset workflow in this walkthrough comes directly from the open-source <a href="https://github.com/AlexTrinityBlock/apsor-archive">Apsor Archive repository (GitHub)</a>—including the character spec <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/characters.json">characters.json</a>, image generator <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/generate.py">generate.py</a>, pixel-warping pipeline <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/postprocess.py">postprocess.py</a>, action manifest <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/public/companions/vellum/manifest.json">vellum/manifest.json</a>, floating overlay stylesheet <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/src/app/companion/companion.css">companion.css</a>, and full frontend implementation at <a href="https://github.com/AlexTrinityBlock/apsor-archive/tree/main/frontend/src/app/companion">frontend/src/app/companion/</a>.</p>

Before reading a single line of code, try the live interactive stage below. Drag Vellum sideways, flick her and let go (or focus her and tap the `←` and `→` arrow keys), then switch off `FRAMES`, `BREATH`, and `SPRING` one at a time to feel what each layer actually contributes:

<section class="lv-demo" data-lv-demo data-base="/images/limited-animation-spring/" data-pose-names="Idle|Thinking|Greet" data-motion="full" data-running="false" aria-labelledby="lv-demo-label">
  <div class="lv-demo-head">
    <span class="card-tag" id="lv-demo-label">LIVE DEMO // 00 · ONE ILLUSTRATION, THREE LAYERS</span>
    <span class="lv-demo-hint">DRAG · FLICK · ← → KEYS</span>
  </div>
  <div class="lv-demo-grid">
    <div class="lv-stage" data-lv-stage tabindex="0" role="group" aria-roledescription="draggable figure" aria-label="Vellum, a standing figure. Drag or flick her sideways, or press the left and right arrow keys, to make her sway." data-pose="idle">
      <div class="lv-floor" aria-hidden="true"></div>
      <div class="lv-shadow" aria-hidden="true"></div>
      <div class="lv-figure" data-lv-figure>
        <div class="lv-body" data-lv-body></div>
        <div class="lv-fx" data-lv-fx aria-hidden="true"></div>
        <span class="lv-pivot" aria-hidden="true"></span>
      </div>
      <span class="lv-stage-tag" aria-hidden="true"><b>●</b> PIVOT · TRANSFORM-ORIGIN 50% 100%</span>
    </div>
    <div class="lv-panel">
      <dl class="lv-readouts" aria-label="Live values">
        <div class="lv-readout"><dt>SWAY</dt><dd data-lv-out="sway">+0.00°</dd></div>
        <div class="lv-readout"><dt>BOB</dt><dd data-lv-out="bob">+0.00 px</dd></div>
        <div class="lv-readout"><dt>SPRING TARGET</dt><dd data-lv-out="target">+0.00°</dd></div>
        <div class="lv-readout"><dt>DRAG VELOCITY</dt><dd><span data-lv-out="vx">+0.00</span><small>PX/MS</small></dd></div>
        <div class="lv-readout"><dt>FRAME</dt><dd data-lv-out="frame">1 / 3</dd></div>
        <div class="lv-readout"><dt>LOOP</dt><dd>1→2→3→2</dd></div>
      </dl>
      <div class="lv-trace-wrap">
        <canvas class="lv-trace" data-lv-trace aria-hidden="true"></canvas>
        <div class="lv-trace-legend"><span><i class="lv-key"></i>SWAY (SPRING OUTPUT)</span><span><i class="lv-key lv-key--target"></i>TARGET</span><span>LAST 4 S</span></div>
      </div>
      <div class="lv-controls">
        <button class="mono-btn-chamfer" type="button" data-lv-pose aria-label="Change pose"><span class="chamfer-inner"><span class="btn-tag">POSE //</span><span class="btn-label" data-lv-pose-label aria-live="polite">Idle</span></span></button>
        <div class="lv-layers" role="group" aria-label="Animation layers">
          <span class="lv-layers-label">LAYERS</span>
          <button class="lv-chip" type="button" data-lv-layer="frames" aria-pressed="true">FRAMES</button>
          <button class="lv-chip" type="button" data-lv-layer="breath" aria-pressed="true">BREATH</button>
          <button class="lv-chip" type="button" data-lv-layer="spring" aria-pressed="true">SPRING</button>
        </div>
      </div>
      <p class="lv-reduced" data-lv-reduced hidden>Your system asks for reduced motion, so the figure is holding still. <button type="button" data-lv-play-anyway aria-pressed="false">Play the animation anyway</button></p>
    </div>
  </div>
  <div class="lv-demo-foot">CHARACTER: VELLUM, FROM <a href="https://github.com/AlexTrinityBlock/apsor-archive">APSOR ARCHIVE</a> · ART GENERATED FOR THE PROJECT · 7 AVIF FRAMES, 119 KB · NO LIBRARY</div>
</section>

<script src="/js/limited-animation-demo.js" defer></script>

<p class="mfig-bridge">Try toggling the chips: turn off <code>SPRING</code> and she snaps back stiffly instead of swinging with weight; turn off <code>BREATH</code> and she freezes into a cutout photo; turn off <code>FRAMES</code> and she still reads as alive, just without the subtle rustle of cloth and hair. Let's build the entire system—from asset pipeline to browser interaction—in 8 approachable steps.</p>

## Step 1: Start with Sprites

If you have never built 2D animation or games before, start with one foundational concept: the **[sprite](https://en.wikipedia.org/wiki/Sprite_(computer_graphics))**.

Think of a **flipbook** drawn in the corner of a school notebook. Each page holds a still drawing of a tiny character, differing by just a slightly raised hand or a shifted step. Flip the pages with your thumb and the still drawings come to life. In computer graphics and 2D games, an independent 2D character image layered on top of a scene is called a **sprite**.

Classic pixel-art games like *Super Mario* or *Mega Man* packed every frame of an action side-by-side into a single grid image called a **sprite sheet**, then cropped out one rectangle at a time. On the modern web—with HTTP/2 multiplexing, browser caching, and tiny AVIF/WebP files—you don't even have to calculate sprite-sheet coordinates by hand. Storing **each frame as its own tiny file** (`vellum-idle.avif`, `vellum-idle-2.avif`, `vellum-idle-3.avif`, ~16 KB each) is cleaner: you load poses on demand, mix 1-frame and 3-frame actions effortlessly, and swap a single frame without repacking a giant atlas.

### Why Limited Animation—and Why We Abandoned SAM Body-Part Cutouts

Traditional Disney-style "full animation" redraws the entire character 12 to 24 times every second. When *Astro Boy* launched as a weekly TV anime in 1963, studios pioneered **[limited animation](https://en.wikipedia.org/wiki/Limited_animation)**: hold the main pose for as long as possible, animate only tiny loose details, and rely on timing and subtle motion to convey life.

For Apsor Archive's floating librarian Vellum—designed as a **faceless, matte-ceramic humanoid automaton**—we made a decisive engineering call: **abandon SAM (Segment Anything) body-part segmentation altogether** and let the frontend animate a **single whole standing illustration**.

Why is whole-image animation so much better than slicing a finished drawing into separate head, torso, and arm parts?

- **Zero seam artifacts:** Cutting an arm out of a finished illustration leaves white fringes and empty background holes the moment that arm rotates—forcing manual inpainting underneath.
- **Tiny art pipeline:** Adding a new pose (reading, writing, sleeping) takes one clean cutout image—no re-masking, no skeleton rigging, no mesh weights.
- **Pixel-locked micro-frames handle texture:** For looping states like `idle` or `thinking`, you only need 3 frames on the **exact same canvas and foot registration**, varying only small regions like hair strands or coat folds. Swapping frames never shifts the body; it just adds gentle shimmer.

Here are Vellum's actual three `idle` frames side by side, plus the difference between a plain loop and ping-pong playback:

<figure class="lv-strip-card">
  <div class="lv-strip-head">
    <span class="card-tag">FIG 01 // 3-FRAME PIXEL-LOCKED SPRITES</span>
    <span class="lv-strip-sub">VELLUM IDLE · 384×576 AVIF · ~16 KB / FRAME</span>
  </div>
  <div class="lv-strip-grid">
    <div class="lv-strip-cell">
      <div class="lv-strip-cell-head">
        <span class="lv-strip-badge">FRAME 1</span>
        <span class="lv-strip-file">vellum-idle.avif</span>
      </div>
      <a class="lv-strip-stage" href="/images/limited-animation-spring/vellum-idle.avif" target="_blank" rel="noopener noreferrer" aria-label="Open full-size vellum-idle.avif (384×576)">
        <img src="/images/limited-animation-spring/vellum-idle.avif" alt="Vellum idle pose frame 1 standing illustration" width="384" height="576" loading="lazy" />
      </a>
      <div class="lv-strip-cell-foot">
        <a class="lv-strip-open" href="/images/limited-animation-spring/vellum-idle.avif" target="_blank" rel="noopener noreferrer">Open full 384×576 ↗</a>
      </div>
    </div>
    <div class="lv-strip-cell">
      <div class="lv-strip-cell-head">
        <span class="lv-strip-badge">FRAME 2</span>
        <span class="lv-strip-file">vellum-idle-2.avif</span>
      </div>
      <a class="lv-strip-stage" href="/images/limited-animation-spring/vellum-idle-2.avif" target="_blank" rel="noopener noreferrer" aria-label="Open full-size vellum-idle-2.avif (384×576)">
        <img src="/images/limited-animation-spring/vellum-idle-2.avif" alt="Vellum idle pose frame 2 standing illustration" width="384" height="576" loading="lazy" />
      </a>
      <div class="lv-strip-cell-foot">
        <a class="lv-strip-open" href="/images/limited-animation-spring/vellum-idle-2.avif" target="_blank" rel="noopener noreferrer">Open full 384×576 ↗</a>
      </div>
    </div>
    <div class="lv-strip-cell">
      <div class="lv-strip-cell-head">
        <span class="lv-strip-badge">FRAME 3</span>
        <span class="lv-strip-file">vellum-idle-3.avif</span>
      </div>
      <a class="lv-strip-stage" href="/images/limited-animation-spring/vellum-idle-3.avif" target="_blank" rel="noopener noreferrer" aria-label="Open full-size vellum-idle-3.avif (384×576)">
        <img src="/images/limited-animation-spring/vellum-idle-3.avif" alt="Vellum idle pose frame 3 standing illustration" width="384" height="576" loading="lazy" />
      </a>
      <div class="lv-strip-cell-foot">
        <a class="lv-strip-open" href="/images/limited-animation-spring/vellum-idle-3.avif" target="_blank" rel="noopener noreferrer">Open full 384×576 ↗</a>
      </div>
    </div>
  </div>
  <div class="lv-strip-loops">
    <div class="lv-strip-loop">
      <span class="lv-strip-loop-title">PLAIN LOOP</span>
      <span class="lv-strip-seq">1 → 2 → 3 <span class="lv-jump">✕→ 1</span></span>
      <span class="lv-strip-desc">Jumping straight from frame 3 back to frame 1 creates a noticeable visual pop.</span>
    </div>
    <div class="lv-strip-loop lv-strip-loop--good">
      <span class="lv-strip-loop-title">PING-PONG PLAYBACK</span>
      <span class="lv-strip-seq">1 → 2 → 3 <span class="lv-smooth">→ 2 → 1</span></span>
      <span class="lv-strip-desc">Reversing back through frame 2 ensures every transition is between adjacent drawings—3 frames look seamless.</span>
    </div>
  </div>
  <figcaption class="lv-strip-cap"><b>Three pixel-locked sprite frames</b> — Feet and silhouette stay anchored to the exact same pixel coordinates while loose details gently shift; ping-pong playback eliminates the wrap-around seam without drawing a 4th in-between frame.</figcaption>
</figure>

## Step 2: How Are Those 3 Frames Made? AI Generation + Python Pixel-Warping Pipeline

Right after looking at the three `idle` frames in `FIG 01`, almost everyone asks the same question: **"Wait—does the browser really play 3 separate images, or is it warping 1 image?"**

The answer is: **both are true!** The browser does play 3 separate AVIF files (`idle.avif`, `idle-2.avif`, `idle-3.avif`), **but ONLY Frame 1 is drawn by GPT Image; Frames 2 and 3 are mathematically pixel-warped from Frame 1 by a Python script.**

Why not ask AI to draw all 3 frames for each pose? Because generative image models subtly shift cloth folds, hair strands, and line weights on every run. Play three separate AI generations back-to-back and the entire character shimmers and flickers like noisy television static. Drawing only Frame 1 and computing the micro-motion frames in Python gives rock-solid precision instead:

| Frame File | How It's Produced | Exact Change (at `1024×1536` source canvas) |
| :--- | :--- | :--- |
| `idle.avif` (Frame 1) | Original art drawn by GPT Image | Approved standing pose illustration |
| `idle-2.avif` (Frame 2) | Programmatically warped from Frame 1 | Head tilted `1.4°` at neck, chest lifted `3 px` |
| `idle-3.avif` (Frame 3) | Programmatically warped from Frame 1 | Head tilted `2.8°` at neck, chest lifted `6 px` |

That gives you one immediate superpower: **every single pixel outside the head and chest stays bit-identical to Frame 1.** Zero flicker, zero line crawl, and feet locked solidly to the floor. Better yet, 1-frame poses (`greet`, `reading`, `held`, and seven others) skip warping completely.

### Pipeline Part 1: Modular Prompting with `characters.json` + `generate.py` (GPT Image)

Apsor Archive ships 6 visually cohesive librarians (Vellum, Atlas, Herbaria, Horologe, Nocturne, and Quill). Hand-writing giant prompts from scratch for every pose would drift in style within minutes. Instead, [`characters.json`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/characters.json) and [`generate.py`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/generate.py) assemble each GPT Image request from three modular blocks:

1. **Shared Style Prompt (identical across all 6 librarians):**
   > Highly detailed anime illustration, full-body standing character art (tachie), crisp clean line art, soft cel shading… The character is a faceless ball-jointed doll who moves freely on its own (never a puppet): the face is a completely blank smooth porcelain oval with NO eyes, NO mouth, NO nose… Never draw puppet strings, threads, wires, or a control bar. Fully transparent background, no floor, no shadow… The whole body from the top of the head to the soles of the shoes is visible and centered…
2. **Character Description (`characters.json`, e.g., Vellum):**
   > Exactly the character in the reference image: short wavy silver hair, black beret with a gold medallion and ribbon, white jabot, black and gold gothic librarian robes over a pleated black skirt, long flowing panels decorated with book-spine patterns, white porcelain doll legs, black buckled shoes. Keep the design, palette and costume identical to the reference.
3. **Action Descriptions + `{props}` placeholder:**
   - `idle`: `Calm idle stance, weight on one leg, holding {props} loosely, head slightly lowered in quiet rest.`
   - `searching`: `holding a large brass magnifying glass up and peering through it, a few loose index cards floating around…`
   - `held`: `Being carried: gently lifted with feet just off the ground… No strings, threads, or hands visible.`

   At generation time, `{props}` is automatically swapped per character—for Vellum it becomes `a leather-bound gilded book`, while another librarian gets an armillary globe, feather quill, or brass lantern—so one set of action prompts works for the whole cast.

#### Real-World Lifesaver: `fix` Mode (Masked Local Repaint)

Anyone who has generated character art knows the pain of getting a 99% perfect pose ruined by one tiny mistake. That is why [`generate.py`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/generate.py) includes a `fix` mode: pass a mask PNG, and the script tells GPT Image to **repaint ONLY the masked region while leaving every other pixel untouched**.

A real bug from development shows how handy this is: the `thinking` action prompt accidentally read `one gloved hand touching the chin`, even though Vellum's design has bare porcelain hands. Instead of rolling the dice on regenerating the entire pose, `fix` mode masked just that hand and repainted it cleanly in seconds.

### Pipeline Part 2: Computing Motion Frames with `postprocess.py` (Zero Photoshop!)

Once a human picks the winning `1024×1536` transparent PNG for each pose, [`postprocess.py`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/postprocess.py) takes over automatically. Every looping pose simply declares its motion keys inside the `frames` block of `characters.json` (pixel offsets measured on the `1024×1536` source canvas):

```json
"idle": {
  "fps": 4,
  "pingpong": true,
  "keys": [
    { "tilt": 1.4, "lift": 3 },
    { "tilt": 2.8, "lift": 6 }
  ]
}
```

Four intuitive knobs cover every micro-animation across the roster:

- **`tilt`:** rotate the head around the neck pivot (degrees).
- **`nod`:** nudge the head slightly downward (px)—ideal for speaking or dozing off.
- **`lift`:** lift the chest gently upward (px) to suggest an inhale.
- **`bob`:** float detached accessories (sparkles, question-mark ribbons, loose index cards) upward (px).

#### Inside `warp()`: Three Clever Image-Processing Tricks

Generating seamless Frames 2 and 3 without opening an art program comes down to three neat tricks inside `warp()` in [`postprocess.py`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/postprocess.py):

1. **Connected-component separation ([`scipy.ndimage.label`](https://docs.scipy.org/doc/scipy/reference/generated/scipy.ndimage.label.html)):** The script scans opaque pixels to find disconnected "islands." The largest island is always the character's body; any smaller detached islands floating nearby (sparkles, ribbons, index cards) are automatically tagged as floating props and animated separately with `bob`.
2. **Soft `smoothstep` gradient masks:** Using the smooth curve `t * t * (3 - 2 * t)`, the script paints vertical weight masks that isolate the head and chest and fade smoothly down to `0` across the lower body. You get natural rotation and breathing lift with zero hard cut seams, while the hem and shoes stay bolted to the floor.
3. **Premultiplied alpha (no white halo):** Before rotating or resampling transparent pixels with `map_coordinates`, RGB values are multiplied by alpha, then un-premultiplied afterward. That classic graphics trick eliminates the ugly white fringe that normally appears around transparent cutouts.

#### `layout()` Alignment + AVIF Size-Budget Compression

After warping, `layout()` scales every frame uniformly with Lanczos resampling, bottom-aligns all poses to a shared floor baseline on a `384×576` transparent canvas, and—crucially—**reuses Frame 1's exact bounding-box anchor** for `idle-2` and `idle-3` so static pixels never shift by even one pixel. Next, `encode_avif()` exports AVIF files by stepping quality down automatically until each frame fits comfortably under the ~16 KB budget (15 KB target, 25 KB hard cap), and writes `manifest.json` automatically.

#### Zero Photoshop: Three Python Libraries Loaded On-the-Fly with `uv`

No Photoshop, no After Effects, no paid tooling—just three standard open-source Python packages:

| Python Library | Role in the Asset Pipeline |
| :--- | :--- |
| **`Pillow (PIL)`** | Read/write PNGs, Lanczos resize, composite onto transparent canvas, encode AVIF |
| **`NumPy`** | Treat images as pixel arrays for alpha masks, `smoothstep` gradients, and warp coordinate math |
| **`SciPy` (`scipy.ndimage`)** | Connected-component labeling (`label`) to separate body vs. floating props, plus sub-pixel resampling (`map_coordinates`) |

Even better for clean DevOps: **none of these three libraries pollute your app's dependencies or production container image.** They are loaded ephemerally on demand using [`uv`](https://docs.astral.sh/uv/):

```bash
uv run --no-project --with pillow --with numpy --with scipy \
  python frontend/scripts/companion/postprocess.py --work <dir>
```

### End-to-End 4-Stage Pipeline Summary

Putting all pieces together, going from prompt to browser-ready sprites takes just four stages:

1. **`generate.py`:** Reads `characters.json` and calls GPT Image to render `1024×1536` transparent PNG candidates (one art frame per pose).
2. **Human selection + optional `fix` mask:** Pick the cleanest candidate; if one tiny detail is wrong, mask just that patch and repaint locally.
3. **`postprocess.py`:** Runs via `uv` with Pillow, NumPy, and SciPy—warps looping poses into Frames 2 & 3, aligns every frame onto `384×576`, and compresses to lightweight AVIF.
4. **`frontend/public/companions/<id>/` + `manifest.json`:** Outputs ready-to-serve AVIF frames and the exact manifest the frontend loads in the next step.

<figure class="lv-diagram-card">
  <div class="lv-diagram-head">
    <span class="card-tag">FIG 02 // ASSET PIPELINE: AI DRAW -&gt; PIXEL WARP -&gt; AVIF</span>
    <span class="lv-diagram-sub">ZERO PHOTOSHOP · 1 AI FRAME -&gt; 3 PIXEL-LOCKED AVIFS</span>
  </div>
  <div class="lv-diagram-body">
    <svg viewBox="0 0 760 248" role="img" aria-label="Four-stage asset pipeline diagram: Stage 1 generate.py reads characters.json and calls GPT Image to draw Frame 1 only; Stage 2 human selection with optional masked fix repaint; Stage 3 postprocess.py runs ephemerally via uv with Pillow, NumPy, and SciPy to warp Frames 2 and 3 and encode 384x576 AVIFs; Stage 4 outputs pixel-locked AVIF sprites and manifest.json to frontend/public/companions">
      <defs>
        <marker id="lv-pipe-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1C1C1A" />
        </marker>
        <marker id="lv-pipe-gold" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#b08a36" />
        </marker>
      </defs>
      <rect x="14" y="16" width="160" height="144" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.2" />
      <rect x="14" y="16" width="160" height="26" fill="#1C1C1A" />
      <text x="94" y="33" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#F0EFEB">01 // generate.py</text>
      <text x="94" y="64" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">AI Draws Frame 1</text>
      <line x1="26" y1="76" x2="162" y2="76" stroke="#D0CFC7" stroke-width="0.9" />
      <text x="94" y="96" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#4A4944">characters.json</text>
      <text x="94" y="117" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" fill="#4A4944">GPT Image · 1024×1536</text>
      <text x="94" y="138" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" fill="#65645E">1 transparent PNG / pose</text>
      <line x1="176" y1="88" x2="200" y2="88" stroke="#1C1C1A" stroke-width="1.4" marker-end="url(#lv-pipe-ink)" />
      <rect x="204" y="16" width="160" height="144" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.2" />
      <rect x="204" y="16" width="160" height="26" fill="#1C1C1A" />
      <text x="284" y="33" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#F0EFEB">02 // PICK + fix</text>
      <text x="284" y="64" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">Pick + Masked Fix</text>
      <line x1="216" y1="76" x2="352" y2="76" stroke="#D0CFC7" stroke-width="0.9" />
      <text x="284" y="96" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" fill="#4A4944">Approve winning pose</text>
      <text x="284" y="117" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" fill="#4A4944">Mask small flaws to fix</text>
      <text x="284" y="138" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" fill="#65645E">Rest stays pixel-intact</text>
      <line x1="366" y1="88" x2="390" y2="88" stroke="#b08a36" stroke-width="1.5" marker-end="url(#lv-pipe-gold)" />
      <rect x="394" y="16" width="160" height="144" fill="#E8E7E1" stroke="#b08a36" stroke-width="1.4" />
      <rect x="394" y="16" width="160" height="26" fill="#1C1C1A" />
      <text x="474" y="33" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#E5C878">03 // postprocess.py</text>
      <text x="474" y="64" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">Python Pixel Warp</text>
      <line x1="406" y1="76" x2="542" y2="76" stroke="#C8C3B3" stroke-width="0.9" />
      <text x="474" y="96" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" font-weight="600" fill="#1C1C1A">uv: Pillow · NumPy · SciPy</text>
      <text x="474" y="117" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" fill="#4A4944">warp() builds Frames 2 &amp; 3</text>
      <text x="474" y="138" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" fill="#65645E">Align 384×576 &amp; AVIF</text>
      <line x1="556" y1="88" x2="580" y2="88" stroke="#b08a36" stroke-width="1.5" marker-end="url(#lv-pipe-gold)" />
      <rect x="584" y="16" width="160" height="144" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.2" />
      <rect x="584" y="16" width="160" height="26" fill="#1C1C1A" />
      <text x="664" y="33" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10" font-weight="700" fill="#F0EFEB">04 // public/companions</text>
      <text x="664" y="64" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">Ready for Frontend</text>
      <line x1="596" y1="76" x2="732" y2="76" stroke="#D0CFC7" stroke-width="0.9" />
      <text x="664" y="96" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" fill="#4A4944">idle / idle-2 / idle-3</text>
      <text x="664" y="117" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" fill="#4A4944">~16 KB each · locked feet</text>
      <text x="664" y="138" text-anchor="middle" font-family="Inter, sans-serif" font-size="9.5" fill="#65645E">Auto-writes manifest.json</text>
      <rect x="14" y="180" width="350" height="54" fill="#F0EFEB" stroke="#8F8E88" stroke-width="1.1" stroke-dasharray="4 3" />
      <text x="28" y="201" font-family="Inter, sans-serif" font-size="10.2" font-weight="700" fill="#1C1C1A">1-Frame Poses (greet, reading, held — 10 poses)</text>
      <text x="28" y="221" font-family="Inter, sans-serif" font-size="9.5" fill="#65645E">Skip warp() → resize, bottom-align &amp; encode 1 AVIF (fps: 0)</text>
      <rect x="394" y="180" width="350" height="54" fill="#E8E7E1" stroke="#b08a36" stroke-width="1.2" />
      <text x="408" y="201" font-family="Inter, sans-serif" font-size="10.2" font-weight="700" fill="#1C1C1A">3-Frame Loops (idle, thinking, speaking — 6 poses)</text>
      <text x="408" y="221" font-family="Inter, sans-serif" font-size="9.5" fill="#4A4944">Frame 1 art + warp() Frames 2 &amp; 3 → bit-identical feet</text>
    </svg>
  </div>
  <figcaption class="lv-diagram-cap"><b>4-stage AI generation + Python pixel-warping pipeline</b> — Let GPT Image draw what it excels at (Frame 1) and let Python compute pixel-locked Frames 2 &amp; 3; run ephemerally via <code>uv</code> with zero Photoshop, outputting browser-ready AVIF sprites and <code>manifest.json</code>.</figcaption>
</figure>

## Step 3: Don't Hardcode 4 Frames — Declare Actions in `manifest.json`

A common beginner trap is hardcoding "every animation has 4 frames at 6 fps" into JavaScript. In practice, most poses don't need multiple frames at all—actions like `greet`, `reading`, `writing`, or `held` (being picked up) look completely natural as a **single static drawing** once we layer breathing and spring physics on top.

Instead of hardcoding frame counts, each character in Apsor Archive ships with its own [`frontend/public/companions/vellum/manifest.json`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/public/companions/vellum/manifest.json) that declares every action, its frame list, frame rate, and playback mode:

```json
{
  "schema": 1,
  "id": "vellum",
  "name": "Vellum",
  "size": { "width": 384, "height": 576 },
  "actions": {
    "idle":     { "frames": ["idle.avif", "idle-2.avif", "idle-3.avif"], "fps": 4, "loop": true, "pingpong": true },
    "thinking": { "frames": ["thinking.avif", "thinking-2.avif", "thinking-3.avif"], "fps": 4, "loop": true, "pingpong": true },
    "speaking": { "frames": ["speaking.avif", "speaking-2.avif", "speaking-3.avif"], "fps": 5, "loop": true, "pingpong": true },
    "sleeping": { "frames": ["sleeping.avif", "sleeping-2.avif", "sleeping-3.avif"], "fps": 3, "loop": true, "pingpong": true },
    "greet":    { "frames": ["greet.avif"], "fps": 0, "loop": true },
    "held":     { "frames": ["held.avif"], "fps": 0, "loop": true }
  }
}
```

Here is the complete breakdown of all 16 actions declared in Vellum's manifest:

| Action | Frames | FPS | Playback |
| :--- | :---: | :---: | :--- |
| `idle` | 3 | 4 | Ping-pong (`1 → 2 → 3 → 2 → 1`) |
| `thinking`, `searching` | 3 | 4 | Ping-pong |
| `speaking`, `success` | 3 | 5 | Ping-pong |
| `sleeping` | 3 | 3 | Ping-pong |
| Other 10 poses (`greet`, `reading`, `writing`, `held`…) | 1 | 0 | Static single-frame pose |

Notice how economical that is: only 6 long-running states use 3 frames (and their cadence matches the mood—`3 fps` while sleeping, `5 fps` while speaking or celebrating). The other 10 poses are single frames (`fps: 0`), giving 16 distinct character states out of just 28 tiny images.

### Computing Ping-Pong Playback in 10 Lines

Given a clip from `manifest.json` and a discrete step counter, figuring out which frame index to display takes one short pure function. For 3 frames (`0, 1, 2`), one ping-pong period is `3 * 2 - 2 = 4` steps (`0 → 1 → 2 → 1`), then repeats cleanly from `0`:

```ts
export function frameAtStep(clip: CompanionActionClip, step: number): number {
  const count = clip.frames.length;
  if (count < 2 || step <= 0) return 0; // Single-frame poses always return index 0

  if (clip.pingpong) {
    const period = count * 2 - 2;        // 3 frames → period 4: 0, 1, 2, 1
    if (!clip.loop && step >= period) return 0;
    const phase = step % period;
    return phase < count ? phase : period - phase;
  }

  return clip.loop ? step % count : Math.min(step, count - 1);
}
```

### Switching Poses Without Flickering: Decode First, Swap Second

Another classic gotcha: if you swap `img.src` to a new pose immediately, the browser may take a frame or two to download and decode the image, causing the character to blink into an empty box.

Use the built-in [`HTMLImageElement.decode()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode) method—it returns a Promise that resolves only when the image is fully decoded in memory and ready to paint cleanly:

```ts
const decoded = new Map<string, Promise<void>>();
const retained = new Map<string, HTMLImageElement>();

export function decodeFrame(url: string): Promise<void> {
  const existing = decoded.get(url);
  if (existing !== undefined) return existing;

  const image = new Image();
  image.decoding = "async";
  image.src = url;
  const promise = image
    .decode()
    .catch(() => {
      if (!(image.complete && image.naturalWidth > 0)) {
        throw new Error("companion frame failed to load");
      }
    })
    .then(() => {
      retained.set(url, image); // Keep a reference so the browser keeps it warm
    });

  decoded.set(url, promise);
  return promise;
}
```

Wait for every frame in the next clip to finish `decodeFrame()`, then crossfade between two stacked `<img>` elements over 260 ms. Zero blank boxes, zero flicker.

## Step 4: Floating Above the Viewport Without Blocking Clicks (Two `position: fixed` Layers)

Now comes the most practical layout challenge when dropping a floating character onto a real website: **how do you let her float freely anywhere over the browser viewport without blocking users from clicking links, buttons, and chat messages underneath?**

If you mount a full-screen overlay `<div>` to hold your character, it intercepts every click and breaks the entire site below it. The clean CSS pattern solves this with **two nested `position: fixed` layers** (straight from [`companion/companion.css`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/src/app/companion/companion.css)):

```css
.companion-layer {          /* Outer layer: transparent sheet covering the whole viewport */
  position: fixed;
  inset: 0;
  z-index: var(--z-float);
  pointer-events: none;     /* Crucial: clicks pass straight through to the chat underneath */
}

.companion {                /* Inner layer: the librarian herself */
  position: fixed;
  pointer-events: auto;     /* Only her own bounding box receives pointer events */
  touch-action: none;       /* Prevents mobile browsers from scrolling the page while dragging her */
  transform: translate3d(var(--companion-dx), var(--companion-dy), 0)
             scale(var(--companion-k, 1));
}
```

Every single declaration here pulls real weight:

1. **Why two nested `position: fixed` elements?**
   `.companion-layer` establishes a full-viewport floating plane (`inset: 0; z-index: var(--z-float)`) pinned to the screen regardless of page scroll. Inside it, `.companion` represents the character herself and owns her screen coordinates, scale, and pointer interactions.
2. **The `pointer-events: none` + `pointer-events: auto` trick:**
   Setting [`pointer-events: none`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/pointer-events) on `.companion-layer` makes the entire overlay invisible to clicks and taps—they pass straight through to the website and chat UI underneath. Re-enabling `pointer-events: auto` strictly on `.companion` punches an interactive cutout right around the character: click anywhere else to use the page, grab her to drag.
3. **Why `touch-action: none` is mandatory on mobile:**
   On phones and tablets, dragging a finger normally scrolls the page or triggers pull-to-refresh. Without [`touch-action: none`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action) on `.companion`, trying to drag the character scrolls the entire webpage instead. With it, touching her cleanly hands the gesture to your drag handler while scrolling anywhere else on the page works normally.
4. **Positioning with `translate3d(...)` and CSS custom properties:**
   Rather than mutating `left` or `top` (which forces browser layout recalculation), we write drag offsets to `--companion-dx` and `--companion-dy` and let `transform: translate3d(...)` glide smoothly on the GPU compositor.

Here is how those three viewport planes stack together:

<figure class="lv-diagram-card">
  <div class="lv-diagram-head">
    <span class="card-tag">FIG 03 // TWO-LAYER POSITION: FIXED STACK</span>
    <span class="lv-diagram-sub">POINTER-EVENTS PASS-THROUGH ARCHITECTURE</span>
  </div>
  <div class="lv-diagram-body">
    <svg viewBox="0 0 760 396" role="img" aria-label="Architecture diagram of the two position: fixed layers: top .companion uses pointer-events: auto and touch-action: none to capture character clicks and drags, middle .companion-layer uses pointer-events: none so empty-area clicks pass straight through, and the bottom webpage and chat UI keep working 100% normally">
      <defs>
        <marker id="lv-arr-ink" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#1C1C1A" />
        </marker>
        <marker id="lv-arr-gold" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
          <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#b08a36" />
        </marker>
      </defs>
      <rect x="24" y="14" width="186" height="32" rx="3" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" />
      <text x="117" y="34" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">Click empty area</text>
      <rect x="250" y="14" width="214" height="32" rx="3" fill="#E8E7E1" stroke="#b08a36" stroke-width="1.2" />
      <text x="357" y="34" text-anchor="middle" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">Click / drag character</text>
      <line x1="357" y1="46" x2="357" y2="72" stroke="#b08a36" stroke-width="1.5" marker-end="url(#lv-arr-gold)" />
      <rect x="250" y="76" width="214" height="94" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1.3" />
      <rect x="250" y="76" width="214" height="24" fill="#1C1C1A" />
      <text x="357" y="92" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="#F0EFEB">.companion</text>
      <text x="357" y="117" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#4A4944">position: fixed;</text>
      <text x="357" y="137" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="#b08a36">pointer-events: auto;</text>
      <text x="357" y="157" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">touch-action: none;</text>
      <line x1="464" y1="123" x2="504" y2="123" stroke="#b08a36" stroke-width="1.5" marker-end="url(#lv-arr-gold)" />
      <rect x="508" y="82" width="228" height="82" fill="#E8E7E1" stroke="#b08a36" stroke-width="1.1" />
      <text x="522" y="105" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">Captures pointer &amp; touch</text>
      <text x="522" y="128" font-family="Inter, sans-serif" font-size="10.5" fill="#4A4944">Starts drag &amp; tracks velocity</text>
      <text x="522" y="147" font-family="Inter, sans-serif" font-size="10.5" fill="#65645E">Blocks mobile page scroll</text>
      <rect x="24" y="198" width="440" height="80" fill="none" stroke="#8F8E88" stroke-width="1.2" stroke-dasharray="5 4" />
      <line x1="117" y1="46" x2="117" y2="302" stroke="#1C1C1A" stroke-width="1.3" stroke-dasharray="4 3" marker-end="url(#lv-arr-ink)" />
      <rect x="65" y="226" width="104" height="24" rx="3" fill="#F0EFEB" stroke="#1C1C1A" stroke-width="1" />
      <text x="117" y="242" text-anchor="middle" font-family="JetBrains Mono, monospace" font-size="9.5" font-weight="700" fill="#1C1C1A">PASS THROUGH</text>
      <text x="186" y="220" font-family="JetBrains Mono, monospace" font-size="11" font-weight="700" fill="#1C1C1A">.companion-layer <tspan font-family="Inter, sans-serif" font-size="10.5" font-weight="400" fill="#65645E">(overlay)</tspan></text>
      <text x="186" y="241" font-family="JetBrains Mono, monospace" font-size="10.5" fill="#4A4944">position: fixed; inset: 0;</text>
      <text x="186" y="262" font-family="JetBrains Mono, monospace" font-size="10.5" font-weight="700" fill="#1C1C1A">pointer-events: none;</text>
      <line x1="464" y1="238" x2="504" y2="238" stroke="#4A4944" stroke-width="1.2" marker-end="url(#lv-arr-ink)" />
      <rect x="508" y="202" width="228" height="72" fill="#F0EFEB" stroke="#8F8E88" stroke-width="1" />
      <text x="522" y="223" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">Full-screen click-through</text>
      <text x="522" y="243" font-family="Inter, sans-serif" font-size="10.5" fill="#4A4944">Manages z-index via --z-float</text>
      <text x="522" y="261" font-family="Inter, sans-serif" font-size="10.5" fill="#65645E">Passes all clicks straight through</text>
      <rect x="24" y="306" width="440" height="76" fill="#E8E7E1" stroke="#4A4944" stroke-width="1.1" />
      <text x="42" y="329" font-family="Inter, sans-serif" font-size="12" font-weight="700" fill="#1C1C1A">Base Layer: Your Webpage / Chat UI</text>
      <rect x="42" y="344" width="150" height="24" rx="2" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9" />
      <text x="117" y="360" text-anchor="middle" font-family="Inter, sans-serif" font-size="10.5" font-weight="600" fill="#1C1C1A">Buttons &amp; Links</text>
      <rect x="204" y="344" width="242" height="24" rx="2" fill="#F0EFEB" stroke="#8F8E88" stroke-width="0.9" />
      <text x="325" y="360" text-anchor="middle" font-family="Inter, sans-serif" font-size="10.5" fill="#4A4944">Chat Messages · Input · Scroll</text>
      <line x1="464" y1="344" x2="504" y2="344" stroke="#4A4944" stroke-width="1.2" marker-end="url(#lv-arr-ink)" />
      <rect x="508" y="308" width="228" height="72" fill="#F0EFEB" stroke="#8F8E88" stroke-width="1" />
      <text x="522" y="329" font-family="Inter, sans-serif" font-size="11.5" font-weight="700" fill="#1C1C1A">Site works 100% normally</text>
      <text x="522" y="349" font-family="Inter, sans-serif" font-size="10.5" fill="#4A4944">Clicks hit underlying elements</text>
      <text x="522" y="367" font-family="Inter, sans-serif" font-size="10.5" fill="#65645E">Typing, selection &amp; scroll intact</text>
    </svg>
  </div>
  <figcaption class="lv-diagram-cap"><b>Two-layer fixed stack</b> — The outer <code>.companion-layer</code> covers the viewport with <code>pointer-events: none</code> so page interactions pass straight through; only the inner <code>.companion</code> re-enables <code>pointer-events: auto</code> and sets <code>touch-action: none</code> to capture drags cleanly.</figcaption>
</figure>

## Step 5: Add Breathing — Two Sine Waves Bring Any Single Frame to Life

Your character now floats over the page, yet a 1-frame pose like `greet`, `reading`, or `writing` still looks like a static sticker until it moves. Human vision tells a living body from an object via one unmistakable cue: **slow, continuous, slightly irregular motion at the scale of breathing**.

You can create that in four lines using `Math.sin()`. Don't let the trigonometry word intimidate you—just picture `Math.sin()` as a **smooth wave that gently glides from `-1` up to `+1` and back to `-1`**, like inhaling and exhaling:

```ts
/** Gentle breathing: vertical bob in px and a subtle sway in degrees. */
export function breathing(timeMs: number): { readonly bob: number; readonly sway: number } {
  const t = timeMs / 1000; // Convert milliseconds to seconds
  return {
    bob: Math.sin(t * ((2 * Math.PI) / 4.2)) * 2.2,
    sway: Math.sin(t * ((2 * Math.PI) / 6.8) + 0.9) * 1.1,
  };
}
```

Every constant here has an intuitive reason:

- **4.2-second vertical bob (`±2.2 px`):** One breath every 4.2 seconds (~14 breaths per minute) sits right inside a calm adult resting rate. On a ~300 px tall figure, 2.2 px is under 1% of her height—you feel life rather than noticing obvious motion.
- **6.8-second gentle sway (`±1.1°`) with `+0.9` phase offset:** The secret is **giving the two waves different periods**. If bob and sway both repeated every 4.2 seconds, the figure would trace the exact same tiny circle like a mechanical metronome. Offsetting them to `4.2 s` and `6.8 s` means the combined motion takes nearly two and a half minutes to repeat, feeling like natural weight-shifting.

### Two Tiny CSS Tricks That Make Her Feel Grounded

1. **Put the pivot at her feet (`transform-origin: 50% 100%`):**
   By default, CSS rotates elements around their center. Rotating a standing figure around her waist looks like a cardboard cutout spinning on a thumbtack. Setting [`transform-origin: 50% 100%`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transform-origin) (bottom center—marked by the gold dot in the live demo above) makes her lean naturally from the soles of her feet.
2. **Add a soft contact shadow underneath:**
   Place a subtle `radial-gradient` ellipse directly under her feet. Without a contact shadow, a transparent PNG looks like it is hovering in mid-air; with one, she stands firmly on the page. For extra polish, slightly narrow the shadow as the breathing bob lifts her up.

Small decorative cues—floating dust motes, a three-dot thought bubble, greeting sparkles, or sleepy `zzz`—are just plain `<span>` elements animated with CSS `@keyframes` inside the figure container, so they sway right along with her for almost zero CPU cost.

## Step 6: Make Her Draggable and Flickable

Now for the most satisfying part: grabbing the character, dragging her across the screen, and flicking her so she leans with momentum, overshoots slightly, and settles smoothly like a real object with weight. This breaks neatly into two pieces: **capturing the drag (Pointer Events)** and **simulating the settle (spring physics)**.

### Part A: Handle Mouse, Touch, and Stylus Together with Pointer Events

Years ago, making drag interactions work across desktop and mobile meant duplicating logic across `mouse*` and `touch*` events. Today, **[Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events)** (`pointerdown`, `pointermove`, `pointerup`, `pointercancel`) unify mouse, finger touch, and stylus into one clean API.

The one method you should never skip is [`setPointerCapture(event.pointerId)`](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture): it locks that pointer to the character element until release. Even if the user whips the mouse so fast that the cursor flies outside the character's bounding box, your element keeps receiving `pointermove` and `pointerup` cleanly—never getting stuck mid-drag:

```ts
let dragging: { id: number; startX: number; startY: number; samples: Array<{ x: number; t: number }> } | null = null;

el.addEventListener("pointerdown", (e) => {
  if (e.button !== 0 && e.pointerType === "mouse") return; // Left mouse button or touch
  el.setPointerCapture(e.pointerId);                       // Keep tracking even outside the element
  dragging = {
    id: e.pointerId,
    startX: e.clientX,
    startY: e.clientY,
    samples: [{ x: e.clientX, t: e.timeStamp }],
  };
});

el.addEventListener("pointermove", (e) => {
  if (!dragging || e.pointerId !== dragging.id) return;
  dragging.samples.push({ x: e.clientX, t: e.timeStamp });
  if (dragging.samples.length > 12) dragging.samples.shift();

  // Move the character by updating CSS variables (see Step 7)
  const dx = e.clientX - dragging.startX;
  const dy = e.clientY - dragging.startY;
  el.style.setProperty("--companion-dx", `${dx}px`);
  el.style.setProperty("--companion-dy", `${dy}px`);
});

const release = (e: PointerEvent) => {
  if (!dragging || e.pointerId !== dragging.id) return;
  dragging = null;
};
el.addEventListener("pointerup", release);
el.addEventListener("pointercancel", release);
```

Notice we also record the last ~90 ms of pointer samples (`dragging.samples`). Why? Because the lean angle should respond to **how fast you drag**, not how far. Think of holding an upright umbrella and sweeping it quickly to the right: the base moves right, so the top lags behind and tilts left. Multiplying horizontal speed (`px/ms`) by `-14` and clamping to `±16°` produces that exact inertia automatically.

### Part B: Momentum Sway and Roly-Poly Weight on Release

When you let go, a standard CSS `transition: transform 0.3s ease-out` just slides mechanically back to zero. A real standing figure—like a **roly-poly toy** or a **rubber band**—overshoots past upright, swings back gently, and comes to rest.

Simulating a spring is much simpler than it sounds. You track just three numbers—where it is (**`value`**), how fast it's moving (**`velocity`**), and where it wants to go (**`target`**)—controlled by two intuitive knobs:

- **`stiffness` ($k$):** How tight the rubber band is. Higher values pull harder toward the target.
- **`damping` ($c$):** How much air resistance slows the motion. Lower values bounce more; higher values settle firmly.

At every step (with mass = 1), acceleration is just:

$$
a = -k\,(x - x_{\text{target}}) - c\,v
$$

In plain English: **"The farther you are from the target, the harder the spring pulls back; the faster you're moving, the harder friction slows you down."** Here is the complete TypeScript implementation—under 50 lines:

```ts
export interface SpringState {
  readonly value: number;
  readonly velocity: number;
}

export interface SpringConfig {
  readonly stiffness: number;
  readonly damping: number;
}

/** Loose pendulum feel: ~18% overshoot, settles in roughly a second. */
export const SWAY_SPRING: SpringConfig = { stiffness: 90, damping: 9 };
/** Firm return to dock after release, with no noticeable bounce. */
export const DOCK_SPRING: SpringConfig = { stiffness: 170, damping: 22 };

const MAX_STEP_SECONDS = 1 / 30;

export function stepSpring(
  state: SpringState,
  target: number,
  seconds: number,
  config: SpringConfig,
): SpringState {
  let remaining = Math.max(0, seconds);
  let { value, velocity } = state;
  while (remaining > 0) {
    const dt = Math.min(MAX_STEP_SECONDS, remaining);
    const force = -config.stiffness * (value - target) - config.damping * velocity;
    velocity += force * dt; // Update velocity first
    value += velocity * dt; // Then move position with the new velocity (semi-implicit Euler)
    remaining -= dt;
  }
  return { value, velocity };
}

/** Map horizontal drag speed (px/ms) to a lean angle, clamped to ±16°. */
export function swayForVelocity(velocityX: number, maxDegrees = 16): number {
  const angle = -velocityX * 14;
  return Math.max(-maxDegrees, Math.min(maxDegrees, angle));
}
```

Two small safeguards keep this rock-solid (see Glenn Fiedler's classic [*Integration Basics*](https://gafferongames.com/post/integration_basics/) for the math behind them):

1. **Update `velocity` before `value`:** This order (semi-implicit Euler) prevents numerical energy from creeping up and making the spring swing wider until it flies off-screen.
2. **Slice long frames with `MAX_STEP_SECONDS = 1 / 30`:** If a browser stalls for 200 ms or wakes up after a background tab pause, integrating in ≤33 ms sub-steps ensures the spring never explodes.

Even better: **we feed `breath.sway` right into the exact same spring's `target`.** Idle breathing, pose tilt, and sudden flicks all pass through one spring—so every transition is silky smooth with zero hand-authored easing curves.

## Step 7: Why Write CSS Variables Instead of React State?

If you use React, Vue, or Svelte, your first instinct might be `const [sway, setSway] = useState(0)` and calling `setSway(...)` 60 times a second.

**Don't do that!** Here is why:

- Calling `setState` at 60 fps forces your UI framework to re-run the component, diff the virtual DOM, and commit updates 60 times every second—on the very same main thread that might be streaming an AI chat reply right next to your character.
- Meanwhile, browsers render in four stages: **Style → Layout → Paint → Composite**. When your loop writes [CSS custom properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties) directly via [`element.style.setProperty()`](https://developer.mozilla.org/en-US/docs/Web/API/CSSStyleDeclaration/setProperty) and animates only `transform`, the browser skips layout and paint entirely and hands the movement straight to the GPU compositor at a rock-solid 60–120 fps (see web.dev's [Stick to compositor-only properties](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count)).

A great rule of thumb: **use React state for *what* is on the page (which pose is active, whether the companion is open); write CSS variables via a Ref for *where* it sits every frame.**

Drive the loop with [`requestAnimationFrame`](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame)—it syncs to your display's refresh rate (60 Hz or 120 Hz), automatically pauses in background tabs to save battery, and gives you an exact timestamp:

```tsx
useEffect(() => {
  const figure = figureRef.current;
  if (!animated || !active || figure === null) {
    figure?.style.setProperty("--companion-sway", `${motion === "off" ? 0 : tilt}deg`);
    figure?.style.setProperty("--companion-bob", "0px");
    return undefined;
  }

  let frame = 0;
  let last = performance.now();
  let sway: SpringState = { value: tilt, velocity: 0 };

  const tick = (now: number) => {
    const seconds = Math.min(0.1, (now - last) / 1000); // Clamp time step after tab switches
    last = now;
    if (document.visibilityState === "visible") {
      const breath = breathing(now);
      const dragSway = swayForVelocity(dragMotion.current?.vx ?? 0);
      const target = tilt + dragSway + (action === "held" ? 0 : breath.sway);
      sway = stepSpring(sway, target, seconds, SWAY_SPRING);
      const bob = action === "held" || action === "sleeping" ? 0 : breath.bob;
      figure.style.setProperty("--companion-sway", `${sway.value.toFixed(2)}deg`);
      figure.style.setProperty("--companion-bob", `${bob.toFixed(2)}px`);
    }
    frame = requestAnimationFrame(tick);
  };

  frame = requestAnimationFrame(tick);
  return () => cancelAnimationFrame(frame); // Always clean up to avoid stacked loops!
}, [animated, active, action, tilt, dragMotion, motion]);
```

Pair it with one clean CSS rule, and release [`will-change`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/will-change) back to `auto` whenever animation is paused so you don't hold GPU memory unnecessarily:

```css
.companion-figure {
  position: absolute;
  left: 0;
  transform: translateY(var(--companion-bob, 0px)) rotate(var(--companion-sway, 0deg));
  transform-origin: 50% 100%; /* Pivot locked to the bottom center (feet) */
  will-change: transform;
}

.companion-stage:not(.is-animated) .companion-figure {
  will-change: auto;
}
```

## Step 8: Accessibility (`prefers-reduced-motion` & Keyboard Control) and Implementation Checklist

An animated floating companion is delightful—unless constant motion makes a visitor dizzy or distracted. Making it respectful takes three small touches:

1. **Honor [`prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion):**
   Check `window.matchMedia("(prefers-reduced-motion: reduce)")` and combine it with an in-app motion setting (`full` / `reduced` / `off`):

   ```ts
   export function effectiveMotion(preference: CompanionMotion, systemReduced: boolean): CompanionMotion {
     if (preference === "off") return "off";
     return systemReduced ? "reduced" : preference;
   }
   ```

   Whenever motion is below `full`, stop the `requestAnimationFrame` loop, hold frame 1 of each pose, and hide decorative particle overlays—**while keeping pose swaps active**, because knowing whether your assistant is thinking or finished is information, not decoration. Just like the live demo above, you can also offer an explicit opt-in button ("Play the animation anyway") so the user stays in control.

2. **Support keyboard users:**
   Give the character stage `tabindex="0"` and a descriptive `aria-label`, and map `ArrowLeft` / `ArrowRight` to a short synthetic flick velocity (`vx`) so keyboard users can enjoy the spring physics too.

3. **Know the technique's ceiling:**
   Translating and rotating a whole standing illustration is a **rigid transform**. Within small angles (`±16°`), the human eye reads it as natural weight shift; push it past `30°`, and it starts looking like a tilting sticker. When a project truly requires head tracking, blinking, lip-sync, or bending limbs, graduate to [Live2D Cubism](https://www.live2d.com/en/) or [Spine](https://esotericsoftware.com/). And if you want spring physics without maintaining the integrator yourself, [Motion](https://motion.dev/), [React Spring](https://www.react-spring.dev/), and [GSAP](https://gsap.com/) all speak the exact same `stiffness` and `damping` language you just learned.

### Implementation Checklist

- [ ] **AI generation & masked fixes:** Structure shared style, character design, and `{props}` action prompts in `characters.json`, generate 1 transparent `1024×1536` PNG per pose via `generate.py`, and use `fix` mode with a mask PNG for tiny local corrections.
- [ ] **Python pixel warping & AVIF compression:** Run `postprocess.py` ephemerally via `uv` (`pillow`, `numpy`, `scipy`) to warp looping poses into Frames 2 & 3 with connected-component separation, `smoothstep` masks, and premultiplied alpha, then align to `384×576` AVIF (~16 KB each; skip warping for 1-frame poses).
- [ ] **Manifest:** Declare `frames`, `fps`, `loop`, and `pingpong` per action in a character-specific `manifest.json` instead of hardcoding frame counts.
- [ ] **Flicker-free swaps:** Call `img.decode()` before crossfading to a new pose.
- [ ] **Non-blocking overlay:** Put `position: fixed; inset: 0; pointer-events: none;` on `.companion-layer`, and `position: fixed; pointer-events: auto; touch-action: none;` on `.companion`.
- [ ] **Breathing & grounding:** Combine two mismatched sine waves (`4.2 s` bob, `6.8 s` sway), anchor `transform-origin: 50% 100%` at the feet, and place a soft contact shadow underneath.
- [ ] **Drag & spring:** Use Pointer Events with `setPointerCapture()`, map drag speed to lean angle (`±16°`), and integrate with semi-implicit Euler (`dt <= 1/30`).
- [ ] **60 fps performance:** Drive everything from one `requestAnimationFrame` loop writing CSS custom properties to `transform`—never per-frame React state—and pause when hidden or off-screen.
- [ ] **Accessibility:** Respect `prefers-reduced-motion: reduce` and add keyboard arrow-key controls.

## References

- [Apsor Archive on GitHub](https://github.com/AlexTrinityBlock/apsor-archive) — Full floating companion source: asset pipeline [`characters.json`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/characters.json), [`generate.py`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/generate.py), [`postprocess.py`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/postprocess.py), plus frontend [`manifest.json`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/public/companions/vellum/manifest.json), [`companion.css`](https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/src/app/companion/companion.css), and [`frontend/src/app/companion/`](https://github.com/AlexTrinityBlock/apsor-archive/tree/main/frontend/src/app/companion).
- [SciPy: `scipy.ndimage.label`](https://docs.scipy.org/doc/scipy/reference/generated/scipy.ndimage.label.html) — Connected-component labeling used inside `warp()` to separate the character body from detached floating props.
- [Astral `uv` Documentation](https://docs.astral.sh/uv/) — Ephemeral execution with `uv run --no-project --with ...` so image-processing tools never bloat app dependencies.
- [MDN: `pointer-events`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/pointer-events) and [`touch-action`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action) — Click-through overlays and mobile drag handling.
- [MDN: Pointer events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) and [`Element.setPointerCapture()`](https://developer.mozilla.org/en-US/docs/Web/API/Element/setPointerCapture) — Unified mouse, touch, and pen dragging.
- [MDN: `requestAnimationFrame`](https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame) and [`HTMLImageElement.decode()`](https://developer.mozilla.org/en-US/docs/Web/API/HTMLImageElement/decode) — Display-synced animation loops and flicker-free image swaps.
- [MDN: Using CSS custom properties](https://developer.mozilla.org/en-US/docs/Web/CSS/Guides/Cascading_variables/Using_custom_properties), [`CSSStyleDeclaration.setProperty()`](https://developer.mozilla.org/en-US/docs/Web/API/CSSStyleDeclaration/setProperty), [`transform-origin`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/transform-origin), and [`will-change`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/will-change).
- [MDN: `prefers-reduced-motion`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) — Respecting OS reduced-motion preferences.
- [web.dev: Stick to compositor-only properties](https://web.dev/articles/stick-to-compositor-only-properties-and-manage-layer-count) — Why animating `transform` and `opacity` stays smooth on the GPU.
- [Glenn Fiedler, "Integration Basics"](https://gafferongames.com/post/integration_basics/) — Explicit vs. semi-implicit Euler stability for springs.
- [Wikipedia: Sprite (computer graphics)](https://en.wikipedia.org/wiki/Sprite_(computer_graphics)), [Limited animation](https://en.wikipedia.org/wiki/Limited_animation), and [Twelve basic principles of animation](https://en.wikipedia.org/wiki/Twelve_basic_principles_of_animation).

<p class="mfig-source-note"><strong>Primary Source Summary:</strong> Source repo <a href="https://github.com/AlexTrinityBlock/apsor-archive">AlexTrinityBlock/apsor-archive</a> · Asset pipeline <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/characters.json">characters.json</a>, <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/generate.py">generate.py</a>, <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/scripts/companion/postprocess.py">postprocess.py</a> · Action manifest <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/public/companions/vellum/manifest.json">vellum/manifest.json</a> · Fixed-layer CSS <a href="https://github.com/AlexTrinityBlock/apsor-archive/blob/main/frontend/src/app/companion/companion.css">companion.css</a> · Docs &amp; tools <a href="https://docs.scipy.org/doc/scipy/reference/generated/scipy.ndimage.label.html">SciPy ndimage.label</a>, <a href="https://docs.astral.sh/uv/">Astral uv</a>, <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/pointer-events">MDN pointer-events</a>, <a href="https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action">MDN touch-action</a>, <a href="https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events">MDN Pointer Events</a>, <a href="https://developer.mozilla.org/en-US/docs/Web/API/Window/requestAnimationFrame">MDN requestAnimationFrame</a> · Spring physics reference <a href="https://gafferongames.com/post/integration_basics/">Integration Basics</a>.</p>
