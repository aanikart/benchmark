# Benchmark Demo Script and Recording Guide

**Team 18 · CS 147L · Prepared December 6, 2026**

## The story to tell

Benchmark helps someone planning a campus walk answer a practical question: how far will I walk before I can rest? Demonstrate one journey from choosing a rest preference to comparing paths, following a guide and keeping a useful note. Use voice and failure handling to show how the app supports that journey.

This script follows the current five-page sprint report. Its main focus is bench discovery and walking routes. The delivered playback interface does not include pose estimation. The report's recorded test results are evidence from that verification run, not results of a new demo rehearsal.

## Running order

**Target: 7 minutes 30 seconds.** The spoken passages leave time for taps, transitions and brief app audio. Treat this as a proposed edit, not a measured recording length. Rehearse once with a timer and retain the final ten seconds as a buffer.

- **00:00–00:35 · Scene 1:** The walking problem and app identity.
- **00:35–01:00 · Scene 2:** Sprint 1 baseline and the feedback behind Sprint 2.
- **01:00–01:45 · Scene 3:** Rest preferences and bench discovery.
- **01:45–03:05 · Scene 4:** Compare routes and expose an unmet preference.
- **03:05–03:45 · Scene 5:** Follow a manual instruction and save the plan.
- **03:45–04:25 · Scene 6:** Ask a spoken question grounded in the map.
- **04:25–05:15 · Scene 7:** Show missing seat information and offline routing.
- **05:15–06:15 · Scene 8:** Record a dated note and back it up selectively.
- **06:15–07:00 · Scene 9:** Explain the engineering and verification evidence.
- **07:00–07:20 · Scene 10:** Return to the user benefit and scope.
- **07:20–07:30:** Closing card and timing buffer.

## Presenter and operator

One person can narrate and operate the app. If two people present, one can own scenes 1–5 and the other scenes 6–10; make the handoff while returning to Plan. These are presentation roles, not claims about who implemented particular features. Add individual contribution credits only after the team verifies them.

Record short takes at scene boundaries. Keep each interaction and its result together; label prerecorded evidence and time compression. Read only the passages marked **Say**, not the operator instructions.

<!-- pagebreak -->

## Before recording: choose a runtime

**Preferred for the offline segment:** the existing ARM64 Android classroom preview. Its app code, fonts, campus paths and maps are bundled, so it can demonstrate a new route with the API stopped. Use a compatible emulator or Android device and confirm that this installed build matches the report before recording.

From the repository root, prepare the preview using the documented commands:

```sh
cd mobile-app
nvm use
adb install -r ../output/android/benchmark-sprint2-arm64.apk
adb reverse tcp:8787 tcp:8787
BENCHMARK_API_HOST=127.0.0.1 npm run dev:api
```

Open **Benchmark USB**. The live API needs the existing server-only `ORS_API_KEY` and `OPENAI_API_KEY` in `mobile-app/.env`. Keep credentials off screen. Do not move these keys into public Expo variables. The USB preview's network features require the forwarded connection; the standalone offline demonstration does not.

**Expo alternative:** from `mobile-app`, select Node 22.23.3, run `npm ci` if dependencies need installing, then run:

```sh
npx expo start
```

Press **w** for Expo web, or use SDK 58-compatible Expo Go. Confirm **Using Expo Go** before scanning. If needed, restart with `npx expo start --go`. Browser microphone capture needs localhost or HTTPS. Expo web and the native Expo Go client are different runtimes; identify the one shown in captions. Finish source edits and restart Expo before recording to avoid the documented hot-reload race.

## Prepare selected-note backup

The report verified a local Supabase instance; its configured hosted project failed DNS. Use a working, rehearsed local project for scene 8, or take the explicit fallback on page 8. Do not describe local verification as a hosted deployment.

With Docker running, use a separate terminal in `mobile-app`:

```sh
# Only if this checkout has no Supabase CLI config yet:
npx supabase init
npx supabase start
adb reverse tcp:54321 tcp:54321
```

For the included Android preview, use the documented local project/key configuration. Expo uses its own public Supabase URL and publishable/anon key from `.env`; restart it after changing configuration. Confirm that the migration has applied and sign in with a disposable demo account before filming. Follow `mobile-app/supabase/README.md` for project setup. Never display account passwords, keys or unrelated records.

**Stage the distance control:** it uses **+ / −** in 0.01-mile steps, not text entry. Before filming scene 3, set 0.24 miles so one **+** tap reaches 0.25. Scene 4 needs sixteen **−** taps to reach 0.09; shorten that repetition in the edit with a caption.

<!-- pagebreak -->

## Rehearsal state and capture checklist

Use a dedicated demo profile so reset steps cannot erase personal records. Reopen onboarding through **How it works** instead of clearing app storage. Keep the device in portrait orientation and capture text at a readable size. Allow microphone permission during rehearsal, check the recording includes app audio, and silence unrelated notifications.

### Main route and preferences

- **Starting point:** Coupa Cafe; select the intended mapped campus result, using the same arrival point throughout the take.
- **Destination:** The Burghers of Calais.
- **Initial rest preference:** 0.25 miles; mapped backrests and armrests optional; exclude picnic tables. This is an illustrative preference, not a recommendation for a person's health.
- **Strict preference:** 0.09 miles, used to demonstrate an unmet request. Restore 0.25 before continuing the guide.
- **Bench discovery landmark:** Green Library. Use the Finder's temporary **Backrests** filter, then clear it; leave the global seat requirements unchanged for the route comparison.

Run the route once before filming and write down the actual total distance, longest stretch, source and warning state. The report's live example was approximately 0.36 miles direct and 0.37 miles via a bench, with the longest stretch reduced to 0.19 miles. Those figures are historical evidence, not guaranteed output for the next request. Its test preference was approximately 0.093 miles, so both routes exceeded it.

If the main route does not produce two candidates, inspect the settings and source. Rehearse another supported pair if needed and name it accurately. Never read the report's figures over different live results or call a route a match while its warning remains visible.

### Saved data and service checks

- Save the plan as **Demo · Coupa to Calais**. Choose **Decide later** for the return arrangement, keeping this example as a one-way plan.
- Prepare one clearly labeled synthetic walk entry: **DEMO · Campus walk observation**, dated on the recording day, with the note **Demo scenario: I would choose a shorter stretch next time.** A demo confirmation is illustrative, not evidence that a real walk happened.
- Sign in to local Supabase beforehand. Verify that the entry can reach **Backed up** and appear under **Check cloud backup**. Remove only disposable duplicates through the normal interface.
- Test the spoken question **“Where is a bench with a backrest near Green Library?”** once. Note the returned landmark, seat and straight-line distance.
- Rehearse one new offline route request. Stop the separate API, disable external connectivity, and choose an unqueried supported pair or arrival point. Keep the app open. Merely reopening a cached result does not prove offline route calculation.

Capture the main walkthrough, spoken answer and database result while services are available. Record the offline insert last, then restore connectivity. Save a genuine successful take of network-dependent interactions in case a later take fails.

<!-- pagebreak -->

## Scenes 1–3: establish the task

### Scene 1 · 00:00–00:35 · Why Benchmark exists

**Show:** Launch Benchmark, briefly capture the custom icon/splash, then settle on Plan. Keep the title and **Find a bench** action visible. If a first-run sheet blocks Plan, dismiss it and reopen it in scene 3.

**Say:**

> Imagine planning a campus visit when the distance between places to sit matters as much as the distance to your destination. Benchmark lets you choose how far you would prefer to walk between rests, then compare routes using mapped seats. We'll plan a walk from Coupa Cafe to The Burghers of Calais and see what changes when we include a bench.

**Hold:** Leave the Plan screen unobstructed for two seconds. A short caption can read **Campus walking plans with rest preferences**. Present the scenario as hypothetical; do not imply that it came from a completed participant study.

### Scene 2 · 00:35–01:00 · What changed between sprints

**Show:** Briefly show page 1 of the sprint report, highlighting the beta capabilities and feedback counts, then return to the current app. Label the insert **Sprint 1 baseline and peer feedback**.

**Say:**

> Sprint 1 delivered place search, walking-route comparison and locally saved outings. Peer feedback then gave us a clear direction: seven of nine responses described crowding or overload, and four mentioned help or onboarding. Sprint 2 brought bench discovery forward and made the next planning decision easier to find.

**Hold:** Show the feedback counts while they are spoken. Do not label the current interface as a recording of the November beta.

### Scene 3 · 01:00–01:45 · Set preferences and discover a seat

**Do:** Open **How it works → Set my rest preferences**. Choose **Distance** and use **+ / −** to reach **0.25 miles**. Leave backrest and armrest requirements off, exclude picnic tables and tap **Save preferences**. Open **Find a bench**. Tap the **Find benches near** landmark selector, choose **Green Library**, then enable the Finder's **Backrests** filter. Open a matching row and show its details. Return to Plan for the next scene; this discovery example is separate from the Coupa-to-Calais route.

**Say:**

> I'll start with a preference of a quarter mile between rests. Bench discovery can also filter for documented seat features. Here I'm browsing around Green Library and looking for a mapped backrest. The list identifies the landmark and labels these distances as straight-line estimates. Opening a seat shows what the map records, while access and current availability remain unconfirmed.

**Check:** The selected landmark and mapped backrest must be visible. The text filter only narrows listed names; use the landmark selector to change the reference location. Capture the seat detail's route-planning action, but do not take that branch during this main-route demo.

<!-- pagebreak -->

## Scenes 4–5: make and keep a route decision

### Scene 4 · 01:45–03:05 · Compare the meaningful tradeoff

**Do:** On Plan, set **Starting point** to Coupa Cafe and **Destination** to The Burghers of Calais. Confirm the initial 0.25-mile preference and optional seat support. Tap **Find a route**, then **Compare routes on the map**. Switch between **Direct walk** and **Via seating**. Pause on each option's total and longest stretch. Close the map, return to **Rest preferences**, save **0.09**, and reopen or recalculate the comparison as the interface requires. Show the warning, then restore **0.25** and return to the comparison.

**Say:**

> The useful comparison is the longest stretch without a planned rest, alongside the total walking distance. In the report's live example, adding a bench changed the total from about 0.36 to 0.37 miles, while reducing the longest stretch to about 0.19 miles. The values on today's screen are the ones we would use to decide. Switching routes on the map makes the extra walking and planned stop visible before committing to a guide.
>
> Now I'll tighten the preference to 0.09 miles. If both options exceed it, Benchmark keeps that problem visible. A route with a bench can still be too long between rests. I'll restore the earlier preference before continuing.

**Check:** Read the current values if they differ, replacing the historical-example sentence during rehearsal. Do not infer a match from rounded numbers alone. If both options still exceed 0.25, say so and demonstrate an explicit choice with the warning visible, or use the rehearsed matching preference. Do not quietly change the user's needs to produce a green result.

**Edit note:** The 80-second slot includes selection and recalculation time. Shorten search typing in the edit if necessary, while preserving the change of preference and its resulting warning in sequence.

### Scene 5 · 03:05–03:45 · Guide at the user's pace

**Do:** Choose the intended route using **Use this route** in the map, or its **Open walk guide** action. Show the first instruction, tap **Next step**, then **Previous**. Tap **Read this step**, allow a brief excerpt, and stop playback before resuming narration. Show the next planned rest. Tap **Save plan**, enter **Demo · Coupa to Calais**, choose **Decide later** for the return and save. Confirm the plan appears in **My walks → Plans**.

**Say:**

> The guide presents one instruction at a time, with the next planned rest close to the main action. I can read a step aloud or move backward if I need to check it again. Progress follows these controls; the app is not tracking my position. Saving keeps a reusable plan and its return arrangement without marking the walk as completed.

**Check:** Allow the progress animation to settle after each tap. Never describe this as GPS navigation. A walking return triggers a separate route calculation, so include that request only if you have budgeted time to show it.

<!-- pagebreak -->

## Scenes 6–7: voice and honest failure handling

### Scene 6 · 03:45–04:25 · Ask for a useful fact

**Do:** Return to Plan and open **Ask the walk guide → Record a question**. Wait for **Listening to your question…**, then ask **“Where is a bench with a backrest near Green Library?”** Tap **Send question**. Let the result appear, show the named landmark and seat, then use **See bench details** if time permits. Let app speech finish or stop it before narrating.

**Say before speaking to the app:**

> A spoken question can help when I know what I need but don't want to navigate several controls. I'll ask for a bench with a backrest near Green Library.

**Say after the result:**

> The Realtime model interprets the question, and the app builds the answer from its campus catalog and current planning state. The result names its reference landmark and distinguishes straight-line distance from walking distance. It can take me to the seat's details without claiming the seat is available.

**Check:** Voice capture sends after **Send question** or the 15-second limit. This is a short recorded question, not an always-listening conversation. If recording or interpretation fails, use the fallback on page 8 and identify the tapped-question path accurately.

### Scene 7 · 04:25–05:15 · Keep useful behavior when data is missing

**Do, first insert:** In **Find a bench**, enable the temporary **Armrests** filter with no text search. Show the empty state and its explanation. Then use **Clear search and filters**. If armrests were set as a global requirement instead, use **Edit rest preferences** to remove that requirement explicitly.

**Say:**

> Missing map information should not become an invented seat feature. This catalog has no eligible seat with documented armrests, so that request produces an explanation rather than a misleading match.

**Do, second insert:** Show the rehearsed standalone Android app with the API stopped and external connectivity unavailable. Submit a new supported campus route and show the downloaded-path source label. Keep any limitations visible. Open **Ask the walk guide** and tap **What are my rest settings?** to show an offline answer. Restore connectivity after recording.

**Say:**

> With the service unavailable, the standalone app can calculate a campus route using downloaded connected walking paths. This is a new calculation, not just a saved route reopening. The tappable guide questions also remain available offline. Spoken interpretation needs a connection, and the downloaded map still cannot confirm closures or whether a bench is occupied.

**Check:** Turning on airplane mode alone may leave USB-forwarded APIs reachable. Stop the separate API too. Do not claim offline routing unless the new request actually uses downloaded paths. If armrest data has changed, narrate the actual result and use the recorded report only as labeled historical evidence.

<!-- pagebreak -->

## Scenes 8–10: retain value and show the evidence

### Scene 8 · 05:15–06:15 · Separate a plan from a walk record

**Do:** With connectivity restored, open **My walks → Add a walk entry**. Label it as a synthetic demonstration. Select **I took this walk**, enter the prepared title, date and note, then **Save walk entry**. Show it under **Walk entries**. Open **My walks → Back up walk notes**. While signed in to local Supabase, find this entry under **On this device** and choose **Back up these notes**. Wait for **Backed up**, then use **Check cloud backup** to show the stored note.

**Say:**

> My walks separates plans from dated observations. This is a clearly labeled demo entry; in normal use, the person confirms that they took the walk and records what they noticed. Signing in does not upload the journal automatically. I'll select this note for backup, wait for the server acknowledgement, and read the cloud copy back. We're demonstrating local Supabase here. Videos and route plans are not included in this backup.

**Check:** Do not call **Waiting to back up** a success. Keep typing short and demonstrate one selected note. Authentication should be rehearsed beforehand, with credentials outside the recording. If backup is unavailable, retain the local entry and use the exact fallback wording on page 8.

### Scene 9 · 06:15–07:00 · Explain the depth behind the interaction

**Show:** Use report page 4's component flow for roughly half this scene and page 5's verification summary for the rest. Label both **Recorded implementation evidence · December 6, 2026**. Zoom into readable sections rather than showing an entire page in a phone-sized frame.

**Say:**

> Online routes come from openrouteservice; the offline planner searches connected OpenStreetMap paths. Both evaluate the gaps between eligible rests. Review caught an isolated path near Hoover Library, which led to a fix that finds a connected approach within the permitted distance. We also clarified distance labels and corrected Android launch and microphone issues.
>
> The report records 226 passing tests across 29 suites, live routing and voice checks, and local Supabase ownership and conflict tests. The standalone Android APK was installed on an emulator. Physical-device accessibility walkthroughs remain open, and an iOS export is not an installed iOS build.

**Check:** These are reported results, not tests executed during this take. Do not turn the test count into an accuracy, availability or usability guarantee.

### Scene 10 · 07:00–07:20 · Close on the decision

**Show:** Return to the saved plan or its map comparison, with the planned stop and longest stretch visible. Finish on the Benchmark mark and verified team credits.

**Say:**

> Benchmark makes the rest opportunities along a campus walk part of the planning decision. Sprint 2 made those choices easier to understand and added ways to recover when a request or connection cannot be satisfied. The person can inspect the tradeoff, keep the plan and return to their own notes.

<!-- pagebreak -->

## Recovery instructions during filming

### Voice cannot connect or misunderstands the landmark

Cancel the request instead of spending the scene on repeated retries. Set the intended starting landmark if needed, then tap **Where’s the nearest bench?**, **Which route fits my rests?** or **What are my rest settings?** The nearest-bench shortcut uses the current origin and settings; it does not reproduce an arbitrary spoken landmark request automatically.

**Say:** “Spoken interpretation is unavailable in this take. The same guide provides tappable questions using the current plan and downloaded places.” A successful prerecorded voice take may be inserted if clearly labeled. A quick-question result is not evidence of a successful live model request.

### Routes change, arrive slowly or use the offline source

Read the visible source and distances. If the app falls back, identify the result as downloaded-path routing. If two candidates are unavailable, show the current limitation and use report page 4 as a labeled previous live example. A shortened wait should have a caption such as **Request wait shortened**; do not use an edit to suggest measured low latency.

### Backup fails or remains pending

Keep the note visible with its local/pending status. Use the available retry once if appropriate, then move on. **Say:** “The note is saved on this device, but this backup has not been acknowledged. The report documents successful local Supabase checks; this take does not establish a hosted deployment.” Never relabel a pending state or a mock result as a successful server write.

### Expo or the network interrupts the take

Stop filming, finish any source edits, restart Expo and reopen the same screen. For QR problems, confirm Expo Go mode and SDK compatibility. For an offline segment, prefer the installed Android preview rather than attempting to launch Expo Go without Metro. Keep any earlier successfully recorded service result clearly identified.

## Optional inserts if the recording budget permits

- **A bench cannot be used, 30–45 seconds:** On a selected route, open its planned seat and choose **What if I can't sit here?** Return to the comparison and show the recalculated rest gap. Explain that this excludes a stop for preview; it does not report a closure or establish a new route. Restore it with **Bring this pause back** before saving. Rehearse this before adding it to the main cut.
- **Repeat a personal observation, 20–30 seconds:** Open a plan with an explicitly linked dated walk entry and show the prior-note reminder. Demonstrate keeping or reviewing preferences; do not imply that the app infers walking capacity from the note.
- **Local recording, 30–45 seconds:** Open **My walks → Local check-ins**, replay a labeled demo clip and show a saved moment or setup note. Describe manual playback and observation only. Do not introduce pose tracking or gait scores.

The core cut already reaches about seven and a half minutes. These inserts should replace another segment or belong in a separate appendix; adding every optional feature will dilute the walking scenario.

<!-- pagebreak -->

## Final edit and adversarial review

Watch the assembled video once without narration, then listen once without the picture. The visuals should demonstrate each claimed behavior, and the narration should explain why the decision matters without requiring tiny labels to carry the story.

### Questions the final cut must survive

- **Does the user problem stay visible?** Keep the longest stretch and rest preference prominent; shorten feature tours that do not support the walking decision.
- **Can a reviewer trace the same walk?** Label the Green Library discovery and voice examples separately from the Coupa-to-Calais comparison. Do not reuse a guide screenshot from another route as though it belongs to this one.
- **Do the numbers agree with the screen?** Use the current totals or label the report's historical example. Preserve over-limit warnings and distinguish straight-line, routed and approach distances.
- **Is offline behavior actually demonstrated?** Show a new request using downloaded paths while the backend is unavailable. A cached map or saved plan alone is insufficient.
- **Is the voice result genuinely from voice?** Keep the spoken question and resulting answer together. Label quick-question substitutions and prerecorded inserts.
- **Is backup acknowledged?** Include both the success status and cloud readback if claiming a successful database round trip. State whether the project is local or hosted.
- **Does the guide appear to track a person?** Keep manual controls visible and retain the narration that progress follows button presses.
- **Are unverified capabilities implied?** Remove claims of medical guidance, guaranteed seat access, worldwide coverage, full-video analysis, completed human studies or an installed iOS binary.
- **Is the presentation legible?** Check captions, screen recordings and report inserts at normal playback size. Avoid music under spoken app output; do not overlap narrator and read-aloud audio.

### Improvements incorporated in this script

The demonstration follows one principal route instead of touring every screen. Separate landmarks are introduced explicitly, historical distances are not promised as live results, and the missing-armrest and offline cases have restoration steps. Voice and database demonstrations have truthful fallbacks. Optional recording features are kept outside the core cut so the final proposal remains clear.

### Source and implementation references

The primary source is [Benchmark Sprint 1 and Sprint 2](../output/pdf/benchmark-sprint-report.pdf), the five-page report: page 1 for the beta and feedback; pages 2–3 for the delivered flow; page 4 for route evidence; page 5 for verification and delivery limits.

Operator labels were checked against the current Plan, Bench Finder, preferences, comparison, walking guide, save-plan and journal components, plus `WalkGuide.tsx`. Runtime commands follow [the app README](../mobile-app/README.md); database setup and state meanings follow [the Supabase README](../mobile-app/supabase/README.md). These are preparation instructions, not a claim that a new app run or recording was performed while writing this document.

The [HTML sprint report](sprint-report.html) contains the source illustrations. The [project brief](final-project-instruction.pdf) is supporting course context; confirm any updated submission or video-length instructions before exporting the final video.
