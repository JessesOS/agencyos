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
| `data/meta-client-map.json` | Optional (improves match rate) | Committed config |

If `meta-ads.normalized.json` is missing, the script produces GHL-only intelligence records with `meta_matched: false` for all clients. It does not fail.

---

## Matching Strategy

Meta campaign records contain a `client_id` field set from `data/meta-client-map.json` at normalization time. The join uses two strategies in priority order:

### Strategy 1: Direct `client_id` match

```
meta_campaign.client_id === ghl_client.id
```

This is the preferred match. It requires that `data/meta-client-map.json` has an entry mapping the client's Meta ad account to their GHL client ID:

```json
{
  "meta_ad_account_id": "act_123456789",
  "ghl_client_id": "cli_ghl_NXgCyxmEttIRGscDJzLC",
  "client_name": "Mick's Electrical Services",
  "target_cpl": 55,
  "monthly_budget": 2000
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

If neither strategy finds a match, the client record has:
- `meta_matched: false`
- `campaigns: []`
- `campaign_summary: null`
- `missing_data` includes `'meta_campaign_data'`

These clients still receive `delivery_risk_flags` from GHL and a `combined_risk_level` based on GHL signals alone.

---

## Why Client Mapping Matters

The `data/meta-client-map.json` file is the bridge between Meta ad account IDs and GHL client IDs. Without it, no join is possible — Meta campaign data and GHL client data are completely independent.

**To enable joins for a client:**

1. Find the client's Meta ad account ID in Meta Business Manager (format: `act_123456789`)
2. Find the client's GHL ID in `active-clients.normalized.json` (format: `cli_ghl_XXXXXXXXXXXX`)
3. Add or update an entry in `data/meta-client-map.json`
4. Re-run `npm run meta:normalize && npm run intelligence:build`

The client map is committed to git (it contains no secrets — only account IDs and agreed CPL targets). Real ad account IDs replace the placeholder `act_XXXXXXXXXX` entries as clients are onboarded.

---

## Risk Scoring Logic

### Delivery Risk Flags (from GHL)

Derived in `build-client-intelligence.js` from GHL client fields:

| Code | Severity | Trigger |
|---|---|---|
| `CLIENT_URGENT` | Critical | `stage === 'urgent'` |
| `RENEWAL_RISK_CRITICAL` | Critical | `renewal_risk === 'critical'` |
| `LOW_HEALTH_SCORE` | High | `health_score < 40` |
| `NO_RECENT_CONTACT` | High/Medium | `days_since_contact > 30 / > 21` |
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
    "meta_matched": 0,
    "meta_unmatched": 3,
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
      "days_since_contact": 8,
      "renewal_risk": "none",
      "meta_matched": false,
      "meta_account_id": null,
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
      "recommended_focus": "Add Meta account to client map to enable campaign intelligence"
    }
  ]
}
```

---

## Known Limitations

| Limitation | Impact | Resolution |
|---|---|---|
| Client map has placeholder entries | All clients show `meta_matched: false` | Update `data/meta-client-map.json` with real account IDs |
| Meta data is example-mode only | Campaign signals are illustrative | Activate `META_DATA_MODE=live` after Phase 3 fetch |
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
