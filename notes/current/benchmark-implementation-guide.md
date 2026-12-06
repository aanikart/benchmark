# Benchmark — current implementation guidelines

[Notes home](../README.md) · [Product proposal](benchmark-proposal.md)

**Next extension work:** follow the [exceptional-experience action tracker](benchmark-extension-action-items.md)
for the new comparison, capture, question-history, voice, collection, and packet tasks.
Its acceptance criteria retain this guide's independent measurement gates.

**Latest engineering update · December 6, 2026.** The [integrated implementation
review](benchmark-integrated-implementation-review.md) documents the delivered local
journal, explicit recording links, setup/date provenance, bookmark behavior, and
contextual route help. Browser journal writes use IndexedDB transactions; native
writes are serialized. Optional Supabase walk-note backup uses account-bound queues,
version checks, idempotent mutations, explicit conflict review, and permanent deletion
markers. Follow the [Supabase migration and verification guide](../../mobile-app/supabase/README.md)
before enabling live backup. These additions do not validate gait measurements or
infer walking capacity from a video.

**Latest direction · 17 November 2026:** Implementation guidance for the pose-based walking check-in proposal. Extracted from the current proposal to give technical decisions a dedicated home. This guide covers both the implemented browser exploration prototype and future measurement work; it is not evidence of measurement accuracy.


**Implementation update · December 5, 2026: implemented; validation gates remain.**
Check-ins now supports recording/import, setup notes/photos, manual segment selection,
paired actual-speed replay, observations, bookmarks, deletion, and previewable notes
export. Web additionally offers optional MediaPipe estimated-joint overlays on paused
frames for Knee, Hip, and Upper body. The app serves its pinned Tasks Vision 1.3.0
runtime/WASM and model locally on demand (approximately 34 MB total; no runtime CDN).
Actual inference was exercised on Google's official pose fixture in Chromium with
SwiftShader; this is execution evidence, not gait-accuracy validation.

Native Check-ins remain clip-only. Automated framing/usable-segment detection,
stride-phase alignment, calibrated joint metrics, and validated change claims remain
unimplemented. Human usability, repeat-use, and measurement gates remain open. See the
[implementation review](benchmark-implementation-review.md),
[action tracker](benchmark-feedback-action-items.md), and
[research protocol](benchmark-feedback-research-protocol.md).

The archived route-planning plans apply to the older app direction. Use this file for the next Benchmark implementation and the [product proposal](benchmark-proposal.md) for intended behavior.

For the recommended voice and agent extension, see the [voice-agent design](benchmark-voice-agent-design.md). It defines module boundaries, evidence-grounded tools, audio lifecycle rules, and separate agent evaluations while retaining this guide's measurement gates.

For the existing codebase and local run commands, see the [app README](../../mobile-app/README.md). Keep the [shared course requirements](../reference/build-guide.md#course-requirements) in view while refining this implementation; they are separate from the proposed product scope. The [numbered instructions](../instructions/README.md) record the earlier task briefs.

## Reading order

1. [Framework recommendation](#framework-recommendation): MediaPipe first, with YOLO evaluated as an alternative.
2. [Supported outputs and evidence](#what-we-can-responsibly-build-toward): what may be measured and what needs validation.
3. [Reliability and architecture](#reliability-and-architecture): local capture, inference, comparison, and storage.
4. [First build and decision gates](#first-build-and-decision-gates): implementation sequence and acceptance evidence.

## Framework recommendation

**Start with MediaPipe Pose Landmarker. Evaluate a specific Ultralytics YOLO pose model on the same clips as an alternative. Do not run both in production merely to claim two AI systems.**

MediaPipe supplies 33 landmarks, including hips, knees, ankles, heels, and foot-index points, with image coordinates and estimated world coordinates. It has native mobile and video processing support. Those foot landmarks make it a promising starting representation for this task, not a guarantee of superior gait accuracy. [Google Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker)

| Choice | Relevant advantage | Constraint that affects this product |
|---|---|---|
| MediaPipe Pose Landmarker | Foot landmarks and a mobile-oriented inference pipeline | Estimated depth and occluded joints can be misleading; gait outputs need independent validation |
| Standard Ultralytics YOLO pose | Trainable pose pipeline and multiple deployment formats | Default COCO skeleton has 17 points, without heels or toes; a custom skeleton requires suitable labeled data |

Ultralytics documents the default keypoint layout and exports including Core ML and ONNX. Compare end-task error, missing observations, latency, and failure detection on our recordings, rather than selecting a model from general pose mAP or desktop speed alone. [YOLO pose](https://docs.ultralytics.com/tasks/pose/) · [Model export](https://docs.ultralytics.com/modes/export/)

There is also a product licensing decision. MediaPipe's repository is Apache 2.0, and the published BlazePose model card lists Apache 2.0; record the terms for the exact assets and dependencies actually shipped. Ultralytics offers AGPL-3.0 and Enterprise licensing. A proprietary product must resolve that choice before adopting its code or weights; exported weights should not be assumed to bypass licensing. [MediaPipe license](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE) · [BlazePose model card](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20BlazePose%20GHUM%203D.pdf) · [Ultralytics licensing](https://www.ultralytics.com/license)

## What we can responsibly build toward

| Output | Initial scope | Evidence needed |
|---|---|---|
| Video with estimated landmark overlay | First prototype | Correct orientation and timing; visible handling of lost or implausible landmarks |
| Guided setup and usable-segment suggestions | First prototype | Compare accepted/rejected recordings against human review, including confident model errors |
| Synchronized before/after review | First useful product candidate | Users understand alignment, can recover actual-speed playback, and save review time |
| Cadence and cycle duration | Candidate first numerical outputs | Event timing checked against reviewed video; enough cycles; gaps and turns excluded |
| Projected knee-angle excursion or trunk inclination | Research feature until validated | Repeatability and reference agreement under the specified side-view protocol; uncertainty smaller than changes users need to distinguish |
| Walking speed or step length in physical units | Later, with explicit calibration | Validated scale and geometry; never infer distance traveled from hip-centered world coordinates alone |
| Side-to-side differences | Later, with an appropriate protocol | Equivalent views and adequate visibility for both sides; a hidden far-side leg must not become a confident asymmetry claim |

Keep joint loading, injury prediction, fall-risk scoring, diagnosis, and automated corrective exercise prescriptions outside the proposed first product. Adding a disclaimer would not make unvalidated measurements appropriate for those uses.

The model card specifically excludes metric-accurate depth applications and describes sensitivity to framing, orientation, lighting, and obscuration. It also notes that some hidden or missing landmarks may be predicted from priors. Therefore, a plausible-looking skeleton or high confidence is not sufficient evidence that a joint was observed correctly. The product must be able to withhold an estimate. [BlazePose model card](https://storage.googleapis.com/mediapipe-assets/Model%20Card%20BlazePose%20GHUM%203D.pdf)

A single camera cannot solve all the ambiguities caused by depth, occlusion, and camera placement. More elaborate systems demonstrate potential but use different pipelines: OpenCap now offers a monocular beta, whose research combines pose estimation, biomechanical constraints, optimization, and simulation. Its reported performance cannot be assigned to a bare MediaPipe or YOLO implementation. [OpenCap](https://www.opencap.ai/) · [OpenCap Monocular research preprint](https://arxiv.org/abs/2603.24733)

## Reliability and architecture

The deployed prototype currently performs optional paused-frame inference in the web
client. The native clip-processing architecture below remains the next implementation
stage; browser execution does not establish native integration or measurement readiness.

The core should process a captured clip on the phone with a bundled, versioned model. It should not depend on landmarks in a map, a remote pose API, a streaming subscription, or internet access during a check-in.

Use the existing Expo UI and persistence foundation. Expo Camera can capture a local video, but it is not itself a pose-inference engine. Add a native MediaPipe integration and a development build. First prove inference on a saved clip; add live capture guidance after that works. A native integration must coordinate ownership of camera frames, rather than assuming two unrelated camera modules can use the camera simultaneously. [Expo Camera](https://docs.expo.dev/versions/latest/sdk/camera/)

```text
Guided capture -> local video + original frame timestamps
              -> pose estimates + landmark visibility
              -> usable walking segments + capture checks
              -> comparison eligibility + validated measurements
              -> replay, reference selection, notes, local history
```

Live preview can prioritize responsiveness; final analysis should process the saved sequence using its actual timestamps. Low-powered phones can process more slowly instead of quietly losing temporal precision. Record gaps, camera rotation, mirroring, and dropped frames. Convert normalized coordinates with the actual image dimensions before computing projected angles; ignoring aspect ratio distorts them.

Pin model, pipeline, and protocol versions in each record. A model upgrade must not silently create an apparent change in gait. Reprocess both clips with the same version when source video is retained, or start a clearly separated reference series. Confidence thresholds and comparison tolerances need validation; the framework's default detection threshold is not a clinical accuracy threshold.

Store video, keypoints, notes, and references locally with clear retention and deletion controls. Video is sensitive, and a skeleton is not automatically anonymous. Let users keep full video for replay, or remove it while understanding that later reanalysis will then be unavailable. Cloud sync and clinician sharing can be optional, explicit additions.

This removes geographic coverage as a dependency. Reliability still depends on supported phones, capture conditions, and validated populations. Test varied body types, clothing, skin tones, walking speeds, backgrounds, and relevant assistive devices. If a required joint is not reliably visible, provide clip-only review rather than inventing a measurement.

## First build and decision gates

1. **Prove the recording setup in ordinary spaces.** Observe 8–10 target users setting up a stationary phone and repeating the setup on another day. Measure time, assistance, usable footage, and abandonment. If most need specialized space or repeated help, redesign the capture experience before adding analytics.
2. **Build a local clip-to-replay slice.** Capture or explicitly import a video, run MediaPipe, show the original with estimated landmarks, detect unusable portions, and save a named reference. Preserve manual review if segmentation fails. No account or metric dashboard required.
3. **Compare models and validate individual outputs.** Use consented recordings and independent reference labels. Begin with step events and cadence. For clinical joint kinematics, obtain appropriate synchronized reference measurements; manual video labeling alone does not establish true 3D joint accuracy. Evaluate slow and atypical gait separately from ordinary walking.
4. **Establish repeatability before change claims.** Repeat a session without an intervention, move and replace the camera, and repeat on another day. Measure within-person variability and agreement, not merely correlation. Decide which change magnitudes the system can distinguish for each output and condition. Hold out participants when selecting thresholds.
5. **Prove user value against current alternatives.** Have users and a small number of coaches or physiotherapists compare ordinary phone clips with the guided Benchmark workflow. Look for quicker interpretation, fewer unusable recordings, meaningful weekly reuse, and a specific reason to keep using it. A pleasing skeleton animation is not a success criterion.

Provisional usability goals are independent setup after onboarding for most participants and a usable repeat recording within a few minutes. Set numerical measurement acceptance limits with the intended reviewers before analyzing the validation set. If pose-derived numbers cannot distinguish meaningful changes, keep the useful video comparison workflow and omit those numbers. If that workflow offers no advantage over existing tools, do not expand into a larger health dashboard.

The first implementation target is **record -> establish reference -> repeat -> compare**, with one camera protocol and a small set of independently tested outputs. Automatic therapy, an elaborate exercise library, and social competition would dilute that purpose.
