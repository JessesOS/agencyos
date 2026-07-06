# Workflow: Content Production

**Purpose:** Define the end-to-end path a piece of content takes, from an insight surfaced anywhere in AgencyOS through to a published asset that feeds learning back into the next cycle.

**When to use:** Every content item, every time. This is the spine of the Content Production OS.
**Owner:** Jesse Allan (final approval), Content Owner (per-item), Production Lead (production stages)
**AI support:** Content Strategy Agent, Scriptwriting Agent, Repurposing Agent, Distribution Agent (all draft/advisory only)

---

## Overview

```
Insight → Idea → Brief → Script → Production → Edit → Approval → Publish → Repurpose → Measure → Learn
```

Every stage has an owner, an input, an output, and — where the content reaches an audience — an approval gate. No stage skips ahead without its required input. No content reaches an audience without a human approving it.

---

## Stage 1 — Insight

**Owner:** Anyone — surfaced from data or from a person
**Input:** Decision Queue patterns, Problem Queue patterns, client risk briefing themes, sales call objections, client support questions, campaign performance data
**Output:** A noted pattern worth turning into content
**Approval gate:** None — this is observation, not commitment
**Failure mode:** Insight noted but never logged anywhere → lost. Mitigate by logging straight into Stage 2 as a draft idea, even if rough.

---

## Stage 2 — Idea

**Owner:** Content Strategy Agent (proposes) → Jesse / content owner (decides)
**Input:** One or more insights from Stage 1
**Output:** A content item created in the pipeline with `status: "idea"`, `source_insight` populated, `content_type` and `funnel_stage` assigned
**Approval gate:** None required to create an idea — but it cannot move to Brief without an owner assigned
**Failure mode:** Ideas pile up with no owner and never move. Mitigate in the weekly planning ritual (see [Weekly Content Planning](weekly-content-planning.md)) — every idea gets an owner or gets archived.

---

## Stage 3 — Brief

**Owner:** Content owner (human-authored)
**Input:** The idea record, target ICP, campaign theme, any source material (call transcripts, GHL data, prior content)
**Output:** A short brief — angle, key message, format, length, CTA, what this is NOT trying to say
**Approval gate:** Content owner self-checks against `docs/icps.md` and against any client-claim safety rules before moving to Script
**Failure mode:** Vague brief leads to a wasted script draft. Mitigate by requiring the brief to name one specific angle, not a topic area.

---

## Stage 4 — Script

**Owner:** Scriptwriting Agent (drafts) → Content owner (reviews and edits)
**Input:** The brief
**Output:** A draft script, VSL outline, or written copy — `status: "script"`, `approval_status: "pending_review"`
**Approval gate:** Content owner must read and edit before it moves to Production. The agent's draft is a starting point, not a final.
**Failure mode:** Draft used verbatim without review, including AI-sounding phrasing or unsupported claims slipping through. Mitigate: see the Scriptwriting Agent's guardrails in `agents/scriptwriting-agent.md` — the agent itself flags any claim it cannot verify against provided source material.

---

## Stage 5 — Production

**Owner:** Production Lead (filming, recording, designing — human work, no AI agent involved)
**Input:** Approved script
**Output:** Raw footage / raw copy / raw design files — `status: "production"`
**Approval gate:** None at this stage — production follows the approved script
**Failure mode:** Production drifts from the approved script without re-approval. Mitigate: any material deviation from the script (new claims, new angle) sends the item back to Stage 4 for re-review, not straight to Edit.

---

## Stage 6 — Edit

**Owner:** Production Lead / editor
**Input:** Raw production assets
**Output:** Edited, near-final asset — `status: "editing"`
**Approval gate:** None at this stage — but the editor flags anything that doesn't match the approved script
**Failure mode:** Editing introduces a new claim or cuts context that changes meaning. Mitigate: editor checklist includes "does this still match the approved script's claims?"

---

## Stage 7 — Approval

**Owner:** Jesse (or designated approver) — never the content owner alone
**Input:** Edited, near-final asset
**Output:** `approval_status: "approved"` or sent back with notes
**Approval gate:** This is the gate. Nothing moves past this stage without explicit approval. No agent can set `approval_status` to `approved`.
**Failure mode:** Approval becomes a rubber stamp because the approver is rushed. Mitigate: approval reviews the original brief's claims against the final asset, not just a vibe check.

---

## Stage 8 — Publish

**Owner:** Content owner, manually, on the approved platform
**Input:** Approved asset, Distribution Agent's recommendation (advisory)
**Output:** `status: "published"`, live URL/reference recorded
**Approval gate:** Already satisfied at Stage 7 — but publishing itself is always a manual human action. AgencyOS never auto-posts.
**Failure mode:** Published with the wrong CTA, wrong platform, or wrong timing. Mitigate: Distribution Agent recommendation is reviewed against current campaign priorities before manual publish, not treated as an instruction.

---

## Stage 9 — Repurpose

**Owner:** Repurposing Agent (drafts variants) → Content owner (reviews each, approves each individually)
**Input:** Published (or approved) core asset
**Output:** Draft variants — LinkedIn post, email, short clips, ad hooks, etc. — each starts at its own `status: "idea"` or `"brief"` with `source_insight` pointing back to the original `content_id`
**Approval gate:** Each repurposed variant goes through its own Approval stage before publishing — repurposing does not inherit the original's approval
**Failure mode:** A repurposed variant changes context enough to misrepresent the original claim (e.g. a stat true for one client implied as universal). Mitigate: Repurposing Agent must preserve original qualifiers; reviewer checks this explicitly.

---

## Stage 10 — Measure

**Owner:** Content owner / Jesse
**Input:** Published content, platform analytics (manually pulled — no analytics API integration yet)
**Output:** `performance_metrics` populated — views, engagement rate, leads attributed
**Approval gate:** None — this is observation
**Failure mode:** Metrics never get logged, so nothing is learned. Mitigate: measurement is a required step in the weekly planning ritual, not an optional follow-up.

---

## Stage 11 — Learn

**Owner:** Jesse / content owner, surfaced in weekly planning
**Input:** Performance metrics across recent content
**Output:** A pattern noted — what worked, what didn't — which becomes a new Insight (back to Stage 1)
**Approval gate:** None
**Failure mode:** Performance reviewed but never connected back to future planning. Mitigate: this loop is explicit in [Weekly Content Planning](weekly-content-planning.md) — "review previous content performance" is a standing agenda item.

---

## How Content Loops Back Into AgencyOS Intelligence

The loop closes in two directions:

1. **Intelligence → Content:** Decision Queue and Problem Queue patterns become `source_insight` values on new content ideas (Stage 1 → 2).
2. **Content → Intelligence:** Published content's performance, and the patterns noticed in Stage 11 (Learn), inform what gets prioritised in the next weekly planning cycle — and, over time, may surface as its own insight (e.g. "onboarding video published, stale-contact pattern in that segment dropped — confirms the content gap hypothesis").

This is the same insight-to-action philosophy as the rest of AgencyOS, applied to content: detect a pattern, propose a response, get human approval, execute, then check whether it worked.

---

## Status Field Reference

| Status | Stage | Meaning |
|---|---|---|
| `idea` | 2 | Logged, not yet briefed |
| `brief` | 3 | Brief written, not yet scripted |
| `script` | 4 | Script drafted, pending review |
| `production` | 5 | In active production |
| `editing` | 6 | Being edited |
| `approval` | 7 | Awaiting human approval |
| `scheduled` | 8 (pre-publish) | Approved, publish date set, not yet live |
| `published` | 8 | Live |
| `repurposed` | 9 | Source for one or more derivative items |
| `archived` | — | No longer active; kept for reference |

---

*See also: [Content Production OS](../docs/content-production-os.md) | [Weekly Content Planning](weekly-content-planning.md) | [Content Strategy Agent](../agents/content-strategy-agent.md) | [Scriptwriting Agent](../agents/scriptwriting-agent.md) | [Repurposing Agent](../agents/repurposing-agent.md) | [Distribution Agent](../agents/distribution-agent.md)*
