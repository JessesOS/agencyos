# GHL Custom Field Mapping

**Purpose:** Document the custom field IDs discovered in the Active Clients Pipeline, their AgencyOS mappings, and what still needs to be configured in GHL.

*Last updated: 2026-06-30*

---

## How GHL Custom Fields Work

GHL custom fields are returned by the API as an array of objects — not a flat key/value map. Each field has an opaque `id`, a `type`, and a type-specific value key:

```json
{
  "id": "6YP0epRJgFcEFRXNvs3A",
  "type": "array",
  "fieldValueArray": ["TAI - Scale"]
}
```

Field IDs are permanent — they don't change if the field is renamed in GHL. Human-readable names are not returned by `/opportunities/search`. The AgencyOS normalizer maps IDs → named fields using `GHL_CUSTOM_FIELD_IDS` in `scripts/normalize-ghl-pipeline.js`.

To discover new field IDs: `npm run ghl:inspect-fields`

---

## Discovered Field Mappings

| GHL Field ID | Type | AgencyOS Name | Sample Value | Notes |
|---|---|---|---|---|
| `6YP0epRJgFcEFRXNvs3A` | array | `service_package` | `TAI - Scale`, `TAI - Respond` | Service/product tier |
| `7l3QYPJvXdeUvnYfaoL3` | string | `last_status_notes` | `Was preparing a document.` | Last status / blocker note |
| `GofF5d1KCIkzHsIPYA5Y` | date | `go_live_date` | `2026-05-25` | Go-live date (ms timestamp → ISO) |
| `KRc5ChYFVmA0vG8NNDPS` | string | `mrr_string` | `AU $1100 - TAI Respond` | Pricing text — parsed for MRR |

---

## Top-Level Field Mappings (Standard GHL Opportunity Fields)

| GHL Field | AgencyOS Field | Notes |
|---|---|---|
| `monetaryValue` | `mrr` | Primary MRR source — enter $ value on each opportunity in GHL |
| `assignedTo` | `owner_id` | GHL user ID. Human name requires GHL Users API (Phase 4) |
| `contact.name` | used in `name` | Displayed in dashboard |
| `contact.companyName` | `company` | Company trading name |
| `contact.email` | `contact_email` | |
| `contact.phone` | `contact_phone` | |
| `contact.tags` | `tags` | Used for industry and location inference |
| `updatedAt` | `opportunity_last_updated` | GHL does not return `lastActivityAt` — `updatedAt` is used as proxy. **Not verified contact activity** — `contact_activity_available` is `false`. See [Client Intelligence Join](client-intelligence-join.md). |
| `lastStageChangeAt` | fallback `opportunity_last_updated` | Used if `updatedAt` is missing |
| `closeDate` | `contract_end_date` | Not populated for any current clients — set in GHL |
| `_resolved.stage_name` | `ghl_stage` | Set by fetch script from pipeline definitions |
| `status` | used in exclusion filter | `open` = included; `won`/`lost` = excluded |

---

## Confidence Score Logic

Confidence reflects how much reliable data AgencyOS has for each client record.

| Confidence | Criteria |
|---|---|
| **high** | Identity (name + stage) + owner + MRR + at least one date signal |
| **medium** | Identity + any one of: MRR, owner, or a date signal |
| **low** | Identity only, or missing multiple key fields |

**Current live results (2026-06-30):** `high=2, medium=1, low=0`

- Bruce Chaplin: **high** — has MRR ($1,250), owner, service package, go-live date, last contact
- Ben Baker: **medium** — has owner, service package, go-live date, but MRR not set on opportunity
- Troy Rudoll: **medium** — has owner, service package, go-live date, but MRR comes from mrr_string only

---

## Duplicate Opportunity Detection

As of 2026-06-30, each of the 3 active clients has 5 opportunities in GHL (15 records total). This likely reflects multiple service threads or historical stage tracking.

The normalizer deduplicates by `contactId`, keeping the most recently updated opportunity per contact. This produces one clean record per client.

**To reduce duplicates at source:** archive or close old opportunities in GHL for clients who only have one active engagement.

---

## Fields Needed But Missing

These fields would improve briefing quality. Enter them in GHL on each opportunity:

| Field | Where to Set | Impact |
|---|---|---|
| `monetaryValue` | Opportunity → Value | Enables MRR tracking, confidence = high |
| `closeDate` | Opportunity → Close Date | Enables renewal risk alerts |
| Account manager | Assigned User on opportunity | Enables owner-specific task routing |

---

## Unmapped / Unknown Fields

Run `npm run ghl:inspect-fields` after fetching new data — any field ID marked `?` is unknown and should be identified in GHL Settings → Custom Fields, then added to `GHL_CUSTOM_FIELD_IDS` in `scripts/normalize-ghl-pipeline.js`.

---

## What Is Not Available via GHL API

These fields require additional integrations:

| Data | Why Missing | Phase |
|---|---|---|
| Meta Ads performance | Separate Meta Marketing API | Phase 3 |
| GHL last login date | Requires GHL Users API | Phase 4 |
| Open conversations | Requires GHL Conversations API | Phase 4 |
| Owner name (human) | `assignedTo` returns user ID only | Phase 4 |
| Automations live status | Requires GHL Automations API | Phase 4 |

---

## How to Add a New Custom Field Mapping

1. Run `npm run ghl:inspect-fields` — note the unknown field ID and sample value
2. Find the matching field in **GHL Settings → Custom Fields**
3. Add the ID to `GHL_CUSTOM_FIELD_IDS` in `scripts/normalize-ghl-pipeline.js`:
   ```js
   'YOUR_FIELD_ID': 'your_agencyos_name',
   ```
4. Wire the value into the normalized record in `normalizeFromGHLExport()`
5. Add the same entry to `KNOWN_FIELD_IDS` in `scripts/inspect-ghl-custom-fields.js`
6. Update this document
