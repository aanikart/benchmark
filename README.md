# Benchmark

Benchmark helps people plan walks with room to pause and keep a personal video
reference of their walking. The Expo app now includes a focused route planner,
a manual walking guide, saved walks, and a local **Check-ins** video prototype.
Check-ins support recording/import, setup references, paired actual-speed replay,
notes, and bookmarks. The browser also offers optional MediaPipe estimated-joint
overlays on paused frames (Knee, Hip, or Upper body). Native Check-ins remain
clip-only. Gait measurements, automatic segmentation, and stride-phase alignment
remain unimplemented; measurement and product-validation gates remain open.

See the [feedback implementation review](notes/current/benchmark-implementation-review.md)
for verification evidence and remaining limits, and the
[action tracker](notes/current/benchmark-feedback-action-items.md) for item status.

## Repository contents

- [`docs/`](docs) contains the final-project requirements brief.
- [`notes/`](notes/README.md) is the starting point for product decisions,
  supporting research, shared guidance, and the history of earlier directions.
- [Current product proposal](notes/current/benchmark-proposal.md) describes
  the newest Benchmark direction: personal walking benchmarks using video.
- [Current implementation guidelines](notes/current/benchmark-implementation-guide.md)
  cover pose-estimation choices, architecture, build sequence, and validation.
- [Original instructions](notes/instructions/README.md) are numbered in creation order.
- [Archived API-first plan](notes/archive/bench-finder/api-first-plan.md)
  provides technical context for the earlier route planner.
- [`mobile-app/`](mobile-app) is the Expo SDK 58 and TypeScript application
  codebase.
- [Implemented visual design](mobile-app/DESIGN.md) and [latest styling review](notes/current/benchmark-design-review.md)
  describe the app's serif and sans-serif typography, glass materials, and native screen review.

## Run the mobile app

Use Node.js 22.23.3 with npm. From the app directory, install dependencies and
start Expo:

```sh
cd mobile-app
nvm use
npm ci
npx expo start
```

For walking routes, set the server-only `ORS_API_KEY` in `mobile-app/.env` before
starting (see `.env.example`; preserve an existing `.env`). Expo starts `/outing-api`
alongside the app, using the same LAN or tunnel connection. See the
[route-service setup and troubleshooting](mobile-app/README.md#running-the-existing-route-planner).

Plain `npx expo start` now defaults to Expo Go because `expo-dev-client` is not
installed in the default project. `npm start` also explicitly selects Expo Go.
Press **w** in the Expo terminal to open the browser version, or run
`npx expo start --web`. The web app is Expo's browser target; Expo Go itself is
the native phone client. Routes use the same `/outing-api` server in both targets.

Open the QR code with an SDK 58-compatible Expo Go app. See the
[app startup troubleshooting](mobile-app/README.md#expo-go-startup-troubleshooting)
for QR-code, account, and network issues. The app README also covers development
builds and the Team 18 EAS configuration.
