# Meta Business Suite Integration Plan

**Purpose:** Define how AgencyOS connects with Meta to pull ad performance data for client reporting and campaign oversight.

---

## Why Meta Integration Matters

RT Digital manages Meta Ads (Facebook + Instagram) for most clients. Without a direct connection to Meta's API:
- Reporting is manual and error-prone
- Performance issues are caught late
- No automated alerts for ad account problems

With AgencyOS pulling from Meta:
- Campaigns appear in the command center dashboard
- Spend, leads, and CPL update automatically
- At-risk campaigns trigger alerts to the ads manager
- Monthly reports generate with real data

---

## Authentication

| Method | Detail |
|---|---|
| API | Meta Marketing API (v18+) |
| Auth | System User access token (Agency-level via Business Manager) |
| Required permissions | ads_read, ads_management, business_management, pages_read_engagement |
| Token type | Long-lived system user token (60-day expiry, auto-refresh) |

---

## Key Data Points (MVP)

### Campaign Level
- Campaign name, objective, status
- Total spend (daily / monthly)
- Impressions, reach, clicks
- Leads (from Lead Ads or conversion events)
- Cost per lead (CPL)
- ROAS (if ecommerce)

### Ad Set Level
- Audience targeting
- Budget allocation
- Delivery status (active / limited / off)

### Ad Level
- Creative performance (CTR, CPC)
- Frequency
- Top-performing ad creative ID

---

## Key Endpoints

```
GET /{ad-account-id}/campaigns — list campaigns
GET /{campaign-id}/insights — campaign performance
GET /{ad-account-id}/adsets — ad set details
GET /{ad-account-id}/adcreatives — creative details
GET /act_{ad-account-id}/ads — individual ads
```

### Insights Parameters
```
fields: spend, impressions, clicks, leads, cpm, cpc, ctr, cost_per_lead
date_preset: last_30d (or custom date range)
level: campaign / adset / ad
```

---

## Data Flow: Campaign Dashboard

```
Meta Marketing API
    ↓ API pull (daily at 6am AEST)
AgencyOS data layer (campaigns store)
    ↓ Aggregation by client
Dashboard — campaigns section
    ↓ If CPL > threshold or spend without leads
Campaign alert → ads manager notification
```

---

## MVP Scope

For MVP, mock campaign data is used. See `sample-data/meta-campaigns.json`.

**Phase 2 live integration:**
- Real-time spend tracking
- Automated CPL alerts (CPL > 2x target)
- Zero-lead spend alerts (spending but no leads in 48hrs)
- Monthly report auto-generation from real data
- Creative performance ranking

---

## Alert Thresholds (Future Config)

| Alert | Threshold | Action |
|---|---|---|
| High CPL | > 2x client target CPL | Notify ads manager + Jesse |
| Spend without leads | 48hrs of spend, 0 leads | Pause review + notify |
| Ad frequency too high | > 3.5 frequency | Refresh creative |
| Budget underspending | < 70% of daily budget spent | Check audience or bid strategy |
| Campaign off unexpectedly | Status = paused / off | Immediate alert |

---

## Risks and Constraints

| Risk | Mitigation |
|---|---|
| Meta API version deprecation | Monitor Meta changelog; update annually |
| Access token expiry | Implement token refresh logic; monitor expiry dates |
| Ad account access revoked | Verify access quarterly; use system user tokens |
| iOS14+ attribution limitations | Use Meta's Aggregated Event Measurement; set up CAPI |
| Rate limits | Batch API calls; cache responses for 1hr minimum |

---

## Compliance Notes

- Never store raw user-level ad data (PII)
- Aggregated performance data only in AgencyOS
- Client ad accounts must grant access via Business Manager (not personal accounts)
- All API calls logged for audit trail

---

*See also: [GHL Integration Plan](../goHighLevel/ghl-integration-plan.md) | [Delivery Process](../../docs/delivery-process.md)*
