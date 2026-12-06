# Feedback implementation and adversarial review

**Date:** December 5, 2026.  
[Action tracker](benchmark-feedback-action-items.md) · [Research protocol](benchmark-feedback-research-protocol.md) · [Design specification](../../mobile-app/DESIGN.md)

## Delivered experience

The planner now has a compact form, separate destination/preferences editors, visible assumptions, a skippable example, recent-walk re-planning, and clearer navigation. Route results explain one preference-matching recommendation and preserve access to alternatives. A manual walking guide presents one instruction with next/previous and read-aloud controls, a planned rest, all steps, and a full-screen map. Saved walks work in the browser as well as on native platforms.

Check-ins adds local video capture/import, setup photographs and notes, repeat recording, durable media storage, actual-speed paired replay, a shared scrubber, manual segment selection, observations/bookmarks, deletion, and a readable text-export preview. Web includes an optional estimated-joint exploration feature; native recording/replay remains clip-only. No gait score, diagnosis, calibrated angle/distance, or improvement claim is provided. Stride-phase alignment and automatic segment selection are not implemented.

The three tabs now correspond to implemented tasks: Plan, Check-ins, and My walks. This is a deliberate revision to the earlier two-tab recommendation because the user authorized the separate check-in workflow. Login, weather optimization, automatic live navigation, and social features remain outside the selected checklist scope.

## Orchestration and review

Three implementation workstreams owned planner/navigation, routing/guidance/maps, and local video check-ins. The primary agent owned web startup, integration, browser storage, and visual verification. After initial implementation, planner and routing agents reviewed each other's changes. The routing agent then reviewed camera/storage/playback behavior independently, while browser testing informed a second design pass. Follow-up work added persistence tests and a research worksheet.

| Finding | Revision |
|---|---|
| Web lacked rendering/runtime dependencies | Installed Expo-compatible react-native-web and Metro runtime; enabled the web platform |
| Plain Expo startup selected a development client | Removed the optional direct expo-dev-client dependency; verified the CLI prints Using Expo Go without a --go flag |
| Native SQLite and host resolution did not cover browser use | Added validated browser walk storage and same-origin API requests, retaining explicit backend override |
| Native transparency API crashed web | Added browser media-query handling |
| Server/client font readiness caused hydration mismatch | Kept the initial web render identical before client mounting |
| Glass backgrounds visually covered inputs and HTML scrubber | Corrected web stacking contexts and raw HTML positioning; rechecked screenshots |
| Fastest route could violate the stated rest preference | Deterministic candidate ranking respects evaluated preferences; no-match/incomplete states remain explicit |
| A match badge implied personal pace knowledge | Reworded it to Distance fits; corrected capacity and seat-availability claims |
| Expanded alternatives could reorder the recommendation | Kept the recommended candidate first |
| Guide's main action fell below the mobile viewport | Shortened the status/over-limit area and placed Next/Previous directly after the instruction |
| Map zoom could accumulate ineffective clicks at limits | Clamped zoom, included off-path seats in fitting, and enlarged map controls |
| Saved deletion used a native-only dialog | Added inline confirmation and explicit failure/retry states |
| Browser UUID availability differs on HTTP LAN previews | Added a local-ID fallback; invalid saved data and quota failures receive errors |
| Pending camera permission could activate a hidden camera | Added focus/pending-request guards and cleanup |
| Media deletion/loading could leak resources or hang | Fixed native deletion ordering, IndexedDB abort/error handling, selective URL hydration, and URL disposal |
| Shared replay could inherit a manually changed speed | Explicitly reset shared playback to 1x; stop at the shorter segment |
| Secondary video editors made the result too long | Collapsed segment, observation, and storage sections; retained clear summaries |
| Unsaved edits could be lost on navigation | Added navigation/unload protection and save-before-repeat behavior |
| Raw JSON export was difficult to read | Replaced it with a plain-text summary, previewed before download/share |
| Direct links lacked a useful Back destination | Added /plan fallbacks to editor/help completion and cancellation |
| Desktop navigation stretched too widely | Centered and capped the tab bar width |
| Metro could not transform MediaPipe's internal dynamic import | Serve the unchanged versioned ES module through a same-origin static bootstrap; no eval or runtime CDN |
| Some browsers cannot create a graphics context | Check capability before loading model assets; preserve replay and offer actionable browser guidance |
| Joint-group changes could retain the previous group's visibility message | Derive the visible status from the currently selected joints |

## Browser evidence

Testing used the actual Expo application served at localhost:8095 in Chromium, not static mockups. The server was started with `npx expo start --port 8095 --localhost` from `mobile-app/`; no `--go` or custom bootstrap was necessary. The command printed the Expo Go QR target and web URL. Port 8095 avoided interfering with an existing development server.

| Flow | Observed result |
|---|---|
| First load | Home renders with bundled typography and readable controls after hydration/transparency fixes |
| Place selection | Selected Coupa Cafe (Y2E2), searched for The Burghers of Calais, confirmed destination |
| Live route request | Real route results returned; 300 ft preference produced a clearly labeled no-match state |
| Local preference re-evaluation | At 1,050 ft, the approximately 1,010 ft longest stretch on the bench route became the primary match; alternatives remained reachable |
| Guide/map | Advanced an instruction; opened exact-route full-screen map with OSM tiles, route line, planned stop, zoom and fitting; returned to the guide |
| Save/reload/re-plan | Saved QA walking plan in browser storage; reloaded My walks; Plan again generated a new comparison |
| Minutes editor | Negative minutes disabled saving; positive minutes showed the explicit pace-to-distance conversion; inputs visually verified after stacking fix |
| Onboarding | Progressed through the isolated illustrative lessons; checked layout at 320px width |
| Video reference | Imported a labeled four-second synthetic test-pattern clip, saved it, reloaded, and replayed the persisted media |
| Repeat/comparison | Reused setup, saved a second synthetic clip, and played both at 1x; both stopped at the selected segment boundary |
| Notes/bookmarks | Saved an observation and bookmarked time, then reloaded the comparison |
| Export | Inspected the readable text preview and exercised the download action; videos/photos are explicitly omitted |
| Responsive layout | Inspected 390x844 mobile, 320x700 narrow, and 1280x900 desktop layouts; corrected guide action position, input stacking, and desktop navigation width |

The synthetic video tests media mechanics, not human pose accuracy or gait measurement. QA records are local to the automated browser and clearly named; they do not represent real participant observations.

Screenshots: [planner](assets/feedback-implementation/home.jpg), [no matching route](assets/feedback-implementation/compare.jpg), [recommendation](assets/feedback-implementation/recommended.jpg), [revised guide](assets/feedback-implementation/guide.jpg), [full map](assets/feedback-implementation/map.jpg), [saved walks](assets/feedback-implementation/saved.jpg), [minutes inputs](assets/feedback-implementation/minutes.jpg), [desktop comparison](assets/feedback-implementation/comparison-desktop.jpg), [readable export](assets/feedback-implementation/export-preview.jpg), and [narrow onboarding](assets/feedback-implementation/help-small.jpg). Screenshots capture successive review checkpoints; the recommendation's earlier match badge was subsequently clarified to Distance fits.

## Automated verification

- TypeScript checks pass for the integrated implementation.
- Tests cover existing routing/provider behavior plus recommendation selection, preference draft state, browser-origin routing, browser save/reload/quota behavior, segment bounds, comparison wording, and export privacy.
- Expo web, iOS, and Android exports were generated successfully. These are bundles, not proof of native camera behavior or signed installable builds.
- Final full run: **135 tests across 14 suites passed**, plus TypeScript and whitespace checks.
- `expo install --check` reports newer SDK 58 patch recommendations for existing dependencies. This revision retains the tested SDK versions rather than performing a broad SDK update; the check is not claimed as passing.

## Optional joint-preview verification

The browser feature runs MediaPipe Pose Landmarker Lite on an explicitly selected paused frame, with Knee, Hip, and Upper body focus. Versioned runtime/model assets are served from the application origin and load on demand. No video is uploaded for inference. See [asset provenance and limits](../../mobile-app/public/models/README.md).

The initial headless browser had no usable WebGL context. Its failure path preserved video replay. A separate installed Chromium instance with software graphics enabled then exercised the complete UI import/save/review/estimate path for two fixtures:

- Google's official public pose test image, converted to a stationary three-second QA video: estimated landmarks appeared over the person with an explicit accuracy caveat. This is a pose fixture, not walking data or a participant test.
- A synthetic four-second test-pattern video: the app reported **No person found in this frame** and preserved replay controls.

Both flows completed with zero browser page errors. [Positive preview](assets/feedback-implementation/pose-positive.jpg) · [No-person result](assets/feedback-implementation/pose-negative.jpg). An initial TensorFlow initialization toast prompted a targeted development-log cleanup; both flows were repeated and the screenshots refreshed after the fix. Only the exact informational initialization line is suppressed in Expo's development LogBox; actual inference errors remain visible through the fallback UI. These fixtures do not establish anatomical accuracy or repeatability of measurements.

## Remaining validation

The checklist includes acceptance conditions that require people and devices. No consented participant sessions, multi-day setup trials, one-week return-use study, physical-device camera tests, or complete VoiceOver/TalkBack audit were conducted here. The research protocol is ready to use. Browser inspection and synthetic media tests cannot establish independent use, demand, anatomical accuracy, or medical validity. The tracker retains these gates as open.

Web camera recording requires a supported browser on HTTPS or localhost and permission; video import remains available otherwise. Browser recordings depend on that browser's site storage, which users can clear. Native media requires device testing. A deployed release still needs a configured server endpoint and production service controls; the local development server is not a deployment.
