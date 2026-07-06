# Google Ads Readiness Layer

**Purpose:** Document why Google Ads is the next channel layer for AgencyOS, what "readiness" means in this sprint (architecture and normalizer only, no live connection), and the safety boundaries that must hold before any live credential work begins.

*Sprint: 17 — Google Ads Readiness Layer*
*Script: `scripts/normalize-google-ads.js`*
*Example data: `data/live/google-ads.raw.example.json`, `data/live/google-ads.normalized.example.json`*
*Last updated: 2026-07-01*

---

## Google Ads Is a Future Live Channel Layer

AgencyOS already treats Meta as a live, read-only channel layer (see [Meta Read-Only Architecture](meta-readonly-architecture.md) and [Client Intelligence Join](client-intelligence-join.md)). Google Ads is the second major paid channel RT Digital's clients run — confirmed in the channel-aware client map (`channels: ["google"]` entries already exist for Google-only Scale clients).

**This sprint is Phase 1 only: readiness, not connection.** It builds the same architecture pattern already proven for Meta — schema, normalizer, risk signals, intelligence-join fields, dashboard display, decision queue logic — entirely against example data. No live Google Ads API call is made or attempted. No OAuth flow exists yet. No credentials are requested, stored, or committed.

This mirrors how Meta itself was built: Sprint 10 established the Meta data model and normalizer against example data only, and live fetch was a separate, later sprint (Sprint 12) built once the architecture was proven safe. Google Ads follows the same sequencing.

---

## Why This Matters: Google-Only Clients Should Not Be Treated as Missing Meta

This is the same problem already solved for Meta in [Client Intelligence Join](client-intelligence-join.md#channels-meta-google-both-or-neither): not every Scale client runs every channel. Some clients are Meta-only, some are Google-only, some run both, and some run neither.

The existing channel-aware client map (`data/meta-client-map.local.json`) already has Google-only entries (e.g. clients with `channels: ["google"]`, `mapping_status: "not_applicable"` for Meta). Those clients correctly show "not applicable" for Meta, not a missing-mapping warning. The Google Ads readiness layer extends the *same* channel-aware model in the other direction: once Google Ads is live, Meta-only clients must not be treated as missing a Google mapping, and clients with no Google channel at all must never be flagged.

The fields added in this sprint (`google_required`, `google_matched`, `google_status_flag`, `google_ads_customer_id`) exist specifically so the Decision Queue can apply the same precise logic to Google that it already applies to Meta — flag only when a client's `channels` actually includes `"google"` and the join key is missing.

---

## Google Ads API Needs Separate Credential Setup

Google Ads API access is materially different from Meta's system-user token model:

| | Meta Marketing API | Google Ads API |
|---|---|---|
| Auth model | Long-lived system-user access token | OAuth2 — client ID, client secret, refresh token |
| Additional requirement | None beyond the token | Developer token, approved at Basic or Standard access tier |
| Approval lag | None — token works immediately | Google review for token tier can take days |
| Per-account access | Ad account ID + token scope | Customer ID + manager account (MCC) linkage |

None of this is implemented in this sprint. When live Google Ads access is scoped, it will need its own credential setup, its own `.env` variables, and its own connection test script — following the same pattern as `scripts/test-meta-connection.js` and `scripts/test-ghl-connection.js`.

---

## Join Key: `google_ads_customer_id`

AgencyOS will use `google_ads_customer_id` as the join key between a GHL client and their Google Ads account — the same role `meta_ad_account_id` plays for Meta. This field already exists in the channel-aware client map schema (added in Sprint 16) and is now also a field on every `client-intelligence.normalized.json` record (added in this sprint), even though no live Google data flows through it yet.

A Google Ads customer ID has the format `XXX-XXX-XXXX` (10 digits, typically displayed with dashes). It identifies a specific Google Ads account, not a person or login.

---

## What This Sprint Does Not Do

| Not in scope | Why |
|---|---|
| OAuth2 flow | Requires a registered Google Cloud project and consent screen — separate, reviewed sprint |
| Developer token | Requires Google approval and must never be committed |
| Refresh token storage | Requires a secrets-handling decision, not yet made |
| Live Google Ads fetch | Requires the above three first |
| Campaign edits, pauses, or budget changes | AgencyOS is read-only on every channel, on principle — see Safety Model below |
| Per-client Google Ads CPA targets | Requires real client agreement data not yet captured |

---

## Safety Model

- **No OAuth flow yet.** No consent screen, no authorization code exchange, nothing that would request access to a real Google Ads account.
- **No developer token committed.** None exists in this repo. When credential work begins, it follows the same `.env`-only, gitignored pattern already used for `META_ACCESS_TOKEN` and `GHL_PRIVATE_TOKEN`.
- **No refresh token committed.** Same as above — never written to a tracked file.
- **No secrets of any kind in this sprint.** Every file added is either documentation or example/demo data.
- **No writeback.** AgencyOS does not call any Google Ads write endpoint, now or in any future sprint without its own explicit review.
- **No campaign mutation.** No campaign, ad group, or ad is ever created, paused, edited, or deleted by AgencyOS.
- **No budget mutation.** No budget is ever set, raised, or lowered by AgencyOS.
- **No live Google fetch in this sprint.** `scripts/normalize-google-ads.js` only reads the committed example file. A `live` mode is referenced in the code path (mirroring the Meta normalizer's structure) but is not implemented — running it fails loudly with a clear message rather than silently doing nothing.

When live Google Ads access is eventually scoped, it must follow the same prerequisite discipline already documented for GHL/Meta writeback in [Problem-to-Action Loop](problem-to-action-loop.md#how-future-writeback-could-work-safely): explicit review, sandbox testing, and a written scope document before any credential is requested.

---

*See also: [Client Intelligence Join](client-intelligence-join.md) | [Meta Read-Only Architecture](meta-readonly-architecture.md) | [Content Production OS](content-production-os.md) | [AgencyOS Manifesto](agencyos-manifesto.md)*
