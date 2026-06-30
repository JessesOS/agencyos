# Decision Impact Loop

**Purpose:** Document how AgencyOS turns normalized client intelligence into a daily decision queue — a structured list of specific, prioritised actions for Jesse and the team to review each morning.

*Script: `scripts/build-decision-queue.js`*  
*Output: `data/live/decision-queue.output.json` + `app/generated/decision-queue.html`*  
*Last updated: 2026-06-30*

---

## Why a Decision Queue

The intelligence join (Sprint 13) produces a combined risk level per client. The briefing (Sprint 5B) produces a narrative risk analysis from Claude. But neither of these answers the most important morning question:

> **What do I actually need to decide or do today?**

The decision queue bridges the gap between "here's what the data says" and "here's what to act on." Each item is:
- **Specific** — names a client, describes a single issue, suggests a single next action
- **Prioritised** — urgent/high/medium/low based on signal severity and client value
- **Typed** — the decision type tells you whether this is a client risk, a data quality fix, or a portfolio gap
- **Approval-gated** — items requiring human judgement are flagged clearly; data-quality fixes don't need approval, they just need doing

---

## How to Use It

Run the daily command (includes decision queue automatically):

```bash
npm run daily
```

Or build the decision queue independently:

```bash
npm run decisions:build
```

The generated HTML page opens automatically on macOS. Work through the queue top to bottom:

1. **Urgent** — act today, not tomorrow
2. **High** — act within 24–48 hours
3. **Medium** — act this week; schedule it now
4. **Low** — backlog; review on Friday
5. **Data-quality fixes** — no approval needed; do them in GHL then re-run the pipeline

---

## Input Data

| File | Required | Source |
|---|---|---|
| `data/live/client-intelligence.normalized.json` | Preferred | `npm run intelligence:build` |
| `data/live/active-clients.normalized.json` | Fallback | `npm run normalize` |
| `data/live/client-risk-briefing.output.md` | Context only | `npm run briefing` |

If the intelligence file is missing, the builder falls back to GHL-only data and skips Meta-derived decisions. If both are missing, the script exits with a clear error.

---

## Decision Types

| Type | Priority | Description |
|---|---|---|
| `urgent_client_risk` | Urgent | Client has CRITICAL combined risk — escalate today |
| `combined_delivery_campaign_risk` | High | AT_RISK level across both GHL and Meta signals |
| `no_recent_contact_live_client` | High/Medium | Live client with 21–30+ days no contact |
| `no_recent_contact_active_build` | High/Medium | Building/onboarding client with 14–21+ days no contact |
| `high_value_low_confidence` | High | MRR ≥ $1,500 but data confidence is medium/low |
| `missing_mrr` | High/Medium | MRR not set in GHL — can't calculate revenue at risk |
| `missing_service_package` | Medium | No service package set — can't detect scope creep |
| `missing_go_live_date` | Medium | No target date for onboarding/building client |
| `missing_meta_mapping` | Medium | No Meta ad account linked — campaign risk unavailable |
| `no_meta_mappings_configured` | Medium | Portfolio-wide: zero Meta accounts mapped |

---

## Decision Item Schema

Each item in `decision-queue.output.json` follows this structure:

```json
{
  "decision_id": "dec_20260630_001",
  "client_name": "Ben Baker",
  "decision_type": "no_recent_contact_active_build",
  "priority": "high",
  "why_it_matters": "Ben Baker is in the building stage but hasn't been contacted in 27 days...",
  "evidence": [
    "Last contact: 2026-06-03",
    "Stage: building",
    "Days without contact: 27"
  ],
  "recommended_decision": "Reach out with a progress update or asset request within 48 hours.",
  "recommended_owner": "Account owner",
  "suggested_next_action": "Send a brief message to Ben Baker: what's done, what's next, anything needed.",
  "human_approval_required": true,
  "source": "delivery-risk-flags",
  "created_at": "2026-06-30T12:39:00.000Z"
}
```

### Field definitions

| Field | Description |
|---|---|
| `decision_id` | Unique ID: `dec_YYYYMMDD_NNN`. Resets each run. |
| `client_name` | Client name from GHL, or null for portfolio-wide items |
| `decision_type` | Machine-readable type string (see table above) |
| `priority` | `urgent` / `high` / `medium` / `low` |
| `why_it_matters` | Plain English explanation of the risk — no jargon |
| `evidence` | Specific data points from GHL/Meta that triggered this item |
| `recommended_decision` | What to decide or do at this level of priority |
| `recommended_owner` | Who should own this decision (Jesse, Account owner, etc.) |
| `suggested_next_action` | Concrete first step — ready to act on immediately |
| `human_approval_required` | `true` for client-facing actions; `false` for data fixes |
| `source` | Which signal source triggered this: `combined-risk`, `delivery-risk-flags`, `data-quality` |
| `created_at` | ISO timestamp of when this item was generated |

---

## Priority Calibration

| Priority | Trigger | Response window |
|---|---|---|
| Urgent | CRITICAL combined risk level | Act today — same day |
| High | AT_RISK level / live client 30+ days silent / high-value low-confidence | Act within 24–48 hours |
| Medium | WATCH level / 21–29 days silent / single data gap | Act this week |
| Low | Minor gaps / low-value signals | Review weekly |

**Human approval required:** Any item that involves contacting a client, reviewing their account, or making a judgment call. Jesse reads the recommended action and decides whether and how to proceed.

**No approval needed:** Data quality fixes (setting MRR, service package, go-live date, Meta account mapping in GHL). These are administrative updates that improve future signal quality. Do them in GHL, then re-run the pipeline.

---

## Safety Model

- `build-decision-queue.js` reads local files only — no API calls of any kind
- Nothing is written to GHL, Meta, or any live system
- `decision-queue.output.json` is gitignored (`data/live/*.output.json`)
- `decision-queue.html` is gitignored (`app/generated/`)
- Every client-facing decision requires Jesse to read, judge, and act manually
- AgencyOS cannot send a message, create a task in GHL, or take any action on its own

---

## What Changes as Data Improves

### When Meta account IDs are mapped (`data/meta-client-map.json` updated)
- Campaign risk decisions become available: rising CPL, paused campaigns, zero-spend alerts
- `missing_meta_mapping` decisions disappear for mapped clients
- `no_meta_mappings_configured` portfolio decision disappears once all clients are mapped

### When MRR is set for all clients
- `missing_mrr` decisions disappear
- Revenue-weighted priority becomes accurate (high-value clients correctly prioritised)
- Portfolio revenue at risk becomes calculable

### When go-live dates are set
- `missing_go_live_date` decisions disappear
- Overdue build detection becomes possible (future sprint)

### When Meta goes live (`META_DATA_MODE=live`)
- Real CPL, spend, and performance decisions replace example-mode placeholders
- `combined_delivery_campaign_risk` decisions reflect actual campaign data

---

## Relationship to Other Outputs

| Output | What it provides | Decision queue relationship |
|---|---|---|
| `client-intelligence.normalized.json` | Combined risk signals per client | Primary input |
| `client-risk-briefing.output.md` | AI narrative analysis | Context (not parsed by queue builder) |
| `decision-queue.output.json` | Structured machine-readable queue | This output |
| `decision-queue.html` | Human-readable daily view | This output |

The decision queue does not replace the briefing — it complements it. The briefing provides strategic context and narrative. The queue provides a checklist. Read the briefing to understand; use the queue to act.

---

## Current Output (2026-06-30)

With 3 live GHL clients and Meta in example mode:

- **9 decision items** generated
- **0 urgent** — no critical risk clients
- **1 high** — Ben Baker (building stage, 27 days no contact)
- **8 medium** — mix of contact gaps, data quality fixes, Meta mapping gaps
- **3 clients need review:** Ben Baker, Bruce Chaplin (BCTD), Troy Rudoll (Patriot Homes)
- **Main data gap:** All 3 clients missing Meta account mapping — campaign risk intelligence unavailable

---

*See also: [Client Intelligence Join](client-intelligence-join.md) | [Briefing Operating System](briefing-operating-system.md) | [Live Data Architecture](live-data-architecture.md)*
