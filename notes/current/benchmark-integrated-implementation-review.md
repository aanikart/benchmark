# Benchmark: integrated experience implementation and review

[Notes home](../README.md) · [Product proposal](benchmark-proposal.md) · [Design rationale](benchmark-integrated-experience-proposal.md) · [Supabase setup](../../mobile-app/supabase/README.md)

**December 6, 2026.** This records the implementation requested after the integrated
experience brainstorm. It follows the [December 5 feedback revision](benchmark-implementation-review.md).
The product promise remains **Plan a walk. Keep what you noticed. Return to your reference.**

## Delivered experience

| User task | Implemented behavior | Boundary |
|---|---|---|
| Repeat a recording | Setup → Record/import → Review/save. Returning users see their saved setup and one primary reuse action; instructions are available as optional tips and read-aloud. | Copied notes do not verify the physical arrangement. Older default choices are preserved but require confirmation before reuse. |
| Inspect what differs | Expand exact placement/lens, direction, orientation, and context values. Unknown and unconfirmed values remain distinct. | Text comparison does not detect camera geometry or footwear. |
| Return to an observation | History offers Replay moment. Remember this moment belongs to the visible source clip; replacing a bookmark requires confirmation. | One bookmark per recording. A moment outside a changed segment replays the original at its saved source timestamp. |
| Compare on a phone | This check-in / Reference / Show both; wide screens retain paired clips. Original video appears before expanded setup detail. | Actual speed and elapsed segment time; no stride correspondence or gait score. |
| Record a real walk | Explicit taken/changed-route confirmation, title, date, optional feeling and note. Standalone entry creation works without routes or a recording. | Saving a plan or ending the manual guide does not create activity. |
| Repeat a plan thoughtfully | The plan detail shows a dated prior personal observation with Keep my preferences and Review rest preferences. | Exact user context; no inferred capacity or automatic preference change. |
| Connect personal context | Explicit selection links existing recordings to a walk entry. Linked sources remain authoritative and removable independently. | No automatic date/location association. Walk date, recorded date, and added date retain separate meanings. |
| Prepare selected notes | Preview a text summary and explicitly include linked recording observations. Missing sources are identified. | No media files, clinical interpretation, or automatic sharing. |
| Understand a route | About this route explains the actual evaluated candidate and its limits, with preference/alternative actions and optional read-aloud. A separate walk guide answers short questions about mapped benches, current route choices, and rest settings. | Voice returns a validated lookup intent for the app to resolve; it is not general conversation, turn-by-turn navigation, or check-in analysis. Written prompts work offline; spoken questions need the configured server endpoint. |
| Back up chosen walk notes | Optional sign-in/account creation, per-note backup, explicit retry, cloud review, restore, and cloud-copy removal. | Supabase stores selected text/details only. Videos, photos, plans, pose data, and local source IDs remain local. Live project setup is required. |

The moss/parchment palette, Lora headings, Source Sans 3 body type, and subtle glass
navigation are preserved. Reading surfaces remain opaque. Backup wording describes
notes, pending work, and conflicting copies; internal queue/schema terminology is
kept in engineering documentation.

## Data and service behavior

- `WalkEntry` is separate from `SavedOutingRow`. It has an explicit walk date,
  confirmation, optional plan revision and recording IDs, stable identity, revision,
  mutation ID, and a deletion marker. Browser writes are transactional IndexedDB;
  native writes use a serialized AsyncStorage repository. Older plans never migrate
  into completed walks.
- Existing video metadata retains its `createdAt` as **Added on**. **Recorded on** is
  optional and user-confirmed. Legacy values do not invent a recording date or erase
  previously recorded direction/orientation. Source deletion never silently selects
  a replacement reference.
- Recording, walk-entry, and saved-plan drafts are protected on navigation. Concurrent refreshes cannot overwrite
  an active draft, and a failed comparison update cannot recreate a deleted clip.
- Backup queues bind entries to one account on that device. Requests pin the checked
  owner's session token. Each mutation uses an expected cloud version and idempotent
  receipt; conflicting content waits for a reviewed choice. Local restores use a
  captured revision check. Cloud deletion removes note content and leaves a permanent
  marker to prevent an old client from restoring it accidentally.
- Browser backup state uses an IndexedDB lease, including ordinary HTTP LAN origins.
  Suspended/expired writers cannot publish stale acknowledgements. Storage and network
  failures preserve the local journal. Signing out leaves local device copies intact.

## Adversarial review and revisions

Independent journal, check-in, and cloud workstreams reviewed one another's lifecycle
and ownership boundaries. Review produced concrete fixes:

1. A stale video edit could recreate a deleted source: update now checks existence
   inside one IndexedDB transaction.
2. A recorder could return media after navigation: focus/generation guards discard
   late callbacks. Setup-only drafts and save/navigation races are protected.
3. Editing a reference and returning could leave stale comparison/export context:
   focus refresh reloads the reference while preserving the current recording's draft.
4. Journal drafts could disappear on Cancel/Back; overlapping refreshes could replace
   edits: discard confirmation and refresh ownership now protect both paths.
5. A web-only lock assumption excluded HTTP LAN usage: transactional browser stores
   and guarded leases replace that assumption.
6. An account switch between validation and the request could change upload identity:
   transport pins the validated session's Authorization token.
7. A restore followed by storage failure could leave an old upload pending:
   restore cancels that pending upload before changing the journal.
8. Reapplying the SQL migration retained an earlier table constraint:
   migration now transactionally replaces the validation constraint. Existing invalid
   rows cause rollback instead of silently weakening validation.
9. Phone layout buried the repeat action under instructions: reuse now comes first,
   with optional tips. Comparison similarly promotes original video before details.
10. Web selection controls lacked the corresponding checked accessibility state:
    explicit ARIA state now accompanies native selection state.
11. Editing during a slow save could be replaced by the earlier saved snapshot:
    editable fields and competing actions now remain locked until persistence
    finishes, with a visible saving state and synchronous operation guards.
12. Failed backup followed by failed cloud-list refresh hid the durable Retry action:
    the screen now refreshes its local queue on failure. Authentication also has a
    bounded request deadline, and explicit deletion supersedes pending live content.
13. Saved-plan name/note drafts could disappear on refetch or navigation:
    draft preservation and discard protection now cover that existing workflow.
14. Export preview could retain a source removed in another tab:
    walk-entry preview reloads the entry, linked plan, and recording metadata before
    opening. Comparison export distinguishes a removed reference from no selection.
15. Repeating from history could silently substitute a deleted reference:
    the primary action now opens the latest recording for review, with explicit
    reference selection or creation of a new reference.
16. Supabase returns offset timestamps while the local journal requires UTC ISO:
    cloud-deletion restore now normalizes the server timestamp. A regression using
    Postgres's microsecond `+00:00` wire format reproduced the failure before the fix.
17. The visual pass exposed older "kept walk" wording that blurred plans and activity:
    headers, save/open/delete actions, and accessible tab text now use explicit plan
    terminology. The prior-note reminder also uses shorter preference wording.
18. Long export previews pushed Close out of reach: both export experiences now keep
    it above the scrolling content. Independent walk exports no longer read video
    storage when there are no linked recordings; a browser fault test reproduced and
    checked this separation.

## Verification record

Synthetic QA notes and clips are test fixtures, not participant or gait-validation data.
Browser automation exercises the running Expo web application; it is distinct from
the native Expo Go client. See the [screen-evidence index](assets/integrated-implementation/README.md).

| Verification | Result and limits |
|---|---|
| TypeScript | `npm run typecheck` passed after the implementation and lifecycle fixes. |
| Automated tests | **193 tests in 22 suites passed**, including journal/date validation, source ownership, retry/account boundaries, real Postgres timestamp parsing, and route explanation logic. |
| Check-ins in Expo web | Imported two synthetic clips through the UI; reused and edited setup; verified unknown versus user-confirmed recording dates, exact differences, source-owned bookmarks, replacement cancellation, outside-segment replay, reference refresh, deleted-source export, and explicit history recovery. Delayed IndexedDB acknowledgement verified that edits stay locked during persistence. |
| Browser camera | Chromium's synthetic camera exercised countdown, recording, review, discard, and stopping a stream whose permission result arrived after navigation. This is not a physical-camera or gait-accuracy test. |
| Journal and planner in Expo web | Created dated entries, explicitly linked recordings, previewed and downloaded selected notes, revisited the exact prior-note reminder, kept/reviewed repeat preferences, and checked unsaved plan protection. Deleted-source and unavailable recording-store cases passed. Long export previews retained a visible Close control at phone and desktop widths; the final regression run had zero page errors. Routes, place data, and linked recording metadata were synthetic fixtures. |
| Responsive browser checks | Checked 320px, 390px, and 1280px layouts; the 320px comparison had no horizontal page overflow. Settled final check-in and camera runs completed with zero page errors. |
| Supabase UI | Fully intercepted Auth/REST responses exercised signup confirmation, sign-in without upload, selected backup, first-failure Retry visibility, conflict review/cancel/restore, cloud-only removal, and sign-out retaining local notes. Payload keys matched the metadata whitelist. Final mock runs had zero page errors; no real accounts or emails were created. |
| Native Android Expo Go | Expo Go 58.0.5 on an Android API 37 emulator loaded the app. A dated walk entry retained its date, feeling, and note after force-stop/relaunch. The system media picker imported a synthetic clip, original video played in review, and saving it made its setup available for reuse. The setup-discard guard retained edits when Keep editing was selected. At Android font scale 1.3, the entry and tabs remained readable; export retained its fixed Close control and reachable Share action after scrolling, and Close returned to the entry. ReactNativeJS and AndroidRuntime error logs were empty. Physical camera, native share destinations, and iOS execution were not tested. |
| Production bundles | `npx expo export --platform all` completed successfully with Android, iOS, web, server-rendering, and `/outing-api` output. This verifies bundling, not deployment or iOS runtime behavior. |
| Documentation | All 210 local links across 16 current/reference documents resolved; `git diff --check` passed. The screenshot index separates running-app evidence from earlier design sketches and distinguishes native from browser checks. |

The final type check and export used Node 22.23.3. The temporary Expo QA server and
Android emulator were stopped after testing; the emulator's original font scale was
restored. No source changes were needed during the final native pass.

The final SQL migration and assertions passed in an isolated PostgreSQL 15 container
with synthetic `auth.uid()`/roles and two synthetic users. Tests cover owner-only
reads, denied direct writes, denied cross-account operations, anonymous rejection,
version conflicts, idempotent retry, mutation reuse, metadata-only payloads, calendar
and timestamp validation, sanitized deletion, and prevention of resurrection. Migration
reapplication was also exercised. This does **not** establish live Supabase deployment,
Auth configuration, email delivery, or a production security audit.

## Remaining product and deployment gates

- The installed Expo SDK 58 development server has a reproducible HMR race: source
  edits clear its server module registry while concurrent render requests still use
  it. The controlled baseline failed 2 of 28 requests during edits; 24 concurrent
  requests without edits passed. Disabling async web routes failed to solve it
  (6 of 28 edit-race requests failed), so that candidate was reverted. A read-only
  comparison with the next compatible CLI did not establish a fix. Finish edits and
  restart Expo before a clean verification run. No internal Expo patch or speculative
  dependency upgrade is included.
- The configured Supabase hostname failed DNS resolution in the live connectivity
  check. The migration must be applied to the intended project and live sign-in,
  backup, account separation, and restore tested there. No live user accounts or
  confirmation emails were created during automated QA.
- Spoken-question limits are in memory per server process. Before public rollout,
  add a shared account or gateway quota and budget alerts; horizontal scaling can
  multiply the current per-process request allowance.
- Automated framing checks, full-clip inference, validated joint metrics, native pose
  inference, stride alignment, and conversational intent control remain unimplemented.
  The existing optional web overlay still inspects one paused frame.
- Route coverage remains the supported campus; standalone walk entries and recording
  history do not depend on that coverage. Backup does not make local media recoverable
  on another device.
- Human usability and audience overlap are unproven. Run the [research protocol](benchmark-feedback-research-protocol.md)
  with repeat setup, bookmark retrieval, plan-versus-entry distinction, and optional
  linking tasks. Keep voice intent work conditional on a measurable advantage over
  the direct interface.

The next useful refinements are evidence-driven: simplify any step that participants
cannot complete unaided, improve source/date comprehension where it fails, and add
search or multiple bookmarks only after real histories make retrieval difficult.
