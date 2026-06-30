# Client Scope Modes

**Purpose:** Control which subset of active pipeline clients flows into briefings, decision queues, and problem queues. Used to focus the daily run on specific clients — such as Scale-tier clients for a demo or review session — without changing any GHL data.

*Controlled by: `AGENCYOS_CLIENT_SCOPE` in `.env`*  
*Last updated: 2026-07-01*

---

## Why This Exists

The Active Clients Pipeline contains all current clients at every tier and stage. For a daily operating run, that is correct — you want the full picture.

For a demo session or a review focused on Scale clients (e.g., meeting with Rich), you want briefings, decision queues, and problem queues scoped to only those clients. Showing Respond-tier onboarding clients in a Scale review adds noise and dilutes the signal.

Client scope modes solve this without touching GHL. The pipeline filter stays fixed. Scope is applied post-normalization as a read-only layer.

---

## Modes

### `active_pipeline` (default)

All clients in the Active Clients Pipeline are included. No additional filtering. This is the correct mode for the daily operating run.

```env
AGENCYOS_CLIENT_SCOPE=active_pipeline
```

**What you get:** every client currently in the pipeline, at every tier and stage.

---

### `scale_clients`

Includes only clients where `service_package` (from GHL custom fields) contains "Scale". Respond-tier, Grow-tier, and package-missing clients are excluded.

```env
AGENCYOS_CLIENT_SCOPE=scale_clients
```

**What you get:** Scale-tier clients only. Any client in the pipeline with `"TAI - Scale"` as their service package appears in the briefing and queues. Others are excluded from outputs but not from GHL.

**When to use:** pre-meeting preparation for Scale client reviews, investor demos, or when Rich is reviewing Scale portfolio performance.

**What if a Scale client is missing their package field in GHL?** Add them to the manual include list in `data/config/client-scope.local.json`.

---

### `demo`

Functionally identical to `scale_clients`. Tagged separately so demo outputs are clearly labelled in generated HTML.

```env
AGENCYOS_CLIENT_SCOPE=demo
```

**When to use:** live demo sessions where you're showing AgencyOS to a prospect or partner. Scopes to Scale clients, keeps the demo clean.

---

## Manual Include List

For clients that should appear in `scale_clients` or `demo` scope but don't have a Scale package field set in GHL, add them to the local scope config:

**Step 1:** Copy the example config to a local file:

```bash
cp data/config/client-scope.example.json data/config/client-scope.local.json
```

**Step 2:** Edit `data/config/client-scope.local.json`:

```json
{
  "scope_name": "scale_clients",
  "include_client_names": ["Ben Baker", "Mick's Electrical"],
  "include_ghl_client_ids": ["cli_ghl_XXXXXXXXXX"],
  "include_meta_ad_account_ids": [],
  "notes": "Scale clients for Rich review — July 2026"
}
```

Fields:

| Field | What it does |
|---|---|
| `include_client_names` | Match by opportunity name (case-insensitive) |
| `include_ghl_client_ids` | Match by `cli_ghl_` prefixed AgencyOS client ID |
| `include_meta_ad_account_ids` | Reserved — not yet applied in scope filter |
| `notes` | Your notes — not used by the system |

**`client-scope.local.json` is gitignored.** It may contain real client names. Never commit it.

---

## How Scope Affects Each Layer

| Layer | Scoped? |
|---|---|
| GHL fetch (`ghl:fetch`) | No — always fetches full active pipeline |
| GHL normalization (`normalize`) | Yes — scope filter applied after normalization |
| Meta normalization (`meta:normalize`) | No — always normalizes all accounts |
| Client intelligence join | Yes — inherits scoped clients from normalized output |
| Client Risk Briefing | Yes — only scoped clients in briefing |
| Decision Queue | Yes — only scoped clients in decisions |
| Problem Queue | Yes — only scoped clients in problem queue |
| HTML dashboards | Yes — only scoped clients in generated pages |

Scope is applied once, in the normalizer, and flows through all downstream outputs automatically.

---

## Switching Scope Without Re-running Everything

If you already have a live GHL fetch and want to re-scope without hitting the API again:

```bash
# In .env, change:
AGENCYOS_CLIENT_SCOPE=scale_clients

# Then run normalize onwards (no need to re-fetch GHL):
npm run normalize
npm run intelligence:build
npm run briefing
npm run decisions:build
npm run problems:build
npm run build:live-ui
npm run build:exec-summary
```

Or just run `npm run daily` — it re-runs the full chain. The GHL fetch step re-fetches live data, which is fine.

---

## For the Rich Demo

```bash
# 1. Set scope in .env:
AGENCYOS_CLIENT_SCOPE=scale_clients

# 2. Add any Scale clients missing their GHL package field to client-scope.local.json

# 3. Run the full daily:
npm run daily

# 4. Open the executive summary and briefing — they will show only Scale clients
```

The problem queue and decision queue will also be scoped to Scale clients only — no Respond-tier noise in the review.

---

*See also: [Active Client Pipeline Only Rule](active-client-pipeline-only-rule.md) | [AgencyOS Manifesto](agencyos-manifesto.md)*
