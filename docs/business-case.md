# AgencyOS Business Case

**For:** RT Digital internal decision-making  
**Author:** Jesse Allan  
**Date:** June 2026

---

## The Problem

RT Digital is a growing agency. Growth creates complexity. Complexity without systems creates chaos — and chaos is expensive.

### Current Pain Points

**1. Knowledge lives in people's heads, not in the business**

When Jesse is unavailable, the team doesn't know which clients are at risk, what was promised on the last call, or where a GHL build is up to. When something goes wrong, the diagnosis takes longer than it should because the context is scattered — in email threads, Slack messages, GHL notes, and memory.

**2. Client risks are caught late — or by the client**

The first sign of a problem is often a frustrated message from the client, not an internal flag. By that point, trust is already damaged and retention is harder. There's no regular, structured review of which clients are drifting.

**3. Delivery is inconsistent**

The quality of a GHL build or a campaign launch depends on who does it and on what day. There's no shared checklist that everyone runs, no QA gate that can't be skipped, no documented standard that a new team member could follow.

**4. Onboarding takes too long**

Getting a new client from contract signed to first campaign live takes 3–4 weeks. Some of that delay is structural (waiting on client assets), but a significant portion is internal — re-figuring out the process each time instead of following a documented playbook.

**5. The CEO is the bottleneck**

Jesse holds too much context. Client history, technical decisions, offer positioning, team briefings — all of it routes through one person. That limits how fast the agency can grow and creates a single point of failure.

**6. AI tools are used ad hoc, not systematically**

Claude, GHL AI, and other tools get used when someone remembers to use them. There's no structured way to apply AI to client risk detection, campaign strategy, CS replies, or delivery troubleshooting. The tools exist; the system to deploy them consistently doesn't.

---

## What AgencyOS Does

AgencyOS is not a new SaaS product. It is a structured operating layer built on top of what RT Digital already uses.

It provides:

| Problem | AgencyOS Solution |
|---|---|
| Knowledge in people's heads | Single source of truth in Markdown docs and structured JSON |
| Late risk detection | Weekly client risk review with health scoring and alert thresholds |
| Inconsistent delivery | Documented checklists, QA gates, and workflow steps |
| Slow onboarding | Documented delivery process with day-by-day playbook |
| CEO as bottleneck | Documented workflows and agent specs that others can run |
| Ad hoc AI use | 6 AI agent specs with prompts, guardrails, and approval points |

---

## Expected Benefits

### Near-term (30 days)

- Every client risk is reviewed weekly — no more surprises
- Daily review takes 10 minutes instead of 30
- Team members can answer "where is [client] up to?" without asking Jesse
- At-risk clients are contacted within 24 hours of flagging — not 15 days later
- New team members can onboard to a client with a written brief rather than a verbal download

### Medium-term (60–90 days)

- Onboarding time reduced from 21 days to 12 days through documented delivery playbooks
- GHL API connected — dashboard shows live lead count, open conversations, automation status
- Monthly reports generated in 30 minutes instead of 2 hours
- Churn rate measurably lower because risk signals are caught earlier
- Expansion revenue conversations happen proactively, not reactively

### Long-term (6–12 months)

- Agency can scale from 6 to 15+ clients without proportional increase in admin overhead
- New team members can be onboarded to AgencyOS and functioning independently in 1 week
- AI agents are running daily briefings, risk reviews, and CS message drafts — Jesse reviews, not writes
- Client data feeds into strategic decisions (pricing, ICP refinement, offer development)

---

## MVP vs Future Vision

### MVP (Current State)

AgencyOS MVP is:
- A set of Markdown documents as structured knowledge
- JSON data files as a lightweight data layer
- Two HTML dashboards (Command Center + Client Command Center)
- 5 operational workflows
- 6 AI agent specifications

It is **manually maintained**. Data is updated by the team. There are no live API connections. This is deliberate.

### Future Vision

A fully integrated AgencyOS would:
- Pull live data from GHL (leads, conversations, automations, appointments)
- Pull live data from Meta (spend, CPL, campaign status)
- Run automated daily briefings via scheduled agent calls
- Send alerts to Slack/comms when client health drops below threshold
- Generate monthly reports automatically
- Support multiple team members with role-based views

### The Line Between Them

We move from MVP to integrated when:
1. The manual system has been validated as useful (team uses it consistently for 30 days)
2. The GHL sub-accounts are standardised (naming, pipeline stages, custom fields)
3. A specific API connection has clear, measurable value (not just "nice to have")

---

## Risks If Overbuilt Too Early

| Risk | Consequence | How to Avoid |
|---|---|---|
| Building complex integrations before the manual system is validated | Wasted time on infrastructure nobody uses | Validate first, connect second |
| Connecting live GHL data before sub-accounts are standardised | Misleading dashboards and bad alerts | Complete readiness checklist before API work |
| Adding features that generate noise rather than signal | Team ignores the system | Every addition must answer: "what decision does this inform?" |
| Making AgencyOS too complex for the team to update | System rots — stale data is worse than no data | Keep it flat, simple, Markdown-first |
| Automating client communications before prompts are tested | Wrong tone sent to a real client | All AI output reviewed by a human before sending |

---

## Suggested 30-Day Rollout

### Week 1: Validate the daily rhythm
- Jesse runs the daily review every weekday using `workflows/daily-agency-review.md`
- Team updates task statuses and client notes in `sample-data/` files
- Identify: what's missing? What's unclear? What do we never look at?

### Week 2: Bring in the team
- Walk Ariana through the CS check-in workflow — she runs it with Jesse oversight
- Walk Delivery Lead through the GHL pipeline review workflow
- Identify: which workflows do they find useful? Which feel like overhead?

### Week 3: First AI agent test
- Use the CEO Briefing Agent prompt in a real morning review
- Use the CS Reply Agent to draft a real client message (review before sending)
- Document: did the output save time? Was the quality good? What prompt adjustments are needed?

### Week 4: GHL readiness audit
- Run through `docs/ghl-readiness-checklist.md` for all 6 sub-accounts
- Document what's non-standard (pipeline stage names, custom field naming, etc.)
- Create a task list for standardisation — this is the prerequisite for Phase 2

### End of 30 days: Decision point
- Is the system being used consistently?
- Has it caught a client risk earlier than we would have otherwise?
- Is the team working more independently?

If yes to 2+: proceed to Sprint 3 (GHL integration, SOPs, delivery playbooks).  
If no: identify what's not working and fix before adding complexity.

---

*"The goal isn't a better dashboard. The goal is running RT Digital in a way where we catch problems early, deliver consistently, and grow without chaos."*

— Jesse Allan
