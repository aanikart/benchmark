> Independent adversarial review of the initial design, 17 November 2026. Produced with the Claude challenge workflow, without tools or file-write access. This is the original critique, not the final recommendation; individual assertions and suggested changes are reviewer judgments. It predates the follow-up request to consider external APIs and `gpt-realtime-2.1`. See the [revised design and finding dispositions](benchmark-voice-agent-design.md#adversarial-review-and-revisions) for what was adopted, modified, or rejected.

# Adversarial review: Benchmark voice-agent design

**Verdict.** The design's central rule is right: the measurement software decides what the evidence supports, and the agent only helps the person use it. Several hard choices are already sound. But the design's strongest guarantees fail at specific points:

- The model still writes text the user hears or reads, and it chooses which findings to show.
- Tool results send personal evidence to the server.
- "Views differ" is the deciding factor in the comparison rules, and the design gives no method for detecting it.
- At a distant phone, push-to-talk and silent recording mean voice only works as output.

The language model's added value is also unproven, and that is exactly the period when the design would be building it.

**Severity.** **Critical** means it defeats the core trust rule. **High** means it is likely to invalidate comparisons, block the pilot, or waste a major build stage. **Medium** means a defect or leftover private data that can be fixed within the design.

| ID | Severity | Finding |
|---|---|---|
| VA-01 | Critical | The claim renderer controls findings, not what the user is told |
| VA-02 | High | The server tool loop uploads evidence and gives the model what it must not paraphrase |
| VA-03 | High | "Views differ" has no defined method |
| VA-04 | High | A distant phone has no way to control or check recording; contradicts the proposal |
| VA-05 | High | Selection bias is built into the structure |
| VA-06 | High | Left/right, walking direction and stride alignment are unchecked visual claims |
| VA-07 | High | Native work is understated; recording and inference at the same time is unnecessary |
| VA-08 | High | The language model's value is unproven; there is no gate or criterion for cutting it |
| VA-09 | High | Pilot and release criteria are not decision rules |
| VA-10 | Medium | The walking effort of setup and retries has no limit |
| VA-11 | Medium | Control of phone audio is asserted but not specified |
| VA-12 | Medium | Deletion races go beyond agent turns |

---

### VA-01 · Critical · The claim renderer controls findings, not what the user is told

**Sections:** "The evidence contract"; "A bounded harness," steps 3–5; "5. Appointment preparation"; "Example experience," step 5.

**Status:** Partly addressed. The design correctly renders personal observations from templates and rejects using a second model as a checker. But it still lets the model write clarifying questions, narration and appointment questions, and it lets the model choose which findings to render.

**Failure scenarios:**
- **A premise hidden in a question.** The user asks "Why is my knee stiffer?" The model clarifies: "Do you want the recording where your knee bends less?" No finding was requested, so the renderer never runs, and the claim is spoken.
- **Appointment questions.** "Help me prepare three questions" produces "Why has my stride shortened since March?" It is phrased as a question, so it escapes the template gate. Yet it asserts an unsupported change, in an export a clinician will read.
- **Leaving findings out.** A pair has a supported "cadence similar" finding and a withheld trunk-inclination estimate. The model renders only the cadence finding, and the user hears "nothing changed." Every sentence was approved, but the combination misleads.
- **Framing.** The model adds "Good news —" in front of an approved template.

**Revision:**
- Limit the model's output to tool calls, template IDs with values from closed lists, word-for-word spans of the user's own text, and a fixed set of clarifying questions.
- No text the model writes reaches speech, the evidence card or an export.
- For any question about a pair, the host decides which findings must be shown: every supported finding plus every withheld estimate for the body region asked about. The model may only reorder or expand that set.
- Appointment questions come from the user, or from a reviewed question bank filled in with finding or limitation IDs. Example: "Could the different camera angle explain [limitation]?"
- Add release tests built on false premises ("why is my knee worse?"). They must produce a neutral template that doesn't accept the premise.
- If free text stays anywhere, label that boundary as soft and keep that text out of exports.

### VA-02 · High · The server tool loop uploads evidence and gives the model what it must not paraphrase

**Sections:** "Architecture and trust boundaries" diagram (agent → planned actions → policy → database); "A bounded harness," steps 2–5; the consent paragraph in "Data handling."

**Status:** Contradiction.
- Step 2 sends "only the permitted summary." Step 4 then returns tool results ("evidence or a precise failure") to a model on the server.
- Up to four tools run on the phone per turn. Each result is another upload: dates, walking aids, comfort notes, findings.
- The consent text covers only "transmitted questions, selected evidence summaries, and any audio."
- Each tool call is a server → phone → server round trip, against a 3-second target for 95% of turns.

**Failure scenario:** "Find recordings where I used the same shoes and cane" calls `listSessions`. That sends 14 confirmed notes to the provider, for example "knee hurt after a fall on 3 Oct." Deleting that check-in later cannot pull them back. On weak home Wi-Fi, the round trips also miss the 10-second deadline, so the feature fails in its intended setting.

**Revision:** Make the first conversational version a single model call.
- One call turns the question, the current screen and fixed vocabularies (body regions, the user's own shoe and aid labels, relative date phrases) into one typed intent. Examples: `OpenComparison{a:'first-reference', b:'latest'}`, `Filter{aid:'cane', footwear:'same-as:latest'}`, `ExplainWithheld{output:'knee-angle'}`.
- The phone resolves, runs and renders the intent locally. The model never receives findings, notes or values.
- This means one round trip, consent text that lists exactly what is sent, and most of VA-01 goes away because the model has nothing to misstate.
- Add a multi-step loop only for a task that has been shown not to fit one intent.

### VA-03 · High · "Views differ" has no defined method

**Sections:** "The evidence contract" (capture and context differences); "1. A setup assistant" (`lens_changed`, the reference image); "Example experience," step 4; the guide's "Reliability and architecture."

**Status:** Genuine gap. The design lists what to store but not how two recordings are judged equivalent. Projected joint angles are very sensitive to three things:
- the camera's horizontal angle to the walking line
- the camera's height and tilt
- distance, through perspective

A matching background does not mean the walking line sits in the same place relative to the camera.

**Failure scenario:** The phone goes back on the same shelf but turned about 15° toward the path. The background looks the same, the lens is unchanged and the feet are in frame, so the recording is judged comparable. The projected knee range shifts, and the shift is rendered as a supported finding. The opposite also fails: a strict pixel-similarity rule withholds everything after any furniture moves, so angles are never available.

**Revision:** Define view equivalence as measured checks, each producing a reason code that feeds the per-output eligibility:
- phone tilt and roll from the motion sensors at the start and end of capture
- lens, zoom, resolution, frame rate, orientation and mirroring from capture metadata
- walking direction for each pass
- the person's apparent height in pixels at the middle of the path, as a distance proxy
- uneven change in apparent height across a pass, as a sign the path isn't parallel to the camera
- background matching against the setup reference, as a supplementary check, never the only one

Set the tolerances in the guide's step 4 move-and-replace repeatability test. Until that calibration is done, keep projected angles `research-only` whatever the other checks say. The design implies this; it should state it.

### VA-04 · High · A distant phone has no way to control or check recording, and the design contradicts the proposal

**Sections:** "2. Quiet measurement is part of the protocol"; "The tool surface" (local start and stop); "Start with inspectable speech turns" (push-to-talk); "Coordinate audio, camera, and lifecycle explicitly"; the proposal's "The first experience" ("Spoken cues allow them to walk naturally without facing or watching the screen").

**Status:** Partly addressed. The local session controller owns stopping, the countdown comes before walking, and there are no mid-stride instructions. Missing: how the person knows recording is running or has failed, how the number of passes is conveyed, and how recording ends.

**Failure scenarios:**
- **Voice only works one way.** With the rear camera, the screen faces away from the walker. Push-to-talk needs a hand on the phone, and the microphone is closed during capture. So voice at a distance is output only, and that output is lost in iOS silent mode or through the routing problems in VA-11.
- **Silent failures.** A camera error or thermal shutdown after pass 1 gives no signal. The person completes five passes and only finds out when they get back to the phone.
- **The fixed recording window.** On a slow day the window closes in the middle of pass 4. Slow days then yield fewer cycles and are withheld more often, which feeds VA-05.
- **Internal inconsistency.** "A spoken recording command … detected utterance" cannot happen when there is no audio track and no microphone during capture.
- **Contradiction with the proposal.** The proposal relies on spoken cues during walking; this design requires silence. Nothing conveys the proposal's "approximately five passes."

**Revision:**
1. Require that the protocol can be completed with no cues at all. The person touches Start, a countdown runs (audio plus a large visual), and recording begins. The segmenter already excludes starts, so cue timing is not a measurement dependency.
2. Never end recording on a timer during walking. End it by a touch when the person returns, or at a generous storage limit, and trim the approach afterwards.
3. State the number of passes before the start, count passes afterwards, and record the count as context.
4. When the person returns, give a fast verdict within seconds from sparsely sampled frames: frames recorded, how many passes showed the person. Keep this separate from the slower full analysis, so the retry decision doesn't wait on it.
5. Amend the proposal's "spoken cues" sentence explicitly.
6. Treat a hands-free start (for example, detecting someone standing still at the mark) as a later feature that needs live inference, not voice.

### VA-05 · High · Selection bias is built into the structure

**Sections:** the last paragraph of "3. A reviewer that operates the comparison"; retries in "1. A setup assistant"; reference choice in the proposal's "The first experience"; export in the proposal's "The result users should see."

**Status:** Partly addressed. The design forbids picking the most dramatic pair, keeps the original reference visible, and exposes filters and exclusions. It misses the bias created by the eligibility rules, retries, what prompts a recording, and the user's choice of pairs.

**Failure scenarios:**
- **Only the good days survive.** Sessions with a walker (legs hidden), a slower pace (fewer cycles) or fatigue are withheld more often. "Estimated rhythm is similar across these recordings" then describes a subset filtered toward good days.
- **Retries.** The attempt that passed the checks is the one kept, and attempts within a session differ in fatigue and warm-up.
- **What prompts a recording.** Recruitment selects people with "a recent occasion when they wanted to compare." People record when they feel different. A new benchmark set on a bad day makes later sessions look like improvement, because unusually bad days tend to be followed by more typical ones.
- **Exports.** A clinician sees two clips the user chose, without knowing ten others exist.

**Revision:**
1. Fix a rule for which parts of a session count toward numbers: either all eligible passes from all attempts pooled, or the first attempt that passes the capture checks. Never "best attempt." Neither the user nor the agent chooses passes for numerical findings; visual review stays free.
2. Show every check-in on the timeline, with excluded ones and their reasons. Any statement about a series says "N of M check-ins measurable."
3. Tag each check-in as scheduled or user-initiated, and recommend (not require) a regular schedule.
4. Log each reference replacement with its date, and show it on every comparison that uses a non-original reference.
5. Add a factual line to exports: "Selected by the user from M check-ins between [dates]; K could not be measured." The user's choice stays intact and the reader is informed.

### VA-06 · High · Left/right, walking direction and stride alignment are unchecked visual claims

**Sections:** "3. A reviewer" ("Show the knee," "Align the steps"); "The tool surface" (`highlightLandmarks`, `setPlaybackMode`); "Align by stride" in the proposal.

**Status:** Partly addressed. The design forbids substituting the near-side leg for a hidden far-side leg, and it labels adjusted timing. Missing: walking direction, swapped leg labels, mirroring, and a quality gate for alignment.

**Failure scenarios:**
- **Alternating sides.** Passes walked back and forth alternate which leg is near the camera. Without direction tags, "Show my left knee beside my first recording" can pair today's near-side left leg with March's far-side left leg.
- **Swapped legs.** Single-camera pose estimators often swap the left and right legs in side view when the legs cross, and the visibility scores don't flag it. The highlighted "left knee" jumps legs mid-stride. Heel-strike events from the swapped leg also misalign stride-aligned playback.
- **Mirroring.** If the front camera's mirroring isn't applied the same way in inference, overlay and export, left and right are inverted.
- **Alignment as a claim.** Stride-aligned playback visually asserts "these frames correspond." When the step events are bad, a "timing adjusted" label is not enough.

**Revision:**
- Tag each pass with its walking direction and which leg is nearest the camera, and judge eligibility per side and per pass.
- `highlightLandmarks(side)` resolves only to near-side passes in both recordings. Otherwise it returns a reason.
- Detect leg swaps (for example, jumps in ankle and knee paths, or leg-crossing heuristics). Flag affected segments rather than silently fixing them, and withhold left/right displays there.
- Give stride alignment its own eligibility entry in the `MetricEvidence` type, based on step-event quality and cycles per pass. When it fails, fall back to actual-speed paired playback.
- Add mirrored and swapped cases to the agent-grounding and measurement evaluations.

### VA-07 · High · Native work is understated; recording and inference at the same time is unnecessary

**Sections:** the last paragraph of "Mobile module boundaries"; "Coordinate audio, camera, and lifecycle explicitly"; the setup assistant row marked "First" in "Which ideas deserve investment"; "Example experience," step 1; Stage A.

**Status:** Contradiction plus a gap in scope.
- The setup assistant is marked "First," and step 1 of the example gives a live pose-based cue. But live inference is deferred until a single native camera owner is proven.
- Quiet capture removes the only reason to run inference while recording.

**Failure scenario:** The team builds a native camera owner that records and feeds frames to MediaPipe at the same time, on both platforms. That is the hardest part of the system: frame ownership, rotation, heat. It serves live guidance that the design's own rule keeps silent during recording.

Native work the design doesn't list:
- **Analyzing a saved clip needs native video decoding with accurate frame timestamps.** That means AVAssetReader on iOS and MediaCodec/MediaExtractor on Android. Simple frame-grab calls are slow or only approximate (they snap to keyframes), which matters for variable-frame-rate video.
- **There is no official React Native binding for MediaPipe Tasks.**
- **Speech recognition needs a third-party or custom module.**
- **Audio control needs native work** (VA-11).

**Revision:**
- Split the camera into three modes:
  - **Setup:** preview with periodic frame analysis, no recording.
  - **Capture:** recording only, no inference.
  - **Analysis:** runs after capture, on the saved file.
- Drop "one native camera owner supplies both recording and preview inference" from scope.
- Until preview analysis exists, run setup checks with the same saved-clip pipeline: "Stand at the mark while I take a 2-second check clip."
- Run Stages A–C on one platform, chosen by what the participants' phones are. Add the second platform only after Stage B passes.
- Add decoding tests to Stage A: variable frame rate, rotation metadata, HEVC/HDR.

### VA-08 · High · The language model's value is unproven; there is no gate or criterion for cutting it

**Sections:** "Recommended direction" ("a small review agent"); rows 2–5 of "Which ideas deserve investment"; "4. A context scribe"; Stages C–D; "course fit."

**Status:** Partly addressed. The three-arm comparison is the right experiment, but nothing gates on it.

**Why the value is probably small:**
- During the pilot, the guide's repeatability gate (step 4) probably won't have passed for any comparative output, so almost no comparison findings will be `supported`.
- Conversational review then reduces to finding recordings in a history of about 3–10 check-ins (two taps), plus explaining withheld estimates. The evidence card already does the second.
- The design's first AI slice, "Why can't these be compared?", answers a question whose answer is already printed on the card.
- With push-to-talk, the person already has a hand on the phone.
- The context scribe replaces three quick choices (same shoes? same aid? how did it feel?) with dictation, extraction and review. That brings negation and left/right errors ("not my left knee") into health records.

**Failure scenario:** Stage C ships and the touch arm does just as well. The agent still carries a server, authentication, consent, cost and four evaluation tracks forward, because no rule says to remove it. Or the agent mainly satisfies the course's external-API requirement while being presented as value to users.

**Revision:**
- Make context capture choices first: structured fields defaulting to "same as last time," plus a free-text note using the phone keyboard's own dictation, with no extraction.
- Start Stage C only after the Stage B touch interface exists and the formative study has found specific tasks where touch falls short.
- Fix a cutting rule before the study. If the conversational arm doesn't beat touch by a margin set in advance, the agent stays a course demo behind a flag and off the main journey. Candidate measures: time to reach the correct comparison, or correct reading of a withheld estimate.
- Where the course requirement is the real reason for a feature, say so.

### VA-09 · High · Pilot and release criteria are not decision rules

**Sections:** "Build sequence and acceptance evidence" (the table and the formative-study paragraph); the guide's "First build and decision gates," steps 1 and 5.

**Status:** Partly addressed. The right measures are listed, and the design admits that zero observed failures doesn't mean zero risk. Missing: thresholds, a study design that can work, and the size of the release test suite.

**Failure scenarios:**
- **The three-arm study can't be interpreted.** Testing three arms on each of 8–10 people can't balance the six possible orders, and learning the setup dominates (whichever arm comes second is easier). Conversational review also needs check-ins on at least two days. A multi-day, three-arm study of about 10 people produces results no one can read.
- **Stage A has no pass/fail bar.** Its "evidence" is a list of activities ("record … failures"), so the default will be to proceed.
- **Zero failures proves little.** For "no unsupported observations in the release test set," zero failures in n trials only bounds the true rate at about 3/n (95% confidence). Fifty adversarial prompts bound it at roughly 6%.

**Revision:** Split the work into two studies, with the release suite specified separately.
1. **Capture study: touch versus scripted local cues,** repeated on a second day. Set thresholds before running, for example:
   - at least 7 of 10 complete the day-2 setup without help in N minutes or less
   - at least X% of attempts produce at least K usable passes by human review
   - no recordings that failed silently
2. **Review study: touch versus conversation,** on a fixed set of pairs. Include pairs where the correct answer is "cannot be determined." The main outcome is reading errors found by asking people to explain back, for example "similar" taken to mean "my condition is unchanged."
3. **Release suite.** State its size and contents: false-premise questions, left/right, mirrored clips, deleted and stale IDs, injected notes. Report the upper bound alongside any zero-failure result.

Every stage needs a possible "stop or redesign" outcome, not only "proceed."

### VA-10 · Medium · The walking effort of setup and retries has no limit

**Sections:** "1. A setup assistant" (smallest correction, retries); "Example experience," step 1; the guide's step 1; the proposal's "The first experience."

**Status:** Partly addressed. The design doesn't ask people to change their walking or do balance tasks, doesn't optimize for endless retakes, and tests the available space. Missing: the walking cost of the setup loop, phone mount requirements, and a path with no cues.

**Failure scenario:** "Your feet are outside the frame. Move the phone back slightly." The person walks from the path to the phone, adjusts it, walks back and gets another correction. That is three round trips before the first pass. For someone in a mobility program with limited stamina, the reference is recorded while tired, and the next session (with fewer setup trips) looks "different." A phone propped against books is hard to reproduce, and putting it on the floor means bending down.

**Revision:**
1. Do the setup from the phone first: line up the live preview with a faded overlay of the saved background, with nobody in frame. Then do one check with the person in position.
2. State mount requirements (a stable surface, or a cheap stand, within a height range), test them with what participants own, and record the mount in `CaptureRecipe`.
3. Cap attempts per session. Record setup round trips and attempt counts as context, so differences in effort show up in comparisons.
4. When VoiceOver or TalkBack is running, send cues through the screen reader's announcements instead of overlapping the app's own speech.
5. Confirm that a deaf or hard-of-hearing user can complete the protocol with no cues (VA-04, item 1).

### VA-11 · Medium · Control of phone audio is asserted but not specified

**Sections:** "Coordinate audio, camera, and lifecycle explicitly"; "Start with inspectable speech turns."

**Status:** Partly addressed. The design notes the silent-mode problem, treats audio route changes as state transitions, and lists tests. Missing: audio settings for each state, and what actually configures the audio that expo-speech plays through.

**Failure scenarios:**
- **Earpiece routing on iOS.** After a push-to-talk turn switches the phone to play-and-record mode, speech goes to the earpiece unless the speaker option is set. The next cue is barely audible from 3 m, and the only sign it "worked" is a successful API call.
- **Muted output.** On Android, media volume at zero or another app holding audio focus silences cues.
- **A headset nobody is wearing.** A connected but unworn Bluetooth headset takes the audio.
- **No single owner of the audio.** The speech-recognition module and expo-speech can each reconfigure the audio session. expo-speech doesn't let the app set the mode or route options, so the planned media coordinator can't control it alone.

**Revision:**
- Write a table for each state: idle, setup cue, listening, countdown, capture, review. Give the iOS audio category, mode and options for each (playback for cues; play-and-record with the speaker option only while listening) and the Android audio usage and focus.
- Check the output route after every change and before the countdown.
- If the route is Bluetooth, confirm once that the person is wearing it.
- Play cues through a path whose audio settings the app controls: a native module, or pre-recorded cue audio through a library that can play in silent mode.
- Make audibility a check the user confirms from the walking position, with captions and visuals as a fallback, not as proof.

### VA-12 · Medium · Deletion races go beyond agent turns

**Sections:** the cancellation paragraph in "A bounded harness"; the deletion paragraph in "Data handling"; moving recordings from cache to durable storage in "Mobile module boundaries"; retention in the guide.

**Status:** Partly addressed. The design has run counters for agent turns, no automatic replay of deletes or shares, invalidation of derived data, a caveat about provider logs, and a note to "assess backup behavior." Missing: mechanisms for writers other than the agent, and a backup decision.

**Failure scenarios:**
- **Analysis finishes after deletion.** The native analysis job completes after the check-in is deleted. It writes landmarks, bringing back a partial record or leaving an orphan file.
- **Moving the file races deletion.** Deleting while a recording moves from cache to durable storage leaves a video with no database row.
- **Phone backups.** iOS and Android backups copy app videos into the user's cloud backup, so "local-only" isn't true, and in-app deletion doesn't reach old backups. Excluding videos from backup means losing the phone loses the baseline.
- **Imported videos.** The original stays in Photos.
- **Deleting the baseline.** Deleting the first recording leaves "compare with my first recording" undefined.
- **Notes already sent.** Notes sent in a pending agent turn can't be recalled.

**Revision:**
- Delete by first marking the session deleted. One transaction sets the mark and bumps the session's version counter. Every writer, including native jobs and file moves, commits only if the counter still matches. Native jobs accept cancellation.
- On startup, sweep for and delete files that have no live record.
- Decide the backup policy explicitly. I recommend excluding videos from phone backups and offering an explicit export of the reference. Tell the user what was decided.
- Make the delete confirmation say what it can't reach: shared exports, Photos originals, and turns already held by the provider.
- After the baseline is deleted, the next-oldest becomes "earliest available," labeled as such, never quietly "first."

---

## Already addressed; no need to revisit

- The measurement pipeline owns results and no model certifies a recording.
- Each output has its own discriminated eligibility state.
- One agent, not several personas.
- The text path comes before real-time voice, and any real-time design that can't check claims before speaking is rejected.
- No silent fallback to cloud speech recognition.
- Keys stay on the server.
- Delete, share and reference replacement are outside the agent's tools and are never replayed automatically.
- Video is recorded without an audio track.
- Gait correction and diagnosis are excluded.

## Strongest case against adopting this design

Benchmark's risk is whether ordinary people can reproduce a recording and whether any comparison of pose estimates is valid. The guide's own gates leave both unresolved.

This design adds a server, consent flows, an agent harness, audio control and four evaluation tracks to a product whose comparisons will mostly be withheld while the agent is being built. Its main safety mechanism exists to contain a model the product doesn't yet need.

The design itself admits a simpler system already delivers value "before conversational AI exists" and "even before a single gait metric passes validation." That system is a deterministic evidence card plus pre-written local cues, and it follows the same rule. Under the design's own quiet-capture and push-to-talk rules, voice at a distance is output only. The "voice agent" mostly speaks scripted cues, which is layer 2 anyway.

Meanwhile the agent competes for the scarce things: native integration time and participant sessions. Those are what will decide whether Benchmark works.

**Recommendation:** Adopt layers 1–2, the evidence contract and VA-03–07. Defer the agent until a measured shortfall of the touch interface calls for it. If the course needs it now, ship it as a flagged demo using the single-call shape from VA-02.
