# Client Intelligence Join

**Purpose:** Document how GHL client data and Meta Ads campaign data are joined into a unified client intelligence record, how risk signals from both sources are combined, and what the output enables.

*Script: `scripts/build-client-intelligence.js`*  
*Output: `data/live/client-intelligence.normalized.json`*  
*Last updated: 2026-06-30*

---

## Why the Join Matters

GHL and Meta are independent data sources. GHL tells you who the client is, what stage they're in, and when you last spoke to them. Meta tells you whether their campaigns are working — spend, leads, CPL, and ad performance.

Without the join:
- A client can have a high health score in GHL (contacted recently, good stage) but a critical CPL problem in Meta. The briefing misses it.
- A client with $0 Meta spend for the past week might appear "healthy" because their GHL stage is `live`.
- The team can't see the full picture without switching between GHL and Meta Ads Manager manually.

With the join:
- Every client has a `combined_risk_level` that reflects both delivery health and campaign performance.
- The briefing agent receives campaign CPL, spend, and risk flags alongside GHL signals.
- The dashboard renders a campaign performance panel on each client card.

---

## Input Files

| File | Required | Source |
|---|---|---|
| `data/live/active-clients.normalized.json` | Required | `npm run normalize` |
| `data/live/meta-ads.normalized.json` | Optional | `npm run meta:normalize` |
| `data/meta-client-map.json` | Committed template — placeholder only, no real client data | Tracked in git |
| `data/meta-client-map.local.json` | Optional (improves match rate) — real client entries | Gitignored, never commit |

The join prefers `data/meta-client-map.local.json` when present, falling back to the committed template otherwise. Real client names, GHL IDs, and Meta ad account IDs belong only in the `.local.json` file — the same pattern as `data/config/client-scope.local.json`.

If `meta-ads.normalized.json` is missing, the script produces GHL-only intelligence records with `meta_matched: false` for all clients. It does not fail.

---

## Channels: Meta, Google, Both, or Neither

**Scale clients are not all the same channel mix.** Some run Meta only, some run Google Ads only, some run both, and some have a Meta Business page but no actual ad account yet. Treating every Scale client as "should have a Meta mapping" produces false alarms for clients who were never supposed to have one.

`data/meta-client-map.json` is channel-aware. Each entry declares which channels apply to that client via `channels: ["meta"]`, `["google"]`, or `["meta", "google"]`. The join only evaluates Meta matching for clients where `channels` includes `"meta"`.

| `mapping_status` | Meaning |
|---|---|
| `mapped` | Meta channel confirmed, ad account ID present |
| `not_applicable` | Meta isn't a channel for this client (Google-only, or no paid channel) |
| `page_access_only` | Meta page access exists, but no ad account has been identified |
| `missing_ad_account` | Meta is a channel, but no ad account ID is on file |
| `pending` | Not yet reviewed — default when a client has no map entry at all |

**Google Ads is a future data layer.** `google_ads_customer_id` is captured in the client map today for record-keeping, but there is no Google Ads fetch/normalize pipeline yet — Google-only clients show `meta_required: false` and are never flagged for a missing Meta mapping.

**Page access is not ad account access.** A client can have Meta Business Manager page access (so creative/comments can be managed) without anyone having granted ad account access. `page_access_only` is tracked separately from `missing_ad_account` so the dashboard and decision queue can word these differently — one needs an account search, the other needs an access grant conversation.

### Join output fields driven by channel

| Field | Meaning |
|---|---|
| `channels` | Array from the client map: `[]`, `["google"]`, `["meta"]`, or `["meta","google"]` |
| `meta_required` | `true` only if `channels` includes `"meta"` |
| `meta_mapping_status` | Copied from the client map's `mapping_status` |
| `meta_status_flag` | `null` (no action needed), `'meta_page_access_only'`, `'missing_meta_ad_account'`, or `'meta_account_no_campaigns'` (mapped, but Meta returned zero campaigns — a data-availability gap, not a mapping problem) |
| `meta_page_access` | Whether page-level access is confirmed |
| `google_ads_customer_id` | Captured for future Google Ads layer, not yet joined to any campaign data |

`missing_data` only includes `'meta_campaign_data'` when `meta_required` is true and no match was found — Google-only and no-channel clients never carry this flag.

---

## Matching Strategy

Meta campaign records contain a `client_id` field set from `data/meta-client-map.json` at normalization time. Matching is only attempted when the client's `channels` includes `"meta"` — Google-only and no-channel clients skip straight to "not applicable" with no campaign lookup performed. For Meta-channel clients, the join uses two strategies in priority order:

### Strategy 1: Direct `client_id` match

```
meta_campaign.client_id === ghl_client.id
```

This is the preferred match. It requires that `data/meta-client-map.json` has an entry mapping the client's Meta ad account to their GHL client ID:

```json
{
  "client_name": "Mick's Electrical Services",
  "ghl_client_id": "cli_ghl_NXgCyxmEttIRGscDJzLC",
  "service_package": "TAI - Scale",
  "channels": ["meta"],
  "meta_ad_account_id": "act_123456789",
  "google_ads_customer_id": null,
  "meta_page_access": true,
  "mapping_status": "mapped",
  "notes": "Meta client. Ad account confirmed."
}
```

When this entry exists and `normalize-meta-ads.js` has run, campaigns from `act_123456789` will have `client_id = "cli_ghl_NXgCyxmEttIRGscDJzLC"` and will match directly to the GHL client.

### Strategy 2: Account ID lookup via client map

If `campaign.client_id` is null (because the client map entry has a placeholder `ghl_client_id`), the join falls back to:

```
meta-client-map.json: find entry where ghl_client_id === ghl_client.id
→ get meta_ad_account_id
→ find campaigns where campaign.meta_ad_account_id === meta_ad_account_id
```

This works even when the normalizer didn't resolve the `client_id` field, as long as the client map has a valid mapping.

### Unmatched clients

If `meta_required` is true and neither strategy finds a match, the client record has:
- `meta_matched: false`
- `campaigns: []`
- `campaign_summary: null`
- `missing_data` includes `'meta_campaign_data'`

If `meta_required` is false (Google-only or no paid channel), none of the above apply — the client is simply not evaluated for a Meta match, and `missing_data` never carries `meta_campaign_data` for them.

These clients still receive `delivery_risk_flags` from GHL and a `combined_risk_level` based on GHL signals alone.

---

## Why Client Mapping Matters

The `data/meta-client-map.json` file is the bridge between Meta ad account IDs and GHL client IDs. Without it, no join is possible — Meta campaign data and GHL client data are completely independent.

**To enable joins for a client:**

1. Determine the client's actual channel mix — Meta, Google, both, or neither. Don't assume every Scale client runs Meta.
2. If Meta applies: find the ad account ID in Meta Business Manager (format: `act_123456789`). If only page access exists, set `meta_page_access: true` and `mapping_status: "page_access_only"` instead.
3. Find the client's GHL ID in `active-clients.normalized.json` (format: `cli_ghl_XXXXXXXXXXXX`)
4. Add or update an entry in `data/meta-client-map.local.json` (create it if it doesn't exist — gitignored) with the correct `channels` array and `mapping_status`
5. Re-run `npm run meta:normalize && npm run intelligence:build`

`data/meta-client-map.json` stays a placeholder template in git. Never add real client names, GHL IDs, or ad account IDs to it — those go in `data/meta-client-map.local.json` only.

---

## `opportunity_last_updated` Is Not Verified Contact

**Data-model correction (2026-07-01).** AgencyOS previously exposed a field called `last_contact` / `days_since_contact`, computed from `opportunity.updatedAt`. This was traced and found to be misleading: it reflects when the **GHL opportunity record** last changed (a stage move, a field edit, a status change) — not when anyone actually spoke to the client.

**Why this happened:** GHL's `/opportunities/search` endpoint does not return a real `lastActivityAt` field (confirmed by direct API inspection — see `scripts/inspect-ghl-custom-fields.js`). `fetch-ghl-pipeline.js` calls only `/opportunities/pipelines` and `/opportunities/search` — no contact-detail endpoint, no notes/tasks/conversations endpoint. So `updatedAt` was used as the closest available proxy, and named `last_contact` — a name that asserted more than the data supported.

**The fix:** the field is renamed to make the proxy explicit, and four new fields make the gap visible instead of hidden:

| Field | Meaning |
|---|---|
| `opportunity_last_updated` | Renamed from `last_contact`. Still sourced from `opportunity.updatedAt` — unchanged data, honest name. |
| `days_since_opportunity_update` | Renamed from `days_since_contact`. |
| `contact_activity_available` | Always `false` today — no code path currently fetches real contact/activity data. |
| `relationship_last_contact` | Always `null` today. Reserved for a real value once a contact-activity fetch layer exists. |
| `relationship_last_contact_source` | Always `null` today. Will record which source it came from (e.g. `"ghl_contact_lastActivity"`, `"ghl_notes"`) once populated. |
| `contact_risk_confidence` | Always `"unverified"` today. |

**Everywhere this signal is used** — the `CONTACT_ACTIVITY_NOT_AVAILABLE` delivery risk flag (below), the Stale Client Contact Agent, the Decision Queue, the Executive Summary, the Client Dashboard, and the AI-drafted Risk Briefing — now says "opportunity record not updated in X days, verify contact activity in GHL" instead of "no contact in X days." See [Stale Client Contact Agent](../agents/stale-client-contact-agent.md) and [Problem-to-Action Loop](problem-to-action-loop.md) for the full detail.

**Future fix:** a separate GHL contact/activity fetch layer, investigated and built in its own sprint, could populate `relationship_last_contact` from a real source (contact `lastActivity`, notes, tasks, or conversation timestamps) if the GHL API exposes one. Until that exists, `contact_activity_available` stays `false` and no code should imply otherwise.

---

## Risk Scoring Logic

### Delivery Risk Flags (from GHL)

Derived in `build-client-intelligence.js` from GHL client fields:

| Code | Severity | Trigger |
|---|---|---|
| `CLIENT_URGENT` | Critical | `stage === 'urgent'` |
| `RENEWAL_RISK_CRITICAL` | Critical | `renewal_risk === 'critical'` |
| `LOW_HEALTH_SCORE` | High | `health_score < 40` |
| `CONTACT_ACTIVITY_NOT_AVAILABLE` | High/Medium | `days_since_opportunity_update > 30 / > 21` — data-confidence signal, not a confirmed contact gap (see above) |
| `RENEWAL_RISK_HIGH` | High | `renewal_risk === 'high'` |
| `CLIENT_EXITING` | High | `stage === 'exiting'` |
| `BELOW_TARGET_HEALTH` | Medium | `health_score 40–59` |
| `CLIENT_PAUSED` | Medium | `stage === 'paused'` |
| `MISSING_MRR` | Medium | `mrr === null or 0` |
| `NO_OWNER_ASSIGNED` | Medium | `owner === null` |
| `MISSING_LAUNCH_DATE` | Low | No go-live date for live client |

### Campaign Risk Flags (from Meta)

Taken directly from matched campaigns' `risk_flags` arrays (set by `normalize-meta-ads.js`). See `docs/meta-ads-risk-signals.md` for the full 15-signal reference.

When a client has multiple campaigns, campaign flags are deduplicated by code — only the highest-severity instance of each code is retained. They are sorted by severity descending.

### Combined Risk Level

```
all_flags = delivery_flags + campaign_flags

if any flag has severity === 'critical' → combined_risk_level = 'critical'
elif any flag has severity === 'high'   → combined_risk_level = 'at_risk'
elif any flag has severity === 'medium' → combined_risk_level = 'watch'
else                                    → combined_risk_level = 'healthy'
```

This means a client can be `at_risk` due to a campaign issue even if their GHL health score is 85.

---

## Output Schema

```json
{
  "_meta": {
    "schema_version": "1.0",
    "generated_at": "...",
    "generated_by": "scripts/build-client-intelligence.js",
    "ghl_source": "data/live/active-clients.normalized.json",
    "meta_source": "data/live/meta-ads.normalized.json",
    "meta_data_mode": "example",
    "meta_data_note": "EXAMPLE DATA ONLY...",
    "client_count": 3,
    "meta_required": 2,
    "meta_matched": 0,
    "meta_unmatched": 2,
    "meta_not_applicable": 1,
    "risk_summary": { "healthy": 2, "watch": 1 }
  },
  "clients": [
    {
      "client_id": "cli_ghl_NXgCyxmEttIRGscDJzLC",
      "client_name": "Mick's Electrical Services",
      "ghl_stage": "Live > 1 month",
      "stage": "live",
      "owner": "Team Member",
      "service_package": "Lead Gen Pro",
      "go_live_date": "2026-03-15",
      "mrr": 2200,
      "client_confidence": "high",
      "health_score": 72,
      "days_since_opportunity_update": 8,
      "opportunity_last_updated": "2026-06-23",
      "contact_activity_available": false,
      "relationship_last_contact": null,
      "relationship_last_contact_source": null,
      "contact_risk_confidence": "unverified",
      "renewal_risk": "none",
      "channels": ["meta"],
      "meta_required": true,
      "meta_matched": false,
      "meta_mapping_status": "missing_ad_account",
      "meta_status_flag": "missing_meta_ad_account",
      "meta_account_id": null,
      "meta_page_access": false,
      "google_ads_customer_id": null,
      "meta_data_mode": "example",
      "meta_data_available": true,
      "campaigns": [],
      "campaign_summary": null,
      "campaign_risk_flags": [],
      "delivery_risk_flags": [
        {
          "code": "BELOW_TARGET_HEALTH",
          "severity": "medium",
          "detail": "Health score 72/100 — monitoring required"
        }
      ],
      "combined_risk_level": "watch",
      "missing_data": ["meta_campaign_data"],
      "recommended_focus": "Add Meta ad account to client map to enable campaign intelligence"
    }
  ]
}
```

---

## Known Limitations

| Limitation | Impact | Resolution |
|---|---|---|
| Client has no entry in `data/meta-client-map.json` | Defaults to `meta_required: true`, `mapping_status: 'pending'` — surfaces for review rather than silently skipping | Add a client map entry with the correct `channels` |
| Google Ads has no fetch/normalize pipeline yet | `google_ads_customer_id` is recorded but never joined to spend/lead data | Future layer — same pattern as Meta once built |
| Meta data is example-mode only (until live fetch runs) | Campaign signals are illustrative | Activate `META_DATA_MODE=live` after Phase 3 fetch |
| No historical join (point-in-time only) | Cannot detect CPL trends week-over-week | Phase 4 — time-series store |
| Health score from GHL only | Combined risk can only lower, not raise, a good GHL score | Post-join health score recalculation is a future enhancement |
| Multiple campaigns per client | All campaigns are joined — no "primary campaign" concept yet | Could be added when client-map supports `primary_campaign_id` |

---

## Safety Model

- `build-client-intelligence.js` reads local files only — no API calls
- No data is written back to GHL, Meta, or any live system
- Output file is gitignored (`data/live/*.json`)
- If either source file is missing, the script degrades gracefully rather than failing
- No client names or data leave the local machine

---

## What Changes When Meta Goes Live

When `META_DATA_MODE=live` is activated and `npm run meta:fetch` runs:

1. `meta-ads.normalized.json` contains real CPL, spend, and frequency data
2. The intelligence join produces real campaign risk flags
3. `combined_risk_level` reflects actual campaign performance alongside GHL delivery health
4. The briefing agent receives real Meta signals — it can flag a campaign whose CPL doubled this week
5. The dashboard shows real spend, leads, and CPL per client

The join logic does not change — only the quality of the data flowing through it.

---

*See also: [Meta Live Fetch Readiness](meta-live-fetch-readiness.md) | [Meta Ads Risk Signals](meta-ads-risk-signals.md) | [Live Data Architecture](live-data-architecture.md)*
