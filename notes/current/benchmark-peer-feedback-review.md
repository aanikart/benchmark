# Benchmark peer feedback: evaluation and improvement ideas

[Notes home](../README.md) · [Current product proposal](benchmark-proposal.md) · [Implemented design](../../mobile-app/DESIGN.md)

**Review date:** December 4, 2026  
**Status:** analysis and recommendations; no app changes implemented by this review.  
**Source:** [Team 18 peer feedback, two pages](../reference/peer-feedback/team-18.pdf), preserved unchanged from the supplied attachment.

**Follow-through:** [Detailed action checklist](benchmark-feedback-action-items.md) (December 5, 2026), with priorities, dependencies, and acceptance criteria. Items remain proposed until implemented and verified.

## Recommendation

Preserve Benchmark's thoughtful accommodation of walking preferences and its green-and-beige identity. Reorganize the experience so each screen answers one practical question: **Where am I going? Which option fits my preferences? What do I do next?** The strongest feedback concerns information hierarchy and task clarity, not a shortage of features.

For the running route planner, prioritize a compact planning form, one explained route recommendation, and focused directions. For the proposed gait product, apply the same principle to **record -> repeat -> compare**. Do not combine both products into a larger home dashboard.

The [pose-based proposal](benchmark-proposal.md) remains the latest product direction. This review does not reverse that decision or establish demand for either direction. Improve the existing planner if it remains the submission/demo target; carry the interaction lessons into the gait product without making a route-planner expansion a prerequisite.

## What the evidence supports

I inspected both rendered PDF pages and their extracted text, then compared the comments with the current source and the November 17 native screenshots. This is a document/code review, not a new live usability test.

The PDF contains **nine paired feedback rows**: eight on page 1 and one on page 2. The opening comments about filtering and a tutorial belong to the same row. There are no respondent identifiers, scores, test tasks, or build/version dates. Row counts below describe this small feedback set; they are not population estimates or verified counts of distinct people.

- **7 of 9 rows explicitly describe crowding, overload, or too much information:** F1, F2, F4, F5, F6, F7, F8. F3 separately calls the directions small and long.
- **4 of 9 mention onboarding, a tutorial, or help:** F1-F4, including the praise column in F4.
- **5 of 9 acknowledge the colors positively:** F2, F3, F5, F8, F9; F9 is qualified praise.
- Rest preferences, backrests, customization, and user agency receive repeated praise. These are capabilities to make easier to understand, not remove wholesale.

The feedback explicitly describes routes and resting points. It supplies **no direct evaluation of pose recording, joint analysis, or before/after gait comparison**. Praise such as “helpful” or “novel” is encouraging, but the attachment does not demonstrate recurring use, reliability outside campus, or willingness to pay. References to older adults and families are peers' audience suggestions, not evidence that those people tested it.

Treat suggestions inside the attachment as proposals to evaluate. A request for more tabs, login, or the fastest route does not become a product requirement merely because it appears in the document.

## Feedback ledger

IDs follow the visible rows, top to bottom. Summaries are paraphrases unless quoted.

| ID / page | What worked | Friction or suggestion | Assessment and response |
|---|---|---|---|
| F1 / 1 | Nice UI, clear problem, useful product, simple use, APIs | Filtering; introductory tutorial; too much on screen | Address overload first. Existing category filters do not solve the mixture of tasks on the home screen. Test contextual guidance after simplifying it. |
| F2 / 1 | Distinctive resting-point idea, relevant features, colors | Less information per page; group features; fewer words and more visuals | Strong support for separating destination browsing from route setup. Use diagrams to clarify a decision, with text equivalents. |
| F3 / 1 | Restrained colors, cards, bench-distance routing | Example route/help; directions are small and long; larger cards | Add a focused direction card. Making every item a large card in the same long list would preserve much of the problem. |
| F4 / 1 | Audience empathy, customization; interest in onboarding and weather | Minutes instead of feet; explicit start/destination labels; less cognitive load | Adopt literal labels now. Prototype time input with disclosed pace assumptions. Interest in weather is not evidence to prioritize weather optimization. |
| F5 / 1 | Colors, flexibility, backrest details, intuitive directions | Crowded text; larger map or Google Maps handoff | Offer a full-screen map and shorter summaries. External routing needs a clear explanation that it can change the planned path and stops. |
| F6 / 1 | Thoughtful features and control over walking preferences | Opening page did not look recognizably like a route form | Highest-priority comprehension issue. Put From, To, and rest preferences ahead of a large decorative introduction. |
| F7 / 1 | Interesting, novel idea for a specific audience | One best/fastest route, alternatives behind a button | Adopt one primary result plus accessible alternatives. Choose by the user's stated preferences; fastest is not inherently the best match. |
| F8 / 1 | Useful concept, attractive colors/layout | Overwhelming screens; a live view containing only essential directions | Prototype a focused guide first. Automatic location-aware navigation is a separate engineering commitment. |
| F9 / 2 | Thorough concept, nuanced options, some color consideration | Favorites, landing-page revision, more tabs, possible login/profile, persistent header/back controls | Improve saved-walk discovery and navigation context. Keep two task-based tabs. Defer accounts and extra destinations until there is a demonstrated need. |

Two apparent contradictions are useful. A person can like the palette while struggling to locate the task. F1 can describe the app as simple while requesting a tutorial. Visual appeal, individual controls, and the overall workflow are different aspects of usability. F9's “vibe coded” description is subjective; the actionable concern is the page's hierarchy and loss of context, not its presumed authorship.

## What is already present, and what still needs work

| Area | Current evidence | Implication |
|---|---|---|
| Filtering | The planner has search, four category filters, grouped places, and an eight-item initial list. [Planner source](../../mobile-app/src/app/\(tabs\)/plan/index.tsx) | The next move is better placement and default visibility, not automatically another filter. The feedback's unspecified “data” could also mean route details; test this. |
| Home hierarchy | A large hero precedes origin selection, destination browsing, arrival choices, and rest settings on one scroll. A disabled planning action remains pinned. [Home screenshot](assets/design/natural-type-home.jpg) | The updated type and palette have not resolved task density. Rest settings occur below the destination list. |
| Labels | Numbered steps already have “Set off from” and “Head towards”; the empty origin is “Your trailhead”; the tab is “Wander.” | This partly addresses the numbered-input criticism. “Starting point,” “Destination,” and “Plan” would make functional controls more literal while retaining warmth elsewhere. |
| Saved walks | Saving, a My walks tab, local persistence, and “Re-plan for today” already exist. [Saved detail source](../../mobile-app/src/app/\(tabs\)/saved/[id].tsx) | The favorites request may reveal discoverability or a missing pin/repeat shortcut. Do not rebuild saving or require an account to use it. |
| Navigation | Detail screens have stack headers/back controls; the planner root hides its header. | Preserve the existing behavior. Add compact task context when the home hero scrolls away; a large logo on every screen is unnecessary. |
| Directions | A rest-stop timeline, an embedded map, optional turn-by-turn text, and whole-route read-aloud exist. [Steps source](../../mobile-app/src/app/\(tabs\)/plan/steps.tsx) | This is a planning view, not a focused walking guide. The turn instructions remain a list when expanded. |
| Time | `walkMinutes` uses 220 ft/min; the preference helper uses a 150-264 ft/min illustration. [Units source](../../mobile-app/src/services/units.ts) | These are not personal pace measurements. Merely replacing the unit label with minutes would misrepresent the calculation. |
| Coverage | The implemented planner uses a Stanford place catalog and external walking routes. [App documentation](../../mobile-app/README.md#running-the-existing-route-planner) | Keep the supported area visible. A clearer UI does not make seating coverage universal or confirm a seat's current availability. |
| Typography | Lora headings and Source Sans 3 body text replaced handwriting; native screenshots include a 150% text check. [Design review](benchmark-design-review.md) | Keep this foundation. Readability feedback still calls for hierarchy and content changes; it does not justify another font replacement by itself. |

The attachment's build is unknown. “Already present” means present in the inspected code, not proof the reviewer missed a feature or that a later change has solved the issue.

## Proposed route-planner experience

### 1. Make planning recognizable immediately

Use a compact Benchmark heading, one concrete purpose line, and a familiar form:

```text
Benchmark                         Help
Plan a walk with places to pause
Stanford campus

Starting point   [Choose a place       >]
Destination      [Choose a place       >]
Rest preferences [Your current choice  >]

[Find a route]

Recent walk: [Name]  [Plan again]

Plan                         My walks
```

Destination selection opens its own searchable sheet/screen with the existing filters. Rest preferences open a separate editor; the form always displays a concise summary of the active settings. Preserve selections when going back. Avoid silently applying an unexplained walking limit or changing a user's requirements to obtain a result.

For first use, offer a skippable **Try an example** with an explicitly labeled sample route. Let people learn by completing the same task they will later perform themselves. Add short help at the relevant control; do not make a mandatory slideshow compensate for a confusing main screen. W3C's cognitive-accessibility guidance recommends concise instructions near the task and familiar, clearly identified controls. This is design guidance, not a claim of WCAG conformance. [Step-by-step instructions](https://www.w3.org/WAI/WCAG2/supplemental/patterns/o4p07-step-instructions/) · [Understandable controls and page purpose](https://www.w3.org/WAI/WCAG2/supplemental/objectives/o1-understandable/)

Keep moss green, parchment, and quiet glass on navigation controls. Reduce the hero's height and decorative competition. Keep practical text on opaque cream surfaces. Review at large text sizes before deciding any content must fit above a fixed fold.

### 2. Explain one primary route, retain the alternatives

Lead with the route's distinguishing tradeoff: **“Shorter stretches between planned rests; a longer walk overall.”** Show the longest stretch, total distance, and mapped rest count. Put the detailed explanation and full comparison behind explicit actions.

Candidate selection should be transparent:

1. Consider only returned routes whose evaluated stretches meet the current preference and whose counted seats satisfy the settings.
2. Among these candidates, prefer the shorter total walk, retaining the other option under **Compare alternatives**. Explain the basis; do not imply a global optimum from a bounded search.
3. If none qualifies, say **“No route found within your rest preference.”** Offer a different destination or an explicit settings edit. Over-limit options remain labeled as such.
4. If the search is incomplete, keep that status visible. A selected candidate does not mean alternatives were exhaustively checked.

Preserve “mapped seating; availability unconfirmed” beside the decision. Detailed provenance can be expandable, but consequential uncertainty cannot disappear into Help.

The current [route view model](../../mobile-app/src/features/planner/viewModel.ts) also merits a copy correction: “you won't need a pause” infers a person's needs from a distance setting, and “there's no bench” overstates what a direct route with no planned stops establishes. Prefer **“Within your chosen distance; no rest stop planned”** and **“Longer than your chosen distance; no rest stop planned.”**

### 3. Separate preparation from following directions

Prototype a **Walk guide** that displays one large turn instruction, distance to that turn, the next planned rest stop, and access to the full map. Keep **Next step**, **Previous**, **Read this step**, and **All steps** easy to find. Preserve route warnings and progress when leaving this view.

Initially make advancement explicitly manual. A manual guide can reduce reading load using existing route steps without claiming to know the person's location. Do not label it “live” or auto-advance until location permissions, position accuracy, off-route behavior, foreground/background operation, battery use, and interrupted sessions have been tested. Do not tell someone they have arrived at a bench solely because an uncertain GPS fix is nearby.

A full-screen version of the existing map preserves the app's route. Google Maps links are an optional handoff: Google documents that they need no API key, but waypoint support and navigation vary by platform. **Inference:** because the link requests Google's directions rather than exporting the exact openrouteservice path, it cannot promise the same route or rest spacing. Label it “Open destination in Google Maps” or clearly explain the re-routing; never imply the current rest plan is preserved. [Google Maps URL documentation](https://developers.google.com/maps/documentation/urls/get-started)

### 4. Make preferences natural without inventing precision

Test **“About how long would you like to walk between rests?”** with a Minutes / Distance choice. Retain distance for people who know it and an **I'm not sure** path that does not pretend a personalized limit has been established.

Time becomes route distance only through a pace assumption: `distance = pace × time`. Make that assumption visible and editable before using it to label a route a match. Treat uncalibrated minutes as an approximate planning preference, not a measured capacity. A separately tested personal pace estimate might later improve this, but a compulsory walking test would introduce substantial first-use friction. Do not infer endurance from a short pose clip or joint angles.

This idea is promising but less ready to ship than literal labels and simpler screens. Prototype comprehension first, then decide whether time input helps enough to justify the additional estimation logic.

### 5. Make repeat use easier

Move a recently saved walk and **Plan again** near the home task. In My walks, add pinning only if people need to distinguish frequent routes from a larger history. Retain the saved snapshot and explicitly refresh it for a new trip; a favorite is not a verification that seats are still available.

Keep **Plan** and **My walks** as the two primary destinations. A small preferences/help entry is sufficient for settings. Add login only when a useful account-dependent capability, such as optional cross-device backup, warrants the friction.

## Creative directions for the gait product

These ideas carry the feedback's lessons into the current proposal. They are hypotheses, not features requested or validated by the reviewers. The proposed distinction is an easier repeatable comparison workflow; this review makes no claim that pose overlays or paired video are inventions.

| Idea | Concrete problem and interaction | Why it is promising | First experiment / constraint |
|---|---|---|---|
| **Remember my setup** | People cannot easily recreate a useful recording. Save a setup reference image, phone/lens orientation, walking direction, and a short placement note. Next time, show that reference alongside a simple framing cue. | Makes “Repeat my benchmark” a practical action and reduces failed recordings. It gives pose estimation a quiet supporting role. | Have people recreate the setup on another day without assistance. A reference image helps framing; it does not establish exact camera geometry or calibrated distance. |
| **Compare one step** | Scrubbing two long clips is tedious. Suggest a usable straight segment, pair it with the reference, and offer a shared scrubber with an optional selected-joint highlight. | Replaces an overwhelming metrics dashboard with an inspectable moment of personal change. This should be the principal result screen. | Compare task time and comprehension against two ordinary phone videos. Default to actual-speed replay; label stride alignment explicitly and allow manual segment selection. |
| **Keep the question with the clip** | An interesting recording loses meaning when its context is forgotten. Let someone bookmark a moment and add “What I noticed” or “What I want to ask.” Offer a previewable comparison export. | Creates a useful personal record even when numerical measurement is unavailable, and gives someone a reason to revisit it. | Ask users to retrieve a prior observation a week later. Sharing remains optional; solo use requires neither a clinician nor a second data contributor. |
| **Repeat a familiar walk** | A list of routes says little about how the same outing felt over time. Optionally attach a brief self-report and context to a named familiar walk, without requiring a mapped bench inventory. | Could connect the walking journal to everyday experience using a person's own history. | Test only after the core comparison loop earns reuse. It could easily become a second product; do not infer a gait change from self-report or varied route conditions. |

**Recommended combination:** Remember my setup + Compare one step. Add a single optional note after recording. Defer a broad history dashboard, automatic gait coaching, continuous voice chat, and route/pose integration until this small loop works.

MediaPipe documents landmark detection for images/video and native mobile examples, making local capture assistance and replay plausible prototype directions. It does not establish that these product ideas accurately measure change. Use its capability as a starting point and retain the [implementation guide's validation gates](benchmark-implementation-guide.md). [Google Pose Landmarker](https://developers.google.com/edge/mediapipe/solutions/vision/pose_landmarker)

One person should be able to capture, save, repeat, and compare their own recordings locally, with a bundled model and usable clip-only fallback. That removes a dependency on crowd-sourced places or another person's data. Engineering validation still needs representative test recordings and independent checks; solo product use does not eliminate validation work.

The name **Benchmark** continues to fit: the person creates a reference and returns to it. Avoid scores that equate faster, more symmetric, or more visually similar movement with improvement. The useful outcome is a clearer comparison and remembered context.

## Priorities and decisions

Effort estimates below are relative, not delivery promises.

| Priority | Change or experiment | Evidence / expected benefit | Effort and dependency |
|---|---|---|---|
| P0, existing planner | Compact form; literal labels; destination and preference editors | Addresses the dominant overload pattern and F6's inability to identify the task | Medium; reuses existing search/state |
| P0, existing planner | Primary route with an explained preference-based choice; correct overconfident copy | Reduces comparison burden without overriding the user's requirements | Medium; explicit selection policy and incomplete/no-match states |
| P1, existing planner | Manual Walk guide and full-screen map | Addresses F3/F5/F8 without immediately adding GPS infrastructure | Medium; retain all-steps alternative and accessible navigation |
| P1, existing planner | Visible repeat-walk shortcut; compact persistent task header | Reuses capabilities requested by F9 | Small; preserve snapshots and drafts |
| P1, research | Contextual first-use help and time-input prototype | Repeated onboarding feedback; single but plausible units observation | Small prototype; time estimates require separate logic before shipping |
| P0, next-product discovery | Solo setup repetition and paired replay | Tests the central risk in the current gait proposal | Medium prototype; capture integration and independent usability evidence |
| Later | Automatic navigation, weather optimization, cloud accounts, many filters, more tabs | Insufficient evidence that these solve the dominant problem | Additional services, permission flows, or maintenance |

For a near-term planner revision, do the first two rows before adding capabilities. For the gait implementation, begin with the discovery row and reuse the shared visual/accessibility work. The nine peer rows do not justify committing to both roadmaps simultaneously.

## How to test whether the revision helps

Use a small formative round with 5-8 people who actually plan walks around rest preferences, plus a separate round with people who already have a reason to record their walking. Do not substitute only classmates for either audience. These are usability samples, not statistical validation of demand or measurement accuracy.

| Task | Observe | Proposed acceptance signal |
|---|---|---|
| Open the planner without explanation | Can the person explain its purpose and locate the starting action? | Most identify both in about 10 seconds; record every hesitation |
| Plan a walk with a stated rest preference | Assistance, backtracking, completion time, interpretation of defaults | At least 4 of the first 5 complete unaided; compare against the current layout on a different, equivalent task |
| Choose between a shorter route and one with shorter rest gaps | Whether the recommendation matches the stated preference | Each participant can explain the choice and understand that mapped seating is unconfirmed; any contrary interpretation requires revision |
| Follow several directions while stationary, then in a suitable walking trial | Wrong taps, rereading, loss of place, accessibility | Identify the current instruction and next rest without searching the full list; distinguish manual progress from live location |
| Return to a saved walk | Discovery and understanding of freshness | Find it unaided and understand that refreshing does not verify seat availability |
| Interpret a minutes preference | Meaning of estimate, assumed pace, and rest limit | Explain the estimate correctly; do not ship a “fits” claim if users mistake it for a personal guarantee |
| Repeat a pose recording on another day | Independent setup, usable footage, assistance, abandonment | Clear improvement over ordinary recording on an equivalent task; use failures to redesign setup before adding metrics |
| Compare two recordings | Review time, ability to recover original-speed playback, useful observation | Better comprehension or less effort than ordinary clips, without interpreting a visual difference as a diagnosis |

Where comparing prototypes, vary their order and use equivalent tasks so prior practice does not masquerade as a design improvement. Treat numerical targets as provisional team goals, not results achieved by this review.

Include large system text, VoiceOver/TalkBack, reduced transparency, permission denial, no route match, incomplete results, offline saved content, and unusable pose footage. Observe recovery as well as the happy path. For the gait direction, follow up after a week: the decisive product question is whether someone independently returns to make or review another comparison.

## Review boundaries

- The source PDF was preserved byte-for-byte, and both pages were visually inspected.
- Current code and existing native screenshots were used to distinguish missing functionality from discoverability issues. No fresh device session or performance measurement was run for this review.
- Primary technical/accessibility sources were checked for the specific claims linked above. No new reliability, clinical accuracy, or demand claim is made.
- The current product proposal and implementation guidelines remain authoritative for product direction; this document records recommendations awaiting selection and testing.
