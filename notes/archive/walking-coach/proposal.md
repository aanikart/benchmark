# Benchmark — find your walking gears

[Notes home](../../README.md) · [Archive index](../README.md) · [Current proposal](../../current/benchmark-proposal.md) · [Current implementation guidelines](../../current/benchmark-implementation-guide.md)

> Archived exploration; its recommendations and estimates are historical.

Product recommendation · 17 November 2026 · Research and design proposal, not an implemented feature or validated business.

**Direction update:** [Benchmark — see how your walking changes](../../current/benchmark-proposal.md) is the current primary recommendation following the request to incorporate pose estimation and make the name meaningful. This document preserves the earlier walking-coach exploration. Personal rhythm sessions remain a possible supporting feature; the interactive walking-gears concept illustrates this earlier direction.

## Decision

Revise Benchmark into a **personal walking coach for people who want walking to become their regular exercise**. It learns the rhythms a person describes as easy and purposeful, then helps them follow a short session with their phone in their pocket.

The promise: **“A walk that fits your time, at a rhythm that fits you.”**

Start with adults who spend much of their day sitting, already intend to walk more, and struggle to turn that intention into a manageable session. The concrete job is: “I have ten minutes. Help me choose and complete a walk I can comfortably repeat, without watching a timer or guessing how fast I should go.” This target is a product hypothesis, not a claim that we have interviewed these people.

This preserves gait as the central input while removing local place coverage from the product's critical path. Gait means the user's observed stepping rhythm here. The app does not infer joint mechanics, diagnose a disorder, or claim to measure overall gait quality from a phone pedometer.

## Why this problem is worth pursuing

Walking has a credible role as accessible exercise. The NHS explicitly addresses people who are unsure how fast to walk, how to start when inactive, and how to fit walking into daily life. Its Active 10 app already addresses walking duration and briskness. That establishes an existing behavior and a serious incumbent; it does not establish demand for Benchmark. [NHS walking guidance](https://www.nhs.uk/live-well/exercise/walking-for-health/)

There is also a plausible interaction mechanism: a small experiment involving 20 healthy young adults found that participants could coordinate their walking cadence with music at different tempos. This supports testing auditory pacing. It does not prove lasting adherence, therapeutic benefit, or appropriate targets for a broader population. [Perry et al., 2019](https://pubmed.ncbi.nlm.nih.gov/31509799/)

The opportunity is the gap between knowing that a walk would be useful and successfully carrying out a personally manageable one. Counting steps afterward does not by itself resolve that gap. Our hypothesis is that a time-bounded session, personal pace cues, and a useful memory of comfort can help. We must test that against a plain timer, rather than treating more features as evidence of value.

## Alternatives considered

These are product judgments, not measured market rankings.

| Direction | Concrete benefit | Main obstacle | Decision |
|---|---|---|---|
| Personal walking gears | Learn and repeat a manageable walk; follow pace changes without looking at a screen | Crowded category; native sensing and sustained usefulness must be demonstrated | Best first experiment: recurring use, measurable outcome, geographically independent core |
| Personal walking ETA | Estimate travel time using the person's actual pace | Routing coverage, hills, crossings, access restrictions, and arrival uncertainty still matter | Useful later possibility; recreates too much of the current dependency problem |
| Walking changes journal | Remember which walks felt harder and prepare a useful discussion record | Easy to imply medical conclusions; need strong evidence that people will log and use it | Promising separate research track, especially with clinicians; not the initial consumer product |
| Shared walks at different paces | Two people complete the same-duration session without competing on speed | Needs another participant; cadence coordination alone may not solve a strong enough problem | Possible social extension after individual retention exists |
| Camera-based gait assessment | Show walking mechanics visually | Capture setup, occlusion, validation, privacy, and interpretation | Too much measurement risk for the first useful product |

A simple walking timer is the minimal alternative. A fully validated gait assessment and coaching platform is the ambitious alternative. The proposed middle is a practical walking session with carefully bounded personalization.

## What is distinctive, and what is already available

We should not claim to have invented cadence coaching, walking intervals, or music that follows footsteps. Walkmeter already offers extensive walking statistics, voice feedback, and interval training. RockMyRun already adapts music using cadence and other inputs. [Walkmeter](https://walkmeter.com/features/) · [RockMyRun](https://rockmyrun.com/faq/)

Benchmark's proposed distinction is a deliberately narrow interaction:

1. **Demonstrate a pace instead of entering a target.** The person walks naturally; the app remembers the stepping rhythm they label comfortable. A second, optional pace is learned the same way. No assumption that everyone should hit the same steps per minute.
2. **Fit the session to today's available time.** Offer an easy walk or a session alternating between the user's own walking gears. Pauses consume the time budget; the app never silently makes someone late to finish a workout.
3. **Give cues when they help.** A short rhythm introduces a selected pace, then becomes sparse or quiet. Poor sensor coverage removes feedback. An easy override is always available. We do not ask the person to watch a moving gauge.
4. **Remember what was comfortable.** The next suggestion is explained by actual history: “Your last ten-minute easy walk felt comfortable. Repeat it?” Faster cadence is not automatically treated as progress.

This combination is a differentiation hypothesis, not an exhaustive novelty claim. If target users prefer Active 10, Walkmeter, or a timer, our combination has not earned a separate product.

## A real session

Illustrative scenario: Maya works at a desk and has ten minutes before another meeting. She wants a walk that feels like a deliberate break, but does not want to plan a workout or keep checking her phone.

She opens Benchmark, chooses **10 minutes**, and taps **Start easy**. She walks in a familiar place, indoors or outdoors. During the first minute, the app invites her to walk naturally and learns a usable cadence baseline. Calibration is part of the walk, not a questionnaire before it.

When the measurement is usable, the app can play a short, optional pulse at that rhythm. Afterward, Maya labels the session comfortable, too much, or not helpful. The app saves the observed activity separately from the elapsed ten-minute session.

On a later walk she can select **Change gears**. The app first learns another pace that she chooses and describes as purposeful but comfortable. It can then alternate cues for the two learned rhythms. If both samples have essentially the same cadence, the app does not invent a distinction: her pace may have changed through step length, which this measurement cannot resolve.

If she stops at a crossing, rhythmic prompting stops when the system can reliably detect inactivity. If detection is uncertain, it falls back to neutral session timing. The meeting deadline stays fixed. Resuming does not trigger a command to catch up. She can finish early, switch to easy, or silence cues.

After the walk, the useful result is simple: the time she actually walked, what portion had usable measurement, how the session felt, and a repeatable session choice. There is no invented wellness score.

## Interface and interaction

Use two primary destinations: **Today** and **My walks**. Settings remain secondary. Retain Benchmark's warm surfaces, clear typography, green primary actions, and large touch targets.

| Screen | Primary question | Essential interface |
|---|---|---|
| Today | What fits right now? | 5 / 10 / 15 / 20 minutes; Easy / Change gears; one Start button; last comfortable session when available |
| First walk | What does easy feel like for me? | One sentence of guidance; calibration embedded in the session; clear permission explanation at the point of use |
| Walking | What should I do now? | Current phase in plain language; time remaining; Pause and Finish; one Easy override; pocket and lock-screen controls |
| Finished | Was that worth repeating? | Observed walking time; honest measurement coverage; one-tap comfort feedback; Repeat / Save |
| My walks | What has worked for me? | Sessions and comfort history; repeat a saved session; comparisons only with relevant context |

Avoid charts, raw cadence targets, account creation, maps, and long onboarding on the first screen. Detailed cadence is optional. Ask for motion access only when the person starts a measured walk. Explain why it helps and provide a clearly labeled timed session if unavailable.

Audio and a glanceable screen offer equivalent phase information. No mandatory headphones. Haptics may acknowledge an action but must not be the sole pace cue. Support Dynamic Type, screen readers, high contrast, reduced motion, and at least 48-point primary controls.

The fun should perform a job: a restrained original soundscape can make pace changes recognizable without a screen. It can resolve into a short completion phrase after a session. Offer a sparse pulse and a quiet option. Avoid a game that rewards speed, punishes rest, or becomes a second task to manage.

The accompanying interactive concept uses simulated values. It demonstrates the proposed decision hierarchy, an interrupted-measurement state, and the summary. It does not implement sensing, validate cadence, or represent a shipped native app.

Concept verification: DOM interaction checks passed for duration selection, keyboard focus, pace transitions, pause/resume, signal loss, summary arithmetic, saved feedback, next-session changes, and state restoration. Browser visual inspection was unavailable in this environment. Native sensing, audio behavior on phones, and accessibility with real assistive technology remain untested.

## Measurement and personalization boundaries

Cadence is steps per unit time. It is not walking speed, metabolic intensity, symmetry, balance, or fitness. A change in cadence can reflect context rather than improvement. We should not label measured minutes “moderate exercise” solely from an individual cadence baseline.

For the first experiment:

- Collect a short baseline during natural walking. Require enough usable data before presenting a value; provisional window lengths and thresholds need device testing.
- Ask the user whether the pace felt comfortable. A sensor cannot answer this.
- Use the confirmed rhythm as a cue reference, not a correctness score. The user may change it or ignore it.
- Learn a second gear only when requested. Never generate a faster target by applying an arbitrary percentage to the first.
- Use a stable window and hysteresis for feedback. Do not chase every step or continuously accelerate a person who follows the beat.
- When motion data are delayed, missing, or inconsistent, suppress live cadence feedback. Delayed aggregate counts cannot reconstruct a precise live gait timeline.
- Keep `elapsed_session_seconds`, observed activity, pauses, and missing measurement separate. A running timer is not proof of walking.
- Let discomfort shorten or simplify a future suggestion. Any increase in duration or pace is a visible user choice, not a silent reward mechanism.

Phone measurements vary with device, walking conditions, and carrying position. Existing studies support testing smartphones as measurement tools but are not validation of this implementation. [Example device/condition validation study](https://pubmed.ncbi.nlm.nih.gov/29460319/)

Start with ordinary walking on tested phones and supported carrying positions. Do not market the first version as rehabilitation or as validated for atypical gait. Build a separate evidence base before expanding those claims.

## Reliable tools and APIs

The best way to remove the landmark problem is to remove places from the essential workflow. A session should start, play cues, and save locally without network access. This is geographic independence; it is not a promise that every phone supports every sensor feature.

| Capability | Proposed implementation | Reliability rule |
|---|---|---|
| Step observations | Native Core Motion on iOS; native Android step sensors where available | Check permission and hardware capabilities; validate each supported class of device; retain sample time and source |
| Live cadence | Platform cadence when available or a tested estimate from timestamped step observations | No count-delta estimate based merely on callback arrival time; hide stale or uncertain estimates |
| Session and cue timing | Native session lifecycle and audio clock; bundled original sounds | No JavaScript interval as the beat clock; screen lock and interruptions must be tested |
| Local history | Existing SQLite foundation | Atomic saves keyed by session ID; interrupted sessions remain recoverable; no duplicate completion |
| Optional account backup | A later authenticated sync service, potentially existing Supabase dependency | Cloud outage never prevents starting or saving; explicit opt-in; deletion and conflict behavior defined |
| Optional outdoor weather | Open-Meteo hourly forecast, coarse location, cached timestamp | Informational only; failure never blocks a walk; account for commercial terms |

**Important feasibility finding:** Expo's basic `Pedometer.watchStepCount` does not deliver updates while the app is in the background. Its documented historical recovery options do not establish real-time screen-off coaching. Android also needs a development build for this functionality under the current Expo Go restrictions. Therefore, adding `expo-sensors` alone would not satisfy the product promise. [Expo Pedometer](https://docs.expo.dev/versions/latest/sdk/pedometer/)

Investigate a native iOS Core Motion session and an Android foreground health service with the appropriate step sensors and permissions. Both require real-device evidence. Native code is a candidate solution, not proof that all background situations are supported. If a platform cannot supply live samples during a legitimate active audio session, ship scheduled cues using a previously confirmed rhythm and explicitly omit live adaptation on that platform, or narrow the supported release. Do not use unrelated background privileges to keep an app alive. [Apple Core Motion](https://developer.apple.com/documentation/coremotion/cmpedometer) · [Android motion sensors](https://developer.android.com/develop/sensors-and-location/sensors/sensors_motion)

Bundled cue playback is possible with Expo audio; dynamic sample-accurate rhythm generation needs a separate native audio implementation or validated engine. Background playback configuration does not itself guarantee motion delivery. Audio interruptions, lock-screen controls, and headphone disconnection belong in the initial experiment. Avoid a dependency on Spotify access, streaming availability, or catalog BPM analysis. [Expo Audio](https://docs.expo.dev/versions/latest/sdk/audio/)

Weather is not needed for the first release. If added, use hourly global model selection, rather than making region-specific high-resolution products essential. Open-Meteo distinguishes commercial access from its free noncommercial service. Neither coverage nor a subscription removes the need for cache age and failure handling. [Forecast documentation](https://open-meteo.com/en/docs) · [Terms](https://open-meteo.com/en/terms)

No cloud LLM is needed in the walking loop. Deterministic session rules are easier to explain, test, and operate offline. No microphone recording, photo capture, or location trail is necessary for the core experience. Store the minimum session data locally, provide deletion, and make export or sync deliberate choices.

## How this revises the existing app

Repository inspection shows an Expo application with useful UI components, routing, local persistence, validation, and API plumbing. The current product centers on OSM candidate places, a fixed Stanford search region, walking routes, rest constraints, and saved outings. Its walking-step screen is an itinerary preview, not an active gait session. The new feature is a real product change, not a relabeling of that preview.

Retain the navigation framework, visual tokens, accessible UI primitives, validation conventions, and SQLite infrastructure. Rework the domain around `walking_profiles`, `sessions`, `session_segments`, `measurement_coverage`, and `comfort_feedback`. Add native sensor/audio adapters and a session state machine. Keep existing saved outings intact during a migration rather than interpreting them as walking-session history.

Replace the primary route-planning screens with Today, Walking, Finished, and My walks. Remove Overpass, ORS, bench metadata, the fixed region, and the development API server from the critical path of the new experience. Mapping can remain an archived experiment until a user need justifies bringing it back.

Suggested architecture:

```text
Native motion observations -> capability/quality checks -> session engine
User time + comfort choices --------------------------> session engine
session engine -> native cue scheduler + lock-screen controls
session engine -> atomic local history -> optional account sync
UI <---------- session state + measurement coverage + saved sessions
```

State transitions must cover preparation, learning a rhythm, walking, user pause, measurement loss, audio interruption, completion, and recovery after process termination. A lost sensor must not be confused with a voluntary pause. A missed data interval must not be quietly filled with assumed walking.

## Smallest product worth testing

Build in dependency order, not by screen count:

1. **Hardware feasibility slice.** A ten-minute measured session with screen off, audio cues, pause/resume, and a recoverable local record. Test both platforms before polishing the adaptive experience.
2. **Useful easy walk.** Duration choice, embedded personal-rhythm learning, optional cues, honest summary, comfort feedback, and one-tap repeat. No registration needed.
3. **Change gears experiment.** A second user-demonstrated rhythm and a bounded session schedule. Compare against scheduled spoken cues with no cadence personalization.
4. **Release hardening.** Interruptions, battery behavior, accessible controls, deletion/export, and explicit supported-device behavior.

Keep route generation, camera analysis, clinical gait scores, social feeds, streaming integrations, elaborate games, and automatic exercise progression outside the initial scope. Add features only after the basic walk earns repeat use.

Do not attach a confident shipping estimate before the native feasibility slice. Background sensing and audio behavior are the main engineering uncertainty, not screen implementation.

## Evidence required before committing

**Demand test:** recruit 8–10 people who already tried to establish a walking routine and can describe a recent failed attempt. Ask them to reconstruct that day: available time, what they intended, what they actually did, and tools they used. Observe a real short walk rather than asking whether a proposed feature sounds appealing. Recruit beyond friends who merely like the concept.

**Comparative test:** over roughly two weeks, have participants try a timer or their current walking tool and Benchmark, varying the order. Keep time availability comparable and separate simple novelty from spontaneous reuse. Record completed intended sessions, unnecessary phone checks, cue usefulness, reported comfort, and whether they voluntarily return. Use a neutral cue condition to determine whether sensed cadence adds value beyond a timer with audio prompts.

Proposed decision gates are product choices, not statistical proof: at least 6 of 10 participants should identify a concrete benefit over their baseline; at least half should return without a study reminder in the second week. If cadence adds no observable value, remove it from the coaching claim rather than disguising a timer with extra graphics. If the remaining experience has no clear advantage over a free incumbent, stop this direction.

**Device test:** compare counted steps and cadence with human-reviewed reference observations on a varied real-device matrix. Include normal and slow walking, stop/start, pocket and hand placement, screen lock, low-power mode, incoming calls, Bluetooth disconnection, permission denial, and application termination. Test offline and distinguish unsupported from failed measurements.

Provisional acceptance goals: cadence within roughly 5 steps/minute over supported steady 60-second windows; no live feedback from stale data; zero fabricated activity during gaps; deadlines and saves correct across interruptions. Refine numerical thresholds from the pilot and report results by device and condition. Aggregate accuracy alone can hide failure for a subgroup. If acceptable live accuracy cannot be achieved, the adaptive feature has not passed.

**Outcome measure:** comfortable walking sessions completed and voluntarily repeated. Steps, streaks, screen time, and higher cadence are secondary observations, not the product's purpose. A proposed primary metric is “weekly users who complete at least two self-chosen sessions and describe them as worth repeating.”

**Commercial test:** after repeated use exists, test whether people pay for additional guided session formats or optional history features. Keep the useful core available during validation. Revenue, willingness to pay, acquisition cost, and long-term retention remain unknown; no market-size or subscription claim is justified by this research.

## Immediate next action

Run the native screen-off session experiment and the first observed user walks before rebuilding the navigation. The attractive idea is personal walking gears; the reason to build it must be evidence that people complete and repeat walks more easily because of it.
