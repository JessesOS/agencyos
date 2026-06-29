# GoHighLevel: Active Client Pipeline Sync

**Purpose:** Define the data sync architecture between GoHighLevel sub-accounts and the AgencyOS active client pipeline — what syncs, how, when, and what stays manual.

---

## Sync Philosophy

> Sync the signals. Keep the context human.

GHL has the data. AgencyOS has the context. The sync should surface signals (lead volume, automation health, conversation activity) without trying to replace the judgment calls that only the team can make.

---

## Data Architecture

```
GoHighLevel (Agency account)
  └── Sub-account: Sharp Edge Electrical
  └── Sub-account: Ace Plumbing & Gas
  └── Sub-account: Pristine Property Services
  └── Sub-account: Total Roof Solutions
  └── Sub-account: GreenThumb Landscaping
  └── Sub-account: Breezy Air Conditioning
         ↓
    GHL API (v2, OAuth 2.0)
         ↓
    AgencyOS data layer
    (clients.json ghl_status block, Phase 1)
    (API integration, Phase 2)
         ↓
    Client Command Center dashboard
    Active Client Pipeline view
    Daily Review workflow
```

---

## Field Mapping: GHL → AgencyOS

### From: Contacts API

| GHL Field | AgencyOS Field | Location in JSON | Notes |
|---|---|---|---|
| Count of contacts created MTD | `meta_status.leads_mtd` | `clients.json` | Proxy for lead volume until Meta API connected |
| DND status count | Derived alert | Dashboard alert | High DND count = follow-up problem |
| Contact tags breakdown | Not synced | — | Too granular for MVP; review manually |

### From: Opportunities API

| GHL Field | AgencyOS Field | Location in JSON | Notes |
|---|---|---|---|
| Total pipeline value | `pipelineValue` | `clients.json` | Sum of all opportunity values per sub-account |
| Count by stage | Dashboard pipeline chart | — | Surfaced visually, not stored in JSON |
| Last stage change date | Staleness signal | — | Flags if pipeline hasn't moved in 14+ days |

### From: Appointments API

| GHL Field | AgencyOS Field | Location in JSON | Notes |
|---|---|---|---|
| Appointments booked MTD | `ghl_status.booked_appointments_this_month` | `clients.json` | Key performance metric |
| Appointment source | Not synced MVP | — | Phase 2 — valuable for attribution |

### From: Conversations API

| GHL Field | AgencyOS Field | Location in JSON | Notes |
|---|---|---|---|
| Unread/open conversation count | `ghl_status.open_conversations` | `clients.json` | Triggers alert if > 5 for > 48hrs |
| Last message date | Derived from contact activity | — | Used for response time monitoring |

### From: Workflows API

| GHL Field | AgencyOS Field | Location in JSON | Notes |
|---|---|---|---|
| Workflow status (active/inactive) | `ghl_status.automations_live` | `clients.json` | Alerts if critical workflow goes off unexpectedly |
| Enrolled contact count | Not synced MVP | — | Phase 2 |

### From: Locations API

| GHL Field | AgencyOS Field | Location in JSON | Notes |
|---|---|---|---|
| Sub-account status | `ghl_status.sub_account` | `clients.json` | Active / inactive |
| Last user login | `ghl_status.last_ghl_login_days_ago` | `clients.json` | Client engagement signal |

---

## Sync Schedule (Phase 2)

| Data Type | Sync Frequency | Method | Reason |
|---|---|---|---|
| Contact counts | Daily (6am AEST) | Polling | Not time-critical |
| Appointment counts | Daily (6am AEST) | Polling | Batch is sufficient |
| Open conversations | Hourly | Polling | Time-sensitive — leads going cold |
| Automation status | Every 4 hours | Polling | Catch unexpected pauses |
| New contact created | Real-time | Webhook | Immediate lead notification |
| Opportunity stage change | Real-time | Webhook | Pipeline movement alerts |
| Appointment booked | Real-time | Webhook | Booking confirmation flow |

---

## Alert Logic

When live sync is active, these thresholds trigger dashboard alerts:

| Condition | Alert Level | Action |
|---|---|---|
| Open conversations > 5 for > 48 hours | 🟡 Watch | Flag in client card — review with client |
| Any critical workflow paused unexpectedly | 🔴 Critical | Immediate delivery team notification |
| No new contacts in 7 days (active campaign) | 🟡 Watch | Check Meta campaign performance |
| Client GHL login > 21 days | 🟡 Watch | CS check-in prompt |
| Pipeline value dropped > 20% week-on-week | 🟡 Watch | Review with delivery lead |

---

## What Never Gets Synced

| Data | Reason |
|---|---|
| Contact PII (names, phone numbers, emails) | Privacy — AgencyOS is not a CRM |
| Full conversation message content | Privacy + noise — not useful at agency level |
| Individual contact tags | Too granular — managed in GHL |
| Payment information | Handled in Stripe separately |
| Client's internal team logins | Not relevant to RT Digital |

---

## Error Handling

When the GHL API is unavailable or returns errors:

1. Display last known data with a "last updated" timestamp
2. Flag data as potentially stale in the dashboard (yellow border)
3. Alert Delivery Lead if sync has been offline > 6 hours
4. Never display "0 leads" as a confirmed fact when data is stale — show "data unavailable"

---

## Manual Override

The team can always manually update `clients.json` directly.

If the API returns clearly wrong data (e.g., contact count of 0 when 50 leads exist), the manual value takes precedence until the sync issue is diagnosed.

Manual updates should include a note in `clients.json` → `notes` field: `"ghl_status manually overridden 2026-07-01 — API sync issue"`.

---

## Implementation Checklist (Phase 2 Kickoff)

- [ ] GHL Agency API access enabled and system user created
- [ ] Sub-account naming standardised across all 6 accounts
- [ ] Pipeline stages standardised (consistent names)
- [ ] Custom fields named consistently
- [ ] Test sync on Breezy Air sub-account (safest, most data)
- [ ] Verify contact count accuracy (compare to manual)
- [ ] Verify automation status accuracy
- [ ] Webhook endpoint set up and tested (receive GHL events)
- [ ] Error handling tested (API timeout, 429 rate limit)
- [ ] Dashboard shows last-updated timestamp
- [ ] Staleness warning implemented (> 4 hours old = flag)
- [ ] Roll out to remaining 5 sub-accounts
- [ ] Document any sub-account-specific quirks

---

*See also: [GHL Readiness Checklist](../../docs/ghl-readiness-checklist.md) | [GHL Integration Plan](ghl-integration-plan.md)*
