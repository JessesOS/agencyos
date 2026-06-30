# Live Data Architecture

**Purpose:** Explain how real operational data enters AgencyOS, how it is normalized, how it is consumed, and what is deliberately out of scope.

---

## Why Read-Only Comes First

Every live data integration carries two risks: bad reads and bad writes.

A bad read gives you wrong information and leads to a wrong decision. That's recoverable.

A bad write changes something in a live system — a pipeline stage, an automation, a client message — without a human reviewing it. That's not recoverable in the same way, and for a client-facing agency it can directly damage a relationship.

AgencyOS is built read-only first. The system observes, summarizes, and recommends. Humans decide and act.

This is not a limitation. It is the correct architecture for an agency that values client trust above operational efficiency.

---

## System Overview

```
┌─────────────────────────────────────────────────────────┐
│                    LIVE SYSTEMS                         │
│                                                         │
│  GoHighLevel      Google Sheets     Meta Business       │
│  (contacts,       (manual exports,  (campaigns,         │
│   pipeline,        team updates,     spend, CPL)        │
│   automations)     ad hoc data)                         │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼ READ ONLY
┌─────────────────────────────────────────────────────────┐
│                  DATA INTAKE LAYER                      │
│                                                         │
│  scripts/fetch-ghl.js          [Phase 2 — GHL API]      │
│  scripts/fetch-meta.js         [Phase 3 — Meta API]     │
│  scripts/fetch-sheets.js       [Phase 2 — Sheets API]   │
│  scripts/ingest-manual.js      [Phase 1 — file drop]    │
│                                                         │
│  Input: raw exports / API responses / pasted JSON       │
│  Output: data/live/raw-*.json                           │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼ NORMALIZE
┌─────────────────────────────────────────────────────────┐
│                NORMALIZATION LAYER                      │
│                                                         │
│  scripts/normalize-ghl-pipeline.js   ◄── Sprint 4      │
│  scripts/normalize-meta-campaigns.js [Phase 3]          │
│  scripts/normalize-sheets-data.js    [Phase 2]          │
│                                                         │
│  Input: data/live/raw-*.json                            │
│  Output: data/live/active-clients.normalized.json       │
│          data/live/campaigns.normalized.json            │
│          data/live/pipeline.normalized.json             │
└────────────────────────┬────────────────────────────────┘
                         │
                         ▼ CONSUME
┌─────────────────────────────────────────────────────────┐
│              CONSUMPTION LAYER                          │
│                                                         │
│  Dashboards                   AI Agents                 │
│  ┌──────────────────┐         ┌──────────────────────┐  │
│  │ app/index.html   │         │ Client Risk Agent    │  │
│  │ app/client-      │         │ CEO Briefing Agent   │  │
│  │  command-        │         │ CS Reply Agent       │  │
│  │  center.html     │         │                      │  │
│  │ app/live-data-   │         │ Read normalized JSON │  │
│  │  status.html     │         │ Output: briefing     │  │
│  └──────────────────┘         │ Human reviews first  │  │
│                               └──────────────────────┘  │
└─────────────────────────────────────────────────────────┘
                         │
                         ▼ HUMAN REVIEW
┌─────────────────────────────────────────────────────────┐
│              HUMAN ACTION LAYER                         │
│                                                         │
│  Jesse / Ariana / Team                                  │
│  Review → Approve → Act                                 │
│                                                         │
│  ✓ Call the client                                      │
│  ✓ Send the drafted message                             │
│  ✓ Update the task                                      │
│  ✓ Change the pipeline stage in GHL (manually)          │
└─────────────────────────────────────────────────────────┘
```

---

## Core Data Boundary: Active Clients Pipeline Only

**AgencyOS processes only clients from the designated Active Clients Pipeline in GHL.** This is a non-negotiable operating rule — not a configuration option.

- Old leads, cold prospects, churned clients, test records, and general contacts must never enter the normalized output
- The boundary is enforced at two layers: the GHL fetch (API-level `pipelineId` filter) and the normalizer (stage exclusion + test record check)
- `GHL_ACTIVE_PIPELINE_ID` in `.env` sets the active pipeline — the fetch and normalize scripts read this value
- Records that fail the filter are written to `data/live/excluded-records.json` (gitignored) with reason codes
- Records in the quarantine bucket (`review_required: true`) need a human to check them in GHL before they can enter AgencyOS

**Why this matters:** Health scores, briefing risk flags, and the critical flag limit (max 3) are all calibrated for a clean portfolio of active clients. Stale or irrelevant records distort every metric.

See [Active Clients Pipeline Only Rule](active-client-pipeline-only-rule.md) for the full policy.

---

## Data Modes

### Integration-Specific Modes (Recommended)

Each integration has its own mode variable. Integration-specific modes take precedence over the global fallback.

| Variable | Controls | Typical value |
|---|---|---|
| `GHL_DATA_MODE` | `scripts/normalize-ghl-pipeline.js` | `live` (GHL is connected) |
| `META_DATA_MODE` | `scripts/normalize-meta-ads.js` | `example` (Meta fetch not yet built) |

**Resolution order per script:**

```
GHL normalizer:  GHL_DATA_MODE  →  DATA_MODE  →  'mock'
Meta normalizer: META_DATA_MODE →  DATA_MODE  →  'example'
```

This allows GHL to run live while Meta remains on example data — no hacks, no `.env` flipping between runs.

### Global Fallback

`DATA_MODE` is the global fallback used when no integration-specific variable is set. Valid values:

| Mode | Description |
|---|---|
| `mock` | Static sample data from `sample-data/` |
| `manual` | Data pasted or exported manually |
| `semi-live` | Periodic sync from live API |
| `live` | Full live pull from connected API |

### Recommended `.env` Setup

```
# Integration-specific (preferred)
GHL_DATA_MODE=live
META_DATA_MODE=example

# Global fallback (used when integration-specific is not set)
DATA_MODE=mock
```

GHL can remain `live` at all times. Meta stays `example` until `scripts/fetch-meta-ads.js` is built in Phase 3 — changing it to `live` before then will produce a loud fail with clear instructions.

---

## How Raw Data Enters the System

### Phase 1 (Complete): Manual Drop

1. Export data from GHL (JSON from a contact/opportunity export)
2. Drop file into `data/live/` folder as `raw-ghl-pipeline.example.json`
3. Run `npm run normalize` — script reads the file, normalizes it, outputs `active-clients.normalized.json`
4. Run `npm run briefing` — agent reads normalized data, writes risk briefing

No API connection required. No credentials required beyond Anthropic. Fully functional.

### Phase 2 (Ready to Configure): GHL Private Integration Pipe

This is now built. Setup requires placing these values in `.env` — no code changes needed.

```
GHL_LOCATION_ID=your_location_id_here
GHL_PRIVATE_INTEGRATION_TOKEN=your_private_integration_token_here
GHL_ACTIVE_PIPELINE_ID=your_active_clients_pipeline_id_here
GHL_DATA_MODE=live
META_DATA_MODE=example
```

**Pipeline:**

```bash
npm run ghl:test     # verify token and location ID (no secrets printed)
npm run ghl:fetch    # GET /opportunities/search — writes ghl-pipeline.raw.live.json
npm run normalize    # transforms raw → active-clients.normalized.json
npm run briefing     # agent reads normalized → writes client-risk-briefing.output.md
```

**Key design decisions:**
- Uses GHL **Private Integration Token** — the official mechanism for sub-account integrations
- **Read-only scopes only**: `opportunities.readonly`, `opportunities/pipeline.readonly`
- HTTP GET requests only — no POST, PUT, PATCH, or DELETE ever executed
- Raw output (`ghl-pipeline.raw.live.json`) is gitignored — stays local, may contain real client data
- Normalizer auto-detects live API format vs example export format (camelCase + array custom fields vs flat object)
- Meta campaign data is **not** available via GHL API — joins at null until Phase 3

See `docs/ghl-readonly-setup.md` for full setup, scope selection, troubleshooting, and security rules.

### Phase 3 (Future): Meta Ads API

Same pattern as Phase 2 but for campaign performance data (CPL, spend, frequency, leads MTD).

The normalizer (`scripts/normalize-meta-ads.js`) and schema are already built (Sprint 10). What remains is `scripts/fetch-meta-ads.js`, which will hit the Meta Marketing API and write `data/live/meta-ads.raw.live.json`.

To activate Phase 3 once the fetch script exists:

```
META_DATA_MODE=live
META_ACCESS_TOKEN=your_system_user_token_here
META_BUSINESS_ID=your_business_id_here
```

Until then, `META_DATA_MODE=example` keeps the normalizer running against realistic example data without requiring any Meta credentials.

---

## How Normalization Works

Raw data from GHL looks different from raw data from Google Sheets. The normalization layer converts both into the AgencyOS client schema.

The AgencyOS schema is defined in `docs/data-normalization-standard.md`.

Key principles:
- **Every normalized record has a source tag** — where the data came from
- **Every normalized record has a timestamp** — when it was last synced
- **Missing fields are explicit** — `null`, not absent or empty string
- **No fields are invented** — if the source doesn't have it, the normalized record doesn't hallucinate it
- **Confidence levels are included** — some fields are inferred (e.g., sentiment from message content); these are flagged

---

## How Dashboards Consume Normalized Data

AgencyOS uses two distinct UI layers:

### Static demo pages (committed to git)

`app/index.html`, `app/briefings.html`, `app/client-command-center.html` — these always show example/mock data. They are committed to git, safe to share, and used for demos. They never contain real client names or data.

### Live local generated pages (gitignored)

`app/generated/live-briefing.html` and `app/generated/live-client-command-center.html` are produced by `scripts/build-live-dashboard.js`. These read `data/live/active-clients.normalized.json` and `data/live/client-risk-briefing.output.md` at build time and embed the real client data inline in HTML.

**Why generate HTML rather than fetch JSON in the browser:**

- Fetching local JSON from `file://` is blocked by the browser's same-origin policy
- Generating self-contained HTML avoids any server requirement — just `open` the file
- The generated files are in `app/generated/` which is gitignored
- Real client data never touches the committed codebase

**Generate the live pages:**

```bash
npm run ghl:fetch       # pull from GHL
npm run normalize       # transform to AgencyOS schema (DATA_MODE=live in .env)
npm run briefing        # run Client Risk Agent
npm run build:live-ui   # produce app/generated/*.html
open app/generated/live-briefing.html
open app/generated/live-client-command-center.html
```

**Safety rules for generated pages:**

- `app/generated/` is in `.gitignore` — pages must never be committed
- Pages display a "LIVE LOCAL PREVIEW" banner and a notice that the file is gitignored
- Pages must not be hosted, emailed, or shared — they contain real client data
- Regenerate any time by re-running `npm run build:live-ui`

---

## How Agents Consume Normalized Data

Agents are scripts that read normalized JSON, construct a prompt, call the Claude API, and write the output to a file for human review.

```javascript
// In scripts/run-client-risk-briefing.js
import fs from 'fs';
import Anthropic from '@anthropic-ai/sdk';

const clients = JSON.parse(fs.readFileSync('./data/live/active-clients.normalized.json'));
const prompt = buildRiskPrompt(clients);
const response = await anthropic.messages.create({ ... });
fs.writeFileSync('./data/live/client-risk-briefing.output.md', response.content[0].text);
// Jesse reads the file. No automatic sending. No automatic updates.
```

All agent outputs are files. No agent takes action without a human reading the file first.

---

## How Future Integrations Fit

| Integration | Phase | Data In | Normalized As | Agent Use |
|---|---|---|---|---|
| GHL contacts + pipeline | Phase 2 | `raw-ghl-pipeline.json` | `active-clients.normalized.json` | Client Risk, CEO Briefing |
| GHL conversations | Phase 2 | `raw-ghl-conversations.json` | `conversations.normalized.json` | CS Reply Agent |
| Meta campaigns | Phase 3 | `raw-meta-campaigns.json` | `campaigns.normalized.json` | Campaign Strategy Agent |
| Google Sheets | Phase 2 | `raw-sheets-data.json` | Merged into client records | Any agent |
| Stripe | Phase 4 | `raw-stripe-invoices.json` | `billing.normalized.json` | CEO Briefing |

---

## What Not to Automate Yet

| Action | Why Not Yet |
|---|---|
| Sending client messages | Wrong tone could damage relationships — human review required |
| Moving GHL pipeline stages | State changes in live system — must be a deliberate human decision |
| Pausing Meta campaigns | Financial consequence — always human approved |
| Creating GHL tasks | Risk of duplicates, confusion in client sub-accounts |
| Posting to Slack automatically | Risk of noise — alerts should be deliberate |
| Auto-booking appointments | Scheduling error with a client is a trust issue |

None of these are permanently off the table. They become appropriate after:
1. The read system has been running reliably for 30+ days
2. The specific action has a clear, tested approval gate
3. There is a clear rollback or notification mechanism

---

*See also: [Data Normalization Standard](data-normalization-standard.md) | [Agent Runtime Model](agent-runtime-model.md) | [GHL Readiness Checklist](ghl-readiness-checklist.md)*
