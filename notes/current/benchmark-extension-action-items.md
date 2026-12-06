# Benchmark: exceptional-experience action items

[Notes home](../README.md) · [Current proposal](benchmark-proposal.md) · [Implementation guidelines](benchmark-implementation-guide.md) · [Delivered baseline](benchmark-integrated-implementation-review.md) · [Voice architecture](benchmark-voice-agent-design.md)

**Created: December 6, 2026. Status: proposed implementation backlog; not delivered.**

This translates the latest extension brainstorm into executable work. The user asked
us to assume that implementing any idea can take less than an hour, so priorities
reflect product value and dependencies, not implementation-time estimates. Working
software, successful device tests, measurement validity, and observed user benefit
remain separate forms of evidence.

The intended experience is: **recreate a recording → inspect the relevant movement →
preserve a question → revisit it with the next check-in → prepare selected evidence.**
The primary audience hypothesis remains people who already have a reason to record
and review their walking. This backlog does not establish demand or clinical benefit.

## How to use this tracker

- **P0 — signature experience:** capture assistance, interactive comparison, personal
  questions, and their reliability, accessibility, and release checks.
- **P1 — extensions:** conversational controls, reference collections, and interactive
  review packets. Build on the P0 journey without adding a new primary destination.
- **V — validation-gated:** numerical longitudinal outputs. Visual review can ship
  without them; enabling them requires independent measurement evidence.
- Each checkbox means the complete item is accepted, not merely that code exists.
  Suggested owners are roles to assign, not named team members or completed work.
- Record implementation, automated/device checks, participant observations, and
  remaining limitations separately. Do not use a demo fixture as validation evidence.
- The [feedback tracker](benchmark-feedback-action-items.md) retains the original
  A/G tasks. This E-series is the newer extension backlog; it does not replace the
  earlier research obligations or mark them complete.

## Existing functionality to reuse

| Already delivered | New work in this tracker |
|---|---|
| Setup notes/photos and the three-stage record/import flow | Framing assistance, reference-image positioning, and solo-capture feedback |
| One-frame MediaPipe inspection on web; native original-video replay | Timestamped clip analysis, passage indexing, tracking quality, and native integration where supported |
| Manual paired replay, A/B switching, and source-owned bookmarks | Coordinated comparison, eligible step alignment, and compositional review commands |
| Dated walk entries, recording links, and exact prior-note reminders | Persistent questions tied to recording moments and revisited across check-ins |
| A selected video reference | Explicit reference collections with visible inclusion rules |
| Previewable text export | Interactive review packets and explicitly selected portable media |
| Optional selected walk-note backup and conflict handling | Preserve its boundaries; new objects/media are not automatically included |

The December 6 baseline reports 193 passing tests, Expo web and Android Expo Go
checks, and Android/iOS/web exports. These results predate the extensions. Live
Supabase, iOS execution, physical-camera behavior, and human studies still have
open checks; see E31–E33 and the baseline report.

## Recommended delivery order

| Order | Items | Deliverable | Suggested owners |
|---|---|---|---|
| 1 | E01–E05 | Shared journey, platform contract, data model, and analysis lifecycle | Product + app + pose |
| 2 | E06–E09 | Reproducible capture and a navigable recording | Capture + pose + design |
| 3 | E10–E14, E20 | Interactive comparison with source-grounded feedback | App + pose + design |
| 4 | E15–E17 | Questions that continue across check-ins | App + storage |
| 5 | E18–E19 | Optional text/voice commands operating the same workspace | App + voice |
| 6 | E21–E24 | Reference collections; numerical summaries only after validation | App + pose + research |
| 7 | E25–E28 | Selected, inspectable review packets and explicit data boundaries | App + export + storage |
| Throughout | E29–E33 | Accessibility, adversarial checks, performance, user evidence, live requirements | Design + QA + research + backend |
| Before delivery | E34–E35 | Reproducible demonstration and accurate documentation | Team |

Start with one complete capture → compare → question → revisit path. Build and test
it end to end before broadening the command vocabulary or adding more summaries.
E29–E33 run alongside feature work, not only after all features are complete.

## Foundation

### E01. Specify the signature journey and observable success

**P0 · Product + design · Dependencies: none**

- [ ] Define one scenario using the same person's reference, later recording, saved
  moment, and self-authored question. Include first use and returning use.
- Keep Check-ins as the working destination; reuse My walks for optional walk context.
  Do not add an assistant tab, mandatory account, or mandatory route-planning step.
- Specify empty, loading, ready, limited-evidence, unavailable-source, and recovery
  states. Identify the primary action in each state.
- Define comparison tasks against ordinary phone-video review: finding the right
  recording, retrieving a moment, inspecting a region, and recovering context.

**Accept when:** a screen/state map covers the complete journey and its exits, with
observable task outcomes and no requirement for another contributor or campus data.

### E02. Establish the platform and analysis contract

**P0 · App + pose · Dependencies: E01**

- [ ] Write a capability matrix for Expo web, Android Expo Go, iOS Expo Go, and installed
  development/preview builds. Identify capture, decoding, inference, voice, and export
  support separately; do not treat a successful bundle as runtime verification.
- Reuse MediaPipe as the initial analysis engine. Evaluate another engine only against
  the same fixtures and a concrete failure or accuracy requirement.
- Prove one saved-clip analysis path on every target that will advertise analysis.
  Custom native inference requires a compatible development build; Expo Go retains
  a clearly described original-video/manual-review fallback when unavailable.
- Specify whether processing is local or remote. A remote alternative needs explicit
  media consent, retention/deletion behavior, and service-failure recovery.

**Accept when:** the matrix links to an actual smoke-test result per claimed capability;
unsupported targets offer useful replay without suggesting analysis occurred.

### E03. Define source-linked data and migration rules

**P0 · App + storage · Dependencies: E01**

- [ ] Define versioned records for analysis results, walking passages, comparison
  selection, personal questions, question observations, reference collections, and
  review-packet manifests.
- Analysis records identify immutable media content, source recording, model/config
  version, decoded timestamps, relevant capture metadata, and reasons for unavailable
  outputs. Derived comparisons also record selected ranges and source revisions.
- Personal questions contain the user's text, stable ID/revision, status, and explicit
  source-time links. Keep them separate from a clip's existing single bookmark.
- Preserve Added on versus user-confirmed Recorded on. Do not infer questions from
  old notes, fill unknown dates, or turn old recordings into collection membership.
- Separate user reports, metadata, computed estimates, and unverified information.

**Accept when:** schema and migration tests preserve existing records and unknown
values; changing a comparison range cannot move an original source-time link.

### E04. Implement timestamped analysis with explicit quality checks

**P0 · Pose · Dependencies: E02–E03**

- [ ] Decode frames with actual presentation timestamps. Define coordinate transforms
  for rotation, resizing, cropping, and mirroring; use the same transforms for overlays.
- Record missing observations, multiple-person ambiguity, discontinuities, and uncertain
  side identity. Do not silently interpolate a long gap or assign an obscured limb.
- Keep image-frame inspection distinct from temporal tracking and gait-event estimates.
  A high landmark confidence value alone does not establish measurement accuracy.
- Derive eligibility separately for highlighting, passage suggestions, event alignment,
  and each proposed metric. Store source evidence and reasons for withholding outputs.
- Assemble consented or licensed clips and controlled transformations for orientation,
  variable frame rate, occlusion, lighting, multiple people, and walking-aid cases.

**Accept when:** overlays remain aligned with the actual decoded frame, ambiguous
cases produce inspectable reasons, and the fixture report states coverage and failures.

### E05. Make analysis cancellable and safe across app lifecycle changes

**P0 · App + pose · Dependencies: E03–E04**

- [ ] Implement queued, loading, analyzing, completed, limited, canceled, and failed
  job states. Show actual processing progress when measurable; otherwise show an
  indeterminate state rather than invented percentages.
- Keep expensive decoding/inference off the interaction path where supported. Bound
  memory use, release frames/resources, and provide a deadline and explicit retry.
- Bind results to source identity and request generation. Cancel or discard stale work
  after navigation, source replacement/deletion, or a newer request.
- Cache reusable analysis by media/model/config identity. A playback-range edit should
  not require reanalyzing unchanged footage when the stored analysis remains applicable.

**Accept when:** cancellation, repeated submits, backgrounding, model-load failure,
storage failure, and deletion during processing cannot publish stale results or lose
the original clip. Replay and note editing remain usable when analysis is unavailable.

## Capture assistance and recording navigation

### E06. Recreate a saved recording setup

**P0 · Capture + design · Dependencies: E01–E03**

- [ ] Extend the existing setup reminder with an optional faded reference image,
  adjustable visibility, and clear controls to return to the unobstructed preview.
- Show saved placement, orientation, lens/direction information where known, and user
  context. Distinguish recorded metadata from reported notes.
- Offer Use these setup notes, Edit setup, and Continue without reference. Treat
  background similarity as assistance, not a verified camera calibration.

**Accept when:** a returning user can reuse or change the setup without re-entering
unrelated details, and missing photos or changed orientation have a usable fallback.

### E07. Provide one useful framing observation at a time

**P0 · Pose + design · Dependencies: E04–E06**

- [ ] Check a short setup clip or supported preview for the selected person's required
  visible regions, ambiguous person selection, and observed framing gaps.
- Use stable evidence and a cooldown to prevent rapidly alternating cues. Say
  “Feet weren't detected in these frames” rather than claiming a hidden physical cause.
- Link each cue to affected frames and offer Review view, Keep recording, or Retry.
  Provide Not checked, Review framing, and descriptive checked-frame states.
- Offer at most one guided retry initially; always allow finishing or retaining the
  clip. Validate this policy with users rather than treating it as a universal rule.

**Accept when:** noisy or absent detections do not produce false certainty, walking
aids do not automatically disqualify a clip, and users can finish without retaking.

### E08. Complete a quiet, understandable solo-capture flow

**P0 · Capture · Dependencies: E02, E06–E07**

- [ ] Provide user-started capture, an adjustable lead-in where supported, visible
  recording state, accessible Stop, and optional fixed pre-recording audio cues.
- Explain the intended activity before departure. Keep conversational audio off during
  the walking passage; do not set a short recording window as a target pace.
- Make the workflow usable without hearing a cue. State actual remote-control limits;
  do not promise a voice Stop command while the microphone is closed.
- Handle permission denial, incoming interruptions, backgrounding, storage limits,
  partial files, and failed finalization. Preserve playable footage where possible.

**Accept when:** an actual-device capture can be saved and replayed; denial and
interruption give a clear next step; a partial recording is identified rather than
presented as a completed, fully analyzed session.

### E09. Create a visual index of recorded passages

**P0 · Pose + app · Dependencies: E04–E05, E08**

- [ ] Suggest timestamped walking passages and mark turns, uncertain intervals, and
  tracking gaps. Retain those intervals in the complete original recording.
- Provide passage thumbnails, previous/next buttons, a text equivalent, and manual
  range adjustment. Clearly label automatic suggestions as suggestions.
- Keep selection based on declared capture criteria, not the apparent desirability
  of someone's movement. Never choose the most dramatic comparison automatically.

**Accept when:** tapping a passage opens the correct original interval; manual review
works when detection fails; slow or unusual movement is not silently erased. Compare
suggested intervals against human-labeled footage and record disagreement.

## Interactive comparison

### E10. Build one coordinated comparison workspace

**P0 · App + design · Dependencies: E03, E09**

- [ ] Extend the existing comparison screen with a selected passage, body region,
  reference, and observation context; avoid a separate dashboard.
- Keep original videos prominent, both source identities/dates visible, and controls
  close to the task. Preserve phone A/B switching and optional paired viewing.
- Maintain the selected context when opening details or returning from a question.
  Show unavailable references without substituting another clip silently.

**Accept when:** the same comparison survives ordinary navigation and refresh; users
can identify which source they are watching and reach the original footage directly.

### E11. Follow a selected body region through a passage

**P0 · Pose + app · Dependencies: E04, E10**

- [ ] Extend the paused-frame Knee/Hip/Upper body controls to eligible timestamped
  passages. Display estimated landmarks on the original footage with an overlay toggle.
- Keep any crop optional and reversible; it must not hide context needed to interpret
  motion or imply physical displacement from screen coordinates.
- Remove or visibly withhold uncertain tracking instead of drawing a confident line
  across gaps. Identify anatomical side only when supported.

**Accept when:** overlays follow the correct frames through playback/seeking; mirrored,
crossing-leg, occluded, and unsupported-platform cases retain usable original replay.

### E12. Preserve correct actual-speed playback and source ownership

**P0 · App · Dependencies: E03, E10**

- [ ] Retain 1× original playback as the default. Label synchronization by elapsed
  segment time separately from any gait-event alignment.
- Keep independent source timestamps and define what happens at unequal clip ends,
  during buffering, and when one video is unavailable.
- Preserve the existing source-owned bookmark and its replacement confirmation.
  Returning to a moment outside a newly selected segment opens the original source.

**Accept when:** A/B switching, unequal durations, buffering, segment edits, and saved
moments never move an observation to another clip or imply corresponding gait phase.

### E13. Add reversible alignment of corresponding steps

**P0, evidence-gated capability · Pose + app · Dependencies: E04, E09, E12**

- [ ] Define the supported event, pass direction, visible-side requirements, and
  minimum evidence before exposing Align steps.
- Validate event correspondence against independently labeled footage. Detect uncertain
  events, limb swaps, and gaps; expose the reason when alignment is unavailable.
- Display Timing adjusted throughout aligned playback. Keep a prominent Actual speed
  control and preserve each original time mapping in saved references and exports.
- Manual anchors may support visual exploration, but label them User-aligned and keep
  them separate from validated automatic events or numerical aggregation.

**Accept when:** supported pairs align within a prospectively defined tolerance,
unsupported pairs fall back correctly, and users understand the timing change.
If validation fails, retain actual-speed comparison and do not mark automatic alignment accepted.

### E14. Explain the context of a comparison without a universal score

**P0 · App + design · Dependencies: E03–E04, E10**

- [ ] Summarize known setup differences, missing fields, and unconfirmed legacy values
  beside the comparison; reuse the existing detailed field table.
- Distinguish reported context, detected metadata differences, and unestablished
  geometry. Do not interpret similar notes as calibrated camera placement.
- Show availability per requested output and provide an action: inspect the affected
  frames, choose another passage, edit a reported detail, or use original replay.

**Accept when:** changed, unknown, and unconfirmed conditions remain distinct; one
supported output cannot produce a general “comparable” or “improved” verdict.

## Questions that continue across check-ins

### E15. Attach a personal question to a source moment

**P0 · App + storage · Dependencies: E03, E10, E12**

- [ ] Add optional Save a question beside the current observation controls. Capture
  editable user text, the visible source, original timestamp/range, and selected region.
- Offer neutral prompts such as What I want to revisit or What I want to ask. Do not
  turn a personal observation into an asserted change or diagnosis.
- Let a question stand without a measurable output, a paired reference, or a walk link.
  Keep the existing bookmark intact unless the person explicitly changes it.

**Accept when:** creation/edit/cancel/reload preserve exact wording and source identity;
no question is generated automatically from older notes or model output.

### E16. Resurface the right question at the next check-in

**P0 · App + design · Dependencies: E10, E15**

- [ ] Offer one relevant open question when the user explicitly returns to its reference
  or recording series. Use a documented order, such as a user-pinned question then the
  most recently updated eligible question; never silently assume a clinical priority.
- Provide Open comparison, Not today, and access to other open questions. Restore the
  saved context and let the user explicitly choose the new recording.
- Append a dated personal observation, keep the question open, or mark it finished.
  Preserve its earlier observations and permit reopening.
- Keep reminders optional and quiet; add no daily streak, forced task, or automatic
  declaration that the underlying concern has resolved.

**Accept when:** revisiting opens the intended sources and moment, dismissal does not
erase the question, and changed/missing sources have an understandable recovery path.

### E17. Protect question history and link lifecycle

**P0 · Storage + app · Dependencies: E03, E15–E16**

- [ ] Use stable question/observation IDs and revision checks. Protect unsaved drafts,
  duplicate submissions, concurrent edits, and storage failures.
- Keep user text independent of source availability. Deleting a recording leaves a
  non-sensitive unavailable-source marker unless the question is also explicitly deleted.
- Provide clear edit/delete/finish/reopen semantics. A reference replacement must not
  retarget historical questions. Recheck source availability before export.

**Accept when:** deletion and late saves cannot resurrect a source or overwrite newer
question text; exported snapshots identify unavailable sources accurately.

## Optional conversational controls

### E18. Resolve requests into supported local workflows

**P1 · App + intent integration · Dependencies: E10–E12, E15, E20**

- [ ] Implement a typed action vocabulary for opening comparisons, selecting regions,
  navigating passages, replaying saved moments, and drafting questions.
- First provide equivalent contextual buttons and typed requests. Let one compositional
  intent coordinate a bounded workflow instead of an unrestricted tool loop.
- Send only the explicit request and minimal necessary context to any external model.
  Resolve private records locally; do not automatically send entire histories or videos.
- Clarify ambiguous recordings, dates, pronouns, or anatomical sides. Validate current
  source revisions before executing and reject unsupported commands.
- Show a short result with Back/Undo where meaningful. Saving text, changing the
  reference, deleting, uploading, and sharing remain explicit user actions.

**Accept when:** exact-source selection, ambiguity, unavailable targets, canceled turns,
and navigation races pass tests. The model cannot invent findings or access unrestricted data.

### E19. Add voice where it improves a multi-step task

**P1 · Voice + app · Dependencies: E18, E20**

- [ ] Add an explicit, turn-based microphone control inside the comparison context;
  retain typed input and direct actions.
- Distinguish Listening, Working, Review draft, Done, and Could not complete. Permit
  correction of transcription, including negation, dates, and left/right wording.
- Coordinate microphone, speech, playback, camera, and app focus. Stop capture/speech
  on cancellation or navigation; never make a cloud response necessary to stop recording.
- Handle denied permission, unavailable recognition, interrupted audio, slow responses,
  and connectivity loss without losing the typed/transcribed draft.

**Accept when:** a compositional review task shows a benefit over touch in observed
tests; simpler actions remain direct; audio lifecycle checks pass on actual targets.
Do not claim voice control at a distance unless that interaction is separately verified.

### E20. Enforce evidence boundaries in every response

**P0 · App + pose + intent integration · Dependencies: E03–E04, E14**

- [ ] Render personal findings from typed, source-linked results and approved wording.
  Keep user statements visibly attributed. Give spoken output the same boundaries.
- Apply these rules to clarifications, suggested questions, summaries, and exports,
  not only to a numerical result card.
- Test false-premise requests such as Why is my knee worse? and unsupported requests
  such as determining pain or prescribing a walking limit from video.
- Show relevant withheld results as well as available ones so omitted information
  cannot turn into an unsupported “nothing changed” conclusion.

**Accept when:** no conversational path invents a gait finding, changes a preference
from an inferred health state, or conceals relevant missing evidence. Every displayed
computed observation opens its source or explains why the source is unavailable.

## Personal reference collections

### E21. Create an explicit reference collection

**P1 · App + storage · Dependencies: E03, E10**

- [ ] Let the user name a collection and deliberately add/remove recordings. Preserve
  the original benchmark and show when another reference or collection is selected.
- Display included dates, recorded context, and unknown values. Offer optional confirmed
  structured context fields where needed; do not silently extract facts from old notes.
- Version membership and preserve which collection revision a saved comparison used.

**Accept when:** membership changes do not rewrite previous comparisons, and a collection
does not automatically become a claim about the person's typical or healthy walking.

### E22. Make inclusion and exclusion inspectable

**P1 · Pose + app · Dependencies: E04, E14, E21**

- [ ] Define inclusion rules per output before inspecting the apparent result. Separate
  user selection from technical eligibility.
- Show included and excluded counts with reasons; let users open excluded originals.
  Unknown context must not count as a match.
- Do not exclude a recording merely because its movement differs from the reference,
  and do not select attempts because their computed results look favorable.

**Accept when:** changing order or encountering extreme values does not change the
declared selection policy; all sessions remain visible and exclusions are explainable.

### E23. Review personal variation through original footage

**P1 · App + design · Dependencies: E12, E21–E22; E13 for automatic alignment**

- [ ] Provide a compact filmstrip of selected recordings/passages, with accessible
  navigation and the original benchmark always identifiable.
- Preserve source labels and actual-speed access. Use corresponding gait events only
  when E13 is accepted; otherwise label manual or elapsed-time alignment accurately.
- Make it easy to inspect one recording against another without suggesting that the
  collection defines normality or that an outlying recording is harmful.

**Accept when:** users can explain which recordings they selected, which are eligible
for the chosen view, and how to return to an unaltered clip.

### E24. Validate numerical summaries before enabling them

**V · Pose + research · Dependencies: E04, E13, E22**

- [ ] Select one useful output and define the intended protocol, reference method,
  acceptable error, repeatability limits, missing-data policy, and minimum evidence
  before collecting validation results.
- Separate development clips from evaluation clips. Include repeat placement, altered
  views, relevant movement patterns, walking aids, and failure cases for the intended scope.
- Report error and coverage, not only correlation or model confidence. Determine
  whether uncertainty permits the particular comparison being presented.
- If accepted, show observed values/spread and contributing recordings. Do not label
  them a clinical normal range, beneficial change, or universal gait score.

**Accept when:** an independent measurement report supports the precise shipped output
and scope. Otherwise keep numerical summaries disabled and retain visual collections.

## Interactive review packets

### E25. Assemble a selected packet around a question

**P1 · App + design · Dependencies: E14–E17, E20**

- [ ] Extend the existing export selection to include a question, chosen observations,
  source moments, dates, relevant setup differences, and optional walk context.
- Let users preview, reorder, edit their text, and remove each item. Include a clear
  statement of the selected date range and selection from the available history.
- Distinguish original media, overlays, estimates, user text, and missing sources.
  Avoid introducing unchosen medical interpretations or invented appointment questions.

**Accept when:** the preview exactly represents the selected content and explains
which media, if any, would be included in a later export.

### E26. Make every packet observation inspectable

**P1 · App · Dependencies: E12, E25**

- [ ] Build an in-app packet reader where selecting an observation opens the correct
  source moment and returning restores the reader's position.
- Include original-speed playback, source dates, text equivalents, and accessible
  navigation. Preserve any timing-adjusted label in derived views.
- Define the packet as a versioned snapshot; revalidate sources when preparing it,
  and clearly identify later-unavailable media instead of substituting another source.

**Accept when:** another reviewer can find the evidence for each item; deleted sources,
changed segments, and edited notes cannot silently change a finalized snapshot.

### E27. Deliver a portable, explicitly selected media packet

**P1 · Export + app · Dependencies: E25–E26, E28**

- [ ] Prove a portable format on a receiving device before committing to its viewer.
  Define supported players/browsers, packaging, media types, size limits, and accessibility.
- Package only selected playable media and a source-time manifest; preserve attribution
  and timing semantics when creating excerpts. Do not export broken device-local URLs.
- Show preparation progress, cancel/retry, available space, and a text-only alternative.
  Escape user-authored text in any HTML-based format.
- Open the platform share/save interface only after explicit selection. Explain that
  exported files are independent copies; deleting the original cannot recall them.

**Accept when:** the packet opens on a supported receiving device without the sender's
local storage or account, its links/timestamps work, and actual shared content matches
the preview. Text export alone does not pass the interactive-media acceptance criterion.

### E28. Preserve explicit local, backup, and sharing boundaries

**P1 · Storage + app · Dependencies: E03, E25**

- [ ] Keep existing Supabase backup limited to its advertised selected walk-note metadata.
  Questions, collections, analysis, packets, photos, and videos remain local unless a
  separate sync feature is deliberately designed and verified.
- Label that boundary in restore/export flows. Do not imply that a restored note can
  recover a local clip or that sign-in uploads new object types automatically.
- If cloud media is later selected as a delivery mechanism, specify private storage,
  ownership, consent, upload resume, deletion, retention, link expiry/revocation, and
  two-account access tests before enabling it. It is not required for a local packet.

**Accept when:** payload inspection confirms the declared boundaries, and people can
distinguish an on-device record, an acknowledged backup, and an exported copy.

## Polish, robustness, and evidence

### E29. Audit visual hierarchy and accessibility throughout the journey

**P0 · Design + QA · Dependencies: each changed screen**

- [ ] Preserve moss/parchment, readable existing typography, and restrained glass on
  controls. Keep practical text legible and video unobstructed.
- Keep one primary action per state. Put secondary detail in contextual sheets with
  reachable Close and correct focus return; preserve drafts when leaving them.
- Support larger text, reduced motion, keyboard use, VoiceOver, and TalkBack. Provide
  buttons alongside dragging, captions alongside speech, and text beside color states.
- Test the main journey and failures at small phone widths and larger layouts. Do not
  require a skeleton, waveform, color distinction, or sound alone to complete a task.

**Accept when:** recorded device/screen-reader checks cover capture, comparison,
question retrieval, and packet review; relevant feedback leads to a documented fix.

### E30. Run an adversarial behavior review

**P0 · QA + engineering · Dependencies: each implemented item**

- [ ] Reproduce source deletion during analysis/export; canceled requests completing
  late; reference changes during commands; and duplicate saves after delayed responses.
- Exercise mirrored footage, variable timestamps, multiple people, limb swaps, poor
  framing, lost tracking, unequal video lengths, and unsupported alignment.
- Exercise microphone/camera denial, backgrounding, storage exhaustion, service outage,
  account switching, stale restores, and unavailable linked records.
- Test misleading user premises, malicious/untrusted text in imported notes, unsupported
  commands, and attempts to trigger sharing/deletion without explicit user action.

**Accept when:** every material issue has a regression check or recorded device repro
and fix. Preserve originals, newer edits, and source ownership in every tested failure.

### E31. Verify responsiveness and actual platform behavior

**P0 · QA + app · Dependencies: E02, E05 and implemented features**

- [ ] Record startup/model-load time, analysis latency by clip duration, peak memory,
  playback responsiveness, and cancellation behavior on representative target devices.
- Separate cold asset loading from warm analysis; test slow networks, model failure,
  large files, and repeated sessions. Set product targets before claiming a speed benefit.
- Run TypeScript, relevant automated tests, all-platform exports, Expo web, actual
  Android/iOS clients, and installed builds appropriate to the claimed capabilities.
- Test physical capture and receiving-device exports, not only emulated imports.
  Document the fresh-start limitation if offline web launch/assets are not supported.

**Accept when:** a platform evidence matrix lists exact build/device, operation, result,
and limitation. A capability fails its release gate if it blocks the usable fallback.

### E32. Observe whether the extensions improve real tasks

**P0 · Research + design · Dependencies: usable feature slices**

- [ ] Extend the existing research protocol with equivalent phone-gallery versus
  Benchmark tasks; vary order and record assistance explicitly.
- Observe solo setup effort, useful-footage retrieval, correct source selection,
  interpretation of alignment/uncertainty, and packet comprehension.
- Compare direct controls with typed/voice commands for both simple and compositional
  tasks. Keep voice only where it produces a demonstrated benefit for the intended users.
- Follow up on self-authored questions at a later check-in. Separate an unprompted
  return from a study-required visit; assess collection value only with real history.
- Define success criteria before sessions, record contradictory findings, and revise
  the most consequential failures before retesting affected tasks.

**Accept when:** anonymized observations support a continue/revise/stop decision for
each tested extension. Synthetic demos, teammate dogfooding, and small formative samples
are labeled accurately; they do not establish clinical validity or general demand.

### E33. Close outstanding live-service and course requirements

**P0 release gate · Backend + team · Dependencies: existing implementation; parallel with new work**

- [ ] Recheck the configured Supabase hostname and confirm deployment of the supplied
  migration. Verify live sign-in, create/read/edit, retry, conflict handling, restore,
  deletion, and ownership with consenting test accounts.
- Demonstrate a real required external API response updating the app. Keep route-service
  coverage and unavailable-data states accurate; video/journal tasks stay independent.
- Verify standalone iOS/Android installation, identity/icon/splash, configuration
  instructions, and teammate contribution evidence against the course requirements.
- Preserve the difference between isolated SQL tests, mocked UI behavior, deployed
  service tests, exported bundles, and installed runtime checks.

**Accept when:** the course evidence checklist links to actual results and identifies
any remaining blocker. Bonus features do not substitute for required live operations.

### E34. Prepare a demonstration of usefulness and recovery

**P0 · Team · Dependencies: accepted feature slices, E29–E33**

- [ ] Use consented demo footage or clearly labeled fixtures. Establish the person's
  reason for recording before showing interface mechanics.
- Demonstrate repeat setup, passage retrieval, joint inspection, a saved question,
  and its later retrieval. Show voice only if it completes a useful multi-step task.
- Show one difficult failure handled well: an obscured passage, missing reference,
  canceled analysis, or interrupted backup. Show the preserved source and recovery.
- Show a specific observed usability problem, the resulting revision, and a retest.
  Label internal testing honestly when participant evidence is not available.
- Include required backend/API/install evidence; fit the actual course video limit.
  Rehearse with the same build and data, then inspect the exported video.

**Accept when:** the viewer can identify the user benefit, one substantial technical
achievement, and one evidence-based UX improvement. No scripted result is represented
as live analysis or an unimplemented feature as shipped.

### E35. Publish an accurate completion record

**P0 · Engineering + documentation · Dependencies: every completed item**

- [ ] Update this tracker with owners, dates, source changes, tests, screenshots,
  participant evidence where applicable, and remaining limitations.
- Update the current proposal, implementation guide, app README, capability matrix,
  and relevant setup instructions when behavior actually ships.
- Keep historical reviews intact. Add a new implementation review for these extensions
  rather than rewriting the December 6 baseline's tests as evidence for later changes.
- Check local documentation links and keep illustrative mockups separate from screenshots
  of running functionality. Record benchmark/model/config versions for analysis evidence.

**Accept when:** someone can distinguish proposed, implemented, verified, and validated
capabilities and reproduce the documented setup without relying on this conversation.

## Review constraints applied to this backlog

These address concrete failure modes from the earlier [adversarial review](benchmark-voice-agent-review.md):

| Failure mode | Tasks that must prevent it |
|---|---|
| A model hides a medical claim inside a question or spoken summary | E18–E20, E25 |
| A voice tool uploads the entire private history | E18–E19, E28 |
| Similar backgrounds imply equivalent geometry | E06–E07, E14, E24 |
| A person cannot stop/control capture as promised | E08, E19, E31 |
| Selecting only favorable attempts distorts the history | E09, E22–E24 |
| Mirroring or a leg swap produces a convincing false alignment | E04, E11–E13 |
| A removed source returns through a late analysis/save/restore | E05, E17, E26, E30 |
| More controls recreate the earlier information overload | E01, E10, E29, E32 |

## Completion record template

```text
Item ID and owner:
Implementation status: not started / in progress / implemented / verified / accepted
Date and build/commit identifier:
Implementation links:
Automated checks and result:
Actual device/browser checks and result:
Human or independent measurement evidence, if required:
Failure cases exercised:
Known limitations and disabled capabilities:
Acceptance decision and reason:
```

## Sources and related guidance

- [Integrated experience rationale](benchmark-integrated-experience-proposal.md): reuse
  existing screens, source-owned observations, and contextual assistance.
- [Voice-agent design](benchmark-voice-agent-design.md): bounded actions, quiet capture,
  evidence limits, and ownership/lifecycle concerns.
- [Implementation guidelines](benchmark-implementation-guide.md): framework selection
  and independent measurement requirements.
- [Research protocol](benchmark-feedback-research-protocol.md): consent, equivalent
  tasks, repeat use, and separation of observation from interpretation.
- [Course requirements](../reference/build-guide.md#course-requirements): core obligations
  alongside the check-plus experience and robustness work.
- [Google Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker):
  image/video landmark capabilities; not validation of Benchmark's derived outputs.
- [Expo custom native code](https://docs.expo.dev/workflow/customizing/): native-module
  availability and development-build requirements.
- [Nielsen's usability heuristics](https://www.nngroup.com/articles/ten-usability-heuristics/):
  visible state, user control, recognition, error recovery, and restrained presentation.

This document is an action plan, not authorization to contact participants, publish
media, send a packet to someone, or deploy changes to a live service.
