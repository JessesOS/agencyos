# Rich Demo Narrative

**Purpose:** Give Jesse clear language to position AgencyOS calmly and credibly when showing it to Rich. Not a sales pitch — a factual walkthrough of what exists, what it does, and where it's going.

---

## What AgencyOS Is

AgencyOS is RT Digital's internal operating system — a single local hub that pulls live client data from GoHighLevel, runs an AI risk analysis, and generates a clean daily briefing.

It is not a product. It is not SaaS. It is the operating infrastructure Jesse built to run the agency more clearly as client count grows.

Think of it as the agency's weekly ops meeting — except automated, structured, and available every morning in under a minute.

---

## What It Currently Does — Live

Everything below runs with a single command (`npm run daily`) and takes 30–60 seconds:

1. **Connects to GoHighLevel** via a read-only private integration — no browser scraping, no manual exports
2. **Fetches all active clients** from the Active Clients Pipeline — filtered by pipeline, deduplicated, no test records or cold leads
3. **Normalises the data** into a consistent schema — stage, MRR, package, go-live date, last contact, custom fields
4. **Generates an AI risk briefing** via Claude — structured across 8 sections: executive summary, critical risks, watchlist, priority actions, healthy clients, draft messages, data gaps, and next sprint
5. **Builds three local HTML pages** — executive summary, live briefing, client command center — all generated locally and never committed to git

The briefing is a read-only advisory output. It recommends actions. Jesse reads it and decides what to action. Nothing is sent automatically.

---

## What It Intentionally Does Not Do Yet

Be direct about the limits — they are honest and credible:

- **Does not write back to GHL.** Everything is read-only. Zero risk of touching live client records.
- **Does not send messages.** All draft messages require Jesse to copy, edit, and send manually.
- **Does not have Meta Ads data yet.** Campaign performance is Phase 3 (Meta Marketing API).
- **Does not resolve owner names.** GHL returns internal user IDs — human names require a Phase 4 users API call.
- **Does not have health scores yet.** Health scoring requires MRR and contact data to be entered in GHL — it works once the data is there.
- **Is not multi-user.** One machine, one operator — Jesse only, for now.

These are not failures. They are the correct sequence for a lean agency building incrementally.

---

## Why It Matters for RT Digital

As the client roster grows past 5–10 active clients, pattern recognition gets harder:
- Who hasn't been contacted in 2 weeks?
- Which client's campaign is underperforming vs their CPL target?
- Which renewal is 30 days out?
- Which build is stalled waiting on client assets?

Without a system, these slip through. With AgencyOS, they surface automatically every morning — before a client has to ask.

The goal is not to replace judgement. It is to make sure Jesse's attention goes to the right clients at the right time, with all the relevant context already in front of him.

---

## What the Next Build Phase Is

**Phase 3 — Meta Ads integration**
Pull live campaign performance (spend, CPL, leads MTD, frequency) directly from the Meta Marketing API. This closes the biggest data gap — right now MRR is the only financial signal. With Meta data, health scores become real and campaign alerts become automated.

**Phase 4 — Owner resolution and task automation**
Resolve GHL user IDs to human names. Start routing briefing actions to specific team members. Draft Slack check-ins rather than just noting them as actions.

**Phase 5 — Multi-client briefing and reporting**
Structured client reports generated directly from the same data pipeline. One command → PDF or email-ready monthly report per client.

---

## Suggested Language for the Conversation with Rich

Use this framing — calm, factual, no hype:

> "What I've built is the engine that runs the agency. Every morning it pulls our live client data, runs an AI risk check, and gives me a single briefing to work from. It flags who needs attention, what's stalling, and what's overdue — before a client calls me about it.
>
> Right now it's covering [X] active clients, it sees their pipeline stage, their MRR, their last contact date, and any custom fields we've added in GHL. The AI drafts messages for high-risk situations — but I approve and send everything manually. Nothing goes out automatically.
>
> The next phase is pulling in Meta Ads performance — cost per lead, spend vs budget — so the health score becomes a real number. Once that's live, I'll have a single daily number per client that tells me exactly where to focus."

**What to avoid saying:**
- "It's basically done" — it's a working foundation, not a finished product
- "It does everything automatically" — it doesn't, and that's by design
- "It's going to replace [tool/person]" — it augments clarity, it doesn't replace people

**What to make clear if asked about risk:**
> "It's read-only. It can't change anything in GHL, it can't send a message, it can't touch a campaign. I'm the only one who can act on what it surfaces. The worst it can do is give me bad advice, which is why I review everything before acting."

---

*Last updated: 2026-06-30*
