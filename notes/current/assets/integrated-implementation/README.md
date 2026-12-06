# Integrated revision: screen evidence

[Implementation and verification record](../../benchmark-integrated-implementation-review.md)

These are screenshots of the running app. Walks, observations, accounts, and videos
shown here are synthetic QA fixtures. Cloud screenshots use intercepted Supabase
responses; they do not prove live deployment. Video test patterns are not gait data.

## Current web experience

- [Short repeat setup](repeat-setup.jpg)
- [Phone comparison](comparison-final.jpg) and [wide comparison](comparison-wide.jpg)
- [Specific recorded setup differences](setup-differences.jpg)
- [Remembered original moment](remembered-original.jpg)
- [Removed source at 320px](source-removed-narrow.jpg)
- [Comparison export with a fixed Close control](comparison-export-final.jpg)
- [Camera review](camera-review.jpg)
- [Walk with a linked recording](journal-linked-entry-final.jpg)
- [Selected walk-note export](journal-export-fixed-close-final.jpg) and [wide export](journal-export-fixed-close-wide-final.jpg)
- [Dated reminder on a repeated plan](journal-prior-reminder-final.jpg)
- [Independent entry](journal-independent-phone-final.jpg) and [wide layout](journal-independent-wide-final.jpg)
- [Unavailable linked sources](journal-missing-sources-final.jpg)
- [About this route](journal-route-task-sheet-final.jpg) and [wide task sheet](journal-route-task-sheet-wide-final.jpg)
- [Backup selection](cloud-signed-in.jpg), [pending backup](cloud-pending.jpg), and [wide backup view](cloud-wide.jpg)
- [Conflict review](cloud-conflict-review.jpg) and [cloud removal review](cloud-remove-review.jpg)

## Android Expo Go

- [Dated walk entry](native-journal-entry.png) and [entry after restart](native-journal-persisted.png)
- [Imported video review](native-checkin-import.png)
- [Saved setup reminder](native-repeat-setup.png) and [reused setup](native-repeat-action.png)
- [Scrolled export at 130% system text size](native-large-text-export-scrolled.png)

Native screenshots come from Expo Go on an Android emulator. They do not establish
physical-camera behavior, iOS compatibility, or gait-measurement accuracy.

`before/` contains intermediate screenshots retained for comparison, not the latest UI.
The implementation review distinguishes browser testing, native Expo Go verification,
mocked cloud behavior, isolated SQL checks, and remaining live-service work.
