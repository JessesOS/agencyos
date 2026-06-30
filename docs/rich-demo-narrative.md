# Rich Demo Narrative

**Purpose:** A short demo script Jesse can use to explain AgencyOS to Rich — clearly, calmly, without overselling it.

*Last updated: 2026-06-30*

---

## 1. One-Line Explanation

> "AgencyOS is the daily operating layer I built for RT Digital — it pulls live client data from GoHighLevel, runs an AI risk check, and gives me a single briefing every morning so I know exactly where to focus."

---

## 2. The Problem Inside RT Digital

GoHighLevel holds a lot of data — pipeline stages, contact history, custom fields, opportunity values, assigned owners. The problem is that the data exists but the clarity doesn't always follow.

Client risk isn't stored in one place. It's spread across stage names, free-text notes, custom field values, team memory, and Slack conversations. To know which client needs attention today, someone has to manually piece it together from multiple screens — or it just doesn't happen until the client calls.

At five clients that's manageable. At ten or fifteen, things start slipping. The renewal that's 30 days out. The build that's been stalled for two weeks waiting on assets. The live campaign where CPL has quietly doubled. These don't surface unless someone is actively looking.

What a growing agency actually needs is a daily operating view — a structured signal that tells leadership: here's what needs attention, here's what's healthy, here's what the team should do today. Without that, the founder is either in the weeds of every account or operating blind.

AgencyOS is the system that provides that view.

---

## 3. What It Currently Does — Live

Everything below runs with a single command: `npm run daily`. It takes roughly 60–90 seconds.

**Step 1 — Connect to GHL**
Authenticates via a read-only private integration token. No browser scraping. No manual exports. Direct API access.

**Step 2 — Fetch the Active Clients Pipeline**
Pulls all open opportunities from the designated Active Clients Pipeline only. Other pipelines (inbound leads, old contacts, archived records) are excluded automatically. The pipeline filter is enforced at source.

**Step 3 — Deduplicate into unique clients**
A single GHL contact can have multiple opportunities. The normaliser deduplicates by contact ID and keeps one clean record per client — the most recently updated.

**Step 4 — Map custom fields**
GHL custom fields are identified by opaque IDs, not human names. AgencyOS maps known field IDs to named fields: service package, go-live date, MRR, last status notes. Unknown fields are flagged for inspection.

**Step 5 — Score confidence**
Each normalised client record gets a confidence score — high, medium, or low — based on how much useful data is present: MRR, owner, go-live date, last contact. This tells the briefing agent how much weight to put on each record.

**Step 6 — Generate the client risk briefing**
Claude (claude-sonnet-4-6) reads the normalised records and produces a structured 8-section briefing: executive summary, critical risks, watchlist, priority actions, healthy clients, draft messages, data gaps, and next sprint focus. The AI does not act — it advises.

**Step 7 — Build local live pages**
Three HTML pages are generated locally from the same data:
- `executive-summary.html` — clean leadership view, safe to show externally
- `live-client-command-center.html` — per-client detail: stage, MRR, package, go-live, last contact
- `live-briefing.html` — full AI briefing output with all sections

All three pages embed data at build time. No server required. They open directly in a browser.

---

## 4. What It Does Not Do Yet

These are deliberate limits, not gaps. The system is built in sequence.

- **No GHL writeback.** Every API call is read-only. AgencyOS cannot change any record in GHL.
- **No automated client messaging.** Draft messages are generated as text. Jesse copies, edits, and sends them manually. Nothing is sent automatically.
- **No Meta Ads, Google, or Slack integration yet.** Campaign performance data is Phase 3. The system flags its absence explicitly — records missing Meta data are marked with a data gap.
- **No hosted multi-user login.** This runs locally. One machine, one operator. Hosting and access controls are a future phase.
- **No autonomous actions of any kind.** Every output is advisory. Every action requires human decision.
- **Not a finished commercial product.** This is an internal MVP — functional, useful, and actively used, but not yet hardened for scale.

---

## 5. Why It Matters

**Earlier risk detection.** A client who hasn't been contacted in 21 days shows up in the morning briefing — not after they've already disengaged. The system surfaces signals before they become complaints.

**Clearer ownership.** The briefing assigns priority actions to specific owners with due dates. There's no ambiguity about who needs to do what today.

**Less reactive firefighting.** When the operating view is structured and daily, the team stops discovering problems when clients call. Problems surface on RT Digital's terms, not the client's.

**Better leadership visibility.** Jesse can see the full portfolio in a single page — stage, MRR, last contact, confidence, open risks — without opening GHL, pulling a report, or asking anyone.

**Foundation for scale.** The normalisation layer, the agent model, and the daily run command are the operating infrastructure for an agency that intends to grow. Adding Meta Ads data, team routing, and client reporting are all incremental extensions of the same pipeline. The architecture is in place. The integrations follow.

---

## 6. Safety Model

**Read-only first.** No write operations exist in the codebase. All GHL calls are `GET`. The private integration token is scoped to read access at the GHL account level.

**Agents advise, humans approve.** The Client Risk Agent produces text. It recommends actions. It drafts messages. It does not execute anything. Jesse reads the output and decides what to do.

**Live systems are protected.** Nothing in AgencyOS can modify a GHL record, send a message, pause a campaign, or touch any live system. This is an architectural constraint, not a setting.

**Generated pages stay local.** The HTML pages built from live data are written to `app/generated/` on the local machine. This folder is gitignored. The pages are never hosted, never uploaded, never committed to version control.

**Secrets stay out of Git.** API credentials, location IDs, and pipeline IDs are stored in `.env`, which is gitignored. No script prints credentials. Diagnostics confirm a key is set without showing its value.

---

## 7. What Decision Does This Change Tomorrow Morning?

This section explains the most important question for any new sprint feature: if I run `npm run daily` tomorrow after making a data change, what specific decision in the decision queue disappears or changes?

This is the measure of whether an action actually improved the system's ability to help.

---

### If you add Meta account IDs to `data/meta-client-map.json`

**Before:** Each live client has a `missing_meta_mapping` decision item flagged as medium priority. The portfolio-level `no_meta_mappings_configured` item also appears.

**After running `npm run intelligence:build`:** Those items disappear for any client whose account ID is now mapped. If all clients are mapped, the portfolio item disappears entirely. New campaign risk decisions may appear — e.g. `combined_delivery_campaign_risk` if a client has a real CPL problem.

**Net change to tomorrow's queue:** 1–3 items removed, potentially 1–2 new and more specific items added. The queue gets shorter but more actionable.

---

### If you set MRR for Ben Baker in GHL

**Before:** Ben Baker has a `missing_mrr` decision item (medium priority). His client record is weighted as revenue-unknown, so the system can't assess how high-priority he actually is.

**After running `npm run ghl:fetch && npm run intelligence:build && npm run decisions:build`:** The `missing_mrr` item for Ben Baker disappears. If his MRR is ≥ $1,500 and his confidence is still medium or low, a `high_value_low_confidence` item may appear in its place — which is more accurate and more useful.

**Net change:** 1 medium item removed, possibly replaced with 1 high item if the MRR value warrants it. A better-calibrated queue.

---

### If you set a go-live date for Bruce Chaplin in GHL

**Before:** Bruce has a `missing_go_live_date` decision item. He's in onboarding and there's no target date, so the system can't flag if the build is running late.

**After:** The `missing_go_live_date` item disappears. Future sprints can now add overdue-build detection against this date.

**Net change:** 1 medium item removed. No new items — this is a pure data quality improvement.

---

### If you contact Troy Rudoll today

**Before:** Troy has a `no_recent_contact_live_client` decision item (medium priority, 28 days no contact).

**After you update the contact date in GHL and re-run the pipeline:** The item disappears. If contact frequency stays above 21 days, it won't reappear. If it crosses 30 days again, it comes back as high priority.

**Net change:** 1 medium item removed. The queue reflects the actual situation in real time.

---

### The principle

Every data quality fix and every client action has a direct, traceable effect on the next day's decision queue. The queue is not a static report — it's a live signal that changes every time you run `npm run daily`. The right question after any action is: *"Did the queue get shorter, or did it get more specific?"* Either is progress.

---

## 8. What AgencyOS Does Next

Today AgencyOS briefs and prioritises.

Every morning it connects to GHL, pulls the active client pipeline, joins it with campaign performance data, runs an AI risk analysis, and produces three outputs: a briefing, a decision queue, and a dashboard. A human reads those outputs and decides what to do.

That is valuable. It is not where this ends.

**Next: human-approved recovery actions for specific client problems.**

The decision queue already identifies the problem and recommends a next action. The next step is for the system to go one further — to prepare that action for execution, not just describe it.

For example:

> Ben Baker hasn't been contacted in 27 days. He's in the building stage. The system knows his service package, his go-live date, what stage the build is at, and the last notes from GHL.
>
> Instead of flagging "reach out within 48 hours," the next version drafts the message: "Hi Ben — just checking in on the AT build. We're on track for your [date] go-live. Anything you need from your side to keep us moving?"
>
> Jesse reads it, edits the one thing that needs editing, and approves it in one click. The system queues it. It gets sent from GHL.

That is not autonomous. Jesse still reads every message before it goes. The system cannot send without approval. But the drafting, the evidence-gathering, the GHL lookup — the system handles all of that. Jesse makes the judgment call; the system does the preparation work.

This is what the Problem-to-Action Principle means in practice: turn detected risks into specific, human-approved recovery proposals. Not dashboards. Not recommendations. Proposals.

**The next version of AgencyOS does not just tell you what is wrong. It prepares the response and waits for your go-ahead.**

The architecture that makes this possible — the intelligence join, the decision queue, the structured risk flags per client — is already built. The next layer is write actions behind approval gates.

---

## 9. Suggested 2-Minute Spoken Walkthrough

*Say this while navigating the pages listed. Keep it conversational. Don't read it verbatim.*

---

**Open `app/demo.html`**

> "This is the AgencyOS demo page — it's the entry point I use to show what the system covers. You can see the sprint history here: we've built the live GHL data pipe, the normalisation layer, the client risk briefing, the live dashboards, and now the executive summary. Everything built on top of the same data pipeline."

---

**Open `app/generated/executive-summary.html`**

> "This is the executive summary — the clean view. It's generated every morning from live GHL data. You can see total active clients, the visible MRR we're tracking, and the confidence breakdown — how many client records have complete data versus partial. Below that are the priority actions the AI flagged, and then each client card with their stage, package, MRR, go-live date, and last contact date.

> This is what I'd show in a leadership conversation — it has no raw API data, no internal notes, nothing sensitive. Just the portfolio health at a glance."

---

**Open `app/generated/live-client-command-center.html`**

> "This is the client command center — more detail per client. Same data source, but you can see the GHL stage, the package they're on, the confidence level, and any status notes that came through from the custom fields. The yellow warnings are data gaps — fields I need to fill in GHL to improve the briefing quality."

---

**Open `app/generated/live-briefing.html`**

> "This is the full AI briefing. Claude reads the normalised client data and produces this — an executive summary, the critical risk flags, the watchlist, the recommended actions with owners and due dates, and draft messages for the clients that need outreach. The drafts are clearly marked — I edit and send them manually. Nothing goes out automatically.

> This briefing took about 60 seconds to generate from a cold start. That includes connecting to GHL, pulling the pipeline, normalising the data, running the AI, and building these pages."

---

**Open `docs/agencyos-audit-brief.md` (optional — if Rich wants the technical picture)**

> "If you want the full architecture picture, this is the audit brief. It covers the data flow, the agent model, the safety model, the known risks, and the go/no-go criteria for each deployment stage. I had it written up because before I extend this system to do anything that touches live systems, I want an external review. That's how I'm thinking about it — build the foundation right, get eyes on it, then extend."

---

**Closing line**

> "The system is genuinely useful right now. It's not finished — it's missing Meta Ads data and proper multi-user access. But it runs every morning, it tells me where to focus, and it does it without me having to dig through GHL. That's the foundation. Everything else builds on top of it."

---

*This document contains no secrets, no API credentials, no raw client data, and no private client notes.*
