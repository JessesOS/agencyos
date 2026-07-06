# Content Production OS

**Purpose:** Document what the Content Production OS is, why RT Digital needs it inside AgencyOS, how it connects to the rest of the system, and the human approval model that governs everything it produces.

*Sprint: 16 — Content Production OS*
*Example data: `data/content/content-pipeline.example.json`*
*Last updated: 2026-07-01*

---

## What the Content Layer Is

The Content Production OS is an operating layer for planning, producing, approving, repurposing, and measuring content across RT Digital — founder-led content, client education, sales enablement, and campaign creative.

It is **not** a publishing tool. It does not post anything anywhere. It is the layer that makes content visible and trackable the same way the rest of AgencyOS makes client risk, decisions, and problems visible: a single structured pipeline instead of scattered docs, DMs, and a content calendar nobody opens.

**This is explicitly not:**
- Auto-posting or scheduled publishing to any platform
- A replacement for human creative direction, voice, or judgement
- A tool that sends, publishes, or distributes anything without a person doing it

**This is:**
- A pipeline that tracks every piece of content from idea to published to repurposed
- A set of advisory/draft-only agents that propose themes, scripts, and repurposing angles
- A way to see what's in production, what needs approval, and what's working

---

## Why It Matters

RT Digital runs on trust and clear ROI with tradies and home services clients — the same audience the agency itself needs to reach with its own content. Content drives three things at once: new client acquisition (founder-led authority content, case studies), client retention (education content that reduces support load and churn), and sales enablement (objection-handling content the team can point to instead of re-explaining the same thing every call).

Without a content layer, this work happens informally — an idea in a Slack message, a script in a Google Doc, no visibility into what's actually in production, no record of what was tried, and no loop back into what's actually moving the business. The Content Production OS exists so content stops being ad hoc and starts being a tracked, repeatable system — the same shift AgencyOS already made for client risk (Sprint 5B), decisions (Sprint 14), and problems (Sprint 15).

---

## How It Fits Into AgencyOS

The Content Production OS sits alongside the existing intelligence layers, not above or below them:

```
GHL + Meta data
     │
     ▼
Client Intelligence ──► Decision Queue ──► Problem Queue
     │                       │                  │
     │                       └──────┬───────────┘
     │                              ▼
     │                    Recurring themes, objections,
     │                    client questions, risk patterns
     │                              │
     │                              ▼
     └──────────────────►  Content Strategy Agent
                                     │
                                     ▼
                          Content Pipeline (this layer)
                          idea → brief → script → production
                          → edit → approval → publish → repurpose
                                     │
                                     ▼
                          Published content (human-executed)
                                     │
                                     ▼
                          Performance signals feed back into
                          the next planning cycle
```

The content layer reads from the same intelligence the rest of AgencyOS already produces — it does not duplicate data collection. It adds a new kind of output: content ideas and drafts, instead of client risk drafts.

---

## Inputs

| Input | Source | Why it matters for content |
|---|---|---|
| Decision Queue themes | `data/live/decision-queue.output.json` | Recurring data-quality or risk patterns across clients often point to a content gap (e.g. many clients missing the same setup step → an onboarding video) |
| Problem Queue themes | `data/live/problem-queue.output.json` | Stale-contact and other problem patterns reveal what clients aren't hearing enough from RT Digital |
| Client risk briefing | `data/live/client-risk-briefing.output.md` | Surfaces recurring client-side confusion or objections worth addressing in content |
| Sales objections | Manual input — team notes, call reviews | Direct input to sales enablement content |
| Client questions | Manual input — support/CS notes | Direct input to client education content |
| Campaign performance | `data/live/meta-ads.normalized.json` | What messaging angles are/aren't converting in paid media |
| ICPs | `docs/icps.md` | Keeps content targeted at the right audience segment |

None of these inputs are written to. The content layer only reads them.

---

## Outputs

| Output | File | Purpose |
|---|---|---|
| Content pipeline | `data/content/content-pipeline.example.json` (example) | Every content item, idea through archived |
| Weekly themes | Produced via the weekly planning workflow | What the team focuses content on this week |
| Draft scripts | Produced by the Scriptwriting Agent | Ready for a human to review, revise, and record |
| Repurposing plans | Produced by the Repurposing Agent | One asset → many formats, drafted not published |
| Distribution recommendations | Produced by the Distribution Agent | Where/when/format/CTA — advisory only |
| Content Command Centre | `app/content-command-center.html` (static demo) | Visual view of the pipeline, approvals needed, performance signals |

---

## The Human Approval Model

Every stage of content production that touches a real audience requires a human to act. No agent in this layer publishes, schedules, or sends anything.

| Stage | Who decides | What the agent does | What the agent never does |
|---|---|---|---|
| Idea | Jesse / content owner | Proposes themes and angles from business context | Doesn't choose final priorities |
| Brief | Content owner | N/A — human-authored, may use agent themes as input | N/A |
| Script | Content owner reviews | Drafts a script for review | Doesn't finalize tone/voice without review |
| Production | Production owner | N/A — human work | N/A |
| Approval | Jesse (or designated approver) | N/A | Cannot self-approve |
| Publish | Content owner, manually | Distribution Agent recommends only | Never posts, schedules, or auto-publishes |
| Repurpose | Content owner | Drafts repurposed variants | Never publishes a variant directly |
| Measure / Learn | Jesse / content owner | Surfaces performance signals | Doesn't act on signals automatically |

This mirrors the draft-only, human-approved model already established for the [Problem-to-Action Loop](problem-to-action-loop.md) and the [Stale Client Contact Agent](../agents/stale-client-contact-agent.md) — content is treated with the same caution as client-facing messages, because it is client-facing.

---

## How Content Ties to Sales, Campaigns, Client Education, Onboarding, and Retention

- **Sales:** Sales enablement content (objection-handling videos, comparison pages, FAQ content) shortens sales cycles and gives the team a consistent answer instead of an improvised one each call.
- **Campaigns:** Ad creative scripts and hooks produced here feed directly into Meta campaign briefs — the same audience targeting from `docs/icps.md` applies to both paid and organic content.
- **Client education:** Onboarding and training content reduces the support burden tracked in the Problem Queue — fewer "how do I..." questions mean fewer stale-contact gaps caused by confusion rather than neglect.
- **Onboarding:** New-client onboarding content (welcome sequences, setup walkthroughs) is content the agency already needs per-client, but treating it as a pipeline item means it gets produced once and reused, not rebuilt ad hoc for each client.
- **Retention:** Founder-led and case-study content (using only real, approved client outcomes — never fabricated) builds the trust that keeps clients renewing, and ties back into the renewal-risk signals already tracked in client intelligence.

---

## How Decision Queue / Problem Queue Insights Become Content Ideas

This is the core loop that makes the content layer part of AgencyOS rather than a separate content calendar:

1. The Decision Queue or Problem Queue surfaces a recurring pattern — e.g. five clients all missing the same GHL field, or a cluster of clients stale-contacted around the same onboarding stage.
2. A human (or the Content Strategy Agent, in advisory mode) reviews the pattern and asks: *is this a content gap, not just a one-off task?*
3. If yes, a new content idea is logged in the content pipeline with `source_insight` pointing back to the originating decision or problem item.
4. The idea moves through the standard pipeline (see [Content Production Workflow](../workflows/content-production-workflow.md)) — brief, script, production, approval, publish.
5. Once published, the resulting content (an onboarding video, an FAQ page, a check-in email template) can reduce the rate at which that same pattern reappears in future Decision Queue / Problem Queue runs — closing the loop.

This is the same insight-to-action philosophy as the Problem-to-Action Loop, applied to content instead of individual client outreach: **the system doesn't just flag the pattern once — it helps build the asset that prevents the pattern from recurring.**

---

## Safety Model

- No agent in this layer calls any external API, posts to any platform, or sends any message
- No agent has write access to GHL, Meta, or any CMS/social platform
- All content items require explicit human approval before moving from `approval` to `scheduled`/`published` status
- Example data only (`data/content/content-pipeline.example.json`) — no real client case studies, no unsupported claims, no fabricated results
- Any future automation (scheduling, auto-posting) is out of scope for this sprint and would require its own reviewed sprint, the same prerequisite checklist already defined for [GHL/Meta writeback](problem-to-action-loop.md#how-future-writeback-could-work-safely)

---

*See also: [Content Production Workflow](../workflows/content-production-workflow.md) | [Weekly Content Planning](../workflows/weekly-content-planning.md) | [Content Strategy Agent](../agents/content-strategy-agent.md) | [Problem-to-Action Loop](problem-to-action-loop.md) | [AgencyOS Manifesto](agencyos-manifesto.md)*
