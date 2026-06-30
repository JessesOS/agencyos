# Daily AgencyOS Ritual

**Purpose:** Define when and how Jesse runs the AgencyOS daily operating loop, what to review after it runs, and what decisions it supports.

---

## What `npm run daily` does

Running `npm run daily` executes the full AgencyOS live data loop in a single command:

| Step | Action | Output |
|---|---|---|
| 1 | Test GHL connection | Confirms credentials are valid |
| 2 | Fetch GHL Active Clients Pipeline | `data/live/ghl-pipeline.raw.live.json` |
| 3 | Normalize data into AgencyOS schema | `data/live/active-clients.normalized.json` |
| 4 | Generate Client Risk Briefing via Claude | `data/live/client-risk-briefing.output.md` |
| 5 | Build live HTML preview pages | `app/generated/live-briefing.html` + `app/generated/live-client-command-center.html` |
| 6 | Open generated pages in browser | Automatic on macOS |

All steps are read-only. Nothing is written to GHL, Meta, or any external system. All output files are local and gitignored.

Total run time: typically 30–90 seconds depending on client count and API response times.

---

## When to run it

**Every weekday morning** before anything else — ideally before checking messages or email.

The data is only as fresh as the last run. Running it first means every decision you make that morning is based on the latest GHL state, not yesterday's.

Trigger conditions that warrant an unscheduled run:
- A client calls or messages unexpectedly
- A campaign is flagged as underperforming
- A team member raises a blocker for a client
- It's the day before a renewal or contract end date
- You have a client call and want current health data

---

## What to review afterwards

### 1. Live briefing — `app/generated/live-briefing.html`

Open this first. Read top-to-bottom in order:

**Section 1 — Executive Summary**
- Portfolio health in one paragraph
- Total MRR at risk
- Single most urgent action for today

**Section 2 — Critical Client Risks**
- Maximum 3. These are the fire-first priorities.
- Each has: actual numbers vs targets, an owner, a due date, and a draft message
- If Jesse is the owner, schedule the action before closing the briefing

**Section 3 — Watchlist**
- These are yellow, not red. Monitor them today.
- Each has an escalation trigger — if that trigger fires, move them to Critical

**Section 4 — Recommended Actions**
- A table of every action the agent has identified
- Assign owners before end of day

**Section 5 — Healthy Clients**
- Quick scan to confirm your good performers are still good
- Note any that have expansion signals — these are upsell opportunities

**Section 6 — Draft Client Messages**
- These are drafts only — read every word before sending anything
- Rewrite in your voice
- Send manually from your email or GHL — AgencyOS never sends messages

**Section 7 — Data Gaps**
- Clients the agent flagged as low confidence
- Consider updating their GHL records so tomorrow's briefing is sharper

**Section 8 — Human Approval Required**
- This block is always at the bottom of every briefing
- It is a reminder, not a formality — read it

### 2. Live client dashboard — `app/generated/live-client-command-center.html`

Open this for detail on any client flagged in the briefing.

Review:
- Health score colour (red = urgent, yellow = watch, green = healthy)
- MRR — if null, that's a data gap
- Last contact date — if >14 days, that's a risk signal
- Renewal risk — high or critical demands same-day attention
- Data confidence level — low confidence means act on what you know, not what the agent inferred

---

## What decisions it supports

| Decision type | How AgencyOS helps |
|---|---|
| Client prioritisation | Health scores and critical flags tell you who needs attention today |
| Escalation calls | Renewal risk + days since contact = clear trigger for urgent outreach |
| Draft outreach | Section 6 gives you a starting point — always rewrite before sending |
| Owner assignment | Action table names owners and due dates — confirm or reassign |
| Internal standup | Share the Executive Summary verbally — don't share the full page externally |
| Expansion opportunity | Healthy clients with `expansion` signal in Section 5 |
| Meta campaign decisions | CPL vs target is visible in the dashboard cards |

---

## What it does NOT do

**Never, under any circumstances:**

- Send messages to clients or prospects
- Update, create, or delete GHL contacts or opportunities
- Move pipeline stages
- Pause, start, or modify Meta campaigns
- Modify automations or workflows
- Create tasks or reminders in any live system
- Commit real client data to git
- Expose API keys or tokens

AgencyOS is a read-only intelligence layer. All action happens outside of it — in GHL, in email, in conversation. The human decides and acts. AgencyOS informs.

---

## Human approval rules

Every action that comes out of the daily run requires explicit human decision:

| Output | What approval means |
|---|---|
| Recommended action | Jesse or named owner reads it, confirms it's right, does it manually |
| Draft client message | Jesse reads it, rewrites in own voice, sends from personal email or GHL |
| Critical flag | Jesse decides whether to escalate, call, or hold |
| Watchlist item | Jesse decides whether to wait or act now |
| Data gap | Jesse decides whether to update GHL manually |

Nothing is pre-approved. Nothing is auto-sent. The briefing is advice — not instruction.

---

## Daily operating rhythm

### Morning (15–20 min)

1. `npm run daily` — runs in the background while you make coffee
2. Open `app/generated/live-briefing.html` — read Section 1–4
3. Open `app/generated/live-client-command-center.html` — check health scores
4. Identify today's top 1–3 client actions
5. Assign owners in your task system (Linear, Notion, or GHL tasks)
6. Review and rewrite any draft messages — send the ones that are ready
7. Begin the day knowing exactly where every client stands

### During the day

- Handle priority client actions that came out of the briefing
- Update GHL notes after client calls or messages (so tomorrow's briefing has better signal)
- Keep team informed of escalations
- Don't run the daily command mid-day unless a specific client situation warrants it

### End of day (5–10 min — optional)

1. Optionally run `npm run daily` again
2. Compare the end-of-day briefing to the morning's — what changed?
3. Note any clients whose health score moved
4. Prepare top priorities for tomorrow
5. If a draft message didn't get sent, note why — and either schedule it for tomorrow or delete the draft

---

## How this becomes the morning ritual

The goal is: **open laptop → `npm run daily` → know exactly what RT Digital needs to do today**.

This replaces:
- Manually checking GHL for each client
- Trying to remember who is at risk
- Relying on gut feel for client health
- Spreadsheets that go stale

It doesn't replace:
- Your judgment
- Your relationship with clients
- Your team's accountability
- Acting in GHL when something needs to change

When you trust the daily run, you start using it to prepare for calls, inform team standups, and track whether interventions are working. That's when AgencyOS starts paying for itself.

---

## Configuration checklist

For the daily command to work, you need all of these set in `.env`:

```
GHL_LOCATION_ID=your_location_id_here
GHL_PRIVATE_INTEGRATION_TOKEN=your_private_integration_token_here
GHL_ACTIVE_PIPELINE_ID=your_active_pipeline_id_here
DATA_MODE=live
ANTHROPIC_API_KEY=your_anthropic_api_key_here
```

Run `npm run ghl:test` to verify the GHL connection without running the full loop.

---

*See also: [GHL Read-Only Setup](ghl-readonly-setup.md) | [Briefing Operating System](briefing-operating-system.md) | [Active Clients Pipeline Only Rule](active-client-pipeline-only-rule.md)*
