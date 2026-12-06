# Benchmark visual design

Visual foundation implemented November 17, 2026; interaction revision December 5, 2026. The visual system is a **quiet trail journal**:
warm parchment, moss-green navigation and actions, cream reading surfaces, and
soft ochre trail markers. It restores the earlier green-and-beige direction with
warm editorial typography and gentler colors.

This document describes the route planner and the Check-ins prototype, with clip-only native playback and optional web joint exploration.
The [current product proposal](../notes/current/benchmark-proposal.md) continues to
define future gait measurement work; the optional browser landmark overlay is not a validated measurement.

## December 5 interaction revision

- **Plan:** persistent Benchmark header, compact purpose statement, three clear form rows,
  one Find a route action, and focused destination/preferences editors. Keep campus scope visible.
- **Destination:** reuse search and category filtering; selection is a local draft until confirmed.
- **Rest preferences:** distance first, optional explicit assumed-pace minutes conversion,
  grouped seat requirements, Save and Cancel. No claim of measured walking capacity.
- **Route choice:** one explained recommendation among matching returned candidates, with
  alternatives and consequential uncertainty still reachable and visible.
- **Walk guide:** one instruction at a time, manual progress, next planned rest, read-aloud,
  and expandable map. The guide does not track the person's location.
- **My walks:** clear saving/repeating language, recent walk access, inline deletion confirmation.
- **Check-ins:** a separate task destination for recording/import and actual-speed visual
  comparison. Camera content remains unobstructed; optional context follows capture. Web
  users can request a Knee, Hip, or Upper body landmark overlay on a paused frame. Keep
  it opt-in and clearly estimated, preserve the source video, and show loading/failure
  without blocking clip review. Native remains clip-only.
- **Help:** an explicitly illustrative, skippable example with no mutations to the real plan.

The three navigation tabs are **Plan**, **Check-ins**, and **My walks**. The third tab
serves the newly implemented independent recording task; it is not a generic profile tab.
On wider browser windows, primary task content uses a centered readable column. Preserve
large text and scrolling on small screens. The green/beige palette, serif/sans pairing,
and quiet glass controls remain the visual foundation.

See the [current implementation review](../notes/current/benchmark-implementation-review.md)
for new test evidence. The November native screenshots document the earlier composition,
not proof that the December layouts passed new native accessibility testing.

## Typography

Use **Lora Regular** for the wordmark, navigation titles, page introductions,
and card headings. Its conventional serif forms give the walking journal a
quiet, book-like character. Use **Source Sans 3 Regular / Semibold** for body
copy, controls, inputs, and measurements. This humanist sans-serif keeps practical
information easy to scan. Handwriting and simulated pen lettering are no longer
part of the design.

Fonts ship inside the app; they do not require a font CDN or network request.
Both SIL Open Font Licenses are included in `assets/fonts/`. The root waits for
font loading, with a system-font fallback on failure. Use `AppText` and
`AppTextInput` so screens share font selection and line-height rules.

| Role | Default size | Treatment |
|---|---:|---|
| Home introduction | 34 | Lora Regular, short lines |
| Page introduction | 28 | Lora Regular, wrapping |
| Card heading | 22 | Lora Regular |
| Body / main action | 18 | Source Sans 3; Semibold for emphasis |
| Supporting text | 16 | Source Sans 3 Regular |
| Caption | 14 | Source Sans 3 Regular |
| Prominent route measurements | 24–34 | Source Sans 3 Semibold, tabular numerals |

Use sentence case, natural spacing, and upright type. Avoid artificial italics,
faux bold, or decorative letter spacing. Allow system text scaling without a cap.
Long names belong in wrapping content, with short navigation titles. Keep body
leading at 1.5× and display leading at least 1.2×. Set `fonts.strong` or `fonts.body`
explicitly on large numeric values so they keep the sans-serif treatment instead
of being selected as display text by their size.

## Color and materials

| Role | Token | Purpose |
|---|---|---|
| Canvas | `#F3EFE5` | Quiet background and opaque fallback |
| Main ink | `#36483C` | Headings and reading text |
| Secondary ink | `#5D675B` | Supporting copy; stays opaque |
| Action | `#536F50` | Selected controls and primary actions |
| Warm accent | `#D7BE92` | Trail details and numbered steps |
| Caution ink | `#745734` | Uncertainty, paired with text and an icon |

Backgrounds stay in the green-and-beige family. The planner uses a muted moss
banner with cream text; other screens use parchment with very faint sage, fern,
or sand washes. Categories also use earthy tints. Avoid blue, pink, and bright
white washes that pull the app away from its walking theme.

Use three layers:

1. A mostly quiet parchment background with static, low-opacity washes.
2. Cream reading sheets with thin warm borders and minimal shadow.
3. Subtle warm glass for floating navigation and the planning action tray.

`GlassSurface material="control"` uses native Liquid Glass when the iOS runtime
reports support. Other devices use blur/tint and translucent gradients. Android
uses one static blur target per screen; scrolling cards do not allocate individual
blur textures. The floating tab bar uses the tinted fallback where it has no blur
target. Keep its cream tint understated; glass should not dominate the palette.
Never nest native glass surfaces or reduce opacity on their ancestors.
On Android use the shared box shadow instead of legacy elevation, which produced
opaque rectangles inside rounded translucent surfaces during QA.

Respect Reduce Transparency: replace atmospheric washes and glass backgrounds
with opaque surfaces. Keep text opaque in every mode. Decorative backgrounds
must neither intercept touches nor appear in accessibility navigation.

## Screen composition

Use the task-specific compositions above. Each screen has a short title and a clear
primary action. Place essential status beside the decision it affects; detailed source
provenance may expand without hiding route limits or uncertainty. Keep long names in
wrapping content and preserve enough bottom clearance for the floating tabs.

## Interaction and accessibility

- Shared interactive targets are at least 48 points; controls grow with their text.
- Preserve radio/tab/button roles, selected states, accessible labels, and route announcements.
- Reserve bottom space for floating navigation, including larger system text.
  Modal content also respects the bottom safe area.
- Use icons and words alongside status colors. A warm palette must not soften
  factual warnings about routes, unknown seating, or incomplete return plans.
- Primary button text is cream over a moss-green gradient. Palette checks give
  approximately 8.5:1 for main ink on parchment, 4.7:1 for supporting ink on sage,
  4.9:1 for cream on the lightest banner stop, and 5.2:1 on the lightest action
  stop. These checks are not a full accessibility certification.
- Status-bar text changes from light to dark as the green home banner scrolls
  away, and returns to dark when another screen is focused.
- Avoid perpetual motion. The background is static; native glass supplies its
  platform material behavior where available.

## Implementation and review

`src/theme/tokens.ts` owns the palette, spacing, typography scale, and shadows.
`src/components/Typography.tsx` owns font behavior.
`src/components/Glass.tsx` owns background, material fallbacks, and safe-area spacing.
Shared controls live in `src/components/ui.tsx`.

See the [screen-by-screen review and native screenshots](../notes/current/benchmark-design-review.md)
for findings, implemented revisions, checks, and remaining validation limits.

Material choices follow [Apple's Liquid Glass guidance](https://developer.apple.com/documentation/technologyoverviews/adopting-liquid-glass),
the [Expo Glass API](https://docs.expo.dev/versions/latest/sdk/glass-effect/),
and [Expo Blur's Android target model](https://docs.expo.dev/versions/latest/sdk/blur-view/).
Bundled font loading uses [Expo Font](https://docs.expo.dev/versions/latest/sdk/font/).
Font sources: [Lora](https://github.com/google/fonts/tree/main/ofl/lora) and
[Source Sans 3](https://github.com/adobe-fonts/source-sans).
