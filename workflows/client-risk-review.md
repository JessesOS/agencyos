# Workflow: Client Risk Review

**Purpose:** Systematically identify which active clients are at risk of churn, dissatisfaction, or performance failure — before the client tells you.

**When to use:** Weekly (every Monday as part of the daily review) or whenever a new risk signal appears.  
**Owner:** Jesse Allan  
**AI support:** Client Risk Agent

---

## Overview

The client risk review is a structured scan of all active accounts. It produces a prioritised risk report and a set of specific actions.

The goal is not to panic about every metric. The goal is to surface genuine signals early enough to intervene before the client is frustrated.

---

## Inputs

| Input | Source |
|---|---|
| All active clients | `sample-data/clients.json` |
| Campaign performance | `sample-data/meta-campaigns.json` |
| Open tasks by client | `sample-data/tasks.json` |
| Current known risks | `sample-data/client-risks.json` |
| Team capacity | `sample-data/team.json` |

---

## Steps

**Step 1 — Run Client Risk Agent (3 min)**

Pass current client and campaign data to the Client Risk Agent (see `agents/client-risk-agent.md`).

The agent will:
- Calculate a health score for each client
- Assign 🟢/🟡/🔴 status
- Produce specific recommended actions per at-risk client
- Note any systemic patterns across accounts

**Step 2 — Review and Verify Agent Output (5 min)**

Do not take the agent's output as final. Review each flag:
- Is this signal new or ongoing?
- Does the context change the severity?
- Is there information the agent doesn't have (a side conversation with the client, for example)?

Override the agent's assessment if you have better context.

**Step 3 — Assign Actions (5 min)**

For each 🔴 At Risk client:
- Assign a specific action with an owner and a due date
- Add or update the risk in `sample-data/client-risks.json`
- Create tasks in `sample-data/tasks.json` if not already there

For each 🟡 Watch client:
- Note monitoring plan
- Set a check-in reminder (within 48 hours)

**Step 4 — Escalation Decisions (2 min)**

Review escalation triggers (see `docs/active-client-pipeline.md`).

Confirm: who needs to be personally involved? Jesse only handles escalations personally — no one else should be the first point of contact for a 🔴 client unless Jesse is explicitly unavailable.

**Step 5 — Update Risk Register (2 min)**

Update `sample-data/client-risks.json`:
- Add new risks
- Close resolved risks
- Update `days_open` and status on existing risks

---

## Outputs

| Output | Destination |
|---|---|
| Updated risk register | `sample-data/client-risks.json` |
| New tasks per at-risk client | `sample-data/tasks.json` |
| Risk summary for daily briefing | Reported in command center dashboard |

---

## Human Approval Points

- No outreach to a 🔴 client before Jesse reviews the situation
- All draft responses from CS Reply Agent reviewed by Jesse before sending
- Any retention offer (credit, extension, price change) requires Jesse sign-off

---

## AI Support

**Client Risk Agent** runs at Step 1.  
Prompt template: see `agents/client-risk-agent.md`

**CS Reply Agent** used to draft client messages after risk review.  
Prompt template: see `agents/cs-reply-agent.md`

---

## Risk Severity Definitions

| Severity | Definition | Response Time |
|---|---|---|
| Critical | Churn is imminent or client has explicitly complained | Same day, Jesse personally |
| High | Strong signals of dissatisfaction or performance failure | Within 24 hours |
| Medium | Early warning signals — no client complaint yet | Within 48 hours |
| Low | Minor or administrative risk (e.g., renewal date approaching) | Within the week |

---

## Example Prompt (Client Risk Agent)

```
You are the Client Risk Agent for RT Digital.

Today is {date}. Run the weekly client risk review.

Client data: {clients_json}
Campaign data: {campaigns_json}

For each client:
1. Calculate health score (0–100) based on the scoring rubric
2. Assign status: Healthy (75+), Watch (50–74), At Risk (0–49)
3. For At-Risk clients: write a specific 2–3 sentence recommended action with owner and deadline
4. For Watch clients: write a 1-sentence monitoring note

End with: one pattern observation across the portfolio.

Be specific. Reference actual numbers. No generic advice.
```

---

*See also: [Daily Agency Review](daily-agency-review.md) | [Client Risk Agent](../agents/client-risk-agent.md) | [Active Client Pipeline](../docs/active-client-pipeline.md)*
