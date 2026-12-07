# Benchmark notes — start here

## Sprint 2 delivery

The [sprint report](../docs/sprint-report.html) records the delivered bench finder, route planner, voice guide and standalone build checks. The December 6 Sprint 2 instructions set the focus on finding benches and optimizing walking routes. The dated proposals below preserve earlier directions and their implementation history.

**Latest voice revision:** [Cross-platform voice conversation and adversarial review](current/benchmark-voice-conversation-review.md) documents the implemented `gpt-realtime-2.1` conversation, automatic turn detection, voice selection, context retrieval and device verification. It supersedes the sprint report's earlier single-question voice interaction; the gait-analysis voice extension below remains a proposal.

The [demo script and recording guide](../docs/benchmark-demo-script.md) provides a timed narration, exact screen actions, setup steps and fallback wording based on that report. Rehearse from the [single-presenter PDF](../output/pdf/benchmark-demo-script.pdf) or [two-presenter PDF](../output/pdf/benchmark-two-presenter-script.pdf).

## Earlier Benchmark proposals

**The proposal and implementation guide in `current/` preserve the earlier check-in and gait-analysis direction.** Sprint 2 adds a separate voice guide for benches, route choices, and rest settings; it does not analyze recordings. The voice-agent design describes a broader, proposed gait-analysis extension, with its own architecture and adversarial review.

| Read in order | File | What it contains |
|---|---|---|
| 1. What to build and why | [**Current Benchmark proposal**](current/benchmark-proposal.md) | Purpose, audience, naming, recording flow, comparison UI, and product scope |
| 2. How to build and validate it | [**Current Benchmark implementation guidelines**](current/benchmark-implementation-guide.md) | MediaPipe and YOLO evaluation, measurement boundaries, architecture, build sequence, and validation gates |
| 3. Proposed gait-analysis voice and agent extension | [**Voice-agent design**](current/benchmark-voice-agent-design.md) | Turn-based `gpt-realtime-2.1`, Supabase, source-linked education, modular architecture, evidence-bound tools, and evaluation gates |
| Review evidence | [Independent adversarial critique](current/benchmark-voice-agent-review.md) | Original critique of the first draft; the design records each finding's disposition and subsequent API review |

**Latest implementation (December 6, 2026):** [Integrated implementation and review](current/benchmark-integrated-implementation-review.md) records repeat setup, source-owned bookmarks, dated walk entries, explicit recording links, contextual help, and optional Supabase walk-note backup. The [sprint report](../docs/sprint-report.html) covers the delivered bench finder, route planner, voice guide, and standalone build. The [integrated experience proposal](current/benchmark-integrated-experience-proposal.md) preserves the design rationale and its future gates; its layout sketches are not app screenshots.

**Newest extension backlog (December 6, 2026):** [Exceptional-experience action items](current/benchmark-extension-action-items.md) contains 35 proposed tasks for interactive comparison, capture assistance, questions across check-ins, optional voice controls, reference collections, and interactive review packets. It includes dependencies, acceptance criteria, validation, and demo evidence. These extensions are planned work, separate from the delivered baseline above.

**Earlier check-in work.** The December 5 review records a browser-only pose experiment. Sprint 2 keeps check-ins to clip capture, playback, and comparison; the spoken guide answers route-planning questions and does not inspect video. Walking routes use mapped paths, seats, and the preferences a person chooses.

**Latest implemented styling:** [Visual design specification](../mobile-app/DESIGN.md)
and [screen review with native screenshots](current/benchmark-design-review.md).
The design specification includes the December interaction revision. The native screenshot review preserves the November typography/palette evidence; current revision evidence is in the implementation review below.

**Latest feedback evaluation (December 4, 2026):** [Peer-feedback review and improvement ideas](current/benchmark-peer-feedback-review.md).
It analyzes the supplied route-planner feedback against the current app, prioritizes possible revisions, and carries the relevant lessons into the gait proposal. The December 4 review records the rationale; the action tracker below records subsequent implementation and outstanding validation.

**Action checklist (December 5, 2026):** [Detailed feedback action items](current/benchmark-feedback-action-items.md) — delivery status, priorities, dependencies, and acceptance criteria for the current app and separate gait experiments.

**Current implementation evidence:** [December 6 integrated review](current/benchmark-integrated-implementation-review.md), following the [December 5 feedback implementation review](current/benchmark-implementation-review.md).
**Human validation still to run:** [Research protocol and session worksheet](current/benchmark-feedback-research-protocol.md), covering minutes comprehension, planner usability, and repeat video check-ins.

## Instructions and supporting material

| Looking for | Read |
|---|---|
| Original instructions, in creation order | [Instructions index](instructions/README.md) |
| Course requirements and shared engineering guidance | [Build guide](reference/build-guide.md) and [assignment PDF](../docs/final-project-instruction.pdf) |
| Original peer feedback | [Team 18 feedback PDF](reference/peer-feedback/team-18.pdf), preserved unchanged; see the [evaluation](current/benchmark-peer-feedback-review.md) |
| Earlier proposals, technical plans, and prototypes | [Archive index](archive/README.md) |

## Structure

```text
notes/
├── README.md                              Start here
├── current/                               NEWEST Benchmark direction
│   ├── benchmark-proposal.md              Product purpose and experience
│   ├── benchmark-implementation-guide.md  Technical guidance and build gates
│   ├── benchmark-voice-agent-design.md    Proposed gait-analysis voice/API/database extension
│   ├── benchmark-voice-agent-review.md    Original independent critique
│   ├── benchmark-integrated-experience-proposal.md Latest exploration aligned with the current app
│   ├── benchmark-integrated-implementation-review.md Latest delivered changes and verification
│   ├── benchmark-extension-action-items.md Newest extension backlog; not yet delivered
│   ├── benchmark-design-review.md         Latest implemented styling review
│   ├── benchmark-peer-feedback-review.md Peer feedback, priorities, and experiments
│   ├── benchmark-feedback-action-items.md Detailed checklist and delivery status
│   ├── benchmark-implementation-review.md Current implementation/testing evidence
│   ├── benchmark-feedback-research-protocol.md Human-study protocol and worksheet
│   └── assets/                            Screen-review evidence
│       ├── design/                        Earlier native styling screenshots
│       ├── feedback-implementation/       Revised Expo web flows and joint preview
│       ├── integrated-experience/         Proposed layouts, clearly labeled as sketches
│       └── integrated-implementation/     December app screenshots and native evidence
├── instructions/                          Original instructions in creation order
│   ├── README.md                          Instruction index and numbering rule
│   ├── 00-brainstorm-ideas.md
│   └── 01-rethink-bench-finder.md
├── reference/                             Shared course and engineering material
│   ├── build-guide.md
│   ├── peer-feedback/team-18.pdf           Supplied peer feedback; source material
│   └── assets/
└── archive/                               EARLIER directions; historical context
    ├── README.md
    ├── ideas/
    │   └── assets/
    ├── bench-finder/
    └── walking-coach/
        └── assets/
```

## Keeping the notes organized

- Maintain the latest product decisions in `current/benchmark-proposal.md` and their technical guidance in `current/benchmark-implementation-guide.md`. Keep their status and cross-links aligned.
- Store original instruction documents in `instructions/`, with consecutive two-digit prefixes in creation order (`00`, `01`, `02`, …). Preserve existing numbers and the original intent; keep file references aligned with their current locations.
- Put reusable guidance in `reference/` and the assignment itself in `docs/`.
- Move superseded directions into named folders in `archive/`, with links to their replacements. Historical instructions and plans retain their original context; their existence does not make old product requirements current.
- Keep illustrations and prototypes in `assets/` beside their owning documents. Label simulated and historical concepts in the index.
- Use descriptive lowercase filenames with hyphens. Outside `instructions/`, prefer document dates and status over global sequence numbers.
- Use relative links, update the appropriate index, and repair inbound links when moving or splitting a file. Keep each specification in one place.

[Repository home](../README.md)
