# Demo Checklist — AgencyOS

**Purpose:** Run this before showing AgencyOS to Rich. Takes 5 minutes.

*Last updated: 2026-06-30*

---

## 1. Pre-Demo Safety Checks

Complete these before opening anything in front of Rich.

- [ ] `.env` file is closed and not visible in any editor tab
- [ ] No terminal window is showing API keys, tokens, or raw credentials
- [ ] `data/live/` folder is not open in Finder or any file browser
- [ ] Generated pages (`app/generated/`) contain the latest data — not stale from yesterday
- [ ] No raw GHL JSON files are open in any editor or browser tab
- [ ] If screen sharing: notifications are off, Slack is closed or do-not-disturb is on
- [ ] Browser tabs are pre-loaded in order (see section 2)
- [ ] You have read the demo narrative ([docs/rich-demo-narrative.md](rich-demo-narrative.md)) in the last 24 hours

---

## 2. Commands to Run Before Demo

Run these in order, 5–10 minutes before the meeting.

```bash
# Rebuild everything from live GHL data
npm run daily

# Open pages in browser (in order)
open app/demo.html
open app/generated/executive-summary.html
open app/generated/live-client-command-center.html
open app/generated/live-briefing.html

# Open the narrative as a reference tab (not for screen sharing)
open docs/rich-demo-narrative.md
```

If `npm run daily` fails at any step, check:
- `GHL_LOCATION_ID` and `GHL_PRIVATE_INTEGRATION_TOKEN` are set in `.env`
- `DATA_MODE=live` is set in `.env`
- `ANTHROPIC_API_KEY` is set in `.env`
- Run `npm run ghl:test` to isolate a GHL connection issue

If the live run fails and time is short, the demo can run on the most recent generated pages without re-running `npm run daily` — the pages are self-contained.

---

## 3. Demo Flow

Follow this sequence. Each step has one job. Don't skip ahead.

### Step 1 — Start with the problem (no screen share yet)
Describe what life looks like without AgencyOS:
> "Right now, if I want to know which clients are at risk today, I'm opening GHL, scanning pipeline stages, checking notes, asking the team — it takes 20–30 minutes and I'm still not sure I've got the full picture."

Then:
> "AgencyOS solves that. Let me show you."

### Step 2 — Demo foyer (`app/demo.html`)
Open the demo landing page. Walk through the sprint timeline — what was built, in what order.
- Emphasise: this is real, built incrementally, each sprint has a clear output
- Don't dwell here more than 60 seconds

### Step 3 — Executive summary (`app/generated/executive-summary.html`)
This is the headline view. Show:
- Active client count and visible MRR
- Confidence breakdown (high / medium / low)
- Contact gap alerts
- Priority actions table
- Per-client cards with stage, package, go-live date, last contact

Key line to say:
> "This is generated every morning from live GHL data. It took 60 seconds. This is what I open first."

### Step 4 — Client command center (`app/generated/live-client-command-center.html`)
Show the per-client detail — more granular than the exec summary.
- Point out the GHL stage label and confidence badge on each card
- Show the data gap warnings (yellow) — explain this is by design, not a bug
- If `last_status_notes` is visible on a card, note it came from a GHL custom field

Key line to say:
> "The yellow warnings are fields I haven't filled in GHL yet. The system tells me where the data is thin — so I know where to focus operationally, not just commercially."

### Step 5 — Live briefing (`app/generated/live-briefing.html`)
Show the AI briefing output. Walk through the structure:
- Executive summary paragraph
- Critical risk section (if any flagged)
- Watchlist
- Recommended actions table (owners, due dates)
- Draft messages — point out they are labelled ⚠ DRAFT

Key line to say:
> "The AI doesn't send anything. It drafts. I read it, I edit it, I decide. Nothing goes out without me approving it."

### Step 6 — Audit brief (only if Rich asks about risk or architecture)
If he asks "how does it work under the hood" or "what about security":
> "I actually have a full audit brief written up — covers the architecture, safety model, known risks, and go/no-go criteria for each phase. It's written for an external technical reviewer."

Open `docs/agencyos-audit-brief.md` if needed. Don't open it proactively.

### Step 7 — Close with the next phase
> "Right now it's covering active clients from GHL. The next phase connects it to Meta Ads — so instead of just knowing the stage and last contact, I can see CPL versus target, spend versus budget, lead volume — and the health score becomes a real number. Once that's live, every client has a daily score. I know exactly where to focus and why."

Finish with the closing line:

> **"Useful now, not finished, safe by design, and already pointing us to where the agency needs focus."**

---

## 4. Things Not to Overclaim

Say these things out loud if they come up naturally. Don't wait to be caught out.

| What not to say | What to say instead |
|---|---|
| "It's basically done" | "It's a working foundation — more integrations are planned" |
| "It does everything automatically" | "It advises. I approve. Nothing is automated yet." |
| "It's writing back to GHL" | "It's read-only. It cannot change any record in GHL." |
| "Clients can log in and see this" | "It's internal only right now — no hosted login yet" |
| "It's replacing GHL" | "It reads GHL. GHL is still the system of record." |
| "The AI handles our client comms" | "The AI drafts messages. I send them manually after reviewing." |

If Rich pushes on any of these — don't backpedal, don't oversell. The honest version is the strong version.

---

## 5. Strong Closing Line

When wrapping up, use this exactly:

> **"Useful now, not finished, safe by design, and already pointing us to where the agency needs focus."**

It's accurate. It sets the right expectation. It positions AgencyOS as a serious internal tool being built correctly — not a half-finished side project and not an overengineered product that promises too much.

---

*This document contains no secrets, no API credentials, and no raw client data.*
