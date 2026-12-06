# Benchmark — current product proposal

[Notes home](../README.md) · [Implementation guidelines](benchmark-implementation-guide.md)

**Next extension work:** the [exceptional-experience action tracker](benchmark-extension-action-items.md)
translates the latest brainstorm into 35 prioritized tasks and acceptance criteria.
It describes proposed work; the delivery status below remains the implemented baseline.

**Latest experience update · December 6, 2026.** Benchmark now connects a repeatable
recording setup, source-owned remembered moments, and dated accounts of walks the
user confirms they took. Plans and walk entries remain distinct; linking a recording
is optional. Supabase supports explicit backup of selected walk notes, with media
remaining local. Contextual route explanations and optional read-aloud extend the
existing screens. Conversational intent control, automated framing, and measurement
remain gated experiments. See the [integrated implementation review](benchmark-integrated-implementation-review.md)
for delivery, verification, and live-service limits, and the
[experience design rationale](benchmark-integrated-experience-proposal.md).

**Latest direction · 17 November 2026:** Repeatable video check-ins that compare walking with a personal reference. This proposal supersedes the archived bench-finder and walking-coach concepts. The optional web paused-frame overlay is implemented; validated gait analysis and native pose inference remain future work.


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

Read this file for the purpose, audience, scope, and user experience. Read the companion [implementation guidelines](benchmark-implementation-guide.md) for model selection, measurement limits, architecture, and build sequence.

The [voice-agent design](benchmark-voice-agent-design.md) recommends an optional extension for spoken setup, quiet capture, conversational comparison, and appointment preparation. It includes an adversarial review and does not change the measurement validation requirements below.

## Product decision and name

Make Benchmark a **personal walking progress journal built around repeatable video check-ins**. The first useful audience is people already following a walking or mobility program who want to see how their movement changes over time and bring a clear record to a coach or physiotherapist.

The job: **“Help me record my walking consistently, understand which changes are actually visible, and show the comparison without having to learn video-analysis software.”**

The name becomes the central interaction:

- **Set your benchmark:** save an initial set of usable walking recordings.
- **Repeat your benchmark:** recreate the recording conditions on a later day.
- **Compare with your benchmark:** review your own movement and comfort over time.

The initial baseline is a reference, not a model of ideal gait. Keep it available when the person chooses a newer reference. Avoid leaderboards, arbitrary normality scores, or “personal best” labels that assume faster or more symmetrical always means better.

Suggested product line: **“Your walking. Your reference point.”** The visual theme can use a reference line and a small set of joint landmarks, with a clearly labeled baseline and current recording. The bench-finding meaning no longer needs to drive the product.

This supersedes the [personal walking gears proposal](../archive/walking-coach/proposal.md) as the primary direction. A comfortable walking-session feature could eventually support practice between check-ins, but it should not become a second product before the comparison experience proves useful.

## Why joint landmarks earn a place

People cannot easily watch themselves walk. Ordinary videos also make comparison laborious: the camera moves, the person walks at a different speed, the useful portion starts at another moment, and a reviewer must scrub repeatedly to find corresponding steps.

Pose estimation can help with four concrete tasks:

1. **Capture assistance:** check whether the head and feet are in frame, track one selected person, and identify when required landmarks disappear.
2. **Finding useful footage:** suggest straight walking segments, excluding starts, turns, stops, and obscured portions.
3. **Comparison:** align corresponding portions of a walking cycle and let the user inspect a selected joint's movement across recordings.
4. **Bounded measurement:** estimate cadence and, after validation, selected projected joint-angle trends under a specified camera protocol.

These frameworks estimate body landmarks from images. They do not scan internal joints, image cartilage, measure pain, or directly sense forces.

The practical result is a repeatable record that someone can review and discuss. Whether this produces enough value for users to return or pay is still a demand hypothesis. Recruit people with an existing routine and a recent occasion when they wanted to compare their walking; do not validate the idea merely by asking whether a skeleton overlay looks impressive.

## The first experience

The home screen has one primary action: **Record my benchmark**, or **Repeat my benchmark** once a reference exists. Under it, show the reference date and the most recent check-in. Offer **My comparisons** as the other primary destination.

The first setup explains a supported recording arrangement: a stationary phone viewing a short, clear walking path from the side, with the full body visible. Save a setup reference so the person can reproduce framing, lens, orientation, direction, and camera position. A floor marker or familiar background feature can help; do not assume the model can recover an exact room layout from a skeleton.

During preview, use plain instructions such as “Move the phone back slightly” or “Your feet are out of view,” grounded in what can actually be detected. A readiness indicator means that capture conditions passed preliminary checks; it does not certify measurement accuracy or physical safety. Check the user's available space during usability testing. A compatible room or outdoor space is required; geographic independence does not mean every room works.

The user explicitly starts recording. A countdown gives them time to get into position. Spoken setup and countdown cues reduce the need to watch the screen; the measured walking passes remain quiet. Explain the intended passes before departure, then let the person return to stop recording, with a generous local resource limit as a fallback. The workflow must also work without audible cues. Try several short passes, turning normally outside the analyzed section. Do not ask someone to walk backward, change their usual walking aid, or perform an unfamiliar balance task to satisfy the camera.

An initial protocol candidate is approximately five passes, with duration determined by the person's pace and available usable footage. This is a hypothesis to test, not a validated “30-second gait test.” A 2024 study of eight healthy adults using OpenPose found that capture position and repeated trials mattered. Its laboratory setup and conclusions do not validate MediaPipe or our home workflow. [Boldo et al., 2024](https://iris.univr.it/retrieve/d55477e3-e114-4bc0-b431-b80d7ef58fcc/1-s2.0-S0010482524001859-main.pdf)

After recording, ask one short context question: “How did walking feel today?” Let the person optionally note footwear, walking aid, or a relevant change. Repeated conditions make comparisons more interpretable; altered conditions remain visible rather than being silently normalized away.

## The result users should see

Lead with **Today and your benchmark**, a synchronized comparison, and at most a few understandable observations. The default is actual-speed video. An optional **Align by stride** mode makes corresponding movement phases easier to inspect and explicitly indicates that playback timing has been adjusted. Do not hide cadence differences by stretching time without telling the user.

Tapping **Knee**, **Hip**, or **Upper body** highlights the relevant estimated landmarks. A baseline overlay is an exploration aid, not a template the person should force their body to match. Preserve an unaltered replay so users can inspect the source footage. Spatial alignment must not be used to imply calibrated distances.

Give each comparison an actionable state:

| State | What the person sees | Useful next action |
|---|---|---|
| Comparable recording conditions | Paired clips and only supported observations | Save, replay, or choose a comparison to export |
| Conditions differ | The changed setup, speed, or context and the affected measurements | Compare visually or repeat under matched conditions |
| Insufficient measurement | The specific missing evidence, such as hidden feet | Keep the clip with a note or rerecord |

Avoid “Your gait improved 12%.” An appropriate statement might be “The estimated rhythm is similar across these recordings” once the estimate and its uncertainty support it. A visible difference is not automatically a beneficial change, and a lack of detected difference is not proof that the person's condition is unchanged.

The engaging part is seeing and understanding your own movement: a clean joint overlay, a scrubber that follows a step, and a history of comparable recordings. Progress is presented as evidence and personal context, rather than a daily score to chase.

An optional export should contain selected clips, dates, capture conditions, the person's notes, and clearly labeled estimates. The user chooses what to share and previews it first. Creating a record does not automatically send it to a clinician.

## What makes a separate product worthwhile

Pose overlays and video comparison already exist. Onform offers skeleton tracking, joint-angle display, side-by-side comparison, and overlays. OpenCap provides sophisticated movement analysis. We should not claim invention of either capability. [Onform analysis tools](https://support.onform.com/article/116-analysis-tools)

Benchmark's proposed distinction is **helping an ordinary person reproduce a useful walking recording, compare it fairly with their own reference, and carry the evidence forward over time**. The capture protocol, comparison checks, understandable uncertainty, and simple history must be easier than assembling this workflow with a general video editor or sports-analysis application.

The narrow starting audience makes the product more credible: people with an existing walking or mobility program have a reason to return weekly. A clinician or coach could later help establish the first recording. Broader casual fitness users can be explored after repeat use exists. Do not assume demand from the size of the general fitness market.

