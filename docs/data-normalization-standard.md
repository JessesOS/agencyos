# Data Normalization Standard

**Purpose:** Define the canonical AgencyOS client record format that all data sources normalize into. Raw data from GHL, Google Sheets, or manual exports must conform to this schema before being consumed by dashboards or agents.

---

## Why Normalization Matters

GHL calls a deal an "opportunity." Google Sheets calls it a "row." A CSV export calls it whatever headers the exporter used. An agent reading data from three sources would need to understand three different schemas — and would likely hallucinate or make errors.

The normalization layer solves this: every data source produces the same output format regardless of where it came from.

---

## Raw Data vs Normalized Data

| Characteristic | Raw Data | Normalized Data |
|---|---|---|
| Format | Whatever the source produces | AgencyOS client schema |
| Location | `data/live/raw-*.json` | `data/live/*.normalized.json` |
| Fields | Source-specific names | Standardised field names |
| Missing fields | May be absent | Always present (as `null`) |
| Timestamps | Source timezone | ISO 8601 UTC |
| Source metadata | None | Included in every record |
| Confidence | Unknown | Explicit per field |
| Agent-ready | No | Yes |

---

## Normalized Client Schema

This is the canonical format for a single client record in AgencyOS.

```json
{
  "_meta": {
    "schema_version": "1.0",
    "source": "ghl_export | google_sheets | manual | ghl_api",
    "source_record_id": "the id from the originating system",
    "normalized_at": "2026-06-30T22:00:00Z",
    "data_mode": "mock | manual | semi-live | live",
    "confidence": "high | medium | low",
    "missing_fields": ["list", "of", "null", "fields"],
    "notes": "any normalization warnings or decisions made"
  },

  "id": "cli_001",
  "name": "Sharp Edge Electrical",
  "industry": "Electrical",
  "location": "Brisbane, QLD",
  "package": "Full-Funnel Partner",
  "mrr": 5500,

  "stage": "Optimisation",
  "owner": "Jesse Allan",
  "launch_date": "2026-02-22",
  "contract_end_date": "2026-08-01",

  "health_score": 88,
  "health_score_basis": ["leads_on_target", "recent_contact", "ghl_active"],

  "sentiment": "positive | neutral | negative | unknown",
  "sentiment_basis": "last_message_tone | no_recent_messages | owner_assessment",

  "main_blocker": null,
  "next_action": "Expansion conversation — Gold Coast second location",

  "opportunity_last_updated": "2026-06-27",
  "days_since_opportunity_update": 3,
  "contact_activity_available": false,
  "relationship_last_contact": null,
  "relationship_last_contact_source": null,
  "contact_risk_confidence": "unverified",
  "renewal_risk": "low | medium | high | critical",

  "ghl_status": {
    "sub_account": "active | inactive | unknown",
    "pipeline_configured": true,
    "automations_live": true,
    "ai_agent": "chat + voice | chat | voice | none | unknown",
    "last_ghl_login_days_ago": 3,
    "open_conversations": 2,
    "booked_appointments_this_month": 9,
    "_source": "manual | ghl_api",
    "_synced_at": "2026-06-30T06:00:00Z"
  },

  "meta_status": {
    "campaign_active": true,
    "monthly_spend": 1640,
    "budget": 2000,
    "leads_mtd": 24,
    "cpl": 38,
    "target_cpl": 50,
    "alert": null,
    "_source": "manual | meta_api",
    "_synced_at": "2026-06-30T06:00:00Z"
  },

  "open_tasks": [
    {
      "id": "t_001a",
      "title": "Draft Gold Coast expansion proposal",
      "due": "2026-07-05",
      "owner": "Jesse",
      "priority": "high",
      "status": "not_started"
    }
  ],

  "notes": "Strong performer. Craig engaged and referring clients.",
  "last_meeting_summary": "June 18 — reviewed results. Craig happy.",
  "next_internal_owner_action": "Prepare expansion proposal",
  "next_client_action": "Send expansion proposal — aim for Jul 5"
}
```

---

## Required Fields

These fields must be present in every normalized record. If the source doesn't have them, they must be explicitly set to `null` — not omitted.

| Field | Type | Notes |
|---|---|---|
| `_meta.source` | string | Where the data came from |
| `_meta.normalized_at` | ISO 8601 | When normalization ran |
| `_meta.confidence` | enum | Overall record confidence |
| `id` | string | Unique client identifier |
| `name` | string | Client business name |
| `stage` | enum | Current lifecycle stage |
| `owner` | string | RT Digital team member responsible |
| `health_score` | integer 0–100 | Calculated or manually assessed |
| `sentiment` | enum | Current client sentiment |
| `opportunity_last_updated` | date string | GHL opportunity record's last-updated date — a proxy, NOT verified contact activity. `contact_activity_available` is `false` until a real contact-activity source exists. See [Client Intelligence Join](client-intelligence-join.md). |
| `renewal_risk` | enum | Churn/renewal risk level |
| `ghl_status` | object | GHL sub-account data (fields can be null) |
| `meta_status` | object | Meta campaign data (fields can be null) |

---

## Optional Fields

These fields enrich the record but are not required. If missing, they are `null`.

| Field | Type | Populated By |
|---|---|---|
| `mrr` | integer | Manual or Stripe |
| `launch_date` | date | Manual |
| `contract_end_date` | date | Manual |
| `main_blocker` | string | Daily review / manual |
| `next_action` | string | Daily review / manual |
| `open_tasks` | array | tasks.json join |
| `last_meeting_summary` | string | Manual after calls |
| `next_internal_owner_action` | string | Daily review |
| `next_client_action` | string | CS workflow |

---

## Source Metadata Fields

Every normalized record includes `_meta` with:

| Field | Purpose |
|---|---|
| `schema_version` | Versioning — if the schema changes, old records are still readable |
| `source` | Where the data came from |
| `source_record_id` | The ID in the originating system (GHL contact ID, etc.) |
| `normalized_at` | Timestamp of normalization — used for freshness checks |
| `data_mode` | Current data mode (`mock`, `manual`, `semi-live`, `live`) |
| `confidence` | Overall record reliability |
| `missing_fields` | List of required fields that came in as null |
| `notes` | Normalization decisions (e.g., "CPL calculated from spend/leads because not in source") |

---

## Confidence Levels

| Level | Meaning | When assigned |
|---|---|---|
| `high` | Data is from a live, verified source; all required fields populated | GHL API with all fields present |
| `medium` | Data is from a recent export or mostly complete manual entry | Manual export < 7 days old; most fields present |
| `low` | Data is stale, incomplete, or inferred | Export > 14 days old; multiple null required fields; sentiment inferred from indirect signals |

---

## Handling Missing Data

| Scenario | How to Handle |
|---|---|
| Field not in source at all | Set to `null`; add field name to `_meta.missing_fields` |
| Field present but blank | Set to `null` (not empty string) |
| Field present but looks wrong (e.g. negative CPL) | Set to `null`; add note in `_meta.notes` |
| Timestamp in wrong format | Convert to ISO 8601 UTC; note original format in `_meta.notes` |
| Client in GHL but no Meta campaign | `meta_status.campaign_active = false`; other meta fields `null` |
| Health score not calculable (missing data) | Set `health_score = null`; flag in `_meta.missing_fields` |

---

## Avoiding Hallucinated Fields

This is the most important rule in normalization:

**If the source data does not contain the information, the normalized record does not contain it either.**

Do not infer:
- Client sentiment from the absence of complaints (that's not positive sentiment; it's unknown)
- Leads from a campaign that didn't report (null CPL ≠ 0 leads)
- Health scores from a partial record (if 3 of 5 inputs are null, don't calculate)

Do flag explicitly:
- `"sentiment": "unknown"` if there is no signal
- `"health_score": null` if it cannot be reliably calculated
- `"confidence": "low"` if the record has significant gaps

An agent reading a `low` confidence record should say so in its output. An agent should never present uncertain data as certain.

---

## Timestamp Standard

All timestamps in normalized records use **ISO 8601 UTC**:
```
"normalized_at": "2026-06-30T22:00:00Z"
"opportunity_last_updated": "2026-06-27"  ← date only (no time known)
"_synced_at": "2026-06-30T06:00:00Z"  ← full datetime when known
```

Local date strings (`"27 Jun"`, `"last Tuesday"`) are converted to `YYYY-MM-DD` during normalization. If the exact date cannot be determined, the field is `null`.

---

## Schema Version History

| Version | Date | Changes |
|---|---|---|
| 1.0 | 2026-06-30 | Initial schema — Sprint 4 |

When the schema changes, bump the version and document what changed. Do not silently alter field names or types — old normalized files may break downstream consumers.

---

## Normalization Output Files

| File | Contents |
|---|---|
| `data/live/active-clients.normalized.json` | All active client records, normalized |
| `data/live/campaigns.normalized.json` | Meta campaign records, normalized (Phase 3) |
| `data/live/pipeline.normalized.json` | Sales pipeline deals, normalized (Phase 3) |
| `data/live/raw-ghl-pipeline.example.json` | Example raw GHL export (safe to commit) |

Files ending in `.example.json` are safe to commit to Git — they contain clearly marked example data, not real client information.

Files ending in `.normalized.json` or `.live.json` are in `.gitignore` because they may contain real client data after normalization runs on a real export.

---

*See also: [Live Data Architecture](live-data-architecture.md) | [Agent Runtime Model](agent-runtime-model.md)*
