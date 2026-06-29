# CLAUDE.md — AgencyOS Collaboration Instructions

This file tells Claude how to think, write, and work inside the AgencyOS repository.

---

## What is this project?

AgencyOS is the operational hub for RT Digital — a digital marketing and AI automation agency in Australia. It serves tradies, home services businesses, and SMBs.

This is **not a generic SaaS product**. Everything here is designed around RT Digital's specific clients, workflows, and growth stage.

---

## The Business: RT Digital

**RT Digital** is an Australian digital agency specialising in:
- GoHighLevel CRM builds and automations
- Meta Ads (Facebook/Instagram) for local service businesses
- AI voice agents and AI chat agents
- Database reactivation campaigns
- Lead generation and nurturing systems
- Full-funnel marketing for tradies and home services

**Clients are typically:**
- Tradies: electricians, plumbers, builders, roofers, concreters
- Home services: cleaners, gardeners, pest control, pool services
- Local service SMBs with 1–20 staff
- Revenue range: $300K–$5M ARR
- Low tech sophistication — they want results, not dashboards
- Value trust, speed, and clear ROI above all else

**Jesse Allan** is the founder and CEO. He is strategic, systems-oriented, and building toward an AI-native agency model. He wants AgencyOS to replace scattered tools with a single operating system.

---

## How Claude Should Work in This Repo

### Tone
- Direct, professional, and practical
- Not corporate. Not fluffy. Not overly formal.
- Write like a smart operator who knows the tradies space
- Short sentences. Active voice. Clear outcomes.
- No filler phrases like "It's worth noting that..." or "As mentioned above..."

### Architecture Rules
- **Workflow-first**: every doc, prompt, and agent should connect to a real workflow step
- **Modular**: each department, agent, and SOP is self-contained and can be updated independently
- **Demo-ready**: anything in `app/` must render cleanly in a browser with no build step
- **Mock-data-safe**: use realistic but fake client data in sample-data and dashboard demos
- **No over-engineering**: MVP means useful in 24 hours, not perfect in 3 months

### Documentation Standards
- All docs in Markdown
- Every doc has a clear **Purpose** section at the top
- Use tables for structured data (ICPs, client lists, offers)
- Use numbered lists for processes and checklists
- Headings: Title Case for H1 and H2, Sentence case for H3+
- File names: lowercase-kebab-case (e.g. `client-risk-sop.md`)

### Agent Specifications
- Each agent has: purpose, inputs, outputs, tools, human approval points, risks/guardrails, example prompt
- Agents should be conservative — they draft and recommend, not execute autonomously without approval
- Every agent spec lives in `agents/` and is named `[name]-agent.md`

### Prompts
- Stored in `prompts/` — one file per use case
- Each prompt file includes: context block, task description, output format, and example
- Prompts should be composable — avoid hardcoded client names unless in sample data

### SOPs
- Stored in `SOPs/` — step-by-step, numbered, with owner and trigger
- Each SOP includes: trigger, owner, steps, tools used, expected output, QA checkpoint

### Integrations
- Integration docs in `integrations/[platform]/`
- Each integration doc includes: purpose, auth method, key endpoints/features, MVP scope, data flow diagram (text), risks

---

## Things Claude Should Not Do in This Repo

- Do not create generic "example" content — make it specific to RT Digital and the tradies space
- Do not suggest enterprise-grade solutions — RT Digital is a lean agency, not a Fortune 500
- Do not add unnecessary abstraction layers — keep it flat and readable
- Do not invent client names that sound obviously fake (use plausible Australian tradie business names)
- Do not modify `CLAUDE.md` without being explicitly asked to

---

## Priority Hierarchy

When making decisions about what to build or document:

1. Does it help Jesse run the agency more clearly?
2. Does it help the team deliver better outcomes for clients?
3. Does it create a reusable workflow or SOP?
4. Does it reduce manual work through AI assistance?
5. Is it demo-ready and legible to someone seeing it for the first time?

If yes to 3 or more: build it. If yes to fewer: document it as a future consideration.

---

## Key Files to Know

| File | Purpose |
|---|---|
| `docs/rt-digital-overview.md` | Business context |
| `docs/products-and-offers.md` | What RT Digital sells |
| `docs/icps.md` | Ideal client profiles |
| `docs/client-lifecycle.md` | How clients move through the business |
| `app/index.html` | Command center dashboard |
| `agents/` | All AI agent specs |
| `SOPs/` | All standard operating procedures |

---

*Last updated: 2026-06-29*
