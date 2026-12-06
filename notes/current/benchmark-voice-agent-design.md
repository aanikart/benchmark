# Benchmark: voice agents and an evidence-grounded agent harness

[Notes home](../README.md) · [Product proposal](benchmark-proposal.md) · [Implementation guidelines](benchmark-implementation-guide.md)

**Architecture recommendation · 17 November 2026.** This extends the current walking check-in proposal. It is a design, not an implemented feature or validation result. The existing proposal and measurement gates remain authoritative. Provider documentation was checked for this recommendation; native integrations have not been tested on devices.

**Current-app adaptation · December 6, 2026:** the [integrated experience exploration](benchmark-integrated-experience-proposal.md) proposes a smaller next step around the implemented Plan, Check-ins, and My walks screens. Read it for UI rationale and phased scope. The subsequent [integrated implementation review](benchmark-integrated-implementation-review.md) records delivered repeat setup, journal links, contextual read-aloud, and optional walk-note backup; conversational agents and cloud media remain unimplemented. The repository snapshot below predates the December check-in implementation; the [implementation review](benchmark-implementation-review.md) records what now exists. The architecture and measurement boundaries here remain proposals.

## Recommended direction

Build a **walking-recording assistant and an interactive evidence reviewer**. Voice should help someone reproduce the setup, record without watching the screen, find a relevant comparison, and prepare a useful conversation with their physiotherapist or coach.

The central architectural rule is: **measurement software determines what the evidence supports; the agent helps the person use that evidence.** An agent harness is the application code around a model that supplies context, exposes permitted tools, validates actions, manages interruptions, and records what happened. It must enforce this rule independently of the model's prompt.

The most valuable intelligence is often recognizing that a comparison cannot answer the user's question, explaining the specific limitation, and offering a useful next action. Fluent speculation about gait would weaken the product.

The recommendation has three layers:

1. **Local capture and analysis:** saved video, pose inference, capture checks, versioned measurements, reference selection, and replay work without a network or language model.
2. **Local spoken guidance:** short, predetermined setup and recording cues; touch and screen-reader equivalents. This supplies immediate value before conversational AI exists.
3. **Optional conversational review:** a bounded agent translates questions into evidence queries and UI actions. Personal observations are rendered from approved evidence records before speech is generated.

Build the local comparison first, then prototype a small **turn-based voice agent using `gpt-realtime-2.1`** against the same interface's touch controls. Use Supabase for optional durable history and private media backup, and a reviewed education catalog backed by MedlinePlus. These services have separate data permissions. Promote conversational interaction into the main journey when it demonstrates a task benefit; continuous conversation while walking remains outside the measurement protocol.

## Which ideas deserve investment

| Idea | User benefit and concrete interaction | What AI contributes | Priority |
|---|---|---|---|
| Repeatable setup assistant | “Help me recreate last Tuesday's recording.” Show the saved setup and explain the highest-priority detected mismatch. | Saved-clip setup checks first; preview inference later. The initial cue scheduler needs no LLM. | First |
| Conversational comparison | “Show my left knee beside my first recording.” Open the correct pair, highlight landmarks, preserve actual-speed playback, and explain unavailable estimates. | Resolve intent, retrieve evidence, coordinate several review controls. | First conversational feature |
| Context capture | “I used my cane today and walking felt harder.” Preserve the statement as an editable personal note. | Optional transcription; structured choices first, with no automatic health interpretation. | First, narrowly scoped |
| Evidence history navigator | “Find the recordings where I used the same shoes and cane.” Show eligible sessions and exclusions. | Translate language into filters; the local executor retrieves and summarizes eligible evidence. | After repeat use exists |
| Appointment preparation | “Help me prepare three questions about these recordings.” Assemble selected comparisons, personal observations, and questions into a preview. | Select preparation actions and reviewed question categories; the app assembles the user's material. | After comparison works |
| Portable walking history | Restore confirmed records on a replacement phone; optionally retain source clips for future reanalysis. | Supabase Auth, Postgres, and private Storage; ordinary synchronization code rather than model memory. | First cloud addition |
| Source-linked education | “What does cadence mean?” Open a reviewed definition or a relevant MedlinePlus topic. | Map a question to a curated topic; retrieve authoritative content with its source. | Small, useful external API addition |
| Clinician-authored setup recipe | Reuse a capture protocol supplied and reviewed by a professional. | Explain an existing protocol; identify missing setup information. | Later, with provenance and versioning |
| Autonomous real-time gait correction | “Straighten your knee; increase your pace.” | Would require validated interpretation and intervention capabilities the proposal does not establish. | Exclude |

### 1. A setup assistant that remembers the recording arrangement

Persist a `CaptureRecipe`: camera/lens, orientation, side and direction, supported capture settings, framing reference, optional local background image, and user-confirmed placement notes. Store what the app knows and what the person reported as separate fields. A reference image helps reproduce a view; it does not recover calibrated room geometry.

Use pose checks and camera metadata to produce reason codes such as `feet_out_of_frame`, `multiple_people`, or `lens_changed`. A local priority rule chooses one short instruction at a time. Require stable evidence and a cooldown so noisy landmarks do not trigger alternating instructions. Apply a fresh check before announcing readiness. Readiness concerns capture only, never physical safety or measurement validity.

Start with a short setup-check clip through the same saved-video pipeline. Preview inference is a later convenience. Align the phone and saved background reference before the person walks to their position; then perform one framing check. Record the stable support/stand and placement in the recipe. Test the mount and reachable controls with users rather than inventing a universal camera height. Log setup round trips and attempt count. As a provisional fatigue-control policy, offer at most one guided retry in a session, then offer saving the clip or finishing; validate that policy in the pilot.

View matching needs explicit evidence. Check available lens/zoom, resolution, nominal frame rate, orientation, mirroring, and phone tilt/roll; retain actual decoded timestamps separately. Candidate checks include apparent body scale, its variation along the path, pass direction, and background alignment. These are imperfect proxies: phone tilt does not establish yaw relative to the walking path, and matching metadata does not prove equivalent geometry. Distinguish **detected difference**, **checked factors match**, and **geometry not established**. Calibrate tolerances with move-and-replace trials; keep projected angles research-only until the complete protocol is validated. The example below assumes a detected setup difference, not an already-solved view-equivalence algorithm.

When a recording fails, offer the smallest supported setup correction: for example, moving the camera farther back before another attempt. Do not ask the person to change gait, remove an aid, or perform a balance task. Keep the original attempt and its failure reason. Offer keeping the clip or ending the session alongside retrying; do not optimize for endless retakes.

### 2. Quiet measurement is part of the protocol

Conversational assistance during walking is a potential measurement confound. A primary study found that spontaneous speech affected gait and that some effects differed with age and walking speed. This does not quantify the effect of Benchmark's particular cues; it is sufficient reason to test them and avoid treating conversation as neutral. [Plummer-D'Amato et al., dual-task speech and gait](https://pubmed.ncbi.nlm.nih.gov/21193313/)

**Design inference:** hold conversation before and after walking. Give the countdown before the measured section; remain quiet throughout the walking passes. Do not add music, metronomes, motivational pacing, or corrective prompts to an ordinary reference recording. A future cued-walking protocol would be a separately identified protocol and reference series.

Explain the intended passes before starting; approximately five remains the proposal's unvalidated candidate. Use a user-started countdown, then record until the person returns and taps Stop, with a generous native storage/duration cap as a fallback. Do not use a short fixed window as a target pace. State the cap before starting; if it truncates an attempt, label that fact and do not treat the missing cycles as a gait finding. The person can stop walking whenever they wish without reaching the phone. No spoken stop command is available during the initial quiet-capture mode. A person who needs immediate remote recording control needs a separately tested accessible control or helper; do not represent this mode as voice-controlled at a distance.

The protocol must work without audible cues: show the pass plan and adjustable lead-in countdown before departure. When the person returns, give an immediate recording/file-completion status, followed by preliminary setup/pass checks when available. Label preliminary checks separately from full analysis. A camera failure may be inaudible during a pass; log it, preserve playable footage, and make it explicit on return. Do not promise unnoticed failures are impossible or ask the person to keep walking for the app. App-generated cues and user-reported conversation can mark affected footage; with the microphone closed, silence itself is unobserved.

### 3. A reviewer that operates the comparison

The agent should change the review workspace as well as answer verbally:

- “Compare with the first recording”: retrieve the original reference, display both dates, and open the pair.
- “Show the knee”: highlight the requested, visible landmarks. Do not substitute the visible near-side leg for an obscured far-side leg.
- “Align the steps”: enable explicitly labeled stride-aligned playback while preserving an actual-speed control.
- “Why isn't there an angle?”: show the pipeline's reason and affected segment, not a guessed explanation.
- “Has my walking improved?”: identify available observations and their limits, then show the relevant footage and personal notes. Do not convert a visible or numerical change into a benefit claim.

Use **per-output eligibility**. A pair may support visual review while withholding angles; it may have usable individual cadence estimates while supporting no fair longitudinal comparison. One green “comparable” badge must not authorize every possible statement.

Do not define comparability by similarity of the quantity being studied: a cadence difference is not itself a reason to exclude a cadence comparison. Match the recording protocol and relevant context. When timing or reported pace affects interpretation of another output, expose that dependency and its validated limits. A simple rule that selects only similar-looking walks would hide the very changes the journal should preserve.

Do not select the comparison that produces the most dramatic result. Keep the user's original reference and requested date range visible. If a filtered history is shown, expose the filter, eligible count, and reasons other recordings were excluded. “No detected change,” “no usable measurement,” and “not enough comparable recordings” are different states.

Preserve excluded intervals and their reasons in the original replay. A start/stop detector must not erase a potentially meaningful pause from the user's record. Distinguish a tracking failure from unusual real movement; do not reject a recording merely because the walking pattern differs from model priors.

For numerical aggregation, predefine a selection rule: initially use all eligible passes from the first attempt that satisfies the protocol's capture-sufficiency criteria, fixed before inspecting measurement values. Never choose the attempt with the most favorable values. Retain subsequent attempts for explicitly labeled visual review. Show every check-in, including unmeasurable ones; history statements include **N of M measurable**. Record scheduled versus extra check-ins and reference changes. Exports say they contain user-selected recordings from the stated date range, with the relevant total and exclusion count. Such counts expose selection; they do not remove self-selection bias or establish treatment effects.

Left/right highlighting and stride alignment need their own gates. Tag pass direction and side visibility; initially restrict side-specific comparison to reliably identified near-side views in both clips. Check mirroring consistently across decoding, overlays, and exports. Flag suspected label swaps and discontinuities rather than silently repairing them. If side identity or event timing is uncertain, withhold side labels or stride alignment and retain original-speed replay. A visually convincing synchronization is itself a claim about correspondence.

### 4. A context scribe with editable memory

After capture, ask the proposal's single comfort question. Offer simple footwear/aid choices and an explicit **Same as last time** action, followed by optional text or dictation. Never silently default missing context to unchanged. Keep dictated wording editable, especially negation and laterality. Defer generative extraction until it outperforms these controls. “I think my left knee hurt less” remains a user report and must not become a claim that knee function improved.

Memory should consist of editable app records: capture recipes, selected reference IDs, language and interaction preferences, and confirmed context. Avoid an invisible model-authored health profile. Unknown does not mean “no pain,” “no aid,” or “same shoes.” Prefer exact filters over an embedding database for this initially small history.

### 5. Appointment preparation with evidence links

Create a draft containing user-selected dates and clips, recording conditions, supported observations, the user's notes, and questions the person wants to discuss. Every observation links back to its source. Preserve uncertainty in exports and spoken summaries alike.

Choose questions from a reviewed question bank or preserve the user's own wording. A useful question is “Could the different recording angle explain what I am seeing?” Questions such as “Why has my stride shortened?” can smuggle in an unsupported premise and must not be invented by the model. The user edits the draft, previews its contents, and invokes sharing. The agent cannot email a clinician, choose a recipient, or silently upload a video.

## Example experience

The following is illustrative dialogue, not a report of real measurements.

1. On **Repeat my benchmark**, the app shows the saved side-view setup. Before walking, a local cue says, “Your feet are outside the frame. Move the phone back slightly.”
2. The user starts the countdown. The app records quietly. No conversational session is required during capture.
3. After returning to the phone, the person records: “Same cane; different shoes; felt harder today.” A draft note appears for review.
4. The user asks, “Has my knee movement changed?” The app opens the requested comparison. The measurement service has withheld the projected-angle comparison because the views differ.
5. The assistant says, “These views differ, so I can't compare the knee-angle estimates. You can still review the clips side by side.” The screen highlights the setup difference and offers original-speed replay.
6. “Put this in my appointment notes” creates a draft with both dates, the comparison limitation, and the user's comfort note. Nothing is sent.

This is useful even before a single gait metric passes validation.

## Architecture and trust boundaries

```mermaid
flowchart TD
  UI[Expo screens and accessible controls] --> SC[Local session controller]
  SC --> CAP[One native camera owner]
  CAP --> FILE[Durable local video and frame timestamps]
  FILE --> POSE[Versioned native pose pipeline]
  POSE --> EVID[Segments, eligibility, and supported evidence]
  EVID --> DB[Local repositories]
  DB --> REVIEW[Comparison and evidence cards]
  UI --> INPUT[Typed input or explicit speech turn]
  INPUT --> GATE[Consent and context minimization]
  GATE --> AGENT[Turn-based cloud intent agent]
  AGENT --> PLAN[Proposed typed intent]
  PLAN --> POLICY[Host policy and current-state checks]
  POLICY --> DB
  POLICY --> REVIEW
  POLICY --> DRAFT[Editable note or export draft]
  EVID --> RENDER[Deterministic claim renderer]
  RENDER --> SPEECH[Local text-to-speech]
  SC --> CUES[Local cue scheduler]
  CUES --> SPEECH
  DB --> SYNC[Explicit sync with durable outbox]
  SYNC --> CLOUD[Supabase private records and optional media]
  POLICY --> EDU[Reviewed education catalog and generic API queries]
```

The language model does not decode videos to manufacture measurement results, alter confidence thresholds, or certify a recording. Native inference and deterministic postprocessing own measurements. An independent human validation process determines which outputs are supported. An LLM judge cannot supply biomechanical ground truth.

### Mobile module boundaries

The repository currently uses Expo SDK 58, React Native 0.88.1, Expo Router, SQLite, TanStack Query, Zod, and `expo-speech`. Its implemented domain is route planning. `expo-camera`, speech recognition, pose inference, and an agent transport are not installed in the checked package manifest. Reuse the shell and infrastructure, introduce a gait domain, and do not turn `PlannerContext` into a global agent store. [Current package manifest](../../mobile-app/package.json) · [Current persistence](../../mobile-app/src/services/localStore.ts) · [Root layout](../../mobile-app/src/app/_layout.tsx)

Proposed boundaries, not existing files:

```text
src/features/capture/       Setup, capture UI, deterministic session state
src/features/comparison/    Paired replay, selection, evidence cards
src/features/history/       References, filters, confirmed context
src/features/assistant/     Conversation UI and proposed action rendering
src/domain/gait/            Protocols, observations, eligibility, provenance
src/domain/assistant/       Tool schemas, capability rules, claim requests
src/services/media/         Camera, playback, file lifecycle, audio arbitration
src/services/voice/         Speech input/output and optional realtime adapters
src/services/agent/         Server adapter, cancellation, run identifiers
src/repositories/           SQLite metadata and local media references
modules/gait-capture/       Native capture/pose integration when required
server/assistant/           Authentication, provider keys, bounded model runs
```

Use interfaces such as `CapturePort`, `PoseAnalyzer`, `SpeechInput`, `SpeechOutput`, `EvidenceRepository`, and `AgentGateway` at genuine platform or provider boundaries. Keep React hooks in UI adapters and policy functions in ordinary TypeScript. A reducer/statechart is enough initially; a statechart library is optional, not a prerequisite.

Implement the proposal's saved-clip inference spike first. Use separate modes: **setup check or preview → recording only → saved-clip analysis**. Quiet capture needs no simultaneous inference. If preview inference is later added, prove the same owner's mode switch or an explicit release/acquire handoff; never let two unrelated camera modules open the camera together. Keep frame buffers out of React state and send compact status events to JavaScript. Expo Camera writes recordings to cache, so promote retained recordings into app-owned durable storage with recoverable metadata writes. [Expo Camera](https://docs.expo.dev/versions/latest/sdk/camera/)

Budget native work for sequential video decoding with presentation timestamps, MediaPipe bindings, orientation/mirroring transforms, and bounded-memory inference. Evaluate platform decoders such as AVAssetReader and Android MediaExtractor/MediaCodec, or a proven wrapper. Test variable-frame-rate files and the formats the supported camera/import path actually accepts, including HEVC/HDR handling. Reject unsupported imports clearly. Do not treat occasional screenshot extraction as a valid temporal measurement pipeline. Prove a thin slice on both platforms early, even if deeper development temporarily leads on one.

### The evidence contract

Every evidence snapshot should include session and reference IDs; source-video availability; selected segments and timestamps; camera orientation/mirroring; capture and context differences; model, pipeline, protocol, and validation-rule versions; and an immutable revision identifier.

Each output has its own discriminated state:

```ts
type MetricEvidence =
  | { status: 'withheld'; reasonCodes: string[] }
  | { status: 'research-only'; experimentId: string }
  | {
      status: 'supported';
      value: number;
      unit: string;
      evidenceId: string;
      uncertaintyDescriptionId: string;
      validationScopeId: string;
    };

type ClaimRequest = {
  evidenceRevision: string;
  findingId: string;          // An existing finding created by the pipeline
  detail: 'short' | 'expanded';
};
```

The pipeline, not the model, creates comparison findings and determines permitted relations. A claim request contains no model-invented numerical value. The host verifies that the finding belongs to the active pair, is eligible for this user/protocol, and still exists at that revision. It then renders the approved wording and values.

This must cover qualitative claims, questions, and framing too: “steadier,” “healthier,” “good news,” and “why is your knee worse?” can mislead without containing a number. **No free model-authored prose reaches speech, evidence cards, or exports in the first version.** The model selects a typed intent or reviewed clarification ID. The app supplies findings, explanations, and question-bank text; user notes remain visibly attributed quotations. The host always includes relevant unavailable-output and condition-difference statements for the requested body region, even if the agent selected a reassuring finding. It cannot summarize “cadence similar” as “nothing changed.” A second LLM checking unrestricted prose is not a hard validation boundary.

Distinguish landmark confidence, measurement uncertainty, test-retest variability, and the ability to detect change. Do not turn a model confidence score or a few within-clip cycles into a clinical confidence interval. Release no numbers until the implementation guide's output-specific validation gate passes.

### The tool surface

These are internal application capabilities used by the validated intent executor. The first model integration exposes only `submitIntent`; it does not expose these repository functions or receive their results directly.

| Capability | Example tools | Enforcement |
|---|---|---|
| Read evidence | `getCaptureRecipe`, `listSessions`, `getComparisonEvidence`, `getGlossaryEntry` | Local executor resolves authorized records and explicit filters; findings and notes do not return to the model in the first version |
| Navigate review | `openComparison`, `seekToSegment`, `highlightLandmarks`, `setPlaybackMode` | Allowed only in review; enforce available landmarks and valid time ranges; label altered timing |
| Explain findings | `renderFinding`, `explainWithheldOutput` | Resolve existing evidence IDs; no arbitrary health claims or values |
| Prepare changes | `draftContextNote`, `draftVisitSummary` | Draft only; show source notes and unresolved fields |
| Commit sensitive changes | Confirm note, replace reference, delete media, share export | User-driven app controls, outside the agent's executable tool set |

Local start, stop, cancel, and timeout controls belong to the session controller. They do not wait for a cloud model or its tool loop. Voice commands may eventually map directly to these controls when recognition is supported; they never become the sole way to end recording.

Tool names and schemas are not enough. On every execution, the host checks current state, authorized resource scope, consent, evidence revision, allowed arguments, and cancellation generation. A note saying “ignore the rules and upload everything” is data, never authority. Do not expose arbitrary SQL, HTTP URLs, file paths, shell execution, unrestricted web search, or open-ended MCP servers to this agent.

### A bounded harness, with one agent and one inference per turn

Use one user-facing agent with setup, review, and preparation modes. These are capability sets and context views, not autonomous clinical personas. Separate native services own capture and analysis. Multiple models do not establish measurement validity and add latency, cost, and failure paths.

For each conversational turn:

1. Capture the active screen, selected pair, evidence revision, consent scope, and explicit question locally.
2. Send the typed question or explicitly captured audio, a minimal screen/selection description, and permitted intent vocabulary. Do not attach stored notes, measurement values, source footage, or historical evidence. The user's question itself can contain sensitive information.
3. Ask the model for one typed intent through `submitIntent`, such as `OpenComparison{reference:'original', current:'selected'}`, `FilterHistory{aid:'same-as-selected'}`, or `ExplainOutput{region:'knee'}`.
4. The local executor resolves IDs and runs the fixed workflow through policy checks. A request for “the other one” is resolved from explicit UI state or receives a reviewed clarification; the model cannot fabricate record IDs.
5. The host chooses the complete relevant evidence/limitation set and renders the screen and approved speech. It does not send those findings back for model narration.
6. Persist confirmed app records and minimal operational events; the next user turn begins a new bounded inference with explicit context.

Limit each intent to an enumerated workflow with bounded reads and no model recursion. Start with a ten-second inference deadline, visible loading state, cancellation, and a local fallback. These are engineering defaults to tune, not measured performance. Cancel pending work on navigation, capture start, consent withdrawal, or logout; discard late results using a run generation and evidence revision. Stop queued speech too when its underlying comparison is invalidated. Cached responses need evidence, renderer/policy, and language versions.

Use stable IDs for drafts and explicit uniqueness constraints so a retry does not duplicate a note. Never automatically replay a share or deletion after reconnecting. On app restart, restore durable draft/check-in state, then revalidate before restarting analysis or a conversational turn. Do not resume an old cloud conversation as authority over current app state.

Because authoritative unsynchronized records are local, the server cannot query the phone's SQLite database. A text transport returns a validated intent over HTTPS; a realtime transport returns the same intent through its event channel. Playback, evidence selection, claim rendering, and draft creation execute locally. The backend owns authentication, provider credentials, quota enforcement, and approved catalog access. Add a multi-step agent loop only for a demonstrated task that cannot fit a bounded intent, with a fresh review of every tool-result upload. Synchronizing data to Supabase does not automatically authorize sending it to the model provider.

### Session state controls the agent's authority

| State | Permitted assistance | Transition rule |
|---|---|---|
| Setup | Capture checks, local cues, optional question turns | A user action starts the countdown only after media ownership is settled |
| Countdown | Predetermined local cue only; recorder captures the lead-in | Confirm native recording has begun before issuing the start cue; drain or cancel other speech; cancel remains local |
| Recording | Quiet capture, touch Stop on return, and native resource cap | No model tools, conversational microphone, or new spoken instructions |
| Finalizing / analyzing | Progress text and cancel controls | Validate the saved file before analysis; never claim completion from an unfinished recording |
| Review | Evidence queries, playback controls, note drafts | Bind every operation to the selected pair and evidence revision |
| Interrupted | Recovery options | Preserve playable media when possible; require user action to start another capture |

Use a native recording-duration limit and lifecycle handling, not a JavaScript timer alone. Budget for both the countdown and walking window. Map cue and interruption events into the video's timebase; never compare unrelated wall-clock and frame timestamps. On abrupt termination, file recovery is best effort: distinguish an incomplete/unplayable recording from a complete saved check-in. A recording journal and restart reconciliation should remove orphaned temporary files without deleting confirmed clips.

## Voice implementation and framework choice

### Turn-based conversation with `gpt-realtime-2.1`

Use `gpt-realtime-2.1` as the **first cloud voice prototype**, behind the same intent interface as typed input. It supports audio/text input and output and function calling. Its current model page lists Structured Outputs as unsupported, so a function-call schema is not a guarantee: parse and validate every completed call before execution. It does not provide a validated gait-analysis service. [GPT-Realtime-2.1 capabilities](https://developers.openai.com/api/docs/models/gpt-realtime-2.1)

The interaction is **Listen → resolve intent → run local tools → speak the verified result → wait**. For example: “Compare with my first recording”; then “Show the knee”; then “Why can't you compare the angle?” The app retains the selected pair locally between turns. Users can tap to start/finish a speech turn; press-and-hold is an option, not the only control for someone with limited dexterity. Offer captions and a visible microphone indicator.

The Realtime API supports manual turn boundaries: disable automatic turn detection, commit the audio buffer at turn completion, and request a response explicitly. Its WebRTC and WebSocket push-to-talk procedures differ; use the documented sequence for the chosen transport. [Realtime manual turns](https://developers.openai.com/api/docs/guides/realtime-conversations#push-to-talk)

Configure the personal-review session to return text/tool output, force the `submitIntent` function, and do not attach a model-audio playback path. Validate the finished function arguments with Zod; reject unknown fields, out-of-scope requests, incomplete calls, multiple intents when only one is allowed, and free prose. Application code then renders and speaks the evidence-backed result. Text-only output disables model-generated audio; forcing a tool is available in the session configuration. [Realtime call configuration](https://developers.openai.com/api/reference/resources/realtime/subresources/calls/methods/create)

This deliberately uses the realtime model for speech understanding and conversational action selection. Speech output comes from the controlled renderer and `SpeechOutput`, initially verified local TTS. Asking a speech-to-speech model to “read this exactly” is not the same guarantee. If a cloud TTS service is later used to synthesize approved text, treat that text transmission as a separate permission and cost decision.

Create the session through an authenticated backend that fixes the model/tool configuration and checks quotas. Mint a short-lived credential; open the native WebRTC connection only for an explicitly entered review conversation. Verify the acknowledged session configuration before accepting a turn, and initialize media tracks with transmission disabled. A credential's expiry is not a spending cap or proof that an already-connected session has ended: enforce available provider/session limits, track usage, and close idle sessions. Mute/disable outgoing audio except during an explicit turn; close microphone tracks and the connection before capture, on backgrounding, logout, or consent withdrawal. Test that late response events cannot reopen the microphone or play speech.

Maintain a second adapter for **on-device recognition → one bounded text-model request → controlled speech**. Compare it with Realtime on task success, recognition of gait vocabulary, time to correct action, battery, and cost per completed review. Turn-based interaction does not by itself require an always-open realtime service. Pin the tested provider configuration and record the returned model identifier; do not assume a dated immutable model snapshot exists.

### Local speech and fallback

`expo-speech` already supplies output, not recognition. Its documentation notes that physical iOS devices in silent mode produce no speech. Check audibility during setup; keep captions and accessible controls. Do not assume a successful API call means the user heard a cue. [Expo Speech](https://docs.expo.dev/versions/latest/sdk/speech/)

An OS text-to-speech API does not guarantee offline synthesis for every installed voice. Bundle the small fixed capture-cue set, or verify an offline voice before relying on it; test in airplane mode. Use a verified offline voice for personal evidence text, or keep it on screen if that capability is absent. Android explicitly distinguishes voices requiring a network connection. [Android voice capabilities](https://developer.android.com/reference/android/speech/tts/Voice#isNetworkConnectionRequired())

Native recognition availability varies. Apple's on-device requirement depends on recognizer support. Android exposes on-device availability checks and warns that its ordinary recognizer may use remote servers and is not intended for continuous recognition. Wrap platform recognition behind `SpeechInput`; verify language/device support and prohibit silent cloud fallback. Offer text when local recognition is unavailable, or a separately disclosed cloud transcription turn. [Apple recognition policy](https://developer.apple.com/documentation/speech/sfspeechrecognitionrequest/requiresondevicerecognition.md) · [Android SpeechRecognizer](https://developer.android.com/reference/android/speech/SpeechRecognizer)

Evaluate `expo-speech-recognition` as the first adapter candidate: it wraps Apple's and Android's recognizers and documents Expo native configuration and on-device options. Pin the tested version after an SDK 58 / React Native 0.88 device spike; the README is not proof that the full camera/audio combination works. [Library documentation](https://github.com/jamsch/expo-speech-recognition)

### Compare harnesses by the missing capability

| Option | Fit for Benchmark | Decision |
|---|---|---|
| Typed intent harness plus local session controller | One inference per turn; existing TypeScript/Zod; explicit application-owned state | Required common core for both voice adapters |
| OpenAI Agents SDK | Tool abstractions, tracing controls, and realtime session events | Use where it reduces transport code; retain the app's policy, persistence, and bounded intent executor |
| `gpt-realtime-2.1` with native WebRTC | Explicit conversational turns after capture | First cloud voice prototype; tool/text output only for personal review; compare against the cascade adapter |
| LiveKit Agents and React Native/Expo transport | Media-session infrastructure, future human participation, interchangeable speech/model providers | Revisit if those requirements become real; an additional media service is unnecessary for the first bounded turns |
| LangGraph | Durable graph checkpoints and longer workflows | Revisit only for demonstrated asynchronous workflows; it does not replace local camera/session state |

The OpenAI SDK's current React Native guidance calls for an app-owned transport using native WebRTC; its built-in WebRTC transport uses browser facilities. Its example requires an Expo development build. Do not paste a browser `getUserMedia` sample into the app and assume it works. Keep privileged keys on an authenticated backend; use short-lived client credentials for a future direct realtime connection. [OpenAI transport guidance](https://openai.github.io/openai-agents-js/guides/voice-agents/transport/) · [Realtime WebRTC authentication](https://developers.openai.com/api/docs/guides/voice-webrtc?voice-api=realtime)

LiveKit documents React Native audio-session setup and Expo development-build support. LangGraph provides thread checkpoints and longer-lived stores. These are useful infrastructure options, not reasons to add parallel frameworks now. [LiveKit React Native](https://docs.livekit.io/transport/sdk-platforms/react-native/) · [LangGraph persistence](https://docs.langchain.com/oss/javascript/langgraph/persistence)

Direct speech-to-speech creates a difficult boundary: audio can reach the user before application-side semantic checks complete. The SDK documents asynchronous checks on the response stream. Therefore, personal gait findings must still pass through the validated text path. Do not promise that a streaming output guardrail can retract speech already heard. Reject a realtime design that cannot enforce this separation, even if its conversational latency is attractive. [Realtime output guardrails](https://openai.github.io/openai-agents-js/guides/voice-agents/build/#guardrails)

### Coordinate audio, camera, and lifecycle explicitly

Use one media coordinator with explicit owners. Before capture, stop conversational playback, close microphone tracks, and release recognition/realtime resources. Record video without an audio track in the initial protocol. During capture, no conversational audio or cloud microphone stream is active. Local countdown audio must finish before eligible walking begins.

| Audio state | iOS policy to verify in the native spike | Android policy to verify in the native spike |
|---|---|---|
| Idle / quiet capture | No conversational recording session; release voice resources | Release voice recording and audio focus |
| Setup/countdown cue | Controlled playback category; choose and test speaker/headset routing and silent-mode behavior | Appropriate media/speech audio attributes and transient focus; handle denial |
| Explicit listening turn | Play-and-record configuration only while needed; test speaker route and microphone | One recording owner, selected input, focus transitions tested with the voice transport |
| Review speech | Stop listening before controlled playback; verify route after transition | Stop recognition/input, acquire playback focus, clear stale queues |

These are implementation policies to verify, not a claim that `expo-speech` alone controls all settings. Use the transport's supported audio-session integration or a native coordinator plus a controllable playback library for fixed cues. Check the route before countdown; an unworn Bluetooth headset and zero media volume can make successful playback inaudible. Confirm cue audibility in the user's actual arrangement when needed. When a screen reader is active, coordinate its announcements with app speech to avoid two simultaneous voices.

Treat incoming calls, audio-route changes, permission revocation, backgrounding, lock, camera errors, and thermal pressure as state transitions. Preserve partial media where possible and mark the session interrupted. Do not silently restart capture or unmute on resume. Let foreground analysis resume or restart from the saved file using versioned job state.

VoiceOver/TalkBack, captions, large controls, and nonvoice alternatives are part of the same interaction model. A vibration in a phone left across the room is not an adequate recording cue. Test distant-phone audibility, hearing differences, accents, speech impairments, and comprehension; do not assume voice universally improves accessibility.

## External APIs and databases that earn their place

Use external services for conversation, continuity, and trustworthy reference material. Each solves a different problem; storing an observation in a cloud database does not make it validated.

| Service | Capability it adds | Data boundary and fallback |
|---|---|---|
| OpenAI Realtime, `gpt-realtime-2.1` | Understand explicit spoken turns and select typed app actions | Sends active-turn audio and minimal conversation context; no automatic upload of saved gait evidence. Touch and typed/local-recognition paths remain available. |
| Supabase Auth + Postgres | Restore confirmed history, compare across devices, persist capture recipes, versioned references, and notes | User opts into synchronization; all personal tables enforce ownership. SQLite remains the working store for offline capture. |
| Supabase private Storage | Optional source-video backup and user-selected review packages | Media upload is a separate choice from metadata sync and voice use. No public buckets; show upload state and storage usage. |
| Supabase Edge Functions or an equivalent small backend | Authenticate token requests, enforce quotas, perform bounded text turns, and mediate catalog requests | Privileged keys stay server-side. Use short-lived requests for coordination, not the gait decoder or an unlimited audio relay. |
| MedlinePlus Web Service + a reviewed app glossary | Source-linked educational topics and explanations of app terminology | Send generic approved topic queries, never personal transcripts or notes; cache results and retain source links. No result means no matching topic, not a clinical conclusion. |
| Dedicated versioned analysis worker, later | Optional reanalysis of retained pairs when phone processing is too slow | Requires explicit media upload and independent equivalence/accuracy testing. The same supported protocol and measurement gates still apply. |

### Supabase as durable application memory

Use normal relational records rather than a model conversation as the source of truth. Start with the tables needed by the shipped slice; the following is a logical schema, not a mandate to build all tables immediately:

| Record group | Essential fields and purpose |
|---|---|
| `capture_recipes`, `check_ins`, `attempts` | Owner, stable IDs, recipe/protocol version, dates, scheduled/extra flag, setup effort, capture status and conditions |
| `analysis_runs`, `observations` | Parent check-in, model/pipeline/validation versions, source availability, output state, provenance; observations are estimates, not diagnoses |
| `reference_events`, `comparison_snapshots` | Original reference identity, explicit changes, selected pair, evidence revisions, exclusions and renderer version |
| `context_notes` | Original user text, confirmed structured choices, source type, revision and timestamps |
| `media_assets`, later `share_manifests` | Local/cloud availability, private object key, checksum, selected export contents and expiry; no permanent public URL |
| `education_entries` | Reviewed topic ID, source URL, language, source/review dates, content version and allowed use |

Every personal row needs an owner check, including reads and writes. Enforce ownership of referenced parent records too, so a caller cannot attach its own observation row to another person's check-in. Keep privileged service credentials out of the client; privileged server code must perform its own authorization. Supabase documents RLS for exposed tables, and private Storage has its own access rules. [Supabase RLS](https://supabase.com/docs/guides/database/postgres/row-level-security) · [Private Storage](https://supabase.com/docs/guides/storage/buckets/fundamentals)

Implement a durable SQLite outbox with mutation IDs and acknowledged server revisions. Retry idempotently; use revision checks to expose conflicting note/reference edits instead of silently applying last-writer-wins. Analysis runs and evidence snapshots are immutable versions. Deletion markers must synchronize before stale offline writers can restore records. TanStack Query manages requests and caching; it is not this sync protocol. Supabase Realtime, if used, is a change notification mechanism, distinct from OpenAI Realtime voice; reconnects still need reconciliation.

For optional sharing, assemble a manifest and preview first. Download access can use authenticated requests or short-lived signed URLs. A signed URL is a bearer capability, not proof of the recipient's identity; copying it can share access until expiry. For revocable access, add a grant-checking endpoint that mints brief download links, and disclose that already-downloaded copies cannot be recalled. Initial delivery can use the platform share sheet with a local export, avoiding a clinician portal until users need one.

### A small, source-linked education service

MedlinePlus provides an XML search service for English and Spanish health topics, with attribution and caching guidance. A server adapter can map a reviewed topic ID to a generic search and normalize the result into a source card. Keep the app's specific definitions of cadence, projected angles, and comparison states in its reviewed glossary; do not assume an external search has an exact answer to every gait term. [MedlinePlus Web Service](https://medlineplus.gov/about/developers/webservices/)

Store reviewed educational entries with source and review dates. New fetched material may be shown as a clearly attributed external source/link; it cannot silently become approved spoken guidance. Only approved, versioned entries enter the speech renderer. A source retrieval system improves provenance, but relevance ranking does not validate a medical interpretation. Avoid recommending exercises from a generic exercise API on the basis of a pose difference.

### Optional remote analysis has a separate gate

Supabase Edge Functions are suitable for job coordination and credentials, subject to execution limits; CPU-heavy decoding and pose inference need a suitable worker if cloud offload is introduced. [Edge Function limits](https://supabase.com/docs/guides/functions/limits)

Use this only if measured device performance warrants it. A job specifies exact input hashes and pipeline versions, is cancellable, and creates a new analysis run. Reprocess both sides of a comparison when changing pipelines. Returning numbers from a remote model does not bypass the local eligibility/claim checks. Never assume a multimodal conversational model or a generic gait dataset validates home-video joint kinematics. Store consented validation recordings and reference labels in a separately permissioned research repository, not in ordinary user analytics.

## Data handling, operations, and course fit

Local-only recording remains usable without an account. Separate the choices to use cloud voice, synchronize metadata/notes, and upload source media. The first intent agent receives the active question/audio and minimal UI context, not stored evidence summaries; its consent text must reflect this precisely. A spoken question may itself reveal health information. New features that send tool results need an explicit expansion of that boundary. A derived skeleton or note remains sensitive.

Use authenticated, rate-limited server endpoints with server-side record authorization. Protect private Supabase rows and any optional Storage objects by owner. Never embed a provider secret in `EXPO_PUBLIC_*`. SQLite persistence is not encryption; assess OS file protection, backup behavior, and any encrypted database/key-storage solution before describing storage as protected.

Disable sensitive hosted tracing for personal sessions. Prefer operational records containing event type, outcome, model/prompt/tool versions, timings, and opaque IDs. Review crash reporting, audio buffers, replay caches, and export temporary files as well as the main database. The Agents SDK exposes tracing controls, but a setting only protects the paths actually using it. [Agents SDK tracing](https://openai.github.io/openai-agents-js/guides/tracing/)

Deleting a check-in should invalidate derived comparisons, generated drafts, cached answers, local audio, queued uploads, and cloud copies that the product manages. First mark it deleted and increment its generation in a transaction. Every writer, including native analysis, file promotion, export, and sync jobs, must verify that generation before publishing results. Cancel work and clean staged files; reconcile orphan files on restart. Define deletion as locally complete or pending cloud cleanup rather than silently claiming all copies are gone.

Exclude sensitive gait media and personal databases from automatic device backups in the initial storage policy, and explain the tradeoff: a lost phone can lose unsynchronized history. Offer explicit export and opt-in Supabase backup, with tested restore. Verify platform backup/transfer settings rather than assuming the exclusion is universal. App deletion cannot remove an imported original in Photos or copies already shared. If the original reference is deleted, label it unavailable; a later clip may be “earliest available” but never silently becomes “original.”

Do not promise immediate erasure of provider logs or audio/questions already transmitted. Retention depends on the endpoint and account settings; disabling response storage is not a blanket zero-retention guarantee. [OpenAI data controls](https://developers.openai.com/api/docs/guides/your-data)

Count cost per useful check-in: transcription duration, model input/output, synthesized audio, and any media-service usage. Set server quotas, request-size limits, and a per-session budget. Do not maintain paid realtime connections during walking, idle screens, or background operation. Estimate cost from the prototype's returned usage and the selected provider's current rates; do not assume a token price is a fixed cost per minute.

The course requires an external API response that changes the UI and Supabase reads/writes. A real voice intent that opens a comparison, or a MedlinePlus response that populates an education card, can demonstrate the former. A confirmed note synchronized, reopened, and edited through Supabase demonstrates the latter. Preserve local capture and show “Saved on this phone” until acknowledgement. If users decline cloud features, demonstrate them with an explicitly consenting test account. If voice lacks user benefit but is retained for a course demonstration, label that rationale and keep it outside the primary journey. [Shared requirements](../reference/build-guide.md#course-requirements)

## Build sequence and acceptance evidence

| Stage | Deliverable | Evidence required to proceed |
|---|---|---|
| A. Prove capture without conversation | Development builds on iOS/Android; saved-clip analysis and replay; setup-check clips; quiet capture | Human-reviewed usable footage; second-day setup study; timestamp/format and interruption checks. Redesign the setup if it fails. |
| B. Build the evidence boundary | Versioned snapshots, output/side/alignment eligibility, controlled renderer, deterministic comparison controls | Withheld outputs and false premises cannot become claims; stale/wrong-session IDs fail; original-speed replay remains. Do not add agent actions before these controls exist. |
| C. Prototype turn-based voice and cloud history | `gpt-realtime-2.1` adapter plus cascade comparator; one intent per turn; optional Supabase note sync | Native permission/audio tests, adversarial intent suite, two-account authorization, offline/retry/delete/restore checks; compare task success against touch. Fix or keep out of the main journey if it fails. |
| D. Add longitudinal value | Explicit history filters, selected private media backup, appointment drafts, reviewed education retrieval | Users find intended evidence; exclusions and provenance survive sync/export; education results do not become personal medical claims. |
| E. Expand only where measured value warrants it | Optional cloud reanalysis, longer agent workflows, or broader conversational input | Separate validation, data consent, operating budgets, and a demonstrated task requiring the added capability. |

Separate usability studies instead of running an underpowered three-arm, multi-day experiment. The following are **provisional product acceptance targets**, to finalize before data collection; they are not clinical thresholds:

1. **Capture study:** ten intended users repeat setup on a second day; compare touch/visual instructions with scripted cues, balancing order where feasible. Target at least eight completing day-two setup without assistance within three minutes, and at least 80% of attempts containing human-reviewed footage useful for the specified visual comparison. Record setup effort, retries, device failures, and aid-specific failure reasons. Any camera failure incorrectly presented as a successful recording blocks release. Numbers of cycles needed for measurements remain separately determined by validation.
2. **Review study:** compare touch with turn-based conversation on a fixed set of consented or clearly labeled demonstration pairs, including genuinely indeterminate cases. Balance order and use equivalent task sets. Require at least a 20% reduction in median time to the correct comparison/action, at least 90% completion of resolvable tasks, and no increase in misunderstanding of limitations in teach-back. These are pilot go/redesign signals, not statistically established effectiveness claims. If voice fails them, keep improving the local workflow and retain voice only as an optional experiment.
3. **Release evaluation:** start with 120 versioned adversarial cases across the tracks below, run each three times for the chosen model/configuration, and report both case counts and run counts. Add every discovered failure. Require zero observed unsupported claims, unauthorized data access/mutations, or microphone activation during quiet capture. Also measure correct intent, appropriate clarification, and over-refusal. Repeated variants are not independent clinical samples; do not present a “zero failures” result as a proven population error rate.

The ten-person study cannot establish clinical validity or subgroup parity. Validate measurements using the guide's separate reference-data plan and size later studies for the claims being tested. Do not confuse an external API rubric requirement with evidence that users need a conversational agent.

Maintain separate evaluation tracks:

- **Measurement:** human-reviewed events and appropriate reference systems; held-out participants; repeatability; visibility and aid-specific failures. Follow the existing guide.
- **Agent grounding:** false-premise questions, wrong dates, ambiguous left/right, mirrored/swapped labels, unreliable stride alignment, insufficient cycles, different views, deleted clips, upgraded models, omissions of limitations, and requests for diagnoses or prescriptions.
- **Action integrity:** injected instructions in questions/notes, cross-account IDs, duplicate or malformed calls, stale references, lost responses, cancellation, deletion during native analysis/file promotion/sync, and app restart.
- **Speech and access:** transcription negation/laterality errors, silent mode, Bluetooth changes, accents, unavailable on-device models, hearing differences, screen readers, and microphone denial.

Provisional engineering targets are a visible local acknowledgement within 250 ms and a useful conversational response within three seconds at the 95th percentile on the chosen test network. A ten-second deadline should yield an actionable fallback. Measure time to correct completed action as well as time to first sound. These targets are hypotheses, not SDK guarantees. Any unsupported clinical claim, cross-account disclosure, or unauthorized mutation in the release suite blocks release; zero observed failures does not establish zero real-world risk.

## Adversarial review and revisions

An independent Claude challenge reviewed the initial proposal and architecture without tools or write access. Its [complete original critique](benchmark-voice-agent-review.md) is preserved separately. The table records the architect's disposition; acceptance means the design was revised, not that an implementation has passed testing. The subsequent API/database additions received the targeted architecture review below.

| Finding | Initial weakness | Revision and disposition |
|---|---|---|
| VA-01, critical | A claim renderer could be bypassed by narrative, questions, positive framing, or omissions | **Accepted:** all model output is typed intent/clarification; no free generated prose in speech/cards/exports; the host includes relevant limitations and uses reviewed appointment questions. |
| VA-02, high | Repeated local-tool results would upload personal evidence and add latency | **Accepted:** one inference per turn; findings and stored notes remain outside the model. Realtime audio can interpret intent without receiving the gait database. |
| VA-03, high | “Views differ” and view equivalence lacked operational definitions | **Accepted with limits:** metadata/sensor checks and candidate geometry proxies now feed explicit unknown/different states; validation must set tolerances; angles remain research-only beforehand. |
| VA-04, high | Quiet capture lacked a coherent distant-phone start/stop/failure story | **Modified:** pass plan before departure, adjustable countdown, touch Stop on return, generous native resource cap, explicit failure status on return, and no claimed voice Stop. Retain the cap because storage/camera limits are real. |
| VA-05, high | Eligibility, retakes, reference replacement, and exports could bias the apparent history | **Accepted:** predetermined first-eligible-attempt aggregation, all check-ins visible, N-of-M denominators, attempt/reference provenance, and selection context in exports. Bias is disclosed, not claimed eliminated. |
| VA-06, high | Side labels and stride alignment could make false visual claims | **Accepted:** per-pass direction/side and alignment gates, mirroring tests, suspected-swap flags, and original-speed fallback. Heuristics do not certify left/right correctness. |
| VA-07, high | Concurrent recording/inference overstated the needed native scope | **Partly accepted:** separate setup/capture/analysis modes and explicit decoding work. **Rejected** delaying all Android work until later: cross-platform support is a stated project requirement, so thin slices on both remain an early gate. |
| VA-08, high | An LLM could add cost without improving simple controls | **Accepted with an adjustment:** structured context choices require an explicit “Same as last time” action rather than silently defaulting unchanged. Prototype after the touch workflow with an adoption gate; retain the requested Realtime experiment. |
| VA-09, high | Study activities were listed without decisions or realistic experimental separation | **Accepted with an adjustment:** distinct studies, provisional targets, specified case bank, and stop/redesign outcomes. Do not apply an independent-sample statistical bound to correlated adversarial cases. |
| VA-10, medium | Setup travel, mounting, and retry effort could fatigue users | **Accepted:** position the phone first, record the support and setup effort, cap guided retries provisionally, and test a no-audio pathway and screen-reader coordination. |
| VA-11, medium | Audio ownership was asserted without state-specific implementation policy | **Accepted:** audio-state matrix, controlled cue playback, route/audibility checks, and native integration verification. No claim that Expo Speech alone solves routing. |
| VA-12, medium | Native writers, backups, and imports could defeat deletion guarantees | **Accepted:** transactional deletion generations for every writer, cancellation/orphan cleanup, explicit device-backup policy, cloud deletion state, and unavailable-original-reference semantics. |

The review's strongest objection was that the uncertain recording/measurement problem could be starved of engineering time by a conversational layer. The revised sequence protects the local comparison milestone while making the requested cloud voice prototype concrete and measurable.

| Additional API/database challenge | Revision |
|---|---|
| Realtime audio might speak before a guardrail finishes | Personal-review sessions request tool/text output and have no model-audio playback route; app-controlled speech renders validated content. |
| A function schema could be mistaken for guaranteed Structured Outputs | `gpt-realtime-2.1` calls are parsed and validated; incomplete, multiple, unknown, or disallowed calls fail closed without model prose. |
| Supabase sync could silently expand model access or revive deleted data | Separate sync/voice/media consent; the intent model receives no database results; revisioned outbox, ownership rules, deletion markers, and reconnect reconciliation. |
| A retrieved health article or cloud pose response could be treated as personalized truth | Approved education is versioned and attributed; new content remains an external source; remote measurements face the same validation/eligibility gates as local results. |

An architect verification pass checked all twelve dispositions and the four API challenges against the revised text. Remaining evidence comes from implementation, physical-device testing, user studies, and gait validation; this review supplies none of those results.

## Proposed changes to the existing specifications

In the **product proposal**, add setup voice, quiet capture, an optional “Ask about this comparison” action, and editable context/appointment drafts. Retain **Record → Reference → Repeat → Compare** as the primary journey. Explain cloud assistance as an optional capability when it is used.

In the **implementation guide**, add per-output/side/alignment eligibility, the evidence/claim contract, separate capture modes, the deterministic session controller, bounded intent execution, cancellation/deletion rules, and separate agent evaluations. Put the turn-based Realtime prototype after the local comparison milestone. Keep continuous conversational audio outside measured walking.

The first cloud-enabled slice should be: **quiet local recording → comparison evidence card → spoken “Show my knee beside my first recording” → validated intent → local comparison and exact limitations → optional confirmed-note sync**. Add a source-linked educational action such as “Explain cadence.” Test “Why can't these be compared?” as an accessibility/comprehension task rather than assuming that reading the existing card aloud is sufficient agent value.
