# Benchmark

Benchmark's Expo SDK 58 + TypeScript application uses Expo Router. The app includes
a focused campus route planner, manual step-by-step guide, saved walks, and a
local video check-in prototype. The check-in workflow supports capture/import,
setup references, paired replay, notes, bookmarks, and previewable notes export.
Web offers optional paused-frame MediaPipe landmark overlays for Knee, Hip, and
Upper body. Native Check-ins remain clip-only. Joint metrics and automated
improvement claims are not implemented.

## Project documentation

- [Feedback implementation review](../notes/current/benchmark-implementation-review.md) — current verification evidence and limitations.
- [Action tracker](../notes/current/benchmark-feedback-action-items.md) — implemented work and remaining study/validation gates.
- [Implemented visual design](DESIGN.md) — typography, glass materials, palette, and screen conventions.
- [Latest styling review](../notes/current/benchmark-design-review.md) — native screenshots, feedback addressed, and validation limits.
- [Notes home](../notes/README.md) — documentation navigation and current status.
- [Current Benchmark proposal](../notes/current/benchmark-proposal.md) — newest product purpose and user experience.
- [Current implementation guidelines](../notes/current/benchmark-implementation-guide.md) — pose-estimation choices, architecture, and validation gates.
- [Original instructions](../notes/instructions/README.md) — numbered in creation order.
- [Shared build guide](../notes/reference/build-guide.md) — course requirements and general guidance.
- [Archived route-planner plan](../notes/archive/bench-finder/api-first-plan.md) — technical context for the existing implementation.

## Start with Expo Go

Use **Node.js 22.23.3** and npm. In this directory, run:

```sh
nvm use
npm ci
npm start
```

`nvm use` selects Node 22.23.3 from `.nvmrc`. If you use another Node manager,
select that version with your manager instead.

The `start` script runs `expo start --go`. Plain **`npx expo start`** now selects
Expo Go by default because `expo-dev-client` is not installed in this checkout.
Press **w** to open the browser version, or run `npx expo start --web`.
`react-native-web` and `@expo/metro-runtime` are installed for this target.
Browser testing exercises the Expo web app; the Expo Go phone client is separate.

If you later install `expo-dev-client` for a custom build, use `npx expo start --go`
when you want the Expo Go QR code. The explicit `npm start` script remains available.

Make sure you have an **SDK 58-compatible Expo Go** app installed on your phone.
Scan the QR code with your phone. See the application layout below for screen locations. Keep the computer
and phone on the same network. If the network blocks local connections, try
`npm start -- --tunnel` and follow any CLI setup prompts.

### Expo Go startup troubleshooting

- **“No usable data found” when scanning:** check the launch target first. A
  development-client link such as `exp+team-18://expo-development-client/...`
  is for the installed custom development app. In the running Expo terminal,
  press **s** to switch to Expo Go, or stop it with Ctrl+C and run
  `npx expo start --go`. Confirm **Using Expo Go** and an `exp://` Metro URL,
  then scan the newly generated QR code. On iPhone, use the Camera app; on
  Android, use Expo Go's scanner.
- **SDK incompatibility:** this project uses SDK 58. Install a compatible
  Expo Go version; changing the QR launch target does not change the SDK.
- **Account error on a physical iPhone:** run `npx expo login` and sign into
  Expo Go with the same Expo account, as described in the
  [Expo sign-in guidance](https://docs.expo.dev/get-started/start-developing/).
- **QR opens but the connection times out:** keep the phone and computer on
  the same reachable network. If the network isolates devices, try
  `npm run start:tunnel`. The app and `/outing-api` now share that connection.
- **Wrong project directory:** run these commands inside `mobile-app/`,
  where `package.json` and `app.json` live, not the repository root.

After installing `expo-dev-client` and the matching custom development build, use `npm run start:dev` instead.
Expo documents this automatic target selection in its
[CLI launch-target reference](https://docs.expo.dev/more/expo-cli/#launch-target).

## Application layout

```text
src/app/_layout.tsx       Root navigation and providers
src/app/index.tsx         Entry redirect
src/app/(tabs)/plan/      Compact form, place/preferences editors, help, comparison, manual guide
src/app/(tabs)/saved/     Saved outings
src/app/(tabs)/checkins/  Video capture/import, comparison, notes and setup references
src/app/places/           Place details
src/app/modals/           Save flow
src/features/planner/    Planner state and view models
src/components/Glass.tsx Backgrounds, glass surfaces, and platform fallbacks
src/components/Typography.tsx Shared serif/sans typography and text scaling
src/theme/tokens.ts      Visual design tokens
assets/fonts/            Bundled Lora/Source Sans 3 fonts and their licenses
shared/                  Contracts, provider adapters, and route calculations
server/                  Server-only routing service, caches, and request limits
src/app/outing-api+api.ts Server API, started automatically by Expo
```

Route files go in `src/app/`. Put reusable components, helpers, and API/database
code outside that directory.

## Move to your group's development build

**Before shared or EAS builds, the teaching team must configure your group.**
The `com.example.cs147lfinalstarter` identifiers in `app.json` are placeholders
for local native builds. The teaching team will push a commit that replaces both `ios.bundleIdentifier` and
`android.package` with your group's unique identifiers and sets the Expo owner,
EAS project ID (`extra.eas.projectId`), slug, and URL scheme. Do not register the
placeholder identifiers for your group's app.

After that configuration, one build leader installs the development client:

```sh
npx expo install expo-dev-client
```

Commit both `package.json` and `package-lock.json`. Teammates pull those changes
and run `npm ci`. Build and install the matching development app as described
below, then start its server:

```sh
npm run start:dev
```

Scan the QR code to open your installed development app.

## For build leaders: generate builds

After the teaching team configures your EAS project and you have installed
`expo-dev-client`, sign in with **your own invited Expo account**:

```sh
npx eas-cli@latest login
npx eas-cli@latest whoami
npx eas-cli@latest project:info
```

Confirm that the owner and project are your assigned group. Run only the command
for the platform and kind of build you need:

```sh
# Development app for a physical device; loads code from a development server.
npx eas-cli@latest build --profile development --platform ios
npx eas-cli@latest build --profile development --platform android

# Standalone preview; bundles the current code for independent testing.
npx eas-cli@latest build --profile preview --platform ios
npx eas-cli@latest build --profile preview --platform android
```

Share the resulting installation link. Physical iOS devices must be registered
in the class Apple Developer account's provisioning profile, which the teaching team will contact you about.

**One app identity:** The profiles use the same app identifiers. Installing a
preview replaces the development app on that device. Reinstall the development
app before returning to `npm run start:dev`.

### Development builds for simulators

An iPhone build cannot run in an iOS Simulator. For a simulator development app,
use the separate profile, then install the completed simulator build:

```sh
npx eas-cli@latest build --profile development-simulator --platform ios
npx eas-cli@latest build:run --platform ios
```

Select the simulator build when prompted, then use `npm run start:dev` and press
`i`. For Android, install the development APK on your emulator and press `a`.

Alternatively, with the native development tools installed and your group's
configuration ready, build and install locally:

```sh
npx expo run:ios
npx expo run:android
```

These commands compile native apps. They differ from `npm run ios` and
`npm run android`, which open Expo Go. Rebuild your development app after adding
native libraries or changing native configuration.

## Replace the placeholder branding

The app display name in `app.json` is `Benchmark`. Replace `assets/icon.png`,
`assets/adaptive-icon.png`, and `assets/splash-icon.png` with your own PNGs. The
included images are all 1024 x 1024; the app icon is opaque and the adaptive/splash
images have transparent backgrounds. Adjust the splash plugin's background color
and image width in `app.json` as needed.

Verify the installed icon and splash screen in a **preview build**. Rebuild after
changing these native assets.

## Checks and credentials

```sh
npm run typecheck
npx expo install --check
npx expo-doctor@latest
```

Keep passwords, signing files, and server-side keys out of the repository.

## Reference

- [Expo CLI launch targets](https://docs.expo.dev/more/expo-cli/)
- [Start developing and Expo Go sign-in](https://docs.expo.dev/get-started/start-developing/)
- [SDK 58 release notes and tunnels](https://expo.dev/changelog/sdk-58)
- [Expo Router setup](https://docs.expo.dev/router/installation/)
- [Development builds](https://docs.expo.dev/develop/development-builds/introduction/)
- [Build profiles](https://docs.expo.dev/build/eas-json/)
- [iOS Simulator builds](https://docs.expo.dev/build-reference/simulators/)
- [Internal distribution](https://docs.expo.dev/build/internal-distribution/)
- [Splash screen and app icon](https://docs.expo.dev/develop/user-interface/splash-screen-and-app-icon/)
- [Environment variables](https://docs.expo.dev/guides/environment-variables/)

## Running the existing route planner

This section describes the implemented app. For the newest pose-based direction,
follow the [current implementation guidelines](../notes/current/benchmark-implementation-guide.md).

The app plans walks on the Stanford campus from real OpenStreetMap places and real
openrouteservice walking routes. Expo starts both the app and its server API:

```sh
nvm use
npm start         # Expo Go and /outing-api, on the same port
```

Before starting, create `mobile-app/.env` from `.env.example` if it does not exist and set
`ORS_API_KEY` to your [openrouteservice key](https://openrouteservice.org/dev/#/signup).
Keep existing values when editing an existing `.env`. This is a server secret; never
prefix it with `EXPO_PUBLIC_`. Restart Expo after changing credentials or server code.
No second process is required. This uses [Expo Router API routes](https://docs.expo.dev/router/web/api-routes/).

The phone must reach Expo over your LAN or `npm run start:tunnel`. The route API uses the
same port and tunnel, including HTTPS for Expo's tunnel hostname. Release builds require
`EXPO_PUBLIC_OUTING_API_URL` pointing to a deployed service; a running development laptop
is not a production backend. This local service uses process-memory quotas and caches;
deployment still needs authentication and shared quotas.

### Route-service troubleshooting and latency

- Check `http://localhost:8081/outing-api` in a browser (use the port Expo prints).
  A healthy API returns `service: "benchmark-outing-api"`. `routingAvailable: false`
  means the key is missing. Invalid provider credentials are reported separately when routing.
- A 404 generally means the old Expo process is still running. Stop it and restart with
  `npm start` from `mobile-app/`. The API route requires the committed `web.output: "server"` setting.
- Places appear immediately from the recorded OpenStreetMap download in
  `data/recorded/overpass-stanford.json`, with its original date. An update attempt has a
  five-second client limit; a failed connection is checked again every 15 seconds while
  the app is active. Server-side Overpass refreshes run in the background.
- Successful walking routes are cached for ten minutes, with at most 128 exact, ordered
  waypoint requests per server process. Cache hits preserve the original route timestamp.
  Errors are not cached. Rate-limit responses suppress new provider calls until `Retry-After`.
- Provider calls have a ten-second timeout. Comparisons have a 25-second cancellation
  deadline, and the client allows 30 seconds. An incomplete alternative search remains
  labeled incomplete; missing routes are never fabricated. There are no automatic routing
  retries that multiply provider quota usage.
- The optional `npm run dev:api` command runs the same service on port 8787 for isolated
  diagnostics. To use it from the app, explicitly set `EXPO_PUBLIC_OUTING_API_URL` to its
  reachable full `/outing-api` URL. Ordinary Expo startup does not use that port.

### Checks

```sh
npm run typecheck
npm test            # deterministic tests; synthetic fixtures are labeled as such
npm run smoke:live  # real openrouteservice requests (uses quota; run deliberately)
```

### Layout

- `shared/` — pure contracts and logic (eligibility, stretch arithmetic, bounded seat search,
  provider adapters, request handler). No React Native imports.
- `server/outingService.ts` — server-only API handling, background catalog refresh and quotas.
- `src/app/outing-api+api.ts` — Expo API route with process-wide service state; Expo re-evaluates
  API modules in development, so module-level state alone would lose caches and quotas.
- `scripts/dev-api.ts` — optional standalone transport for the same service.
- `src/` — screens, components, planner state, local SQLite storage.
- `tests/`, `smoke/` — deterministic tests and the live smoke test.

### Not built yet

Supabase sign-in, cloud sync, a production deployment of `outing-api`, automatic GPS
navigation, location/map-pin starting points, native pose inference, validated gait measurements,
and original icon/splash artwork remain future work. The manual walking guide is implemented.

Attribution: places © OpenStreetMap contributors; routes © openrouteservice.org by HeiGIT.


## Current interaction flows and storage

- **Plan:** select a starting point and destination, review rest preferences, and request a route.
  Destination browsing and preferences use focused editors; cancelling preserves the plan.
  Minutes mode converts an explicitly assumed pace into a distance preference. Route-time
  illustrations use a generic 150 ft/min and are not personal capacity measurements.
- **Choose and follow:** a recommendation respects the chosen mapped-rest preference among
  the returned routes. Alternatives and no-match/incomplete-search states remain visible.
  The walking guide advances manually. A full-screen map preserves the selected geometry.
- **My walks:** save a plan, edit its name/notes, plan it again, or delete it after inline confirmation.
  Native outings use SQLite; browser outings use localStorage. Saved plans are snapshots,
  not confirmations of present seat availability.
- **Check-ins:** use a setup note/photo, record or import a clip, choose a walking segment,
  save a reference, and compare a later clip at actual speed. Notes/bookmarks remain local.
  Export preview contains notes/setup metadata only; it does not export the videos.

Browser camera recording requires a supported browser and HTTPS or localhost. If camera
access is unavailable or denied, video import remains available. Browser recording offers
an on-screen countdown; native capture uses the operating system's camera interface.
Video-format support depends on the device/browser. Check-ins use IndexedDB for browser
video storage and app-local files/metadata on native. Clearing browser site data removes
browser walks and recordings; changing origin/port opens a different browser data store.
These local stores are not cloud backups or an encrypted vault.

The optional web joint overlay estimates landmarks on a paused frame. It does not
verify framing, camera placement, or walking segments. Native playback remains clip-only.
Matching setup notes do not establish comparable geometry.
See the [research protocol](../notes/current/benchmark-feedback-research-protocol.md) for
human usability and repeat-use studies that remain to be run.


### Optional browser joint exploration

Pause a check-in and choose Knee, Hip, or Upper body to request an estimated-joint
overlay. The MediaPipe Tasks Vision 1.3.0 runtime/WASM and pose model are served
from the app's `public/mediapipe/` assets on demand (approximately 34 MB total),
without a runtime CDN dependency. The first request needs those assets to be
available from the app server; this is not a guarantee of offline browser inference.
Inference runs in the browser on the paused frame. It does not calculate validated
joint angles, infer improvement, align strides, or automatically choose walking segments.

The official Google pose fixture produced actual landmark inference in Chromium with
SwiftShader during integration testing; see the implementation review for evidence.
That proves the tested inference path, not accuracy on users' walking videos. Native
platforms retain the clip-only fallback pending a separate native pose integration.

`expo install --check` reports newer SDK 58 patch recommendations for existing packages.
This change retains the tested dependency versions rather than applying a broad upgrade;
review those patch updates separately before a release.
