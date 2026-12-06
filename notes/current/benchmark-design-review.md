# Benchmark styling review

**Date:** November 17, 2026  
**Status:** implemented in the existing route-planning app; reviewed in Android Expo Go.  
**Design source:** [mobile-app/DESIGN.md](../../mobile-app/DESIGN.md).

This is the latest visual-design review. The [product proposal](benchmark-proposal.md)
and [implementation guidelines](benchmark-implementation-guide.md) still define the
proposed pose-based product; those features have not been built by this styling pass.

## Current revision: natural typography

The user requested conventional typography instead of handwriting. The app now
pairs **Lora Regular** headings with **Source Sans 3 Regular / Semibold** body
text, controls, inputs, and measurements. The restrained serif/sans pairing gives
the green-and-beige walking journal a field-guide character. Route measurements
use sans-serif tabular numerals, including the pause-distance selector.

The handwritten font files were removed. Both new families and their licenses
are bundled locally, preserving offline font loading. The existing moss, cream,
and parchment palette is retained. See the updated
[design specification](../../mobile-app/DESIGN.md) for the current type roles.

Current native previews: [home](assets/design/natural-type-home.jpg),
[journal](assets/design/natural-type-journal.jpg), and
[route instructions](assets/design/natural-type-detail.jpg). TypeScript and both
iOS/Android bundle exports passed with all three font assets. Android review
confirmed heading wrapping, controls, route distances, and longer instructions.
The [150% text-size check](assets/design/natural-type-large.jpg) also passed;
the emulator text setting was restored afterward.

## Previous palette revision: green and beige, made gentler

The user requested a return to the earlier green-and-beige style. The app now
uses a muted moss-green banner, warm parchment backgrounds, cream cards, sage
selection states, and soft ochre trail markers. Strong blue/rose washes were
removed. Glass is restrained and warm rather than a dominant visual effect.

Balsamiq Sans remains the readable handwriting family. Headings and navigation
now use Regular, with a smaller 34/28/22-point display scale. Bold is reserved for
important controls and body labels. Shadows and card edges are softer; text stays
opaque and readable. Home status-bar text adapts when the green banner scrolls
away and when navigating to another screen.

Palette checks: main ink on parchment 8.5:1; secondary ink on sage 4.7:1; cream
on the lightest banner stop 4.9:1; cream on the lightest action stop 5.2:1. The
[design specification](../../mobile-app/DESIGN.md) describes this current version.

Current screenshots: [home](assets/design/trail-theme-home.jpg),
[journal](assets/design/trail-theme-journal.jpg),
[saved walk](assets/design/trail-theme-detail.jpg), and
[scrolled planner](assets/design/trail-theme-scrolled.jpg).

Checked in Android Expo Go: home, journal, saved detail, tab navigation, and
scrolling past the banner. The review caught content showing through the status
bar; a matching safe-area background now keeps that region clear. TypeScript,
whitespace checks, and iOS/Android native bundle exports passed. Native iOS 26
glass remains a device-verification item from the original review.

## Previous typography revision after user feedback

The user found the original Caveat/Kalam pairing hard to read. That revision
used **Balsamiq Sans Regular and Bold**: upright, separated characters with less
slant, clearer numerals, and consistent emphasis. The bundled fonts work offline.
Headings and navigation titles were resized for the wider letterforms; body
text remains 18 points with generous line spacing and system text scaling.

New native screenshots: [home](assets/design/readable-font-home.jpg),
[journal and distances](assets/design/readable-font-journal.jpg), and
[longer instructions](assets/design/readable-font-detail.jpg). TypeScript and
both native bundle exports passed with the two replacement font assets.
[150% system text](assets/design/readable-font-large.jpg) was also checked for
wrapping, numerals, and navigation labels; the emulator setting was restored.

The visual-design specification has been updated. The original review and
screenshots below are retained as the history of the first styling pass.

## Initial direction and rationale

The initial styling pass resembled a personal walking journal: Caveat headings, Kalam body
text, dark botanical ink, diffuse sage/sky/rose washes, translucent reading
surfaces, and glass navigation. Handwriting is part of the interaction design,
including search fields, labels, route measurements, and saved notes.

The main design tension was expressiveness versus legibility. The resolution is
to use freer handwriting for short headings, clearer handwriting for practical
information, and opaque text above translucent surfaces. Glass is strongest on
controls; long passages sit on quieter sheets. Warmth does not change the meaning
of route warnings or data-quality labels.

## Review → suggestion → revision

| Review finding | Suggested change | Implemented revision |
|---|---|---|
| Handwriting could crowd control labels and descenders | Increase leading and give text flexible width | Central typography wrapper, 1.5× body leading, flexible button labels and horizontal breathing room |
| Uniform glass on every element would compete with reading | Give navigation stronger material depth than content | Native/fallback glass controls; quieter translucent reading sheets |
| Initial Android shadows left opaque rectangular patches | Replace legacy elevation on translucent surfaces | Shared Android box shadows; checked on search, planner, and journal screens |
| Early secondary ink was too light against the strongest wash colors | Darken the ink while keeping the background airy | Changed secondary ink to `#425A51`; checked against all raw wash colors, including blue |
| Long destination names were cut off in the navigation header | Keep the header short and put the full name in wrapping content | “Ways there” header plus full destination in the page introduction; saved names also live in page content |
| Distance labels had too little room beside long place names | Reserve a wider trailing column | Increased the distance column and added horizontal text padding |
| Floating controls could cover content at larger text sizes | Reserve space based on text scale and device insets | Screen-level bottom allowance; modal safe-area padding; verified at system font scale 1.5 |
| Some route labels still looked like dashboard captions | Use the same conversational typography throughout | Sentence-case section, statistic, and timeline labels |
| Saved walks needed a purposeful first-use state | Explain how a walk gets here | Journal illustration, useful empty-state copy and planning action; explicit loading state |
| A loading map initially looked like an empty panel | Make loading visible without disturbing route content | Native map loading indicator in the app palette; verified real map, route line, and markers after loading |
| Transparency may be unavailable or unwanted | Provide a complete opaque material mode | Capability checks and Reduce Transparency handling; gradients and glass backgrounds become opaque |

## Original screen-by-screen result

| Screen | What changed | Evidence |
|---|---|---|
| Planner | Airy introduction, contour motif, trail illustration, numbered sections, glass action tray and floating tabs | [Home](assets/design/home.jpg), [150% text](assets/design/home-large-text.jpg) |
| Starting point | Handwritten prompt, softer search field, spacious place rows and building context | [Search with keyboard](assets/design/search.jpg) |
| Comparison | Sky wash, clearer pause-distance hierarchy, full destination name, distinct route options | [Comparison](assets/design/comparison.jpg) |
| Route steps | Map sheet, prominent distances, sentence-case timeline, read-aloud icon | [Route steps](assets/design/steps.jpg) |
| Place detail | Large handwritten title, softly grouped facts, readable uncertainty labels | [Place detail](assets/design/place.jpg) |
| Save | Rose wash, generous name/note fields, large return-choice rows, safe-area spacing | [Save form](assets/design/save.jpg) |
| Journal | Purposeful empty state and warm saved cards with readable measurements | [Saved walks](assets/design/journal.jpg), [empty state](assets/design/journal-empty.jpg), [150% text](assets/design/journal-large-text.jpg) |
| Saved detail | Full walk name, freshness notice, route timeline and journal editing controls | [Saved walk](assets/design/saved-walk.jpg) |

Screenshots are actual Android emulator renders, resized for documentation.
Search, place-detail and empty-state images were captured before the final
secondary-ink darkening; their layouts are unchanged. Other screenshots show the
revised palette. The save form scrolls to its remaining actions below the fold.

## Validation

- Android Expo Go, API 37 emulator, 1080×2400 display: exercised starting-point
  search, destination selection, place details, live route comparison, map and
  timeline, save form, journal, saved detail, and re-planning a saved walk.
- Used real routes from Coupa Cafe to The Burghers of Calais. Saved one outward
  plan with “Decide later”; confirmed it appeared in the local journal and opened.
- Increased system font scale to 1.5 and checked home, navigation, wrapping saved
  names, and measurement/chip layout. Restored scale to 1.0 afterward.
- `npm run typecheck`: passed.
- `npm test -- --runInBand`: 99 tests across nine suites passed. These validate
  existing behavior; they are not a substitute for the native visual review.
- Expo native bundle exports passed for iOS and Android, including all three
  locally bundled font files. These are JavaScript/assets exports, not signed
  native builds.
- Palette checks: main ink over sage wash is approximately 7.4:1; secondary ink
  exceeds 4.5:1 over the raw wash colors; white primary labels exceed 4.8:1 against
  the lightest action-gradient stop. Full screen-reader and accessibility audits
  are separate from these checks.

## Remaining validation and design guidance

Native Liquid Glass is guarded by runtime support checks, with Android/older-iOS
fallbacks. The native iOS 26 material and iOS Reduce Transparency setting still
need physical-device or compatible-simulator visual verification; the available
simulator runtime is iOS 18.5. Android fallback rendering was directly reviewed.

Future iteration should test handwriting comprehension with intended users,
especially the distance numerals and longer instructions. If that testing shows
friction, offer a plain-text reading preference while retaining handwritten
headings. This is a research recommendation, not a result claimed from the
emulator review.

When the pose-based product is implemented, reuse the typography, calm materials,
and journal patterns, but keep the camera preview visually unobstructed and
measurement confidence explicit. The current route-planner composition should
not dictate the future recording flow.

[Notes home](../README.md) · [Visual design specification](../../mobile-app/DESIGN.md)
