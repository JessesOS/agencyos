# GHL Read-Only Setup Guide

**Purpose:** Explain how to set up a GoHighLevel Private Integration Token for AgencyOS, what it can access, what it cannot do, and how to place secrets safely in your local environment.

---

## Why Private Integration Token (not OAuth or browser tokens)

GoHighLevel offers several ways to access its API. AgencyOS uses **Private Integration Tokens** specifically because:

| Method | Used by AgencyOS? | Why |
|---|---|---|
| Private Integration Token | ✅ Yes | Official, simple, per-location, read-only scopes supported |
| OAuth 2.0 (marketplace apps) | ❌ No | Requires app submission and approval — overkill for internal use |
| Browser refresh token scraping | ❌ Never | Undocumented, fragile, breaks without warning, potential ToS violation |
| Internal API bypasses | ❌ Never | Undocumented, unsupported, risky |

Private Integration Tokens are the official mechanism for internal integrations. They live in GHL's sub-account settings, support specific read-only scopes, and can be revoked at any time.

---

## What AgencyOS reads from GHL

| Data | GHL API endpoint | AgencyOS use |
|---|---|---|
| Open opportunities | `GET /opportunities/search` | Active client list, pipeline stages, health scoring |
| Pipeline definitions | `GET /opportunities/pipelines` | Stage ID → stage name mapping |
| (Future) Contacts | `GET /contacts` | Contact history, last activity |
| (Future) Conversations | `GET /conversations` | Open convos, response lag detection |

## What AgencyOS does NOT do (ever)

- Create contacts
- Update opportunity stages
- Send messages
- Pause or modify automations
- Delete records
- Write anything back to GHL

Every request from AgencyOS is an HTTP GET. No POST, PUT, PATCH, or DELETE requests are made.

---

## Step 1: Find your Location ID

The Location ID is the identifier for the GHL sub-account you want to connect. For RT Digital, this will typically be your main agency sub-account or the location that holds the active client pipeline.

**How to find it:**

1. Log in to GoHighLevel
2. Switch to the correct sub-account (Location) from the agency switcher
3. Go to **Settings** (gear icon, bottom left)
4. Look for **Location Info** or **Business Info** at the top of settings
5. The Location ID appears in the URL: `https://app.gohighlevel.com/location/`**`abc123def456`**`/settings/`

Or:
- Go to Agency View → Locations → click the location → the ID is in the URL

Copy the full alphanumeric ID (typically 20+ characters). This is your `GHL_LOCATION_ID`.

---

## Step 2: Create a Private Integration Token

**Scope selection — read-only only:**

| Scope | Required | Why |
|---|---|---|
| `opportunities.readonly` | ✅ Yes | Read pipeline opportunities (active clients) |
| `opportunities/pipeline.readonly` | ✅ Yes | Read pipeline and stage definitions |
| `contacts.readonly` | Optional | Contact info enrichment (not required for MVP) |
| `conversations/message.readonly` | Optional | Future: response lag detection |
| Any write scope | ❌ Never | AgencyOS never writes back to GHL |

**How to create:**

1. Log in to GHL and switch to the correct sub-account (Location)
2. Go to **Settings** → scroll to find **Integrations** or **Private Integrations**
3. Click **Add Integration** or **Create New**
4. Name it: `AgencyOS — Read Only` (or similar)
5. Under **Scopes**, select:
   - `opportunities.readonly`
   - `opportunities/pipeline.readonly`
   - Optionally: `contacts.readonly`
   - Do NOT select any write scopes
6. Save the integration
7. Copy the generated token — it will look like a long alphanumeric string

⚠️ **Copy the token immediately.** GHL may not show it again after you leave the page. If you lose it, you will need to create a new integration.

---

## Step 3: Add secrets to .env

Open your `.env` file (in the project root). If it doesn't exist, copy `.env.example`:

```bash
cp .env.example .env
```

Add your values:

```
GHL_LOCATION_ID=your_actual_location_id_here
GHL_PRIVATE_INTEGRATION_TOKEN=your_actual_token_here
DATA_MODE=live
```

**Security rules:**
- `.env` is already in `.gitignore` — it will never be committed
- Never paste your token into Slack, email, or any shared tool
- Never commit `.env` to version control
- If a token is accidentally exposed, revoke it immediately in GHL settings and create a new one

---

## Step 4: Test the connection

```bash
npm run ghl:test
```

This script:
- Confirms your env vars are set (without printing the token)
- Makes a single lightweight read request (1 opportunity, limit=1)
- Reports the result — success or a specific diagnostic message

Expected success output:
```
✅ GHL API connection successful!
   Location ID:      abc123def456
   Total opps found: 6
   Sample returned:  1
   First opp name:   Sharp Edge Electrical — Full Funnel
```

If it fails, the script tells you specifically what's wrong (auth error, wrong location ID, network issue) so you can fix it without guessing.

---

## Step 5: Fetch live pipeline data

```bash
npm run ghl:fetch
```

This script:
- Fetches all open opportunities for your location (paginated, up to 500)
- Fetches pipeline definitions to resolve stage IDs to names
- Writes raw API response to `data/live/ghl-pipeline.raw.live.json`
- Reports how many records were fetched

**The raw file is automatically excluded from git** (`*.raw.live.json` is in `.gitignore`). It may contain real client names and financial data — treat it as confidential.

---

## Step 6: Normalize and run the briefing

```bash
DATA_MODE=live npm run normalize
npm run briefing
```

Or set `DATA_MODE=live` in your `.env` first (recommended), then:

```bash
npm run normalize
npm run briefing
```

The normalizer reads `ghl-pipeline.raw.live.json`, transforms it into the AgencyOS client schema, and writes `data/live/active-clients.normalized.json`. The briefing agent then reads the normalized file.

---

## Full pipeline (one command sequence)

```bash
npm run ghl:test       # verify credentials
npm run ghl:fetch      # pull live data from GHL
npm run normalize      # transform into AgencyOS schema
npm run briefing       # generate Client Risk Briefing
```

Run this every morning after exporting for a fully up-to-date briefing.

---

## Data shape: what the API returns

The GHL Opportunities API (`/opportunities/search`) returns records in this approximate shape:

```json
{
  "opportunities": [
    {
      "id": "abc123",
      "name": "Sharp Edge Electrical — Full Funnel",
      "monetaryValue": 5500,
      "pipelineId": "pipe_abc",
      "pipelineStageId": "stage_xyz",
      "status": "open",
      "assignedTo": "Jesse Allan",
      "contact": {
        "id": "con_abc",
        "name": "Craig Whitfield",
        "email": "craig@...",
        "phone": "+61..."
      },
      "customFields": [
        { "id": "field_abc", "key": "package", "field_value": "Full-Funnel Partner" },
        { "id": "field_def", "key": "mrr", "field_value": "5500" }
      ],
      "createdAt": "2026-02-01T09:00:00Z",
      "updatedAt": "2026-06-27T14:30:00Z",
      "lastActivityAt": "2026-06-27T14:30:00Z"
    }
  ],
  "meta": {
    "total": 6,
    "count": 6,
    "startAfterId": null
  }
}
```

**Key differences from the example file format:**
- Custom fields come as an **array** of objects with `id`, `key`, and `field_value` — not a flat object
- Stage names must be resolved via the `/opportunities/pipelines` endpoint (stages are returned as IDs)
- No embedded `meta_campaign_data` — Meta campaign performance is not available in the GHL API and must be pulled separately from the Meta Marketing API (Phase 3)

The normalize script handles both the example file format (flat custom fields) and the live API format (array custom fields) automatically.

---

## Custom fields: mapping to AgencyOS

AgencyOS expects these custom field keys on opportunities. Add them to GHL as custom fields if they don't exist:

| Custom field key | AgencyOS use | Required? |
|---|---|---|
| `package` | Package name (Lead Machine, Growth Engine, Full-Funnel) | Recommended |
| `mrr` | Monthly recurring revenue | Recommended |
| `launch_date` | When the client went live | Recommended |
| `health_score` | Manual health override (0–100) | Optional |
| `renewal_risk` | low / medium / high / critical | Recommended |
| `ghl_sub_account` | Sub-account slug for this client | Optional |
| `last_meeting_notes` | Notes from most recent call | Optional |
| `blocker` | Current blocker description | Optional |

If these fields aren't in GHL, the normalizer sets them to `null` and notes them as missing fields. The briefing will still run — it will just have lower confidence for those clients.

---

## Security rules (summary)

- ✅ Read-only scopes only (`opportunities.readonly`, `opportunities/pipeline.readonly`)
- ✅ Token lives in `.env` only, never in code or version control
- ✅ All requests are HTTP GET — no data is written to GHL
- ✅ Raw output file is gitignored — contains live client data
- ✅ Token can be revoked in GHL settings at any time
- ❌ Do not select write scopes when creating the integration
- ❌ Do not paste the token into Slack, Linear, Notion, or any shared tool
- ❌ Do not use browser refresh token scraping or internal API endpoints
- ❌ Do not commit `.env` to git

---

## Active Clients Pipeline Only

AgencyOS must only process clients in your designated Active Clients Pipeline — not leads, prospects, test records, or archived clients. Set this in `.env`:

```
GHL_ACTIVE_PIPELINE_ID=your_pipeline_id_here
```

**How to find your pipeline ID:**
1. In GHL, go to **Opportunities** → your active client pipeline (e.g. "RT Digital Active Clients")
2. The pipeline ID is in the URL: `.../opportunities/`**`pipe_xxxxxxxx`**
3. Or: run `npm run ghl:fetch` without the filter set — each raw opportunity includes a `pipelineId` field

**What happens when set:**
- `npm run ghl:fetch` adds `pipelineId` as a query param — only that pipeline's opportunities are fetched
- A secondary client-side filter runs during fetch as a safety check
- `npm run normalize` applies further exclusion checks (churned stage, test records, missing pipeline ID)
- Excluded records are written to `data/live/excluded-records.json` with reason codes for review

**What happens when not set:**
- A warning is printed: "GHL_ACTIVE_PIPELINE_ID is not set — all open opportunities will be fetched"
- All open opportunities across all pipelines are fetched — not recommended for production
- The normalizer still applies stage and test-record exclusions as a secondary filter

See [Active Clients Pipeline Only Rule](active-client-pipeline-only-rule.md) for the full policy.

---

## Troubleshooting

| Error | Likely cause | Fix |
|---|---|---|
| 401 Unauthorized | Token expired or incorrect | Regenerate token in GHL settings |
| 422 / Bad Request | Wrong location ID | Double-check the location ID from the GHL URL |
| Network error | No internet / firewall | Check connection |
| Empty opportunities array | Wrong location or no open opps | Verify you're on the right sub-account |
| Custom fields all null | Field keys don't match | Add custom fields to GHL with matching keys |
| Stage names missing | Pipeline fetch failed | Check scope includes `opportunities/pipeline.readonly` |

---

*See also: [Live Data Architecture](live-data-architecture.md) | [Data Normalization Standard](data-normalization-standard.md) | [Agent Runtime Model](agent-runtime-model.md)*
