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

1. Open `app/index.html` in a browser to see the command center dashboard
2. Read `docs/rt-digital-overview.md` to understand the business context
3. Browse `departments/` for each team's operational home
4. Review `agents/` to understand the AI agent architecture

---

*AgencyOS is built and maintained by Jesse Allan. Powered by Claude.*
