# Benchmark feedback action items

[Notes home](../README.md) · [Feedback evaluation](benchmark-peer-feedback-review.md) · [Current product proposal](benchmark-proposal.md)

**Created:** December 5, 2026  
**Status:** implemented; validation gates remain, December 5, 2026. Delivery status below distinguishes built features from outstanding validation and human studies. An unchecked item means its full acceptance criteria remain open, not that no code exists.  
**Evidence:** the nine feedback rows F1-F9 in the [review ledger](benchmark-peer-feedback-review.md#feedback-ledger), derived from the [original peer feedback](../reference/peer-feedback/team-18.pdf).

## How to use this list

**P0:** address before presenting the revised core flow. **P1:** the next improvements after the core flow is understandable. **Experiment:** test an assumption before committing to production behavior. Priorities apply within each product track, not across both tracks.

A01-A15 concern the existing route planner. G01-G04 concern the proposed gait product and are extrapolations from the feedback, not requests or endorsements from the reviewers. The [current proposal](benchmark-proposal.md) and [implementation guidelines](benchmark-implementation-guide.md) still define that product. Developing the gait product does not require completing the planner backlog first.

The suggested owner is a role for team assignment, not an assigned person. Effort is relative: **S** = localized change, **M** = several components or a new interaction, **L** = substantial integration or research. These are not calendar estimates. Mark an item complete only after its acceptance criteria have evidence; link screenshots, test results, or research observations under the item.

## Checklist and suggested order

| Accepted | ID | Delivery status | Action | Priority | Owner / effort | Depends on |
|---|---|---|---|---|---|---|
| [ ] | A01 | Built; comprehension study pending | Establish screen hierarchy and plain-language labels | P0 | Design / S | None |
| [ ] | A02 | Built; see browser evidence | Replace the long landing page with a compact planning form | P0 | Design + app / M | A01 |
| [ ] | A03 | Built; native focus checks pending | Move destination browsing into a focused selector | P0 | App / M | A01; integrate with A02 |
| [ ] | A04 | Built; minutes comprehension pending | Give rest preferences a clear editor and visible summary | P0 | App / M | A01; integrate with A02 |
| [ ] | A05 | Built; native navigation checks pending | Preserve navigation context and draft state | P0 | App / S-M | A02-A04 |
| [x] | A06 | Implemented; ranking tests and browser choice verified | Present one explained route recommendation | P0 | App + routing / M | A01 |
| [ ] | A07 | Built; comprehension study pending | Correct route claims and preserve important uncertainty | P0 | Design + routing / S-M | Review alongside A06 |
| [ ] | A08 | Built; first-use study pending | Add a skippable example and contextual help | P1 | Design + app / M | A02-A07 |
| [ ] | A09 | Built; walking trial pending | Build a focused, manually advanced walking guide | P1 | App / M | A07 |
| [ ] | A10 | Built for web/native; see evidence | Expand the existing map to full screen | P1 | App / S-M | A07; integrate with A09 |
| [ ] | A11 | Built; repeat-use study pending | Make saved walks and repeat planning easier to discover | P1 | App / S-M | A02, A05 |
| [ ] | A12 | Experiment UI built; study pending | Test minutes-based rest preferences | Experiment | Research + routing / M | A04 prototype |
| [ ] | A13 | Partial; native/screen-reader audit pending | Review visual consistency and accessibility | P0 gate | Design + QA / M | Each changed screen |
| [ ] | A14 | Automated/browser checks; see evidence | Verify recovery states and behavioral regressions | P0 gate | Engineering + QA / M | Each implemented change |
| [ ] | A15 | Protocol ready; sessions not conducted | Run a task-based usability round and revise | P0 gate | Research + team / M | Core prototype, then built flow |
| [ ] | G01 | Clip-only prototype; repeat-session study pending | Prototype remembering and repeating a recording setup | Experiment, first | Research + app / L | Current gait implementation guide |
| [ ] | G02 | Manual comparison + web landmark overlay built; measurement/study gates open | Prototype a focused comparison of walking segments | Experiment, first | App + pose / L | Usable recordings from G01 |
| [ ] | G03 | Notes/bookmarks/export built; retrieval study pending | Attach a personal observation to a clip | Experiment, next | App + design / S-M | G02 |
| [ ] | G04 | Protocol ready; longitudinal study pending | Test solo use, comparison value, and repeat use | Decision gate | Research + team / M | G01-G02; optional G03 |

## Implementation evidence and remaining gates

The [implementation review](benchmark-implementation-review.md) records the browser,
automated-test, and adversarial-review evidence for this revision. The
[research protocol and session worksheet](benchmark-feedback-research-protocol.md)
provide the concrete next steps for A12, A15, and G04; no participant sessions or
one-week follow-ups have been represented as completed.

Implemented planner work includes the compact form, isolated destination/preference
drafts, explicit minutes conversion, illustrative onboarding, explained recommendation,
manual guide, expanded map, recent re-planning, and inline saved-walk deletion.
Check-ins provides manual recording setup and segment selection, paired actual-speed
replay, notes/bookmarks, and text export. Web also implements optional paused-frame
MediaPipe Knee/Hip/Upper body landmark overlays, with on-demand local app assets.
Actual inference on the official Google pose fixture was exercised in Chromium with
SwiftShader. Native remains clip-only. Automated framing, automatic segment selection,
stride-phase alignment, and calibrated gait metrics remain unimplemented. Measurement
and human-study gates remain open; a successful fixture is not gait validation.

**Scope refinement:** Plan and My walks remain the routing destinations. A separate
Check-ins tab was added to expose the requested independent video workflow. Its presence
does not use the optional web landmark overlay to determine route recommendations or walking capacity.
Browser capture offers a countdown; native capture currently uses the operating system
camera. End-to-end native capture and accessibility validation remain necessary.

## Current app: detailed tasks

### A01. Establish screen hierarchy and plain-language labels

**Feedback:** F2, F4, F6, F9. People need to recognize the task and the controls.

- Define one primary purpose for each screen: plan, select a place, edit preferences, choose a route, follow directions, or revisit a saved walk.
- Replace functional labels such as “Your trailhead” and “Head towards” with **Starting point** and **Destination**. Rename the **Wander** tab to **Plan**; retain **My walks**.
- Choose one term for each concept and use it consistently across buttons, summaries, errors, and accessibility labels.
- Audit visible copy. Keep the action, essential context, and consequential caveat; move extended explanations into clearly labeled details.
- Keep warm language in introductions without making functional labels metaphorical.

**Done when:** a screen/copy inventory identifies each screen's primary action and secondary details; the proposed labels are consistent; someone unfamiliar with the app can distinguish starting point, destination, and rest preference without explanation.

**Likely touchpoints:** planner screens, tab layout, shared UI copy, `mobile-app/DESIGN.md`.

### A02. Replace the long landing page with a compact planning form

**Feedback:** F1, F2, F4-F6, F9. The opening screen mixes too many activities.

- Reduce the large introductory banner to a compact brand/purpose area. Keep **Stanford campus** visible so the supported area is explicit.
- Show Starting point, Destination, and Rest preferences as the main form, with their current selections.
- Give **Find a route** clear visual priority. When unavailable, explain the missing selection next to the relevant field.
- Open focused editors for place browsing and preference details; remove the long destination catalog from the home scroll.
- Keep the form usable with a keyboard open and at large system text sizes. Allow scrolling rather than shrinking essential text to fit a fixed height.

**Done when:** the landing page reads as a route form; users can inspect all active choices before submitting; destination lists no longer push preferences far down the home page; the action tray does not obscure fields or errors.

**Likely touchpoints:** `plan/index.tsx`, `Glass.tsx`, shared form components.

### A03. Move destination browsing into a focused selector

**Feedback:** F1, F2, F5. Filtering exists, but browsing needs a clearer place in the flow.

- Reuse existing search, category filters, grouped places, and incremental results in a destination screen or sheet.
- Keep the active filter visible and provide an obvious way to clear it. Preserve the selected destination even if it is outside the current filtered results.
- Preserve arrival-point selection for grouped places/buildings; distinguish selecting an area from selecting its routable arrival point.
- Show a useful no-results state with an action to clear the query/filter. Keep place details reachable without accidentally selecting the place.
- Return the selected destination to the planning form, with focus restored to the relevant control.

**Done when:** a person can search, filter, inspect, choose, and change a destination; no-results and grouped-arrival flows are recoverable; local filtering does not add a network request on each keystroke.

**Likely touchpoints:** planner destination UI, existing place/group selection logic, navigation routes.

### A04. Give rest preferences a clear editor and visible summary

**Feedback:** F2, F4-F6; preserve the customization praised by F4, F5, F9.

- Group distance between rests, backrest requirements, and picnic-table preference in one editor.
- Explain the default before it affects the recommendation. Label the value as a preference, not measured walking capacity.
- Show a concise home summary of the active distance and seat requirements.
- Make save/cancel behavior explicit; changing a draft and cancelling must retain the prior settings.
- Keep unknown backrests distinct from confirmed backrests. Preserve the current eligibility rules.
- Keep distance input for the initial revision; evaluate minutes separately in A12.

**Done when:** users can identify their active settings without reopening the editor; editing and cancelling behave predictably; changing preferences triggers the appropriate route re-evaluation or explicit new search.

**Likely touchpoints:** `PlannerContext.tsx`, `LimitStepper`, preference controls, comparison state.

### A05. Preserve navigation context and draft state

**Feedback:** F9; also supports F2/F6's need for understandable structure.

- Retain Plan and My walks as routing destinations; expose the independent Check-ins prototype as its own task tab. Provide a compact persistent title on the planner and conventional back controls on secondary screens.
- Give destination and preference editors clear completion/cancellation controls.
- Preserve origin, destination, preferences, and relevant search state when going back or inspecting a place.
- Make route replacement explicit when inputs change; prevent a previous result from appearing to represent new inputs.
- Verify Android system Back and iOS back/gesture behavior, including keyboard dismissal and nested screens.

**Done when:** users can explain where they are and return to the form without losing their work; back navigation does not unexpectedly exit the planning task; scrolling does not remove all task context.

### A06. Present one explained route recommendation

**Feedback:** F7, reinforced by F1/F5/F8. Reduce comparison effort while preserving agency.

- Define a deterministic selection rule for the returned candidates: first respect the chosen stretch/seat preferences, then prefer the shorter total walk among matching candidates.
- Display one primary result with its reason, longest stretch, total distance, and planned mapped-rest count.
- Put other available candidates under **Compare alternatives**. Preserve explicit user selection and make the tradeoff visible.
- If no candidate matches, display **No route found within your rest preference**, with options to change destination or explicitly edit preferences.
- Keep incomplete-search status visible. Describe the recommendation as a choice among routes found, not a guaranteed global optimum.

**Done when:** selection is stable for the same inputs; the explanation agrees with evaluated data; no-match and incomplete results cannot appear as an unconditional match; users can still inspect/select alternatives.

**Verification:** meaningful cases for both candidates matching, only the alternative matching, neither matching, ties, missing alternatives, and changed preferences.

**Likely touchpoints:** `plan/compare.tsx`, `features/planner/viewModel.ts`, shared route evaluation.

### A07. Correct route claims and preserve important uncertainty

**Feedback:** supports F5-F8's request for concise, decision-relevant information; claim corrections come from the code review.

- Replace “you won't need a pause” with a statement about the selected distance preference.
- Replace assertions that there is “no bench” with **No rest stop planned** when that is all the route establishes.
- Keep seating availability, unknown attributes, over-limit stretches, and incomplete searches visible at the decision point.
- Distinguish a source's download/edit date from an in-person verification. Avoid implying that refreshing a route verifies seats.
- Apply the same factual meaning to visual copy, badges, screen-reader summaries, and read-aloud text.
- Keep detailed provenance expandable while retaining the concise caveat necessary to choose a route.

**Done when:** every route claim can be traced to available data; shorter copy does not remove decision-critical limitations; users do not confuse a mapped seat with a confirmed available seat.

### A08. Add a skippable example and contextual help

**Feedback:** F1-F4.

- Add **Try an example** on first use and make it available later through Help.
- Teach the actual sequence: choose places, review rest preferences, understand the result, open directions, save a walk.
- Label example content as a demonstration; keep sample state separate from a person's real plan/history.
- Explain unfamiliar concepts beside their controls, especially longest stretch and mapped seating.
- Allow skipping or exiting at every stage; avoid mandatory account creation or unnecessary permissions.

**Done when:** users can skip directly to planning, replay the example, and exit without losing a real draft; the example clearly differs from a live route; the main flow remains usable without completing onboarding.

### A09. Build a focused, manually advanced walking guide

**Feedback:** F3, F8.

- Show one large turn instruction, its distance, and the next planned rest stop, with clearly distinct labels for turn distance and rest information.
- Provide **Next step**, **Previous**, **Read this step**, **All steps**, and map access.
- Label progression as manual. Do not call the feature live navigation or infer the person's position from the selected instruction.
- Preserve the selected step when opening the map or returning from place details. Provide an explicit end-of-guide state.
- Stop speech on exit; let users stop/replay the current instruction without reading the entire route again.
- Handle routes with missing turn instructions using the overview/timeline rather than fabricated directions.

**Done when:** users can find the current instruction and next rest without scanning a long list; controls work at large text sizes; leaving/re-entering the guide retains understandable progress; manual advancement is not mistaken for GPS tracking.

**Likely touchpoints:** `plan/steps.tsx`, `RouteTimeline.tsx`, speech lifecycle, a new guide component if useful.

### A10. Expand the existing map to full screen

**Feedback:** F5.

- Add an obvious **Expand map** action to the route view.
- Preserve the exact selected route geometry, stop markers, and legend in the expanded view.
- Provide clear close and fit-route controls; closing returns to the prior screen/step.
- Keep loading and map-failure states understandable, with text directions still accessible.
- Treat external Google Maps handoff as a separate optional decision; do not present it as preserving the same route or rest spacing.

**Done when:** users can inspect the entire selected route, open stop details, and return without losing progress; map loading failure does not block the textual route plan.

**Likely touchpoints:** `RouteMap.tsx`, route/detail navigation.

### A11. Make saved walks and repeat planning easier to discover

**Feedback:** F9. Build on the existing save and re-plan functionality.

- Use consistent **Save walk**, **My walks**, and **Plan again** language where appropriate.
- Surface a recent saved walk near the planning form without competing with the main action.
- Make the empty My walks state explain where saving happens and provide a path to planning.
- Re-plan using stored choices while retaining the original saved snapshot. Display failure/retry states if a new route cannot be fetched.
- Test with several saved walks before adding search or pinning; introduce those only if finding a frequent walk is still difficult.

**Done when:** a person can save, leave, find, and re-plan a walk unaided; saved data remains available on the phone; route refresh is not described as seat verification.

### A12. Test minutes-based rest preferences

**Feedback:** F4. This is an experiment, not a unit-label change.

- Prototype **About how long would you like to walk between rests?**, a Minutes / Distance choice, and an **I'm not sure** path.
- Explain any pace assumption before converting time into distance. Keep the assumption editable and avoid implying a personal measurement.
- Reconcile the existing differing display-time assumptions before a production version uses time for route classification.
- Test whether people distinguish approximate walking time, preferred rest interval, and measured physical capacity.
- Record a proceed/revise/defer decision. If proceeding, specify conversion, rounding, bounds, persistence, and how changes re-evaluate routes before implementation.

**Done when:** the team has observed comprehension and documented the decision; a production implementation, if selected, has consistent conversion logic and boundary checks. Do not mark the experiment successful merely because minutes look friendlier.

## Verification and release tasks

### A13. Review visual consistency and accessibility

**Feedback:** F2-F6, F8-F9; preserve the colors and customization reviewers liked.

- Retain moss green, beige/parchment, Lora headings, and Source Sans 3 body text. Simplify hierarchy before changing the visual identity again.
- Use opaque, readable text surfaces; reserve subtle glass for controls. Preserve the reduced-transparency fallback.
- Check each changed screen with normal and enlarged text, including the largest supported system settings. Record clipping, horizontal scrolling, hidden actions, and truncated names.
- Verify VoiceOver/TalkBack labels, roles, selected/expanded states, focus order, modal focus return, and understandable errors.
- Check touch targets, contrast, and status indications that remain understandable without color. Remove purely decorative elements from accessibility navigation.

**Done when:** identified blockers are fixed and evidence is attached for both iOS and Android on the supported test configurations; any untested configuration is explicitly recorded. Existing screenshots alone do not validate new layouts.

### A14. Verify recovery states and behavioral regressions

**Basis:** preserves working behavior while responding to the feedback.

- Exercise no search results, missing arrival points, failed route requests, incomplete alternatives, no matching route, and changed preferences during a request.
- Check offline saved content, unavailable map tiles, save errors, interrupted navigation, and leaving while speech is playing.
- Ensure editing/searching locally does not create redundant route calls. Preserve cancellation, cache behavior, and draft state.
- Add targeted tests for changed selection/state logic; use device interaction checks for layout and navigation behavior.
- Run the repository's applicable type checks and tests. Record results and any limitations with the implemented revision.

**Done when:** errors offer a clear recovery action without fabricated results or lost drafts; old results are not mislabeled as current; required checks pass. Record measured performance if making a latency claim.

### A15. Run a task-based usability round and revise

**Feedback:** all rows. Validate the revised experience with intended users.

- Recruit 5-8 people who actually plan walks around rest preferences. Assign a researcher to arrange consent and sessions; this checklist does not send recruitment messages.
- Establish a baseline with the current layout, then compare the revised version using equivalent tasks and varied order.
- Ask people to explain the app's purpose, plan a walk, choose a route, follow several guide steps, save it, and find it again. Avoid coaching during the task.
- Record completion, assistance, wrong turns, hesitation, time, and explanations of uncertainty. Ask follow-up questions after observing behavior.
- Prioritize observed failures, revise, and re-test affected tasks. Attach anonymized findings and update this checklist.

**Provisional acceptance targets:** at least 4 of the first 5 participants identify the task and starting action in roughly 10 seconds and complete a plan unaided. Each tested participant should understand that mapped seating is unconfirmed and that manual guide progress is not live location. Misunderstandings trigger revision. These are formative goals, not statistical evidence of market demand.

## Gait proposal: separate discovery tasks

### G01. Prototype remembering and repeating a recording setup

**Transferred lesson:** F1-F4/F6 call for simple setup and contextual instruction. No reviewer tested pose capture.

- Prototype **Record my benchmark** and **Repeat my benchmark**, with one clear primary action per state.
- Save a setup reference image, orientation/lens information, walking direction, and an optional placement note.
- Give one actionable framing cue at a time. Explain why footage is unusable and permit keeping a clip without numerical analysis.
- Follow the existing capture protocol and validation guide. Do not treat matching a reference image as calibrated camera geometry.
- Test solo setup, phone placement, permissions, countdown/stop behavior, and repeating the arrangement on another day.

**Done when:** a working prototype and observed repeat-session evidence show where assistance or unusable footage occurs; the team has a documented capture protocol to revise or advance. Visual polish alone does not pass this gate.

### G02. Prototype a focused comparison of walking segments

**Transferred lesson:** F2/F5/F7/F8 favor less information and one understandable result.

- Pair an initial reference and a later usable segment. Retain dates, conditions, and access to the original clips.
- Default to actual-speed playback; make optional stride alignment clearly labeled and reversible.
- Add a shared scrubber and optional selected-joint highlight. Permit manual selection when automatic segment selection fails.
- Distinguish comparable conditions, changed conditions, and insufficient evidence with a useful next action.
- Withhold unsupported metrics; retain the implementation guide's measurement-validation requirements.

**Done when:** people can inspect a comparison, recover original playback, and identify recording differences without mistaking them for proven improvement; invalid clips have an understandable fallback.

### G03. Attach a personal observation to a clip

**Transferred lesson:** preserve useful detail without crowding the main result.

- Add one optional **What I noticed** or **What I want to ask** field after comparison.
- Allow bookmarking a moment and retrieving it with its recording date/context.
- Keep the workflow usable locally without an account, another contributor, or mandatory sharing.
- If an export prototype is included, provide selection and preview before sharing; include only the clips, notes, and supported estimates the person chooses.

**Done when:** users can create, retrieve, edit, and delete a note/bookmark; notes are visibly personal observations; any sharing is deliberate and previewable.

### G04. Test solo use, comparison value, and repeat use

**Basis:** the gait product remains an unvalidated proposal.

- Recruit people with an existing reason to record their walking, separately from the route-planner usability sample.
- Compare ordinary phone-video review with the setup/replay prototype on equivalent tasks. Vary order to reduce practice effects.
- Measure independent setup, usable recordings, review effort, interpretation, and requests for help. Test core capture/save/replay offline where supported by the prototype.
- Follow up after a week to observe whether people return, what prompts return, and whether they retrieve prior context.
- Record a continue/revise/stop decision before adding more metrics, voice features, or route integration.

**Done when:** evidence demonstrates an advantage over ordinary clips or identifies a concrete revision to test. More engagement with the animation alone is not sufficient. Solo use still requires independent engineering validation of the analysis.

## Suggestions to defer or handle conditionally

| Suggestion | Disposition | Revisit when |
|---|---|---|
| More tabs, login, profile (F9) | Keep task-based navigation; defer accounts | Users need a distinct recurring task or optional cross-device capability that justifies it |
| Always show the fastest route (F7) | Replace with A06's preference-based recommendation | User explicitly chooses a speed/distance priority within clearly presented constraints |
| Automatic live navigation (F8) | Begin with A09's manual guide | Location accuracy, off-route handling, permissions, interruptions, and battery behavior have a tested design |
| Google Maps handoff (F5) | Full-screen in-app map first | Users still need external navigation and understand that the route/rest plan can change |
| More filters (F1) | Reposition existing filters in A03 | Observed searches reveal a specific missing distinction |
| Favorites/pinning (F9) | Improve saving/repeat discovery in A11 first | Users with substantial histories struggle to retrieve frequent walks |
| Weather optimization (F4 praise column) | Defer | Real trip decisions reveal a repeatable need and data coverage supports a useful feature |
| Broad gait dashboard, automatic coaching, combined route/pose home | Defer | G04 demonstrates value and the added capability has its own evidence and validation plan |

## Completion record

For each completed item, add: **owner, completion date, implementation or prototype link, validation evidence, and remaining limitations**. Keep the feedback evaluation as the rationale and this file as the action tracker. Update the current proposal or design specification only when a recommendation becomes an actual product decision.
