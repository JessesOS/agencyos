# AgencyOS

**The AI-native operating hub for RT Digital.**

---

## What is AgencyOS?

AgencyOS is the central command center for RT Digital — a digital marketing and AI automation agency serving tradies, home services businesses, and SMBs across Australia.

It is not a CRM. It is not a project management tool. It is the operational brain of the agency — combining strategy, workflows, client delivery, sales, and AI-assisted execution into one coherent system.

AgencyOS is **workflow-first**. Every department, every process, every AI agent exists to help RT Digital move faster, deliver better outcomes for clients, and scale without chaos.

---

## Who is it for?

- **Jesse (CEO / Owner of RT Digital)** — command center, strategic overview, weekly reviews, AI briefings
- **The delivery team** — SOPs, GHL build checklists, launch processes, QA
- **Sales and growth** — ICPs, outreach sequences, lead qualification, offers
- **Customer success** — client health, churn risk, renewal opportunities, meeting summaries
- **AI agents** — automated briefings, risk detection, campaign strategy, prospecting

---

## What problem does it solve?

Running an AI agency without a system creates:
- Missed client risks and late churn signals
- Inconsistent delivery across GHL builds and Meta campaigns
- No single source of truth for strategy, SOPs, and priorities
- CEO spending time on ops instead of growth
- AI tools used ad hoc rather than systematically

AgencyOS fixes this by giving every part of the business a documented home, a clear workflow, and an AI agent to assist.

---

## MVP Scope

The MVP is designed to be useful within 24–36 hours and demo-ready for the agency owner.

**Included in MVP:**

- Agency command center dashboard (HTML prototype)
- 6 department sections: Executive, Sales, Marketing, Delivery/GHL, Customer Success, Intelligence
- Core documentation: RT Digital overview, products, ICPs, client lifecycle, delivery process, CS process
- Integration plans: GoHighLevel and Meta Business Suite
- 6 agent specifications: CEO Briefing, Client Risk, GHL Troubleshooter, Campaign Strategy, Prospecting, CS Reply
- Sample data for dashboard demonstration
- SOPs for key processes

**Not in MVP (Tier 2):**
- Live API integrations
- Real-time data pipelines
- Full multi-user auth
- Stripe billing
- Automated agent execution

---

## Folder Structure

```
agency-os/
├── README.md               — this file
├── CLAUDE.md               — AI collaboration instructions
├── docs/                   — core agency documentation
├── departments/            — one folder per department
│   ├── executive/
│   ├── sales/
│   ├── marketing/
│   ├── delivery/
│   ├── customer-success/
│   └── intelligence/
├── integrations/           — integration plans and specs
│   ├── goHighLevel/
│   ├── meta/
│   ├── google-workspace/
│   └── ...
├── SOPs/                   — standard operating procedures
├── prompts/                — reusable prompt templates
├── agents/                 — AI agent specifications
├── playbooks/              — step-by-step execution playbooks
├── app/                    — dashboard and interface files
│   ├── components/
│   ├── pages/
│   └── data/
└── sample-data/            — mock data for demos
```

---

## Tech Stack

| Layer | Tool |
|---|---|
| Dashboard prototype | HTML / CSS / JS (vanilla, no build step) |
| Documentation | Markdown |
| AI agents | Claude (Anthropic API) |
| CRM / Automation | GoHighLevel |
| Ads | Meta Marketing API |
| Workspace | Google Workspace |
| Database (future) | Supabase |
| Automation (future) | n8n / Make |

---

## Getting Started

1. Open `app/index.html` in a browser — the main command center
2. Open `app/client-command-center.html` to see per-client deep dives
3. Read `docs/rt-digital-overview.md` to understand the business context
4. Browse `departments/` for each team's operational home
5. Review `agents/` to understand the AI agent architecture
6. Run the daily review workflow via `workflows/daily-agency-review.md`

---

## How to Use AgencyOS Daily

### Morning (10–15 min)
1. Open `app/index.html` — scan the alert banner and KPIs
2. Run the CEO Briefing Agent prompt (`agents/ceo-briefing-agent.md`) with current data
3. Review `sample-data/current-priorities.json` — confirm top 3 actions for today
4. Check `sample-data/client-risks.json` — any new or escalated risks?
5. Confirm delivery standup is posted by the team

### During the day
- Update task statuses in `sample-data/tasks.json` as work completes
- Log new blockers in `sample-data/current-priorities.json`
- Use the Client Command Center (`app/client-command-center.html`) for deep client context before any call or outreach
- Draft client messages via the CS Reply Agent (`agents/cs-reply-agent.md`)

### End of day (5 min)
- Update `current-priorities.json` → `end_of_day_review` with what changed, what slipped, what follows up tomorrow

### Weekly (Monday morning)
- Run the Client Risk Review workflow (`workflows/client-risk-review.md`)
- Run the GHL Client Pipeline Review (`workflows/ghl-client-pipeline-review.md`)
- Update the Executive department overview with current KPIs and decisions

---

## Sprint History

### Sprint 1 — Scaffold (Completed)
*Goal: Create the foundation — architecture, docs, agents, dashboard.*

- README.md and CLAUDE.md
- Core docs: RT Digital overview, products, ICPs, client lifecycle, delivery, CS process
- 6 department overviews (Executive, Sales, Marketing, Delivery, CS, Intelligence)
- Integration plans: GoHighLevel and Meta
- 6 agent specs: CEO Briefing, Client Risk, GHL Troubleshooting, Campaign Strategy, Prospecting, CS Reply
- Sample data: clients, campaigns, pipeline
- `app/index.html` — command center dashboard

### Sprint 2 — Active Operating Layer (Completed)
*Goal: Turn the scaffold into a practical daily operating system for active clients.*

**Data model improvements:**
- `sample-data/clients.json` — full active client model with GHL/Meta status, tasks, blockers, meeting summaries, owner actions
- `sample-data/tasks.json` — all open tasks across clients and internal ops
- `sample-data/client-risks.json` — risk register with severity, MRR at risk, escalation status
- `sample-data/team.json` — team members, roles, capacity, and client ownership
- `sample-data/current-priorities.json` — today's priorities, decisions, blockers, EOD review
- `sample-data/active-pipeline.json` — enriched deal data with ICP scores and sources

**New documentation:**
- `docs/active-client-pipeline.md` — lifecycle stages, health scoring, blocker tracking, escalation logic
- `docs/ghl-readiness-checklist.md` — Phase 1 manual standards, Phase 2 API pre-conditions, data category mapping

**Workflows:**
- `workflows/daily-agency-review.md` — morning, during-day, and EOD rhythm
- `workflows/client-risk-review.md` — weekly risk scan process
- `workflows/delivery-standup.md` — async delivery team alignment
- `workflows/customer-success-check-in.md` — CS cadence and message drafting
- `workflows/ghl-client-pipeline-review.md` — weekly GHL health review per sub-account

**New interfaces:**
- `app/client-command-center.html` — per-client deep dive with stage indicator, health stats, GHL/Meta status, tasks, AI recommendations, suggested messages

**GHL integration layer:**
- `integrations/goHighLevel/active-client-pipeline-sync.md` — field mapping, sync schedule, alert logic, error handling, implementation checklist

**Navigation:**
- `app/index.html` — updated sidebar with Operations section linking to all Sprint 2 pages

---

## Next Recommended Sprint (Sprint 3)

**Theme: Workflow Automation + Real Data Connections**

Suggested focus areas:

1. **GHL API connection (Phase 2)** — connect Breezy Air sub-account first; pull lead count, open conversations, automation status live into the dashboard
2. **Meta API connection** — pull real campaign CPL and spend into client cards
3. **Agent prompts as runnable scripts** — wrap CEO Briefing and Client Risk agents in simple scripts that read from JSON and output to a file
4. **SOPs** — create SOPs for GHL onboarding, Meta campaign launch, monthly reporting
5. **Playbooks** — client onboarding playbook (step-by-step, day-by-day for the first 21 days)
6. **Daily review page** — build `app/daily-review.html` as an interactive checklist with today's priorities, EOD capture, and decision log

---

## Folder Structure

```
agency-os/
├── README.md                    — this file
├── CLAUDE.md                    — AI collaboration instructions
├── docs/                        — core agency documentation
├── departments/                 — one folder per department
├── integrations/                — integration plans and specs
│   ├── goHighLevel/
│   └── meta/
├── workflows/                   — daily operating workflows
├── SOPs/                        — standard operating procedures
├── prompts/                     — reusable prompt templates
├── agents/                      — AI agent specifications
├── playbooks/                   — step-by-step execution playbooks
├── app/                         — dashboard and interface files
│   ├── index.html               — command center
│   └── client-command-center.html
└── sample-data/                 — mock data for demos
```

---

*AgencyOS is built and maintained by Jesse Allan. Powered by Claude.*
