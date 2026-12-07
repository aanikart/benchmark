# Benchmark

Benchmark helps people with walking limitations find a mapped campus bench and compare routes by total miles and the longest walk between suitable seats. The app uses Expo SDK 58, TypeScript and nested Expo Router navigation. The first-run walkthrough opens the preference editor or bench finder. Reopen it through **How it works**. Saved preferences retain the distance in miles, optional minutes and assumed mph, and support requirements for backrests and armrests. A route counts a requested feature only when the map documents it. On the Plan tab, choose **Find a bench** or build a walk from two places. In the results, open the map to inspect different routes before choosing one. Open **Ask the walk guide** for short questions about benches, rest preferences and the current comparison. **My walks** holds saved plans, dated notes, optional local recordings and selected-note backup.

[Illustrated sprint report](../docs/sprint-report.html) · [Course brief](../docs/final-project-instruction.pdf) · [Database setup](supabase/README.md)

## Standalone Android classroom preview

Install the [ARM64 APK](../output/android/benchmark-sprint2-arm64.apk) on a compatible Android phone or emulator. Open **Benchmark USB**. Its JavaScript, fonts, campus places, route graph and maps are bundled. You can find a bench, build a route, follow the guide and save a walk without Metro or Expo Go.

For live routing and spoken questions, connect a USB-debugging-enabled device to your development computer. The preview talks to a loopback-only endpoint on the device. From this directory, use Node 22.23.3, install dependencies and provide server-only `ORS_API_KEY` and `OPENAI_API_KEY` in `.env`. Then run:

```sh
adb install -r ../output/android/benchmark-sprint2-arm64.apk
adb reverse tcp:8787 tcp:8787
BENCHMARK_API_HOST=127.0.0.1 npm run dev:api
```

For the included preview’s optional note backup, use a local Supabase stack with the standard local anon key. In a separate terminal with Docker running, initialize the CLI config if needed and start the stack from this directory. The CLI applies the migration in `supabase/migrations`.

```sh
npx supabase init
npx supabase start
adb reverse tcp:54321 tcp:54321
```

Choose **My walks → Back up walk notes** and sign in to that local project. To use a different public key or hosted project, supply its URL and publishable/anon key using the variables in `.env.example` and rebuild with `node scripts/build-usb-preview.cjs --install`. The script requires an Android SDK, JDK and Node 22. It emits `dist/benchmark-usb-arm64.apk`, with a separate application ID and a local signing key. The EAS preview profile uses the course application ID and credentials. For an untethered network-enabled build, set both HTTPS API URLs and the Supabase public settings in the build environment.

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

- **Web reload says “Requiring unknown module” during a code edit:** the installed
  SDK 58 development server can invalidate its server-rendering module registry
  while a request is still rendering. Finish the edit, stop Expo, and restart
  `npx expo start`; then reload the page. Settled reloads passed our checks. Disabling
  async routes did not fix the concurrent-edit race, so the original configuration
  and dependency versions are retained. This is a known development-server limitation;
  it does not establish a production-rendering failure.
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
src/app/(tabs)/saved/     Saved plans and dated walk-entry retrieval
src/app/(tabs)/checkins/  Video capture/import, comparison, notes and setup references
src/app/walks/            Explicit walk-entry creation, editing, linking and export
src/app/account.tsx       Optional sign-in and selected walk-note backup
src/services/journal/     Local walk journal, validation and optimistic updates
src/services/cloud/       Account-scoped durable backup queue and Supabase client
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

This checkout has Team 18's application identifiers, Expo owner, and EAS project
in `app.json`. Before shared builds, verify that you are signed in with an invited
account and that `eas project:info` matches the intended Team 18 project. Coordinate
changes to those identifiers with the teaching team.

For a custom development build, one build leader installs the development client:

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

## Icon and splash artwork

The park bench inside a location pin identifies Benchmark at launcher size. Editable artwork, opaque iOS icons, adaptive Android foreground/monochrome layers, favicon and light/dark splash marks live in [assets/images](assets/images). Running `uv run scripts/export-brand.py` from this directory regenerates the brand PNGs. Rebuild native apps after changing these assets.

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

The catalog and offline route graph cover the bounded Stanford campus area. A downloaded OpenStreetMap extract supports bench search and walking routes in a standalone build without contacting a server. The optional online service refreshes places and requests openrouteservice walking directions.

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
same port and tunnel, including HTTPS for Expo's tunnel hostname. Set `EXPO_PUBLIC_OUTING_API_URL` to an HTTPS service for live routing in a distributed build. Without it, the app uses the campus paths bundled in the binary. This local service uses process-memory quotas and caches;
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

### Downloaded routing

The bundled graph comes from the [OpenStreetMap campus extract](https://api.openstreetmap.org/api/0.6/map?bbox=-122.1825,37.418,-122.157,37.437) under the [Open Database License](https://www.openstreetmap.org/copyright). Regenerate it with `python3 scripts/record-campus-paths.py`. The extractor retains mapped pedestrian ways and expressly walkable cycleways, with access and barrier filtering. A* finds the shortest connected path on this limited graph. The ranking considers a bounded set of seat detours, applies the same limits as live routing and separately calculates the return. A place can sit about 0.037 miles from the path endpoint. A planned intermediate rest must sit within about 0.0062 miles. Current conditions and access remain unverified.

### Voice setup

Set `OPENAI_API_KEY` on the Node 22 server and restart `npx expo start` after changing it or updating server code. Open **Plan → Ask the walk guide → Start voice chat**, then allow microphone access. One persistent `gpt-realtime-2.1` conversation detects finished turns with semantic VAD and supports spoken interruptions; no Send tap is needed between spoken turns. Ten OpenAI voices are available. Changing voice reconnects with recent text context, while a muted or ended chat stays stopped until explicitly started.

The same bundled WebRTC bridge runs inside `react-native-webview` on iOS/Android, including Expo Go, and an iframe on Expo web. The start button lives inside that bridge so microphone access begins with a user gesture. Install updated dependencies with `npm install`. No custom native WebRTC module or development build is required for this path. Browser microphone access requires HTTPS or localhost; an HTTP LAN URL in a phone browser is not sufficient. Expo Go uses its embedded secure-origin WebView instead. [Expo WebView support](https://docs.expo.dev/versions/latest/sdk/webview/)

Expo serves `GET /voice-api` for availability and `POST /voice-api` for short-lived session credentials or typed turns. The standard API key stays on the server; a 30-second credential negotiates direct encrypted WebRTC audio with OpenAI. Current map and plan facts are retrieved through a validated read-only tool. Follow-ups can query the exact previously discussed bench. Recent text is held in the open sheet and cleared on close; journal entries, recordings and account data are not included. Mute stops input transmission and current playback. End, close and backgrounding release the microphone and connection. Sessions end after 55 minutes; reconnecting retains recent text while the sheet remains open.

The optional `npm run dev:api` serves voice and routing on port 8787. Set `EXPO_PUBLIC_VOICE_API_URL` to the full HTTPS voice endpoint for distributed builds. Typed conversation uses the same model; suggested questions still work offline. Microphone denial or an unavailable voice connection leaves these alternatives accessible. Session/turn admission limits are per server process, not a total live-session spending cap; public deployment needs authenticated admission, shared caller quotas and spend limits. See the [implementation and adversarial review](../notes/current/benchmark-voice-conversation-review.md) for verified behavior and remaining device checks. [Realtime turn detection](https://developers.openai.com/api/docs/guides/realtime-vad)

## Deploy online APIs for preview builds

Expo's development server runs /outing-api and /voice-api locally. A native
preview binary has no Metro server, so it cannot use localhost, 127.0.0.1,
or a laptop's LAN address after it leaves the development network. With the
public API URL variables unset, live directions fall back to the bundled campus
paths and voice reports that its service is unavailable.

The existing src/app/*+api.ts routes can run on Expo Hosting; app.json
already selects web.output: server. Deploy this same server code instead of
maintaining a second copy of the route and voice logic:

1. Confirm npx eas-cli@latest project:info identifies the Team 18 project.
   Apply the new Supabase migration with the project's authorized Supabase
   account before enabling API traffic:

       npx supabase link --project-ref <supabase-project-ref>
       npx supabase db push

2. In EAS, configure EXPO_PUBLIC_SUPABASE_URL and
   EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY for preview. Add ORS_API_KEY and
   OPENAI_API_KEY as server-side Sensitive variables. Do not give the
   server keys an EXPO_PUBLIC_ prefix. Expo Hosting does not accept EAS
   variables with Secret visibility; restrict EAS project membership to
   trusted build leaders, or host the API separately if the keys must be hidden
   from other project members.

3. Export and deploy the API routes with the preview EAS environment. On the
   first deployment, choose a stable Hosting subdomain and assign the deployment
   the preview alias:

       npx expo export --platform web --no-ssg
       npx eas-cli@latest deploy --environment preview --alias preview

4. Set these public, non-secret variables in EAS preview to the stable alias
   URL printed/configured for the project:

       EXPO_PUBLIC_OUTING_API_URL=https://<hosting-subdomain>--preview.expo.app/outing-api
       EXPO_PUBLIC_VOICE_API_URL=https://<hosting-subdomain>--preview.expo.app/voice-api

   Re-export and redeploy after changing server environment values. The API
   routes need the same Supabase public settings and the two server keys in the
   preview environment. Do not copy these deployed URLs into the local .env;
   local development should continue to use the Expo server.

5. Build the native preview app from the same EAS environment:

       npx eas-cli@latest build --profile preview --platform ios
       npx eas-cli@latest build --profile preview --platform android

   The preview profile already selects the EAS preview environment. The beta
   store profile selects production; its API URLs should point to the stable
   production Hosting alias, deployed separately with
   eas deploy --prod --environment production.

Live routes and voice require a valid signed-in Supabase session. The database
RPC records per-account minute and daily usage shared across server instances;
it never stores request bodies, audio, or transcripts. If admission or the
online service is unavailable, the planner retains its downloaded-path fallback
and voice shows an actionable sign-in/availability message. Keep provider-side
spend alerts and rate limits enabled as a final backstop.

## Current interaction flows and storage

- **Plan:** select a starting point and destination, review rest preferences, and request a route.
  Destination browsing and preferences use focused editors; cancelling preserves the plan.
  Minutes mode converts an explicitly assumed pace into a distance preference. Route-time
  illustrations use an illustrative pace expressed in mph and are not personal capacity measurements.
- **Choose and follow:** a recommendation respects the chosen mapped-rest preference among
  the returned routes. Alternatives and no-match/incomplete-search states remain visible.
  The walking guide advances manually. A full-screen map preserves the selected geometry.
- **My walks:** switch between reusable Plans and dated Walk entries. An entry requires
  confirmation that the walk happened; finishing the manual guide does not create one.
  Entries work independently of routing and can explicitly link existing recordings.
  Repeating a plan shows its latest dated personal observation and offers keeping or
  reviewing preferences. Native plans use SQLite; browser plans use localStorage.
  Walk entries use serialized AsyncStorage on native and transactional IndexedDB on web.
  Saved plans do not confirm present seat availability.
- **Check-ins:** use a setup note/photo, record or import a clip, choose a walking segment,
  save a reference, and compare a later clip at actual speed. Repeat setup has three stages;
  narrow comparisons offer This check-in / Reference / Show both. Bookmarks belong to
  the chosen source and can replay the original outside an edited segment. Literal setup
  differences are inspectable. Recorded on is optional and distinct from Added on.
  Notes/bookmarks remain local. Export previews include only selected text, never videos.
- **Assistance:** About this route explains the actual returned route and its limitations;
  the walk guide answers a spoken or tapped question from current planner data. Optional read-aloud also serves route explanations and setup tips.
- **Backup:** select a walk note and choose Back up these notes. Failed requests remain
  pending for explicit retry; conflicting copies require review. Signing in alone uploads
  nothing. [Setup and SQL verification](supabase/README.md).

Browser camera recording requires a supported browser and HTTPS or localhost. If camera
access is unavailable or denied, video import remains available. Browser recording offers
an on-screen countdown; native capture uses the operating system's camera interface.
Video-format support depends on the device/browser. Check-ins use IndexedDB for browser
video storage and app-local files/metadata on native. Clearing browser site data removes
browser walks and recordings; changing origin/port opens a different browser data store.
These local stores are not cloud backups or an encrypted vault.

Existing local recordings can be played and annotated manually. The planner uses mapped places and user-selected rest needs. See the [research protocol](../notes/current/benchmark-feedback-research-protocol.md) for planned human usability studies.

`expo install --check` reports newer SDK 58 patch recommendations for existing packages.
This change retains the tested dependency versions rather than applying a broad upgrade;
review those patch updates separately before a release.
