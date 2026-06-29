# Workflow: Customer Success Check-In

**Purpose:** Ensure every active client receives a proactive, meaningful check-in on a regular cadence — not just when something goes wrong.

**When to use:** Weekly (internal) + as needed for individual client touchpoints.  
**Owner:** Jesse Allan / Ariana (CS)  
**AI support:** CS Reply Agent, Client Risk Agent

---

## Overview

The CS check-in is not a monthly report. It is the ongoing relationship management cadence that catches dissatisfaction early, celebrates wins with clients, and creates the conditions for renewal and expansion.

---

## Check-In Cadence

| Client Stage | Frequency | Format | Who |
|---|---|---|---|
| Onboarding (month 1) | Weekly | Call or voice message | Jesse |
| Live / Active (month 2–3) | Fortnightly | Async + monthly call | Jesse or Ariana |
| Optimisation (month 4+) | Monthly | Report + async | Ariana (Jesse for strategy) |
| At Risk | Immediate + daily until resolved | Call first, then follow-up | Jesse personally |
| Expansion Opportunity | As triggered | Call | Jesse |

---

## Inputs

| Input | Source |
|---|---|
| Client list + health scores | `sample-data/clients.json` |
| Active risks | `sample-data/client-risks.json` |
| Open tasks | `sample-data/tasks.json` (filter: category = customer_success) |
| Last contact dates | `clients.json` → last_contact |
| Last meeting summaries | `clients.json` → last_meeting_summary |

---

## Steps

**Step 1 — Weekly internal CS scan (5 min)**

Every Monday:
- Which clients haven't been contacted in 10+ days?
- Which clients have new risk flags?
- Which clients have open tasks that are overdue?
- Which clients have a monthly report due?

**Step 2 — Prioritise outreach (5 min)**

Rank by urgency:
1. 🔴 At-risk clients → Jesse personally, same day
2. Clients with unanswered messages > 4 hours → Ariana or Jesse
3. Clients approaching renewal (< 30 days) → Jesse for renewal conversation
4. Clients with check-in overdue → Ariana (async message)

**Step 3 — Draft communications (using CS Reply Agent)**

For each client needing outreach:
1. Pull their client record from `clients.json`
2. Run CS Reply Agent with the message context and client data
3. Review the draft — adjust tone if needed
4. Send from the appropriate person (Jesse or Ariana)

Prompt template: see `agents/cs-reply-agent.md`

**Step 4 — Monthly report preparation**

By the 3rd of each month:
- Ads manager collates campaign performance data
- Delivery lead confirms automation activity and any GHL issues
- Ariana drafts the report using the monthly report template
- Jesse reviews before sending (or approves Ariana to send directly)

**Step 5 — Post-call notes**

After every client call:
- Update `clients.json` → `last_contact` and `last_meeting_summary`
- Update any task statuses
- If expansion opportunity identified: add task to `tasks.json`
- If risk signal detected: add to `client-risks.json`

---

## Outputs

| Output | Destination |
|---|---|
| Client messages sent | GHL conversations (log there) |
| Updated last_contact | `sample-data/clients.json` |
| Updated meeting summaries | `clients.json` → last_meeting_summary |
| New tasks or risks | `tasks.json` / `client-risks.json` |
| Monthly report | Sent to client + stored in `departments/customer-success/` |

---

## Human Approval Points

- All CS Reply Agent drafts reviewed before sending
- Monthly reports reviewed by Jesse before sending
- Any retention offer or commercial concession → Jesse signs off
- Expansion proposals → Jesse drafts and sends personally

---

## CS Message Templates

### General check-in (warm client)
> "Hey [Name], just checking in — how are things going? Any questions or anything you'd like us to look at? Happy to jump on a quick call if useful."

### Post-report follow-up
> "Hey [Name], sent through the [Month] report. TL;DR: [one sentence]. Let me know if you want to dig into anything — happy to do a quick call."

### Renewal (proactive, positive)
> "Hey [Name], we're coming up on [X months] together — wanted to catch up before the renewal date and make sure we've got the right plan for the next period. When's a good time?"

### At-risk outreach
> "Hey [Name], I wanted to reach out personally. I know [month] wasn't where we wanted it to be, and I own that. I've got some ideas I'd like to run by you — can we jump on a call this week? Even 15 minutes."

---

## AI Support: CS Reply Agent

Use for:
- Drafting responses to client messages
- Checking tone against the client's sentiment
- Flagging churn signals in client messages

Do not use for:
- Making commercial commitments
- Responding to complaints without Jesse's review
- Sending anything to a 🔴 client without explicit sign-off

---

*See also: [Client Risk Review](client-risk-review.md) | [CS Reply Agent](../agents/cs-reply-agent.md) | [Customer Success Process](../docs/customer-success-process.md)*
