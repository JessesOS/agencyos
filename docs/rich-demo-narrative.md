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

## 7. Suggested 2-Minute Spoken Walkthrough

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
