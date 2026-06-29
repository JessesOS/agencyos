# Active Client Pipeline

**Purpose:** Define how RT Digital tracks every active client across their lifecycle — from the moment they sign to when they renew, expand, or churn.

---

## Why This Exists

Most agencies lose clients not because they do bad work, but because they lose visibility. A client moves from "just onboarded" to "drifting" to "churned" without anyone noticing at the right moment.

The active client pipeline gives the whole team a shared view of where every client is, what's blocking them, what's at risk, and what action is needed today.

---

## Lifecycle Stages

Every client has exactly one stage at any given time.

| Stage | Meaning | Typical Duration |
|---|---|---|
| **Lead Won** | Contract signed, payment received. Handoff in progress. | 1–2 days |
| **Onboarding** | Onboarding call completed. Strategy confirmed. Build not started. | 3–7 days |
| **Assets Pending** | Build is ready to proceed but waiting on client-side deliverables (logo, photos, access, copy). | Variable — flag if >5 days |
| **Build In Progress** | Active GHL build, campaign setup, or automation development. | 7–14 days |
| **Internal QA** | Build complete. Running QA checklist before presenting to client. | 1–3 days |
| **Client Review** | QA passed. Client is reviewing the build or campaign before go-live approval. | 2–5 days |
| **Live** | Everything is active. Campaigns running, automations live. | First 30 days |
| **Optimisation** | Live for 30+ days. Focus shifts to performance improvement and optimisation. | Ongoing |
| **At Risk** | One or more high-severity signals detected. Proactive intervention required. | Until resolved |
| **Expansion Opportunity** | Client is healthy, results are strong, and there is a clear and timely upsell opportunity. | Until actioned |

### Stage Rules
- A client cannot be in two stages at once
- "At Risk" overrides "Optimisation" or "Expansion Opportunity" — fix the risk first
- "Assets Pending" is a blocker stage — it stops the clock on delivery SLAs
- Stage changes must be recorded with the date and the person who changed it

---

## Health Scoring

Health score is a number from 0–100 updated weekly.

### Scoring Inputs

| Signal | Max Deduction |
|---|---|
| Last contact > 14 days | -20 |
| Leads > 30% below monthly target | -25 |
| CPL > 150% of agreed target | -20 |
| Client complaint or negative message | -30 |
| Invoice unpaid > 7 days | -20 |
| GHL no logins in 30+ days | -10 |
| Contract renewal < 30 days away | -10 |
| Campaign paused unexpectedly | -15 |

### Health Thresholds

| Score | Status | Action |
|---|---|---|
| 75–100 | 🟢 Healthy | Normal cadence |
| 50–74 | 🟡 Watch | Increase contact frequency; flag internally |
| 0–49 | 🔴 At Risk | Immediate intervention; Jesse involved |

---

## Blocker Tracking

A **blocker** is anything preventing the client from progressing or performing.

Blockers can be:
- **Client-side:** missing assets, no access granted, slow to respond, decision not made
- **Internal:** delivery team bandwidth, missing skills, waiting on tech
- **Platform:** GHL bug, Meta account issue, domain not verified

**Rules:**
- Every blocker is named, owned, and dated
- A blocker open for more than 5 days automatically surfaces in the daily review
- The owner of the blocker is responsible for resolving or escalating it — not just reporting it

---

## Owner Accountability

Every client has an **owner** — the person accountable for that client's overall health.

Ownership does not mean doing all the work. It means:
- Knowing the client's current status at any time
- Being responsible for escalating risks early
- Owning the client relationship and communication
- Ensuring tasks are completed on time

| Owner | Clients They Own |
|---|---|
| Jesse | Sharp Edge, Ace Plumbing, Pristine Property, Total Roof, Breezy Air |
| Delivery Lead | GreenThumb Landscaping (during build phase) |

When a client moves into active management (Optimisation stage), ownership typically stays with Jesse unless handed to Ariana (CS) for routine management.

---

## Escalation Triggers

The following signals automatically trigger an escalation:

| Trigger | Escalation Action |
|---|---|
| Health score drops below 50 | Flag to Jesse within 24 hours |
| Client sends a complaint or frustration message | Jesse informed immediately; response drafted by CS Reply Agent |
| No contact with client > 14 days | Owner notified; check-in sent within 24 hours |
| CPL > 2x target for 2+ weeks | Campaign restructure required; Jesse approves plan before client is notified |
| Contract renewal < 21 days, no conversation started | Jesse schedules renewal call immediately |
| Invoice unpaid > 14 days | Ariana follows up; Jesse cc'd |
| Client explicitly mentions cancelling or not renewing | Jesse calls personally within 24 hours |

---

## Daily Review: What to Check

The daily review is a 10–15 minute internal check across the active client pipeline. It answers:

1. **What matters today?** — Any critical tasks due today?
2. **Which clients are at risk?** — Any health score drops or new flags overnight?
3. **What is blocked?** — Any blockers now > 5 days old?
4. **What needs the owner?** — Tasks sitting unactioned that only Jesse/Ariana/Delivery can move?
5. **What needs to be communicated?** — Any client messages unanswered > 4 business hours?

### During the Day
- Update task status as work is completed
- Log new blockers as they emerge
- Record any decisions made (especially those that affect delivery or client comms)
- Capture client messages in GHL conversations (not just in email or personal messages)

### End of Day
- What changed today?
- What slipped (was due today but didn't happen)?
- What needs to be followed up tomorrow?

---

## Using the Active Client Pipeline with AgencyOS

- Client data lives in `sample-data/clients.json`
- Open tasks live in `sample-data/tasks.json`
- Active risks live in `sample-data/client-risks.json`
- Current priorities live in `sample-data/current-priorities.json`
- The Client Command Center (`app/client-command-center.html`) shows a per-client view

When GoHighLevel is connected (Phase 2), the pipeline will sync live data for contacts, opportunities, and conversations automatically.

---

*See also: [Client Lifecycle](client-lifecycle.md) | [Customer Success Process](customer-success-process.md) | [Delivery Process](delivery-process.md)*
