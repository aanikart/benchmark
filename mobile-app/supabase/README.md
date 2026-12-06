# Optional walk-note backup

This slice synchronizes **explicitly selected walk-entry metadata**, using Supabase Auth and Postgres. Local planning, journal entries, and recordings do not require it. It uploads no videos, photos, pose data, route geometry, plan IDs, or check-in IDs. A boolean records whether an entry had device-local sources; those sources cannot be recovered from this backup.

## Deploy the database

1. Open the intended Supabase project's **SQL Editor** as its administrator.
2. Run the complete [metadata migration](migrations/202612060001_walk_entry_metadata.sql). It creates or updates two namespaced tables and one authenticated RPC. Reapplying it reinstalls the validation constraint transactionally. It does not modify unrelated app tables, create buckets, send email, or upload local data.
3. Confirm RLS is enabled on `benchmark_walk_entries` and `benchmark_walk_mutations`. The authenticated role can select only its own entries. Client roles cannot directly insert/update/delete either table; writes pass through `benchmark_apply_walk_entry`.
4. Enable the project's email/password provider and configure its confirmation email redirect/site URL. The app supports **Create account** and existing-account sign-in. When email confirmation is enabled, users confirm by email, then return to the app to sign in. Only the explicit Create account action can request a registration email. A password-reset flow is not implemented.
5. Set `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY` in `mobile-app/.env`, preserving other keys. Never place a secret/service-role key in a public variable. Restart Expo after configuration changes.
6. Open **My walks → Back up walk notes**, sign in, then press **Back up these notes** on a chosen entry. This explicitly queues and attempts that entry only. **Retry backup** retries all previously selected pending changes. Sign-in alone never uploads entries.

The public client key is insufficient to run administrative SQL. Applying the file requires the project's SQL Editor or a separately authorized deployment credential; this repository does not contain one.

## What users can verify

- An unsent entry says **Saved on this device**. Queueing changes it to **Waiting to back up**. A network failure retains the same mutation for retry. Only a persisted server acknowledgement produces **Backed up**.
- Editing an acknowledged entry changes its status to **Changed here · not backed up**. The user chooses when to queue the new notes.
- **Check cloud backup** reads only the current account and never imports automatically. **Restore this note** opens a review dialog and requires confirmation before replacing a local entry. The local compare-and-swap merge uses the snapshot shown in that dialog. A concurrent local edit is retained and reported.
- On another device, restore creates an entry without source links. On the original device, existing local source links remain. Videos and plans are neither uploaded nor downloaded.
- A cloud conflict shows the cloud note while retaining the local note. The person may queue the latest local note against that version or explicitly use the displayed cloud version locally. A second concurrent cloud edit causes another version conflict.
- A deleted local entry is a sanitized tombstone. Choose **Remove cloud copy** on that local entry to remove cloud note content. Removing a live cloud copy from the cloud list requires a confirmation and retains the local journal entry. If deletion follows an already queued live edit, the next explicit backup attempt replaces that pending content with a tombstone before sending anything. Cloud deletion is irreversible for that entry ID; stale clients cannot resurrect it. The person can retain an independent local copy or create a new entry with a new ID.
- Discarding a queued change stops that upload but does not undo an operation already accepted by the server. Refresh the cloud list to inspect it. Existing local data stays intact.
- Sign-out is local to this device. It clears visible cloud results and stops using that session, but local journal copies intentionally remain on the device. Queues are keyed by account and can be retried only after that account signs back in. An entry already bound to account A cannot be queued by account B. Signing out is not a device-data wipe; use entry deletion/device storage controls for that purpose.

## Sync protocol and failure boundaries

Each mutation includes a stable mutation UUID and the last acknowledged cloud version. The database transaction binds its owner to `auth.uid()`, serializes writes for that owner's entry, compares the expected version, and persists an idempotency receipt. Replaying an accepted mutation returns the same version; changing its body with the same ID is rejected. Receipt rows contain a fingerprint/version, not historical note bodies. Cloud tombstones contain no note payload and stay present to reject stale resurrection.

The local outbox is durable. Native state writes are serialized; browser state uses IndexedDB with a renewable cross-tab lease, verified again in every atomic acknowledgement write. An interrupted tab's lease expires, and another tab can retry the same mutation. HTTP LAN previews do not require Web Locks for this cloud queue. A tab that loses its lease cannot overwrite the new owner's queue. Network operations have bounded deadlines. There is no background upload or automatic cloud-to-local merge.

Journal and cloud outbox storage are separate. A confirmed restore cancels any pending upload for that entry before writing the journal, preventing an older queued note from undoing the restore. If the journal merge or later acknowledgement fails, local data remains available and the UI reports an error; the canceled upload is not automatically reinstated. Refresh and review before syncing. Do not claim end-to-end transactional storage or encrypted local data. No cloud service or platform-accuracy SLA is established by this prototype.

## Verification

- Run `npm test -- --runInBand cloudSync.test.ts cloudActions.test.ts cloudAuth.test.ts cloudAuthFetch.test.ts cloudClient.test.ts` from `mobile-app` for metadata minimization, durable/idempotent retries, account isolation, conflict retention, newer local edits, tombstones, and bounded authentication requests.
- Run [SQL assertions](tests/walk_entry_metadata_assertions.sql) after the migration **in a disposable database/project**. They add synthetic users/entries inside a rollback transaction and check owner RLS, forbidden direct writes, authenticated RPC ownership, optimistic concurrency, idempotence, rejected media fields, immutable tombstones, and anonymous denial. They do not send email.
- Parent integration testing executed the migration/assertions against an isolated PostgreSQL 15 instance with a test `auth.uid()`/roles. That checks SQL behavior; it does not demonstrate that the user's live project has this schema or that hosted authentication/restore works.
- Live read-only availability checks used only the public configuration, printed no credentials, and failed DNS (`ENOTFOUND`) in this environment, including an escalated-network attempt. Live deployment and authenticated two-account testing remain unverified until configuration/network access and SQL application succeed.

For a live acceptance pass, use two consenting test accounts: create/edit/sync a synthetic note in A, sign into A on another device and restore it, create a concurrent edit on each device and verify the conflict choices, retry after an interrupted acknowledgement, delete while the other device is offline and verify no resurrection, then confirm B cannot read or mutate A's rows. Clear synthetic local/cloud records afterward using the normal deletion flow. Do not use personal gait recordings for this test.

## Primary references

The implementation follows Supabase's [React Native authentication setup](https://supabase.com/docs/guides/auth/quickstarts/react-native), [password sign-in API](https://supabase.com/docs/reference/javascript/auth-signinwithpassword), [user-triggered signup API](https://supabase.com/docs/reference/javascript/auth-signup), and [row-level security guidance](https://supabase.com/docs/guides/database/postgres/row-level-security). Project-specific idempotency, conflict, restore, and deletion behavior is defined by this repository's RPC and outbox; it is not a guarantee supplied by the SDK.
