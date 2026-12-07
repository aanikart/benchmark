# Benchmark

Benchmark helps people with limited mobility or walking endurance plan Stanford campus routes around their need to rest. Set the maximum distance in miles between rests, choose the seat support you need, and compare the paths and bench stops on a map. The manual guide shows one instruction at a time.

[Install the standalone Android preview](output/android/benchmark-sprint2-arm64.apk) · [Read the Sprint 1 and Sprint 2 report](output/pdf/benchmark-sprint-report.pdf) · [Open the illustrated HTML edition](docs/sprint-report.html) · [App setup and builds](mobile-app/README.md)

![From starting place and rest preferences to route comparison and walk guide](docs/images/planner-workflow.svg)

## Try it

Use Node 22.23.3 from the app directory.

```sh
cd mobile-app
nvm use
npm ci
npm start
```

On first launch, the walkthrough offers **Set my rest preferences** and **Browse nearby benches**. Reopen it from **How it works**. Choose **Find a bench**, open a seat, and use it as your destination. The app can calculate a route on its downloaded OpenStreetMap campus paths. **Ask the walk guide** opens a `gpt-realtime-2.1` conversation with automatic spoken turns, interruptions and a choice of voices. It retrieves current bench, route and rest-setting facts and keeps recent conversation while the sheet is open. A server-side OpenAI key is required. The typed guide's three suggested questions also work offline. [Voice setup and device requirements](mobile-app/README.md#voice-setup)

For live routing and voice, copy the missing settings from [the environment example](mobile-app/.env.example) into your local `.env` and restart Expo. **My walks** stores named plans and dated walk entries. Selected notes can be backed up to Supabase after sign-in. [Database setup](mobile-app/supabase/README.md)

## Project materials

- [Sprint report and review](docs/sprint-report.html) covers features, peer feedback, verification and build status.
- [Latest voice implementation and verification](notes/current/benchmark-voice-conversation-review.md) records the conversation revision that follows the sprint report.
- [Course brief](docs/final-project-instruction.pdf) defines the assignment and technical expectations.
- [Project notes](notes/README.md) preserve the proposals, earlier check-in work and prior testing.
- [Mobile application](mobile-app) contains the Expo SDK 58 app, route services, tests, and source artwork.
