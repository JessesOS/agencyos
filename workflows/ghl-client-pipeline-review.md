# Workflow: GHL Client Pipeline Review

**Purpose:** Review what is happening inside each client's GoHighLevel sub-account — leads, conversations, automations, and pipeline health — to catch issues before clients notice them.

**When to use:** Weekly, as part of the delivery standup or Monday review. Also on-demand when a client reports a problem.  
**Owner:** Delivery Lead (Jesse for strategic accounts)  
**AI support:** GHL Troubleshooting Agent

---

## Overview

GoHighLevel is where client results actually live. Leads are flowing (or not), automations are triggering (or not), and conversations are being responded to (or not). Without a regular internal review of GHL, problems get caught by clients — not by us.

This workflow ensures the team has visibility into GHL activity across all active sub-accounts.

---

## Inputs

| Input | Source |
|---|---|
| Active client list | `sample-data/clients.json` |
| GHL status per client | `clients.json` → ghl_status |
| Open conversations per client | `ghl_status.open_conversations` |
| Last GHL login (client) | `ghl_status.last_ghl_login_days_ago` |
| Automation live status | `ghl_status.automations_live` |
| Booked appointments | `ghl_status.booked_appointments_this_month` |

*(In Phase 2, this data will pull live from the GHL API. For now it is manually updated in `clients.json`.)*

---

## Steps

**Step 1 — Per-client GHL health check (15 min total)**

For each active client, review:

| Check | Green | Yellow | Red |
|---|---|---|---|
| Client GHL login | ≤ 7 days ago | 8–21 days ago | > 21 days |
| Automations live | All active | 1 paused | Any off unexpectedly |
| Open conversations | < 5 | 5–10 | > 10 (leads not followed up) |
| Booked appointments | On track for target | Slightly below | 0 or far below target |
| Pipeline has active opportunities | Yes | Stagnant | Empty |

**Step 2 — Check automations are triggering**

For clients with active automations, confirm:
- Lead notification is firing (spot check with test lead if uncertain)
- Follow-up sequences are running
- Review request is triggering post-service (not stacking up unsent)

If any automation is not triggering: run GHL Troubleshooting Agent to diagnose.

**Step 3 — Open conversations review**

Open conversations = leads that have come in but may not have been responded to.

Action for any open conversation > 48 hours old:
- Confirm the auto-response fired
- Check if a human response is needed
- Notify the client's business owner if they haven't responded to a warm lead

**Step 4 — Flag issues and assign fixes**

Create or update tasks in `sample-data/tasks.json` for any issues found.

Severity:
- **Critical** — automation is off, no leads being followed up, client likely unaware
- **High** — open conversations stacking up, recent leads not being actioned
- **Medium** — client GHL login drop-off, minor automation configuration issue
- **Low** — minor UX issue or cosmetic setting

**Step 5 — Log GHL status update**

Update `clients.json` → `ghl_status` with current values after each review.

---

## Outputs

| Output | Destination |
|---|---|
| Updated GHL status fields | `sample-data/clients.json` |
| New delivery tasks | `sample-data/tasks.json` |
| Automation issues flagged | Delivery standup |
| Client notification (if needed) | Drafted via CS Reply Agent, reviewed before sending |

---

## Human Approval Points

- Any change made to a live client automation → Delivery Lead reviews + Jesse approves for strategic accounts
- Any data-destructive GHL action (pipeline reset, contact deletion, workflow rebuild) → Jesse must approve
- Client-facing notification about a GHL issue → Jesse reviews before sending

---

## Common GHL Issues to Watch For

| Issue | Likely Signal | Diagnostic Step |
|---|---|---|
| Automation not triggering | Leads piling up, no follow-up SMS sent | Check workflow trigger conditions, contact tags, opt-out status |
| Pixel not firing | No conversions in Meta Events Manager | Check GHL tracking settings, test with Meta Pixel Helper |
| Booking calendar empty | No appointments booked in 2+ weeks | Check calendar availability settings, test booking flow |
| Review requests not sending | Client hasn't received new reviews | Check review request workflow trigger and timing |
| Open conversations > 10 | Lead response time dropping | Alert client or offer AI chat activation |

For detailed diagnosis: use the GHL Troubleshooting Agent (see `agents/ghl-troubleshooting-agent.md`)

---

## GHL Phase 2 Integration Note

When the GHL API is connected (see `integrations/goHighLevel/ghl-integration-plan.md`), this review will be partially automated:
- Open conversation count pulled automatically
- Automation health status polled hourly
- Appointment bookings synced to dashboard
- Client login activity tracked

Until then, this is a manual review process — typically 15 minutes per week across all accounts.

---

*See also: [Delivery Standup](delivery-standup.md) | [GHL Troubleshooting Agent](../agents/ghl-troubleshooting-agent.md) | [GHL Integration Plan](../integrations/goHighLevel/ghl-integration-plan.md)*
