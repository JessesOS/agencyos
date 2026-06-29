# Workflow: Delivery Standup

**Purpose:** Keep the delivery team (Delivery Lead, Rich, Ads Manager) aligned on what's being built, what's blocked, and what ships today or this week.

**When to use:** 2–3 times per week, or daily during high-load periods (multiple simultaneous client builds).  
**Owner:** Delivery Lead (Jesse facilitates when needed)  
**Duration:** 10–15 minutes max  
**AI support:** GHL Troubleshooting Agent (for blockers)

---

## Format

Async-first: use a shared standup message in Slack/comms before resorting to a call.

**Format per person:**
> **Yesterday:** What did I complete?
> **Today:** What am I working on?
> **Blocked:** Anything stopping me?

If a blocker cannot be resolved async within 4 hours → escalate to a 10-minute call.

---

## Inputs

| Input | Source |
|---|---|
| Open delivery tasks | `sample-data/tasks.json` (filter: category = delivery) |
| Client stages | `sample-data/clients.json` (filter: stage = Build, QA, Client Review) |
| Blockers | `sample-data/current-priorities.json` → blockers |

---

## Steps

**Step 1 — Each delivery team member posts standup (async, 9am)**

Delivery Lead, Ads Manager, Rich each post:
- What they completed yesterday
- What they're doing today
- Any blockers

**Step 2 — Delivery Lead reviews (9:15am)**

Check:
- Is anyone stuck?
- Are any client launch dates at risk?
- Are any tasks > 2 days past due?
- Is the QA checklist being followed?

**Step 3 — Surface blockers needing escalation**

If a blocker needs Jesse (budget approval, client decision, or escalation) → flag in the daily review.

If a blocker needs Rich (technical GHL issue) → route to him directly.

**Step 4 — Update task statuses**

Update `sample-data/tasks.json` to reflect current progress after standup.

---

## Outputs

| Output | Destination |
|---|---|
| Updated task statuses | `sample-data/tasks.json` |
| Escalated blockers | `sample-data/current-priorities.json` |
| Launch risk flags | Daily agency review |

---

## Current Delivery Priorities (Example Week of Jun 30)

| Priority | Client | Task | Owner | Due |
|---|---|---|---|---|
| 🔴 Critical | Pristine Property Services | Campaign restructure plan | Ads Manager | Jun 30 |
| 🟡 High | GreenThumb Landscaping | Chase assets; complete build | Delivery Lead | Jul 1–3 |
| 🟡 High | Ace Plumbing & Gas | New creative brief — 3 concepts | Ads Manager | Jul 1 |
| ⚪ Medium | GreenThumb Landscaping | QA checklist pre-launch | Delivery Lead | Jul 4 |

---

## QA Gate — Non-Negotiable

No client build goes live without the QA checklist completed. The checklist is in `docs/delivery-process.md`.

If the Delivery Lead is pressured to skip QA steps — escalate to Jesse. Speed is not an excuse for a broken launch.

---

## GHL Troubleshooting During Standup

If a technical GHL issue is blocking delivery during standup, route immediately to Rich. If Rich is unavailable, run the GHL Troubleshooting Agent as a first diagnostic step.

Prompt: see `agents/ghl-troubleshooting-agent.md`

---

*See also: [Daily Agency Review](daily-agency-review.md) | [GHL Troubleshooting Agent](../agents/ghl-troubleshooting-agent.md) | [Delivery Process](../docs/delivery-process.md)*
