# Workflow: Daily Agency Review

**Purpose:** Give Jesse (and the team) a clear, fast daily orientation — what matters, what's at risk, what's blocked, and what needs to happen today.

**When to use:** Every weekday morning. Should take 10–15 minutes.  
**Owner:** Jesse Allan  
**AI support:** CEO Briefing Agent

---

## Overview

The daily review is not a long planning session. It is a rapid scan that surfaces what requires human attention today. Everything else runs on schedule.

If the CEO Briefing Agent is configured, run it first. Then open the dashboard and verify.

---

## Morning: What Matters Today?

**Step 1 — Run CEO Briefing Agent (2 min)**

Provide the agent with current data from:
- `sample-data/clients.json`
- `sample-data/meta-campaigns.json`
- `sample-data/active-pipeline.json`
- `sample-data/current-priorities.json`

The agent outputs: top 3 priorities, client alerts, pipeline actions, campaign alerts, one strategic recommendation.

**Step 2 — Client Risk Scan (3 min)**

Open the dashboard or `sample-data/client-risks.json`.

Ask:
- Are there any 🔴 critical flags that appeared since yesterday?
- Are there any new client messages unanswered > 4 hours?
- Did any client health score drop significantly?

**Step 3 — Blocker Review (2 min)**

Check `sample-data/current-priorities.json` → `blockers` array.

Ask:
- Is any blocker now > 5 days old?
- Who owns each blocker, and what is their plan?
- Is there anything only Jesse can unblock?

**Step 4 — Delivery Queue (2 min)**

Check tasks due today in `sample-data/tasks.json` filtered by today's date.

Confirm:
- Delivery lead knows their tasks for today
- Ads manager has no urgent creative work blocked
- No launches are pending without QA sign-off

**Step 5 — Set Top 3 Priorities (2 min)**

Write or confirm the day's top 3 priorities. These should be specific actions, not vague goals.

Bad: "Work on Pristine Property Services"  
Good: "Call Karen at Pristine at 10am — present restructure plan and goodwill offer"

Update `sample-data/current-priorities.json` if needed.

---

## During the Day

**Update as you go — don't batch it to end of day.**

| Action | Where to record |
|---|---|
| Task completed | Update status in `tasks.json` |
| New blocker identified | Add to `current-priorities.json` blockers |
| Decision made | Add to `departments/executive/overview.md` decisions log |
| Client message received | Log in GHL conversation (or note in `clients.json`) |
| Unexpected risk detected | Add to `client-risks.json` |

---

## End of Day: What Changed?

**Step 6 — EOD Review (5 min)**

Answer three questions and record in `current-priorities.json` → `end_of_day_review`:

1. **What changed today?**
   What got done, what moved, what was resolved.

2. **What slipped?**
   What was due today but didn't happen? Why? Who owns the catch-up?

3. **What needs follow-up tomorrow?**
   Add to tomorrow's priorities. If it slipped twice, it needs to be escalated or delegated.

---

## Inputs

| Input | Source |
|---|---|
| Client health data | `sample-data/clients.json` |
| Open tasks | `sample-data/tasks.json` |
| Active risks | `sample-data/client-risks.json` |
| Current priorities | `sample-data/current-priorities.json` |
| Pipeline | `sample-data/active-pipeline.json` |
| Campaign data | `sample-data/meta-campaigns.json` |

---

## Outputs

| Output | Destination |
|---|---|
| Top 3 daily priorities | `current-priorities.json` |
| Updated task statuses | `tasks.json` |
| New/updated risks | `client-risks.json` |
| EOD review notes | `current-priorities.json` → end_of_day_review |

---

## Human Approval Points

- All client communication drafts (from any AI agent) reviewed before sending
- Any decision that affects a client's package, pricing, or timeline — Jesse signs off
- Escalation calls (at-risk clients) are not delegated — Jesse makes these personally

---

## AI Support

**CEO Briefing Agent** runs at the start of this workflow.  
Prompt template: see `agents/ceo-briefing-agent.md`

The agent does not take actions. It produces a briefing. Jesse reads and acts.

---

## Example Morning Prompt

```
You are the CEO Briefing Agent for RT Digital.
Today is {date}. Run the daily morning briefing.

Client data: {clients_json}
Campaign data: {campaigns_json}
Pipeline data: {pipeline_json}
Priorities: {priorities_json}

Output: top 3 priorities, client alerts, pipeline actions needed today, campaign alerts, one strategic recommendation.
Max 400 words. Direct, no fluff.
```

---

*See also: [Active Client Pipeline](../docs/active-client-pipeline.md) | [CEO Briefing Agent](../agents/ceo-briefing-agent.md)*
