# Benchmark: connect walks, recordings, and useful assistance

[Notes home](../README.md) · [Current product proposal](benchmark-proposal.md) · [Voice architecture](benchmark-voice-agent-design.md) · [Implemented experience](benchmark-implementation-review.md)

**December 6, 2026 · Design rationale with a subsequent implementation.**
This exploration adapted the voice/gait extension to the app delivered on December 5.
The user subsequently requested implementation. The [integrated implementation review](benchmark-integrated-implementation-review.md)
records what was delivered and tested; the future framing and conversational-intent gates
below remain open. This document preserves the original proposal and illustrative sketches,
and does not replace measurement-validation requirements.

## Recommendation

Make Benchmark better at **remembering a person's walking experience and helping them return to the right plan or recording**. Keep the existing Plan, Check-ins, and My walks destinations. Give each a clearer recurring job, and connect them through optional, explicitly linked personal observations.

The proposed promise is: **Plan a walk. Keep what you noticed. Return to your reference.**

Voice should operate the task already on screen. Pose estimation should help someone obtain and inspect useful footage. Neither should decide how far the person can walk. The useful connection between a route and a check-in is the person's chosen context, not a biomechanical prediction.

Start with people who already repeat familiar walks and have a reason to review their movement. Their shared need is a hypothesis to test: some route-planner users may never want video, and some video users may never need campus routing. Each workflow must remain useful independently.

## What the current implementation reveals

| Existing behavior | Opportunity | Important limit |
|---|---|---|
| Plan has three clear fields, an explained route recommendation, alternatives, and a recent saved plan | Help users understand or revise the current choice without restoring the old crowded home page | Campus coverage remains visible; a preference is not measured ability |
| The guide has manual Next/Previous, speech, and map access | Retain these direct controls; offer an optional observation after the user returns | Finishing the guide proves neither that a walk happened nor where the person is |
| My walks stores named route snapshots and a note | Keep reusable plans separate from dated accounts of actual walks | `savedAt` is a save date, not a walk date; refreshing a route does not verify a seat |
| Check-ins saves setup photos/notes, source clips, selected segments, a reference ID, one note, and one bookmark | Make repeat setup faster and existing bookmarks easier to understand and retrieve | Current condition matching compares recorded text/choices; it does not establish equivalent camera geometry |
| Web can estimate joints on one paused frame | Turn overlays into optional inspection tools; investigate framing checks next | Native has no pose inference; a paused frame cannot establish cadence, full-clip quality, or stride correspondence |
| Notes export is already previewable | Offer a small, user-selected review packet once linked records exist | Current export is text, without clips; a new media export is separate work |

Evidence: [planner home](../../mobile-app/src/app/\(tabs\)/plan/index.tsx), [guide](../../mobile-app/src/app/\(tabs\)/plan/steps.tsx), [saved plans](../../mobile-app/src/services/localStore.ts), [check-in records](../../mobile-app/src/services/checkins/types.ts), and [overlay implementation limits](../../mobile-app/public/models/README.md). Existing screenshots were inspected for this exploration; no new live-app usability result is claimed.

## Alternatives considered

| Approach | What it adds | Reuse / effort | Benefit | Main drawback |
|---|---|---|---|---|
| A. Improve each current screen | Short route explanations, compact repeat setup, clearer bookmark actions, optional read-aloud | Existing views and stores; S–M | Smallest change; immediate clarity without new account or history structure | Plan and Check-ins remain largely separate |
| B. Connect personal observations — recommended direction | A dated walk entry, optional link to a recording, a prior observation beside a repeated plan, contextual assistance | Existing screens plus a local journal repository and link lifecycle; M–L | Gives the app a useful memory across recurring tasks | Requires testing whether the same people want both workflows |
| C. Make a conversational coach the main screen | Chat-first planning, recording, coaching, and longitudinal interpretation | New primary navigation, transport, audio lifecycle, analysis pipeline; XL | Could eventually coordinate complex requests | Replaces clear direct actions, overstates current analysis, and creates network/device dependencies |

Deliver A first; adopt B only if the optional connection demonstrates value. A remains worthwhile if the two audiences do not overlap. C is not recommended for this revision. Effort describes relative engineering scope, not a delivery estimate.

## 1. Help with the route already on screen

On the comparison screen, add one quiet **About this route** entry beside the existing recommendation explanation. Open a sheet that retains the route name and offers three useful actions: **Explain the choice**, **Review rest preferences**, and **Compare alternatives**. The existing primary action to open the walking guide stays dominant.

The explanation is assembled from the actual evaluated candidate: its longest mapped stretch, the selected preference, the alternative tradeoff, and incomplete/unconfirmed information. It can be read aloud using the same speech service as the guide. This first version does not need an LLM. If the existing explanation already answers the question, improve its wording instead of duplicating it in a new sheet.

Later, an optional text/voice field can resolve requests such as “Show the shorter route” or “Help me change the distance between rests.” The model selects a permitted action; the app resolves the candidate and renders the result. A shorter candidate that exceeds the preference keeps that warning. There is no silent selection or recommendation reversal.

For “I'd like shorter stretches today,” open the existing preference editor with the current value and a clear prompt to choose a new value. Do not invent a distance from fatigue wording. An explicitly spoken numeric value becomes a visible draft with units and Apply/Cancel, followed by route re-evaluation. Ambiguous places, units, and pronouns receive a short clarification. Unsupported requests such as step-free access must say that the necessary information is unavailable, not turn into a made-up route guarantee.

**Why this fits:** it extends the current recommendation, preferences, and alternatives instead of adding a separate assistant destination. Keep direct Next, Previous, and Read this step controls in the guide; speech recognition adds little to those already simple actions in the first release.

## 2. Make repeating a recording feel like returning to a familiar setup

The current record screen asks for placement, direction, orientation, context, media, and notes in a long sequence. Replace the repeat path with three short states:

1. **Your saved setup:** show the reference photo, placement note, direction, and date. Offer **Use these setup notes** and **Edit setup**. Say that the arrangement has not been verified; copying notes is not confirmation that the physical setup matches.
2. **Record or import:** give the preview most of the space, one framing instruction, a visible start/countdown state where supported, and an accessible stop control. Keep import available.
3. **Keep this recording:** show playback first, an optional observation, and Save. Defer naming and detailed metadata when a sensible editable default suffices.

For a first recording, gather the minimum setup information needed to repeat it and provide a photo/placement reminder at the appropriate step. Do not silently infer absent setup facts from defaults. Add a brief **Read setup instructions** action; it should not ask for a microphone.

Prototype framing checks on the **web first**, using a short saved setup clip, then tell the person one specific observation: “Feet were not detected in these frames” rather than “Move back” stated as a certainty. Native/Expo Go retain manual framing and original replay until a separate integration is proven. Offer **Review the view**, **Keep the clip**, and one optional retry. Preview inference and a faded background-reference overlay are later conveniences, especially on native, where new camera/pose integration would be required.

Use neutral states: **Not checked**, **Review framing**, **Checked frames show the body**. Avoid a green “Ready” badge that implies physical safety or measurement validity. Do not reject unusual gait or walking aids because they differ from model expectations. Quiet capture, normal walking aids, and the ability to finish without retaking remain part of the design.

**Why this fits:** saved setup references and repeat recording already exist. The improvement is a shorter, more intelligible path to an inspectable clip; pose assists that task before any numerical gait dashboard is considered.

## 3. Turn the existing bookmark into a moment worth returning to

Keep paired actual-speed video as the central comparison. Put a compact **Remember this moment** action beside the shared scrubber. It opens the existing observation editor with the selected source time visible. Suggested prompts can be **What I noticed** and **What I want to ask**, without implying that a change has occurred.

The new value is retrieval: show the observation and a **Replay moment** action on the recording's history card. Start with the existing single bookmark, improving its label and placement. Multiple named bookmarks can wait until people demonstrably need them.

Replace the generic conditions-differ paragraph with a concise **Recorded setup differences** row. Expand it into specific field comparisons, such as direction or orientation, keeping **Not recorded** distinct from a match. Compare free-text notes literally; do not claim to have detected a new lens or shoes from those strings. A local, inspectable difference table answers “What changed in my setup?” more clearly than a long AI explanation. Matching reported fields still does not establish equal camera geometry.

On phones, provide **This check-in / Reference** switching at the same relative playback position and retain the existing stacked comparison as an option; on wide screens retain side-by-side clips. A/B switching needs a visible date label and must not masquerade as a calibrated spatial overlay. Default to 1× playback; ordinary segment-start synchronization does not become stride alignment.

Here, relative position means elapsed seconds from each selected segment's start, bounded by the shorter segment—not a corresponding gait phase. **Remember this moment** belongs to the visible source clip: the draft shows its identity and source-video timestamp, and saving updates that clip's single note/bookmark, with confirmation before replacing an existing bookmark. Replaying a bookmark outside a subsequently edited segment opens the original clip at that timestamp, explicitly labeled as original playback; it never silently clamps or shifts the bookmark. A missing source gets an unavailable state. The first increment can improve bookmark retrieval without introducing A/B switching until these behaviors are tested.

The later voice request “Open my reference and replay the moment I saved” should perform this exact workflow. “Show the knee” can invoke the existing estimated-joint view only where available. Native should offer original replay with a clear explanation rather than promise a missing overlay. Uncertain anatomical side identity must remain unlabeled.

**Why this fits:** note, bookmark, replay, and joint selection already exist. Their integration gives the feature a memorable purpose and a useful return path.

## 4. Add a small observation after a real walk, then offer it next time

Introduce an optional dated **Walk entry**, created explicitly by the user, distinct from saving a route plan. Entry points are **Add a walk note** on a saved plan and a secondary action at the guide's end. First confirm **I took this walk**, **I changed the route**, or **I didn't take it**. The last choice returns to the plan without creating a completed-walk entry.

Also provide a secondary **Add a walk entry** action in My walks, including its empty state. This standalone path asks for a title and user-confirmed date and requires no saved plan or route response, so it works outside campus coverage. A draft cannot become an entry until the person confirms that it describes a walk they took.

For a taken walk, ask one skippable question: **How did this walk feel?** Choices: **Comfortable**, **More effort than I wanted**, **Mixed**, **Prefer not to say**. An optional note follows. These are self-reports, with no automatic capacity score, measured pace, or route-quality rating. A changed-route entry carries that label and cannot claim the saved geometry was traversed.

When the person explicitly repeats that plan, show one small reminder, for example:

> **Your note from December 4:** “I wanted a shorter stretch near the end.”
> **Keep my preferences** · **Review rest preferences**

Use the person's exact selected observation with its date. Do not turn it into “This route is too hard for you” or silently lower a limit. Show the reminder only on that plan's repeat/detail flow, where it is useful, rather than adding another large card to the initial home form. Permit dismissing it; recurring reminders are not required.

**Why this fits:** the current product remembers planned choices but little about actual experience. This creates a reason to return without requiring a video, tracking location, or gathering community data.

## 5. Connect a walk entry and a recording only when the user chooses

Within a walk entry, offer **Link a recording** as a secondary action. Show existing check-ins and an optional **Record later** path. Make the relationship visible: **Recording linked by you**, with separate recording and walk dates. Never associate records automatically because their dates or locations happen to match.

Correct timestamp meaning before relying on these dates: current `CheckIn.createdAt` is the save/import timestamp, not a known capture time for imported footage. Display it as **Added on**. A separate optional **Recorded on** date is user-confirmed and can remain **Unknown**; do not backfill it from the import date. Apply this distinction to history, comparisons, link selectors, and exports. Sketch dates labeled as recorded are illustrative user-confirmed values.

In Check-ins, show a linked walk as a small context row. It does not change analysis eligibility or establish that the route caused a visible difference. Do not ask people to film themselves during a trip, demand a check-in before every walk, or routinely encourage a fatigued user to record immediately afterward.

Keep **My walks** focused on saved plans and walk entries, with clear **Plans / Walk entries** filters once entries exist. Check-ins owns video history and recording actions. Links take people to the authoritative source; avoid two competing copies of every note and clip. Independent video use remains available outside the route service's campus coverage.

Later, extend the existing export preview to select walk observations and recording notes in one text summary. Preserve source dates, user attribution, and unavailable/deleted-source states. Shipping an actual clip package, clinical portal, or cloud backup is separate work.

## 6. Make assistance a shared interaction, not another product

Use one reusable task sheet with a context-specific title: **About this route**, **Help with this setup**, or **Review this comparison**. Show two or three suggested actions before a text field or optional speech turn. Keep it closed by default, with no persistent chat orb, animated assistant character, fourth tab, or dashboard full of prompts.

The visual response should be the completed task: the right comparison opens, a selected field becomes a draft, a bookmarked moment is replayed. Retain at most a short confirmation and Undo where meaningful. A long transcript should not displace the map or video.

Build in three layers:

1. Deterministic buttons and short explanations, available with the existing interface.
2. Optional read-aloud using approved on-screen text; visible captions and Stop remain available.
3. Optional typed/voice intent selection for tasks that testing shows are awkward through touch. One request selects one bounded workflow; no multi-agent clinical personas.

UI states must distinguish **Listening**, **Working**, **Review this draft**, **Done**, and **Could not complete**. Close the microphone after the explicit turn; stop pending speech on navigation or recording. No conversation during measured walking passes. Keep local record/stop/save controls independent of cloud latency. When speech is unavailable, preserve the text draft and action buttons.

The model receives only the explicit utterance, minimal screen context, and allowed intent vocabulary. Resolve stored notes, routes, and videos locally; they are not automatically model context. The app validates every result against current selection and record revision. Sharing, deletion, reference replacement, and committing a preference/note remain explicit user actions.

## UI hierarchy and visual continuity

Preserve moss green, parchment, Lora headings, Source Sans 3 body copy, and subtle glass navigation. Use opaque reading surfaces for facts, notes, and errors. A restrained accent can identify the reference recording, with text labels so meaning does not depend on color.

| Screen | Primary task | Enhancement location | Avoid |
|---|---|---|---|
| Plan | Choose places and preferences; Find a route | Current three-field form; prior note only after explicitly choosing a saved plan | Video tasks and assistant introduction on the landing page |
| Route choice | Choose a candidate and open its guide | Brief explanation plus optional task sheet | Conversational text above the route decision |
| Walk guide | Read/advance the current instruction | Existing large controls; optional reflection after returning | Unrequested speech, live-position implications, or automatic completion |
| Check-ins home | Record/repeat a reference | Saved setup preview and one obvious primary action | Repeated introductory/privacy paragraphs above returning users' action |
| Record | Setup → capture → review/save | Progressive disclosure and preserved back navigation | Showing every metadata field before preview |
| Comparison | Inspect the original clips | Compact moment action and context details below playback | Full skeleton/metrics controls crowding the video |
| My walks | Reopen plans or dated walk entries | Clearly labeled filters and optional links | Treating plans as completed activities |

Use at least the existing 48-point targets, scalable text, clear focus return from sheets, and scrollable layouts. Test the shared scrubber, keyboard, screen-reader announcements, reduced transparency, and large text. On narrow screens a task sheet may become a full-height page; it must not cover the active input or hide confirmation.

See the [three-state layout sketch](assets/integrated-experience/flow-sketch.html), [wide rendering](assets/integrated-experience/flow-sketch-wide.jpg), and [narrow rendering](assets/integrated-experience/flow-sketch-narrow.jpg). It is a static grayscale design artifact with illustrative content, not a working app or new app-test evidence. It deliberately focuses on repeat planning, repeat setup, and recalling an observation instead of rendering a new dashboard. The sketch was rendered at 1280px and 390px; this verifies the artifact's layout, not usability of an implemented feature.

## A coherent example

This is an illustrative journey, not evidence of actual usage:

1. Someone opens a familiar campus plan. Their earlier note says they preferred shorter stretches. They choose to edit their preference; the app recomputes the route choice.
2. **About this route** explains the returned candidate and its unconfirmed seating. They open the manual guide.
3. Later they explicitly add a walk entry: “Comfortable; different shoes.” No location tracking is implied.
4. On a different day, they repeat their home video setup. The saved photo and compact repeat flow reduce setup work.
5. They save a question at a selected video moment and optionally link that recording to the earlier walk entry. The two dates remain visible.
6. On return, **Replay moment** brings them directly to the observation. A text export gathers the items they select.

The useful memory is personal and inspectable. It is not a claim that different shoes or a particular route changed their gait.

## Reliability, scope, and API choices

Keep the existing route service for supported campus planning; do not claim worldwide seat coverage. A route-service outage must not block local notes or an available recording. Outside supported routing coverage, the standalone video journal and unlinked manual walk entries can still be useful.

Reuse the current web MediaPipe installation rather than adding a second pose model without a measured reason. Single-frame detection can support frame-level inspection, while temporal analysis requires decoded timestamps, a separate pipeline, and validation. Google's documented web image/video calls are synchronous; a future clip-analysis loop needs a worker/performance investigation and cancellation so replay stays responsive. [Google Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker?tab=Web)

`expo-speech` is included in Expo Go and already serves the walking guide. It supplies output, not speech recognition, and physical iOS silent mode can suppress it. Reuse it for optional explanations with visible equivalents; do not make recording success depend on hearing a cue. [Expo Speech](https://docs.expo.dev/versions/latest/sdk/speech/)

Browser speech recognition has limited availability and can use remote recognition by default. It must be a capability-checked enhancement with explicit data handling, never the only input. New native modules require a development build; preserve the Expo Go-compatible core and the `npx expo start` browser path. Validate any conversational transport on actual targets before choosing it. The earlier voice proposal's named model is a candidate, not a prerequisite for this design. [MDN SpeechRecognition](https://developer.mozilla.org/en-US/docs/Web/API/SpeechRecognition) · [Expo custom native code](https://docs.expo.dev/workflow/customizing/)

Local storage does not promise a fresh offline web launch: the app and model assets must already be available. Keep source media and notes usable when optional inference/network services fail. Optional Supabase backup is a later, separate user choice. If course requirements need an early cloud demonstration, scope it to explicit note synchronization with tested ownership; do not make accounts mandatory for the local workflow.

## Minimal data changes if this direction is selected

Keep `SavedOutingRow` as a reusable saved plan. Add a separate versioned local `WalkEntry` containing its own ID, user-confirmed walk date, optional saved-plan ID and captured plan revision, reported route adherence, optional feeling/note, and explicit check-in links. Unlinked entries use a user-provided title and require no map. An old saved plan must never be migrated into a completed walk.

Keep `CheckIn` as the source of video/setup/observation data. Preserve `createdAt` as added time and add a nullable user-confirmed recording date with its provenance if dates are needed for linkage. Existing records migrate with unknown capture dates. Links resolve to current records rather than copying media. A user's confirmation of copied setup notes is separate from sensor checks. Future structured footwear/aid fields should allow **Not recorded**; do not parse existing free text into assumed facts without review.

If a referenced plan or clip is deleted, remove its link or retain a non-sensitive **Source removed** marker; preserve the remaining entry unless the user deletes it. Never silently select a new video reference. Edits, cancellation, duplicate submits, storage failure, and export selection need tests across SQLite and browser storage before any sync layer is added.

## Priority and decision gates

| Order | Build/test slice | Continue when | Stop or revise when |
|---|---|---|---|
| 1 | Compact repeat setup, clearer bookmark retrieval, concise route explanations | People can repeat a setup and retrieve their observation more readily than with the current interface | Extra steps or explanations slow the task or obscure the originals |
| 2 | Optional walk entry and exact prior-note reminder | In formative tasks, at least 4 of 5 intended users distinguish plan vs walk entry and retrieve the prior note unaided | Users mistake a plan for recorded activity or cannot explain the dates |
| 3 | Optional link between a walk entry and recording | People with an existing reason to keep both find the link useful in a later session; comparison with separate histories shows a benefit | Most links are arbitrary, prompted, or interpreted as causal evidence; keep histories separate |
| 4 | Sampled framing checks and optional fixed speech cues | Repeat-session tests show less setup effort; missed/false checks and walking-aid cases are understood | Checks encourage repeated effort or label usable footage invalid; retain manual review |
| 5 | Contextual typed/voice intents | The earlier proposal's touch-versus-voice test shows a task benefit without more misunderstanding | Voice duplicates one-tap controls, adds latency, or cannot meet platform/lifecycle requirements |

These are provisional formative criteria, not clinical or market validation. Keep the earlier independent measurement gates for cadence, angles, side identity, and stride alignment. Explicitly defer automatic route limits from gait, diagnostic chat, continuous coaching during capture, route-risk scores, full worldwide mapping, social feeds, and a fourth assistant tab.

## Novelty and open questions

Skeleton tracking and paired video already exist in products such as Onform. The differentiating hypothesis is **a simple personal record that connects an intentional walk, a remembered experience, and an inspectable reference without turning them into unsupported scores**. It must beat separate saved routes, phone videos, and notes on a real repeat-use task. [Onform analysis tools](https://support.onform.com/article/116-analysis-tools)

The biggest open question is audience overlap. The current product's two useful parts may serve different people. Do not force the connection merely to make the feature list seem coherent. The next question is whether voice helps people manipulate comparisons or simply adds another way to tap a button. The hardest technical question remains repeatable capture; adding a fluent assistant does not solve it.

**Concrete next exercise:** walk through the same three tasks with the current screens and a rough sketch of this proposal: repeat a saved plan with a prior note, recreate a recording setup, and retrieve one bookmarked observation. Then ask intended users which task they have actually needed recently. Use the failures to choose the first slice; avoid recruiting solely to evaluate whether an animated skeleton is engaging.

## Review record

An independent reviewer identified three material issues: import timestamps presented as recording dates, a missing standalone walk-entry creation path, and ambiguous bookmark ownership after A/B switching. Revisions above address all three. Two further refinements make framing checks explicitly web-first and keep the journal connection conditional on evidence. A second review confirmed all three issues resolved and found no remaining material issues for a brainstorm draft (reviewer score 9/10, a subjective review judgment rather than validation). Audience overlap, voice utility, and repeat-capture usability remain open research questions. The original exploration was a recommendation for discussion. Subsequent user authorization and implemented scope are recorded in the linked implementation review; this design review is not human usability or measurement validation.
