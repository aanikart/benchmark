# Earlier Benchmark directions

[Notes home](../README.md) · [Current product proposal](../current/benchmark-proposal.md) · [Current implementation guidelines](../current/benchmark-implementation-guide.md)

These documents preserve the reasoning behind earlier directions. Their recommendations, estimates, technology choices, and availability checks reflect their original context. They are not current product requirements or proof of implemented behavior.

## How the direction evolved

| Stage | Main question | Where to read |
|---|---|---|
| Initial exploration | Which gait or mobility app could serve a useful purpose? | [Seven-idea comparison](ideas/comparison.md) |
| Bench-finder planning, revised November 16, 2026 | Can public map data support walks with places to rest? | [Proposal](bench-finder/proposal.md), [open-data plan](bench-finder/open-data-plan.md), [API-first plan](bench-finder/api-first-plan.md) |
| Walking coach, November 17, 2026 | Can personal rhythms make short walks easier to follow? | [Walking-coach proposal](walking-coach/proposal.md) |
| Latest proposal, November 17, 2026 | Can repeated video check-ins make walking changes understandable? | [Current motion-check-in proposal](../current/benchmark-proposal.md), outside the archive |

The API-first plan remains useful technical context for the existing route-planning implementation. For the newest camera-based direction, use the [current implementation guidelines](../current/benchmark-implementation-guide.md); that implementation and its validation remain pending.

## Original ideas and naming

| Document | Subject |
|---|---|
| [Comparison](ideas/comparison.md) | Original ranking and tradeoffs among seven concepts |
| [Benchmark](bench-finder/proposal.md) | Walking routes and mapped resting places |
| [Evening Ready](ideas/evening-ready.md) | Preparing a familiar home path |
| [Kind Tempo](ideas/kind-tempo.md) | Optional walking rhythm and participation ritual |
| [Walk by Walk](ideas/walk-by-walk.md) | Familiar-walk journal and step estimates |
| [Bring a Note](ideas/bring-a-note.md) | Preparing a mobility-concern discussion record |
| [Days on Foot](ideas/days-on-foot.md) | Walking experiences and daily context |
| [Move in View](ideas/move-in-view.md) | Camera-assisted exercise replay and repetition review |
| [Name review](ideas/name-review.md) | Earlier naming rationale and preliminary availability checks |

Their illustrations are in [ideas/assets/](ideas/assets). The [shared build guide](../reference/build-guide.md) is maintained as a reference outside the archive.

## Earlier implementation plans

- [Open-data plan](bench-finder/open-data-plan.md): detailed route, data, UI, and implementation exploration.
- [API-first plan](bench-finder/api-first-plan.md): subsequent proposal for automated place discovery, route comparison, and saved outings.

These plans describe the bench-finder direction. Neither is an implementation plan for pose estimation.

## Walking-coach concept

- [Product proposal](walking-coach/proposal.md): personal rhythms, short sessions, and comfort feedback.
- [Interactive concept](walking-coach/assets/walking-gears.html): simulated setup, walking, and feedback flows from that proposal. This is an HTML fragment for inline preview, not a standalone application or a pose-analysis demonstration.

## Original instructions now have their own folder

See [notes/instructions](../instructions/README.md) for the original instructions, numbered `00`, `01`, and onward in creation order.
