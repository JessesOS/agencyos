# Client Source-of-Truth Hardening

**Purpose:** Explain why this sprint exists, the confirmed/inferred/proxy data model it introduces, and how to verify a client's record before trusting anything AgencyOS says about them.

*Review page: `app/generated/client-source-of-truth-review.html`*
*Script: `scripts/build-client-source-of-truth.js`*
*Last updated: 2026-07-01*

---

## Why This Sprint Exists

A trace of Scott Lambert's `last_contact: 2026-06-03` / `days_since_contact: 28` field found that AgencyOS was computing "no contact in 28 days" from `opportunity.updatedAt` — the timestamp GHL updates whenever the **opportunity record** changes (a stage move, a field edit, a status change), not whenever anyone actually spoke to the client. The Decision Queue, Problem Queue, Executive Summary, and the AI-drafted Risk Briefing were all presenting this as a confirmed contact gap. It wasn't one — it was a guess dressed up as a fact.

That correction (see [Client Intelligence Join](client-intelligence-join.md#opportunity_last_updated-is-not-verified-contact)) fixed the specific field. This sprint generalises the fix: **every fact AgencyOS shows about a client should be labelled by how sure we actually are of it** — confirmed, inferred, proxy, or missing — not presented as uniformly certain. A client card that looks confident on every field is more dangerous than one that visibly says "unverified," because the confident-looking one gets acted on without a second look.

---

## `opportunity.updatedAt` Is Not Client Contact

This is worth restating plainly, because it's the single most consequential fact in this document: **AgencyOS has no code path that fetches real GHL contact activity, notes, tasks, or conversation data.** `fetch-ghl-pipeline.js` calls exactly two endpoints — `/opportunities/pipelines` and `/opportunities/search` — and neither returns a `lastActivityAt` field (confirmed by direct API inspection, `scripts/inspect-ghl-custom-fields.js`).

So `opportunity_last_updated` (renamed from the misleading `last_contact`) is the best available proxy, not a fabrication — it's genuinely useful as a "this record has gone quiet, worth a look" signal. The problem was never using the proxy. The problem was calling it something it wasn't.

Every client record now carries `contact_activity_available: false` and `contact_confidence: "unverified"` as a standing, structural reminder — not a one-off caveat that can quietly go stale in a comment somewhere.

---

## Source-of-Truth Hierarchy

Not all data in a client record was learned the same way. From most to least trustworthy:

| Level | What it means | Examples |
|---|---|---|
| **Confirmed** | Directly read from an API field with no interpretation | `ghl_opportunity_id`, `mrr` (from `monetaryValue`), `ghl_stage` |
| **Mapped** | Manually entered by a human into a local config file, not fetched live | `channels`, `meta_account_id`, `google_ads_customer_id` (all from `data/meta-client-map.local.json`) |
| **Inferred** | Derived from other fields by AgencyOS's own logic, not stated anywhere in the source system | `stage` (mapped from `ghl_stage` via `STAGE_MAP`), `industry`/`location` (inferred from tags) |
| **Proxy** | Stands in for a concept the source system doesn't actually expose | `opportunity_last_updated` standing in for "last contact" |
| **Missing** | Not available from any source — explicitly `null`, never guessed | `relationship_last_contact`, `health_score` when insufficient signals exist |

A client card that's "Confirmed" on identity fields but "Proxy" on contact and "Mapped" on channels is normal and fine — the point isn't to make everything Confirmed, it's to stop presenting Proxy and Inferred data with Confirmed-level confidence.

---

## Confirmed vs. Inferred vs. Proxy: The New Fields

Added or standardised in `client-intelligence.normalized.json` (via `scripts/build-client-intelligence.js`) and `active-clients.normalized.json` (via `scripts/normalize-ghl-pipeline.js`):

| Field | Level | Meaning |
|---|---|---|
| `ghl_opportunity_id` | Confirmed | The exact GHL opportunity ID this record traces back to |
| `ghl_location_id` | Confirmed | Which GHL sub-account/location this came from |
| `source_pipeline` | Confirmed | Which GHL pipeline the opportunity is in |
| `service_package` | Confirmed | GHL custom field, read directly |
| `channels` / `channel_coverage` | Mapped | From `data/meta-client-map.local.json` — human-entered, not fetched |
| `meta_required`, `meta_account_id`, `meta_status` | Mapped / Confirmed mix | Requirement + account ID are mapped; whether campaigns actually returned is a live Meta API fact |
| `google_required`, `google_ads_customer_id`, `google_status` | Mapped (readiness layer) | See [Google Ads Readiness](google-ads-readiness.md) — no live connection exists yet |
| `opportunity_last_updated`, `days_since_opportunity_update` | Proxy | See above — `opportunity.updatedAt`, not contact activity |
| `relationship_last_contact`, `relationship_last_contact_source` | Missing (always `null` today) | Reserved for a real contact-activity fetch layer that doesn't exist yet |
| `contact_activity_available`, `relationship_contact_available` | Confirmed (always `false` today) | Honest, structural admission that real contact data isn't fetched |
| `contact_confidence` (alias: `contact_risk_confidence`) | Confirmed (always `"unverified"` today) | Same reasoning as above |
| `data_confidence` (alias: `client_confidence`) | Confirmed | High/medium/low — how many required fields this record actually has |
| `missing_data` | Confirmed | Explicit list of fields that are `null` — never silently omitted |
| `verification_required` | Confirmed | Specific, human-actionable checklist items — see next section |
| `source_notes` | Confirmed | Short provenance strings — "where did this field actually come from" |

### Two explicit top-level summary fields

Every other field above answers a specific question. `source_health` and `mapping_confidence` exist to answer the question a human actually asks first: **"can I trust this record at a glance?"**

| Field | Values | What it summarises |
|---|---|---|
| `source_health` | `healthy` → `partial` → `proxy_only` → `needs_verification` → `missing_critical_source` (most to least trustworthy) | Whole-record trustworthiness. `missing_critical_source` means no channel mapping exists at all, or a required Meta/Google account ID is missing entirely. `needs_verification` means a specific non-contact gap needs a human check. `proxy_only` means the *only* open gap is the contact-activity proxy — everything else about this client is mapped and confirmed. `partial` means only minor optional data (like a launch date) is missing. `healthy` means no open gaps at all. |
| `mapping_confidence` | `high` / `medium` / `low` / `unverified` | Confidence specifically in the **client-to-system mapping** — not the client's business health. Scored across GHL opportunity confidence, service package presence, channel coverage, and Meta/Google account mapping (only counting the channels that actually apply to that client). `unverified` means no entry exists in `data/meta-client-map.local.json` at all — there's nothing to have confidence in. |

Both are computed from the same underlying fields already in the table (`missing_data`, `verification_required`, `meta_status`, `google_status`, `contact_confidence`) — they don't introduce new source data, they summarise data that already exists so it's scannable without reading every column.

---

## How to Verify a Client

1. Open `app/generated/client-source-of-truth-review.html` (via `npm run open:all` or directly).
2. Start with `Source Health`. Anything other than `healthy` or `partial` needs attention before you trust that client's row elsewhere in AgencyOS.
3. Read `Verification Needed` — this is the exact, specific checklist for that client, not a generic "review this record" nag. It always includes a contact-source item when `contact_confidence` is `unverified`, including: **"Confirm whether client relationship communication is logged in the agency subaccount, client subaccount, or outside GHL."** This matters because RT Digital may run client communication through more than one GHL location, and AgencyOS currently only reads the one configured in `GHL_LOCATION_ID` — a client's real contact history could be sitting somewhere this fetch never looks.
4. Read `Data Confidence` and `Mapping Confidence` together — a client can have high data confidence (GHL fields are filled in) but low mapping confidence (channels/accounts aren't mapped), or vice versa. They measure different things on purpose.
5. For a Meta or Google gap: open the relevant Ads Manager / Business Manager directly and check the account.
6. For a contact-activity gap: open the client's actual GHL contact record (not just the opportunity) and manually check recent notes/conversations, and confirm which subaccount (agency vs. client) that communication actually lives in — AgencyOS cannot do this for you yet.
7. Once verified, update `data/meta-client-map.local.json` (channel/account mappings) if that's what was wrong, then re-run `npm run intelligence:build` to refresh every downstream page.

Nothing on the Review page is clickable in a way that changes anything — it's read-only reporting, same as every other AgencyOS generated page.

---

## How This Improves Executive Summary, Decision Queue, Problem Queue, and Scheduled Agents

- **Executive Summary:** "Opportunity Update Gaps" (previously "Contact Gaps") now explicitly states contact activity isn't fetched, instead of implying every listed client has gone silent.
- **Decision Queue:** data-quality/verification gaps (missing channel mapping, unverified contact source, Meta account returning no campaigns) are now their own `source: "data-quality"` decision items — distinct from client-risk items like `combined_delivery_campaign_risk`. A reviewer scanning by priority won't mistake "we're not sure" for "this client is at risk."
- **Problem Queue:** the Stale Client Contact Agent's evidence and draft internal task both carry an explicit "verify contact activity in GHL" instruction — the draft was never sent to the client with this caveat (client-facing messages were already generic), but the internal-facing task now can't be actioned without that check.
- **Scheduled agents** (`scripts/run-agent-job.js`, the job registry): no behavioural change — every job remains read-only and human-approved — but the data those jobs produce is now honest about its own confidence, so a human reviewing job output has the same source-of-truth signal available at every layer.

---

## Safety Model

- No writeback — this sprint only adds reporting fields and a review page
- No secrets — no credentials in any new field or file
- No live data committed — `app/generated/client-source-of-truth-review.html` is gitignored, same as every other generated page
- No CRM mutation, no campaign changes, no messages sent — the Review page is purely observational, same posture as the Agent Jobs dashboard

---

*See also: [Client Intelligence Join](client-intelligence-join.md) | [Problem-to-Action Loop](problem-to-action-loop.md) | [Stale Client Contact Agent](../agents/stale-client-contact-agent.md) | [Google Ads Readiness](google-ads-readiness.md)*
