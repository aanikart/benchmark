# Benchmark notes — start here

## Latest Benchmark direction

**The proposal and implementation guide in `current/` describe the newest Benchmark direction.** The product uses repeatable video check-ins to compare a person's walking with their own reference recording. The voice-agent design is a recommended extension, with its own architecture and adversarial review.

| Read in order | File | What it contains |
|---|---|---|
| 1. What to build and why | [**Current Benchmark proposal**](current/benchmark-proposal.md) | Purpose, audience, naming, recording flow, comparison UI, and product scope |
| 2. How to build and validate it | [**Current Benchmark implementation guidelines**](current/benchmark-implementation-guide.md) | MediaPipe and YOLO evaluation, measurement boundaries, architecture, build sequence, and validation gates |
| 3. Recommended voice and agent extension | [**Voice-agent design**](current/benchmark-voice-agent-design.md) | Turn-based `gpt-realtime-2.1`, Supabase, source-linked education, modular architecture, evidence-bound tools, and evaluation gates |
| Review evidence | [Independent adversarial critique](current/benchmark-voice-agent-review.md) | Original critique of the first draft; the design records each finding's disposition and subsequent API review |

**Status: implemented; validation gates remain.** The app includes the revised route planner and Check-ins for local capture/import, manual video comparison, and observations. Web additionally supports optional MediaPipe estimated-joint overlays on paused frames; native remains clip-only. Validated gait measurements, automatic segmentation, stride alignment, and human product validation remain open. Files in `archive/bench-finder/` describe that older direction; they are not implementation guidelines for the newest proposal.

**Latest implemented styling:** [Visual design specification](../mobile-app/DESIGN.md)
and [screen review with native screenshots](current/benchmark-design-review.md).
The design specification includes the December interaction revision. The native screenshot review preserves the November typography/palette evidence; current revision evidence is in the implementation review below.

**Latest feedback evaluation (December 4, 2026):** [Peer-feedback review and improvement ideas](current/benchmark-peer-feedback-review.md).
It analyzes the supplied route-planner feedback against the current app, prioritizes possible revisions, and carries the relevant lessons into the gait proposal. The December 4 review records the rationale; the action tracker below records subsequent implementation and outstanding validation.

**Action checklist (December 5, 2026):** [Detailed feedback action items](current/benchmark-feedback-action-items.md) — delivery status, priorities, dependencies, and acceptance criteria for the current app and separate gait experiments.

**Current implementation evidence:** [Implementation and adversarial review](current/benchmark-implementation-review.md).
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
│   ├── benchmark-voice-agent-design.md    Recommended voice/API/database extension
│   ├── benchmark-voice-agent-review.md    Original independent critique
│   ├── benchmark-design-review.md         Latest implemented styling review
│   ├── benchmark-peer-feedback-review.md Peer feedback, priorities, and experiments
│   ├── benchmark-feedback-action-items.md Detailed checklist and delivery status
│   ├── benchmark-implementation-review.md Current implementation/testing evidence
│   ├── benchmark-feedback-research-protocol.md Human-study protocol and worksheet
│   └── assets/                            Screen-review evidence
│       ├── design/                        Earlier native styling screenshots
│       └── feedback-implementation/       Revised Expo web flows and joint preview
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
