---
title: "How Many Images Do You Actually Need to Fine-Tune YOLO? The 60–130 In-Domain Threshold"
description: "You do not always need 1,500 images per class to fine-tune YOLO. Drawing on Bumbaca & Borgogno-Mondino (2025) and Ultralytics training guidelines, here is when 60–130 in-domain images hit R² = 0.85—and why out-of-distribution data fails at any scale."
pubDate: 2026-12-02T03:03:41+01:00
category: "AI"
tags: ["YOLO", "Computer Vision", "Fine-Tuning", "Object Detection", "RT-DETR", "Dataset Engineering"]
keywords: ["YOLO Fine-Tuning", "Minimum Dataset Size", "60-130 In-Domain Images", "Ultralytics YOLO", "Computer Vision", "Object Detection", "RT-DETR", "Dataset Engineering", "MLOps", "AI Engineer"]
featured: false
author: "Alex.Hsiao"
readTime: "9 min read"
cardImage: "./cover.webp"
cardImageAlt: "Monochrome editorial diagram comparing the 60–130 in-domain fine-tuning threshold against the 1,500-image general rule"
---

# How Many Images Do You Actually Need to Fine-Tune YOLO? The 60–130 In-Domain Threshold

Ask almost any computer-vision engineer how many labeled images you need to fine-tune YOLO, and you will hear the same canonical answer: **at least 1,500 images per class and 10,000 labeled instances**. For teams building a domain-specific detector—counting seedlings on drone orthomosaics, inspecting a single PCB defect, or tracking pallets under fixed warehouse lighting—that number often kills the project before a single bounding box is drawn. Yet controlled empirical evidence from precision agriculture shows that when your training images actually match your deployment domain, you may only need **60 to 130 annotated images** to cross a production-grade $R^2 = 0.85$ counting threshold.

<p class="mfig-source-note"><strong>Primary Sources:</strong> <a href="https://www.mdpi.com/2072-4292/17/13/2190" target="_blank" rel="noopener noreferrer">On the Minimum Dataset Requirements for Fine-Tuning an Object Detector for Arable Crop Plant Counting: A Case Study on Maize Seedlings</a> (Bumbaca &amp; Borgogno-Mondino, 2025 · <em>Remote Sensing</em> 17(13), 2190 · DOI: <a href="https://doi.org/10.3390/rs17132190" target="_blank" rel="noopener noreferrer">10.3390/rs17132190</a>) · <a href="https://docs.ultralytics.com/guides/model-training-tips" target="_blank" rel="noopener noreferrer">Ultralytics Model Training Tips</a>.</p>

The tension between the 1,500-image rule of thumb and the 60–130-image empirical floor is not a contradiction—it is a **domain-variance distinction**. Understanding *why* both numbers are right in different regimes saves weeks of unnecessary labeling and prevents the single most common failure mode in applied object detection: scaling up out-of-distribution (OOD) data instead of capturing a small, clean in-domain set.

## Where the 1,500-Image Rule Comes From—and What It Assumes

In the official [Ultralytics Model Training Tips](https://docs.ultralytics.com/guides/model-training-tips), the baseline guidance for training robust YOLO models recommends:

- **Images per class:** $\ge 1,500$ images per class.
- **Instances per class:** $\ge 10,000$ labeled instances per class.
- **Background images:** $0\text{–}10\%$ of the dataset containing zero target objects, to suppress false positives.
- **Label hygiene:** tight bounding boxes that hug object boundaries consistently across every frame.

That heuristic exists for a good reason. Ultralytics is writing for general-purpose object detection where a model must recognize a class across arbitrary camera angles, focal lengths, weather, occlusion, scale shifts, and cluttered backgrounds—essentially COCO-style diversity. Under high intra-class variance, a detector needs thousands of examples to separate foreground features from background noise.

When your deployment environment is constrained—uniform sensor geometry, consistent GSD (ground sampling distance) or camera mount, and a narrow set of target classes—forcing the 1,500-image rule treats a low-variance industrial or aerial task as if it were open-world street photography.

## What Bumbaca & Borgogno-Mondino (2025) Actually Measured

To test the true minimum dataset floor for fine-tuning modern detectors, Bumbaca and Borgogno-Mondino (University of Turin, *Remote Sensing* 17(13), 2190) evaluated object detectors on a concrete, high-density task: **counting maize seedlings on drone-captured RGB orthomosaics**, using $R^2 = 0.85$ against manual field counts as the practical benchmark.

Their findings cut directly against two widespread assumptions in dataset engineering:

1. **In-domain data hits $R^2 = 0.85$ at 60–130 images:** When fine-tuned on images drawn from the target domain, detectors reached the $R^2 = 0.85$ benchmark with just **60 to 130 annotated images**—more than an order of magnitude below the 1,500-image rule of thumb.
2. **Transformer vs. CNN sample efficiency:** Architecture choice shifted the minimum threshold by roughly $2\times$. Transformer-based **RT-DETR** crossed $R^2 = 0.85$ at around **60 annotated images**, whereas CNN-based **YOLOv5, YOLOv8, and YOLO11** required **110–130 annotated images** to reach the same mark.
3. **Out-of-distribution (OOD) data fails at any volume:** Models trained strictly on OOD data—even when scaled up—failed to reach $R^2 = 0.85$. More wrong-domain images did not close the domain gap.
4. **Zero-shot, few-shot, and handcrafted baselines fall short:** Without in-domain fine-tuning, **OWLv2** (zero-shot), **CD-ViTO** (few-shot), and traditional handcrafted computer-graphics pipelines all failed to meet the practical precision-agriculture benchmark.
5. **Tolerance to imperfect annotation thoroughness:** Even when annotation completeness was degraded to **65–90%** of the original baseline, fine-tuned detectors maintained acceptable counting performance—showing that strict in-domain alignment matters more than achieving 100% exhaustive labeling perfection on every edge instance.

<figure class="mfig"><img src="/images/yolo-min-dataset/yolo-threshold-curve-en.svg" alt="Monochrome chart comparing RT-DETR reaching R-squared 0.85 at around 60 in-domain images, YOLOv5/YOLOv8/YOLO11 reaching it at 110 to 130 images, and out-of-distribution training failing to cross 0.85" width="880" height="420" loading="lazy" /><figcaption>In-domain annotated images vs. counting accuracy (R²): RT-DETR crosses the R² = 0.85 benchmark around 60 in-domain images, while YOLOv5, YOLOv8, and YOLO11 reach it at 110–130 images. Out-of-distribution (OOD) data fails to reach the benchmark regardless of volume (based on Bumbaca &amp; Borgogno-Mondino, 2025).</figcaption></figure>

## Why In-Domain Alignment Beats Dataset Volume

Why can 60–130 in-domain images outperform thousands of out-of-distribution frames, and why do zero-shot foundation detectors still stumble on small, dense targets?

- **Pretrained backbones already know edges and textures:** Modern YOLO and RT-DETR checkpoints are pretrained on massive general datasets (such as COCO). Fine-tuning is not teaching the network what shapes or colors are; it is calibrating the classification head and localization priors to *your specific sensor, scale, and object appearance*.
- **Dense scenes pack thousands of instances into ~100 frames:** In orthomosaic tiles or dense inspection frames, a single image often contains dozens of target objects. Notice how this aligns with the second half of Ultralytics' own guideline: **100 dense images × 50–100 instances per image** already supplies **5,000–10,000 instances**, even though the image count looks tiny.
- **OOD datasets lock in the wrong priors:** If your training set comes from a different altitude, growth stage, lighting angle, or camera ISP, adding more OOD images reinforces features that actively conflict with your test distribution.
- **Self-attention global context helps RT-DETR at ultra-low counts:** Because RT-DETR uses a transformer encoder-decoder with global self-attention rather than purely local convolutional receptive fields, it adapts faster when spatial layout and repetitive crop-row context are consistent—explaining why it reached $R^2 = 0.85$ near ~60 images compared to 110–130 for YOLOv5/v8/11.

<figure class="mfig"><img src="/images/yolo-min-dataset/yolo-domain-matrix-en.svg" alt="Dataset sizing decision matrix contrasting the Ultralytics 1,500-image general rule for high-variance multi-class tasks against the 60 to 130 in-domain threshold for uniform fixed-domain counting" width="880" height="390" loading="lazy" /><figcaption>Dataset sizing decision matrix: when high-variance multi-class heuristics (≥ 1,500 images/class) apply versus when the 60–130 in-domain threshold is sufficient.</figcaption></figure>

## Interactive Estimator: General Rule vs. In-Domain Threshold

Use the interactive estimator below to compare your target architecture (**YOLOv5 / YOLOv8 / YOLO11** vs. **RT-DETR**), **domain alignment**, and **instance density per image** against both the Bumbaca & Borgogno-Mondino (2025) empirical floor and the Ultralytics general guideline.

<div id="yds-demo" data-lang="en"></div>
<script src="/js/yolo-dataset-demo.js" defer></script>

## So How Should You Collect Your First 120 Images?

Instead of committing to a 1,500-image labeling sprint on day one, structure dataset collection as a staged, in-domain feedback loop:

1. **Start with a 60–80 image in-domain pilot:** Capture frames directly from your real production camera, altitude, and lighting conditions. If you are testing **RT-DETR**, 60–80 well-aligned images is already enough for your first validation run; for **YOLOv5 / YOLOv8 / YOLO11**, treat 60–80 as a sanity check and plan to scale to the next checkpoint.
2. **Evaluate YOLO at 120–130 images before labeling more:** Expand the pilot to **110–130 in-domain images**, train with standard augmentations, and measure validation performance on a held-out in-domain split. If $R^2$ or mAP plateaus near your target, further gains will come from fixing class definitions or adding hard edge cases—not blindly multiplying image count.
3. **Track instance density, not just image count:** Distinguish between **dense scenes** (e.g., 30–100+ seedlings, cells, or parts per tile, where 120 images yield thousands of instances) and **sparse scenes** (e.g., 1–3 targets per frame, where you still need more frames to accumulate enough positive bounding boxes).
4. **Keep 0–10% pure background images:** Following Ultralytics' guidance, include a small slice ($0\text{–}10\%$) of empty background frames from the *same* domain (soil without seedlings, bare conveyor belt, empty PCB) so the detector learns not to hallucinate objects on texture alone.
5. **Know when you *do* still need 1,500+ images:** Do not apply the 60–130 threshold to high-variance problems. If you are detecting many visually similar classes, operating across uncontrolled viewpoints, seasons, weather, or consumer smartphone cameras, or if your target is safety-critical with rare edge cases, the Ultralytics **1,500+ images/class** guideline remains the right target.

## Key Takeaways

- **60–130 in-domain images** is an empirically validated fine-tuning floor for uniform, single-domain counting tasks—reaching $R^2 = 0.85$ in maize seedling orthomosaics (Bumbaca & Borgogno-Mondino, 2025).
- **RT-DETR (~60 images)** reaches that benchmark with roughly half as many annotated images as **YOLOv5 / YOLOv8 / YOLO11 (110–130 images)**.
- **Domain match beats volume:** Out-of-distribution data, zero-shot **OWLv2**, and few-shot **CD-ViTO** all failed to hit the $R^2 = 0.85$ benchmark without in-domain fine-tuning.
- **Label smartly first, scale only when variance demands it:** Pilot with 60–130 in-domain images plus 0–10% background frames, and reserve 1,500+ images/class for genuinely multi-class, high-variance environments.

<p class="mfig-source-note"><strong>References &amp; Further Reading:</strong> <a href="https://www.mdpi.com/2072-4292/17/13/2190" target="_blank" rel="noopener noreferrer">On the Minimum Dataset Requirements for Fine-Tuning an Object Detector for Arable Crop Plant Counting: A Case Study on Maize Seedlings</a> (Bumbaca &amp; Borgogno-Mondino, 2025 · <em>Remote Sensing</em> 17(13), 2190 · DOI: <a href="https://doi.org/10.3390/rs17132190" target="_blank" rel="noopener noreferrer">10.3390/rs17132190</a>) · <a href="https://docs.ultralytics.com/guides/model-training-tips" target="_blank" rel="noopener noreferrer">Ultralytics Model Training Tips</a>.</p>
