# Briefing Operating System

**Purpose:** Define how AgencyOS briefings are generated, used, and acted on inside RT Digital's daily operating rhythm. A briefing is only useful if it drives a decision. This document explains the full loop: generation → review → action → follow-up.

---

## What Is a Briefing?

An AgencyOS briefing is a structured, AI-generated summary of a specific operational domain — produced by a Claude-powered agent, grounded in normalized client data, and written for a specific decision-maker.

A briefing is not:
- A report (it doesn't just describe what happened)
- An alert (it doesn't just flag a single issue)
- A dashboard (it doesn't require you to interpret raw numbers)

A briefing is:
- A prioritised situational summary
- A set of specific recommended actions with owners and dates
- A set of draft outputs (messages, proposals, plans) ready for human approval
- A data quality disclosure so you know how much to trust it

---

## Current Briefing Types

| Briefing | Agent | Frequency | Output File |
|---|---|---|---|
| Client Risk Briefing | Client Risk Agent | Daily / on-demand | `data/live/client-risk-briefing.output.md` |
| CEO Morning Briefing | CEO Briefing Agent | Daily | (prompt-only, Sprint 1) |

More briefing types will be added as the agent layer matures. The Client Risk Briefing is the first fully automated briefing (Level 2 — file agent).

---

## Who Reads Each Briefing

| Briefing | Primary Reader | Secondary |
|---|---|---|
| Client Risk Briefing | Jesse Allan (CEO) | CS Lead, Delivery Lead |
| CEO Morning Briefing | Jesse Allan | — |

**The Client Risk Briefing is Jesse's briefing.** No one acts on it without Jesse seeing it first. If Jesse is unavailable, the briefing waits — it does not get actioned by delegation without a specific instruction to do so.

---

## When to Run a Briefing

### Daily rhythm

The Client Risk Briefing should be run as part of the morning review, after normalizing the latest data export:

```
1. Export GHL pipeline data (manual, until Phase 2 API is live)
2. npm run normalize
3. npm run briefing
4. Open data/live/client-risk-briefing.output.md
5. Read during morning review (10–15 min)
6. Action critical items before 10am
```

### Trigger-based

Run a briefing immediately when:
- A client sends a complaint or frustrated message
- A CPL alert fires from the Meta campaign review
- A GHL sub-account shows no activity for 7+ days
- A client renewal is 30 days away
- A key blocker is unresolved for 5+ business days

### Minimum cadence

- During active delivery (3+ live clients): daily
- During lighter periods: 3× per week minimum
- Weekly: always, regardless of load

---

## What Decisions a Briefing Supports

The Client Risk Briefing is designed to support four decision categories:

| Decision | Question the briefing answers |
|---|---|
| **Prioritisation** | Which client needs my attention most urgently today? |
| **Escalation** | Is this risk at the point where Jesse must get involved personally? |
| **Intervention** | What specific action do I take, and when? |
| **Client communication** | What do I say, and is the draft ready to approve? |

A good briefing means Jesse can close the file in 10 minutes and know exactly what to do and in what order.

---

## How Human Approval Works

Every briefing output has two types of content:

### 1. Recommended actions

These are internal — for Jesse and the team. They don't require approval to read or discuss. They do require:
- Jesse's agreement that the action is correct
- An owner assigned before the task is delegated
- A due date that gets calendared or added to tasks

### 2. Draft client messages

These are labelled `DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING`. They require:
- Jesse reading the full message
- Jesse agreeing the tone, facts, and framing are correct
- Jesse (or the designated owner) sending the message manually from their own device

**No draft message is ever sent automatically. Not now. Not in any planned future sprint.**

If a draft message needs editing, edit it. The agent drafted it as a starting point — it is not the final word.

---

## What Happens After a Briefing

### Immediately (same session)

1. Identify the 1–2 critical actions
2. Take or delegate those actions before anything else
3. Approve or modify draft messages if sending this session
4. Note any systemic patterns worth discussing at the next team sync

### Within 24 hours

- All recommended actions have an owner and due date
- At-risk clients have been contacted or have a contact scheduled
- Data gaps from the briefing have been noted for the next normalization run

### Weekly

- Compare the current briefing to the previous one (`client-risk-briefing.previous.md`)
- Are the same risks appearing again? If yes, escalate to a structural fix, not a one-off action
- Flag recurring systemic patterns for Jesse to address in the weekly strategy block

---

## How to Distinguish Recommendation from Action

| Category | What it is | What to do |
|---|---|---|
| **Recommendation** | The briefing says what should happen | Review, agree or disagree, assign |
| **Draft message** | A pre-written client communication | Read, edit if needed, approve, send manually |
| **Action** | Something you do yourself | Do it. The briefing just reminded you. |
| **Escalation** | A flag that something needs immediate attention | Jesse acts personally. Not delegated. |

The briefing never takes action. The human does.

---

## How Generated Files Are Handled

| File | What it is | Git status |
|---|---|---|
| `data/live/client-risk-briefing.output.md` | Latest live briefing | Ignored (contains real data) |
| `data/live/client-risk-briefing.previous.md` | Prior run — used for comparison | Ignored |
| `data/live/client-risk-briefing.example.md` | Example output for demos and reference | Committed |

Live briefings are local files only. They are never committed to the repository. They are never shared externally without explicit permission. They may contain real client names, financial figures, and strategic information.

If you need to share a briefing with a team member, share the file directly (Slack DM, encrypted channel, or in-person). Do not paste it into public channels or tools that store content externally.

---

## How Briefings Connect to the Rest of AgencyOS

```
Daily Review Workflow
  └── Morning review step: "Run Client Risk Briefing"
        └── Client Risk Agent (scripts/run-client-risk-briefing.js)
              └── Reads: data/live/active-clients.normalized.json
              └── Reads: sample-data/tasks.json
              └── Reads: sample-data/client-risks.json
              └── Calls: Claude API (claude-sonnet-4-6)
              └── Writes: data/live/client-risk-briefing.output.md
                    └── Jesse reads and acts
                          └── Critical actions → calendared immediately
                          └── Draft messages → edited and sent manually
                          └── Systemic patterns → weekly strategy discussion
```

When the GHL API is connected (Phase 2), the normalization step will pull live data automatically. The briefing pipeline stays identical — only the data source changes.

---

## Future Briefing Types

As the agent layer matures, additional briefings will be added:

| Briefing | Trigger | Priority |
|---|---|---|
| Weekly Agency Review Briefing | Monday morning | High |
| New Lead Qualification Briefing | New pipeline deal added | Medium |
| Campaign Performance Briefing | Weekly Meta review | Medium |
| Expansion Opportunity Briefing | Health score >85 + 90+ days live | Low |
| Monthly CS Summary | End of month | Low |

Each new briefing will follow the same pattern: agent reads data → writes file → human reviews → human acts.

---

*See also: [Briefing Quality Standard](briefing-quality-standard.md) | [Agent Runtime Model](agent-runtime-model.md) | [Client Risk Agent Spec](../agents/client-risk-agent.md) | [Daily Review Workflow](../workflows/daily-agency-review.md)*
