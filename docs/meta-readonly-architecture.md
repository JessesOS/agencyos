# Meta Ads — Read-Only Intelligence Architecture

**Purpose:** Define how AgencyOS integrates with Meta Ads as a read-only data source, what data is fetched, how it maps to clients, and what outputs are generated.

*Last updated: 2026-06-30*
*Status: Architecture defined — live integration not yet implemented*

> **Related project (added 2026-07-12):** there's a separate, complementary project called
> **Meta Connect** (`~/Master/AI/meta-connect`, `JessesOS/meta-connect`) — a write-capable Claude
> agent that can create/pause/update campaigns via conversation. This doc's integration is
> **read-only** (Meta → AgencyOS, for reporting); Meta Connect is **write** (Claude → Meta, for
> action-taking). They're not duplicates — different directions, different risk profiles. Reuse
> the same `META_ACCESS_TOKEN` / `META_AD_ACCOUNT_ID` env vars and `test-meta-connection.js`
> pattern across both once real Meta Developer credentials exist.

---

## Why Meta Is the Next Source System

GoHighLevel shows us who our clients are and where they sit in the pipeline. What GHL cannot show us is whether their campaigns are actually working.

For RT Digital clients, Meta Ads (Facebook and Instagram) is the primary paid channel. Cost per lead, spend versus budget, ad frequency, and creative performance determine whether a client gets results — and whether they stay. Without Meta data in the daily briefing, the Client Risk Agent is working with identity signals only. It can flag that a client hasn't been contacted in 21 days; it cannot flag that their CPL doubled last week.

Meta Ads data closes that gap. It turns the briefing from a relationship-health tool into a genuine performance intelligence layer.

---

## How Meta Ads Data Fits Into AgencyOS

```
Meta Marketing API (read-only)
  └── GET /me/adaccounts
  └── GET /{ad-account-id}/campaigns
  └── GET /{campaign-id}/insights
  └── GET /{campaign-id}/adsets
        ↓
scripts/fetch-meta-ads.js   [to be built — Phase 3]
  Authenticates via META_ACCESS_TOKEN
  Fetches ad accounts, campaigns, ad sets, and insights
  Applies date range (default: current month MTD)
  Writes: data/live/meta-ads.raw.live.json  [gitignored]
        ↓
scripts/normalize-meta-ads.js
  Maps Meta ad accounts to AgencyOS client IDs via data/meta-client-map.json
  Calculates derived metrics (CPL, CPA, CTR, frequency)
  Applies risk signal detection
  Scores data confidence
  Writes: data/live/meta-ads.normalized.json  [gitignored]
        ↓
scripts/run-client-risk-briefing.js  [existing — to be updated]
  Reads meta-ads.normalized.json alongside active-clients.normalized.json
  Passes combined data to Client Risk Agent
  Briefing now includes campaign performance section
        ↓
scripts/build-live-dashboard.js  [to be updated]
  Renders Meta performance cards on client command center
  Shows spend, leads, CPL, frequency, risk flags per client
```

---

## Read-Only Safety Model

This is an intelligence layer only. AgencyOS will never:

- Create campaigns, ad sets, or ads
- Edit any campaign, ad set, or ad
- Change budgets (daily, lifetime, or bid strategy)
- Pause or enable any campaign, ad set, or ad
- Upload creative assets
- Modify audiences or targeting
- Publish or schedule any content
- Send messages via Meta
- Request additional permissions beyond read access

These constraints are enforced at the architecture level — the fetch script will use `GET` endpoints only. No write-capable endpoints will be called. A future writeback phase (pausing underperforming ads, for example) will require a separate safety review before any write scope is added.

---

## Required Permissions and Scopes

To fetch Meta Ads data in read-only mode, the integration requires a Meta access token with the following scopes:

| Scope | Purpose |
|---|---|
| `ads_read` | Read ad accounts, campaigns, ad sets, ads |
| `read_insights` | Access campaign and ad-level performance metrics |
| `business_management` | List business-owned ad accounts (if using Business API) |

**Not required (and should not be requested):**

- `ads_management` — enables write operations
- `pages_manage_posts` — page content management
- `instagram_basic` — Instagram account data (separate scope)
- Any publish or manage scope

The access token should be a **System User token** from Meta Business Manager with the minimum scopes above. It must be stored in `.env` as `META_ACCESS_TOKEN` and never committed to git.

---

## Meta API Endpoints and Data

### Ad Accounts

```
GET /me/adaccounts
  ?fields=id,name,currency,account_status,timezone_name
```

Returns all ad accounts the token has access to. The `id` field is prefixed `act_` (e.g., `act_123456789`).

### Campaigns

```
GET /{ad-account-id}/campaigns
  ?fields=id,name,status,effective_status,objective,created_time,updated_time,
          daily_budget,lifetime_budget,budget_remaining
```

Key fields:

| Field | Meaning |
|---|---|
| `status` | Configured status: ACTIVE, PAUSED, ARCHIVED, DELETED |
| `effective_status` | Actual delivery status including parent-level pausing |
| `objective` | LEAD_GENERATION, CONVERSIONS, AWARENESS, TRAFFIC, etc. |
| `budget_remaining` | Remaining lifetime budget (if applicable) |

### Ad Sets

```
GET /{campaign-id}/adsets
  ?fields=id,name,status,effective_status,daily_budget,optimization_goal,
          bid_strategy,learning_stage_info
```

Key fields:

| Field | Meaning |
|---|---|
| `effective_status` | ACTIVE, PAUSED, LEARNING, LEARNING_LIMITED, etc. |
| `learning_stage_info` | Whether the ad set is in learning or learning_limited state |
| `optimization_goal` | LEAD_GENERATION, CONVERSIONS, LINK_CLICKS, etc. |

### Insights (Performance Metrics)

```
GET /{campaign-id}/insights
  ?fields=spend,impressions,reach,clicks,ctr,cpm,cpc,frequency,
          actions,cost_per_action_type,unique_clicks,cost_per_unique_click
  &date_preset=this_month
  &level=campaign
```

---

## Key Metrics to Fetch

| Metric | API Field | Notes |
|---|---|---|
| Spend | `spend` | Total spend for date range (string, convert to float) |
| Impressions | `impressions` | Total ad impressions |
| Reach | `reach` | Unique accounts reached |
| Clicks | `clicks` | All clicks (link + non-link) |
| Link clicks | `inline_link_clicks` | Clicks to destination URL only |
| CTR | `ctr` | Click-through rate (all clicks / impressions) |
| CPM | `cpm` | Cost per 1,000 impressions |
| CPC | `cpc` | Cost per click |
| Frequency | `frequency` | Average number of times each person saw an ad |
| Leads | `actions[action_type=lead]` | From actions array |
| Purchases | `actions[action_type=purchase]` | From actions array |
| CPL | Derived | `spend / leads` |
| CPA | Derived | `spend / (leads + purchases)` or `cost_per_action_type[lead]` |
| ROAS | `action_values[purchase] / spend` | Only available if purchase value is tracked |
| Campaign status | `effective_status` | Actual delivery state |
| Learning limited | `learning_stage_info.status` | On ad set level |

---

## Mapping Meta Accounts to AgencyOS Clients

Meta ad accounts are not automatically linked to GHL clients. The mapping must be maintained in a config file:

**`data/meta-client-map.json`** (committed — no sensitive values)

```json
[
  {
    "meta_ad_account_id": "act_XXXXXXXXXX",
    "ghl_client_id": "cli_ghl_XXXXXXXXXX",
    "client_name": "Sharp Edge Electrical",
    "target_cpl": 45,
    "monthly_budget": 2000,
    "notes": "Lead gen only — no purchase tracking"
  }
]
```

This file maps each Meta ad account to the corresponding AgencyOS client record. When a new client has Meta Ads running, their mapping entry must be added here before their campaign data appears in the briefing.

Fields in the map:

| Field | Purpose |
|---|---|
| `meta_ad_account_id` | Identifies the Meta account — no secrets |
| `ghl_client_id` | Links to the normalised GHL client record |
| `client_name` | Display name for logging and diagnostics |
| `target_cpl` | Client's agreed CPL target — used in risk signal detection |
| `monthly_budget` | Expected monthly spend — used for pacing alerts |
| `notes` | Tracking setup notes (e.g., whether purchase events are active) |

---

## What Data Should Be Normalised

The normalised Meta record for each client should include:

- Client identity (linked via `ghl_client_id`)
- Ad account ID and name
- Active campaign(s): name, objective, status
- Month-to-date performance: spend, impressions, reach, clicks, leads, purchases
- Derived metrics: CPL, CPA, CTR, CPM, frequency
- Campaign delivery status: ACTIVE, PAUSED, LEARNING_LIMITED
- Risk flags: array of detected signal codes with descriptions
- Data confidence: high / medium / low based on tracking setup and data volume
- Date range and fetch timestamp

---

## What Generated Outputs Should Look Like

### In the Client Risk Briefing

Each client with Meta data gets a campaign performance block:

```
**[Client Name]** — Meta Ads (MTD)
Spend: $1,240 / $2,000 budget (62%)
Leads: 28 | CPL: $44.28 | Target: $45.00 ✓
CTR: 1.8% | Frequency: 2.1 | Status: ACTIVE

⚠ Risk: CPL trending upward (+22% vs last 7 days)
```

### In the Client Command Center

A campaign card per client showing:
- Spend vs budget (progress bar)
- Leads MTD and CPL vs target (green / amber / red)
- Frequency alert if above threshold (typically 3.0+)
- Campaign status badge
- Learning limited warning if applicable

### In the Executive Summary

Portfolio-level Meta roll-up:
- Total Meta spend MTD across all clients
- Clients with CPL above target
- Clients with inactive campaigns
- Clients with no Meta data (tracking gap)

---

## What Must Never Happen Without Approval

The following actions are out of scope for AgencyOS at any autonomy level without explicit writeback approval:

| Action | Status |
|---|---|
| Pause a campaign | Never without Level 4 approval + review |
| Increase or decrease budget | Never without Level 4 approval + review |
| Create a new campaign, ad set, or ad | Never without Level 5 governance review |
| Change audience targeting | Never without Level 5 governance review |
| Upload or modify creative | Out of scope entirely |
| Publish or boost a post | Out of scope entirely |
| Send a message via Meta | Out of scope entirely |

If a risk signal is detected (e.g., CPL 3× target), AgencyOS surfaces it in the briefing and drafts a recommended internal action. The Ads Manager or Jesse takes that action manually in Meta Ads Manager.
