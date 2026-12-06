# Benchmark feedback research protocol

[Notes home](../README.md) · [Action tracker](benchmark-feedback-action-items.md) · [Implementation evidence](benchmark-implementation-review.md)

**Prepared:** December 5, 2026. **Status:** ready to schedule; no participant recruitment, sessions, or follow-ups have been conducted by this implementation pass.

This protocol addresses A12 (minutes comprehension), A15 (planner usability), and G04
(solo recording, comparison value, repeat use). It complements software checks; it does
not establish gait measurement accuracy, clinical benefit, or population-level demand.

## Recruitment and consent

Assign a team member to recruit 5-8 people who already plan walks around rest preferences.
Use a separate formative group of people who already have a reason to review their walking
on video for the check-in study. Ask about a recent concrete occasion and their current
workaround. Do not recruit only classmates or infer need from enthusiasm for the concept.
No outreach messages are authorized or sent by this document alone.

Before a session, explain the purpose, expected activities, approximate time commitment,
optional screen/video recording, storage location, retention period, and who may see the
recordings. Let participants skip any task or stop. Obtain consent before recording.
Use participant IDs in notes, store contact details separately, and agree on deletion of
research copies. Do not collect medical histories unless a separately justified research
protocol requires them. Participants choose familiar, suitable walking conditions and
retain their usual aids; never ask them to exceed their preferences for the test.

Suggested allocation: 25-35 minutes for planner tasks; 30-45 minutes for first video setup,
with a second setup on another day and a brief one-week follow-up. Pilot timing before
promising it to participants.

## Session procedure

Start with the current baseline or revised prototype in counterbalanced order. Use
equivalent tasks/different destinations or clips so practice does not explain the result.
Record device/browser/app version, network state, text-size settings, and any accommodations.
Read tasks neutrally. Avoid naming the control to press; let the participant attempt the
task before asking for an explanation. Record assistance explicitly rather than counting
an assisted completion as independent success.

| Task | Neutral prompt | Evidence to record |
|---|---|---|
| First impression | “What do you think this app helps you do? Show where you would start.” | Explanation, first action, hesitation, time |
| Plan | “Plan a walk from this place to this destination using the rest preference you chose.” | Completion, wrong selections, backtracking, assistance, defaults understood |
| Compare | “Choose a route and tell me why you chose it.” | Rest-vs-distance tradeoff, ability to locate alternatives, interpretation of recommendation |
| No match | “None of the routes meets the preference. What would you do next?” | Recovery, whether they think the app changed their setting |
| Seating uncertainty | “What do you know about this planned rest stop? What remains unknown?” | Whether mapped status is mistaken for availability or in-person verification |
| Manual guide | “Find the next instruction and next planned rest. Move forward and then return.” | Wrong taps, rereading, whether progress is mistaken for live location |
| Save and retrieve | “Keep this walk for another day. Leave this screen, then find and plan it again.” | Discovery, completion time, snapshot/freshness comprehension |
| Minutes preference | “Set a time between rests that makes sense to you. Explain the distance the app shows.” | Pace assumption, approximate-vs-personal interpretation, response to changing pace |
| Unknown preference | “Suppose you don't know a suitable distance or time. Show what you would do.” | Whether explanation is useful, guessed limits, abandonment |
| Solo capture | “Save a walking recording you could compare later.” | Placement assistance, setup time, permissions, unusable footage, reasons for retakes |
| Repeat setup | “Make a second recording using the earlier setup.” | Reproduced orientation/direction/framing, independent completion, space constraints |
| Compare clips | “Compare these recordings and show a moment you want to remember.” | Effort vs ordinary phone clips, source playback recovery, useful observation, overinterpretation |
| Optional web joint overlay | “Pause the clip, explore an estimated joint, and explain what the overlay tells you and what it cannot establish.” | Discoverability, loading/failure recovery, whether estimated landmarks are mistaken for validated angles, diagnosis, or improvement |
| Notes/bookmark | “Leave a reminder, then find it after leaving this screen.” | Retrieval, accidental loss, understanding of personal observation vs measurement |
| Export/delete | “Show what would leave the app if you shared this. Then remove the example record.” | Preview comprehension, text-only export understood, confirmation/recovery behavior |

Use example or consented footage for destructive/share tasks. Do not publish or send any
participant recording as part of a test without their separate explicit choice. First
exercise guide controls while stationary; conduct any walking trial only in a suitable
setting with permission to stop and ask for help.

## Session worksheet

```text
Participant ID:
Study track: planner / minutes / check-ins
Date, facilitator, consent recorded:
Build/version and device/browser:
Accessibility settings/accommodations:
Existing reason/workaround (concrete recent example):
Prototype order and task variants:

Task:
Outcome: independent / assisted / incomplete / skipped
Time to first action / completion:
Errors, wrong turns, hesitation:
Assistance given (exact words):
Participant explanation (quote or clearly labeled paraphrase):
Observed fact:
Team interpretation (separate from observation):
Suggested revision:
Severity: prevents completion / changes decision / slows task / cosmetic
Evidence reference (consented recording or anonymized note):

End of session:
What would they use again, and for what actual occasion?
What would they use instead?
Deletion/retention request:
Follow-up permission and agreed date:
```

## Decision criteria

For the first five planner sessions, aim for at least four participants identifying the
purpose/starting action in roughly 10 seconds and completing the plan unaided. Treat these
as provisional formative goals. Every tested person should understand that mapped seating
is unconfirmed and that guide advancement is manual; a material misunderstanding requires
revision even if completion times look good.

For minutes mode, require a correct explanation of the assumed pace and its effect on the
distance preference. If people interpret it as a measured capacity or personal time
prediction, revise or defer that option. Do not resolve misunderstanding solely by adding
more disclaimer text; test simpler control labels and alternate presentations.

For check-ins, compare setup effort, usable footage, review effort, and useful retrieval
with the ordinary-video baseline. Matching setup notes are not proof of matched camera
geometry. Record where assistance was required, not just whether a video eventually saved.
A skeleton animation or greater time spent in the app is not evidence of useful comparison.

At the one-week follow-up, ask whether a real occasion prompted another recording or review;
observe retrieval of a prior note if the participant agrees. Distinguish an unprompted
return from a study-mandated second session. Record why people did not return without
assuming a motivation problem. Produce a **continue / revise / stop** decision with reasons
before expanding metrics, voice interaction, or route/pose integration.

## Reporting and checklist updates

Summarize observed failures by task, show denominators and assistance rates, and preserve
contradictory findings. Link each actionable finding to an A/G item or add a new clearly
scoped task. After revisions, re-test affected tasks. Never mark A12/A15/G04 complete merely
because this protocol exists; attach actual session and follow-up evidence. Pose inference
and any numerical gait output require the independent validation described in the
[implementation guidelines](benchmark-implementation-guide.md).
