# Active Clients Pipeline Only Rule

**Purpose:** Define the data boundary for AgencyOS. Only clients who exist in the designated Active Clients Pipeline in GoHighLevel are included in normalized data, briefings, dashboards, and agent outputs. Everything else is excluded by default.

---

## Why This Rule Exists

GHL sub-accounts accumulate data over time: old leads, cold prospects, test contacts, archived clients, manual imports, and people who enquired once and never converted. Without an explicit boundary, any automated fetch could pull all of it into AgencyOS — contaminating health scores, inflating briefing noise, and creating false risk signals from irrelevant records.

AgencyOS is an operational tool for managing active client relationships. It should contain exactly the clients RT Digital is currently delivering for — no more, no less.

**What happens without this rule:**
- A churned client from 6 months ago appears in the risk briefing as a critical flag
- A test record inflates the at-risk count
- A cold prospect pulled in by mistake gets a draft outreach message generated for them
- Jesse has to manually filter noise out of every briefing

**What happens with this rule:**
- AgencyOS contains only current active clients
- Briefings are accurate and focused
- Health scores reflect real engagement, not stale records
- The agent's 3 critical flag limit is spent on real risks

---

## What Counts as an Active Client

An active client is an opportunity in GHL that meets **all** of the following:

| Criterion | Required value |
|---|---|
| Pipeline | Must be in the designated Active Clients Pipeline (set via `GHL_ACTIVE_PIPELINE_ID` in `.env`) |
| Status | `open` — not won, lost, or archived |
| Stage | Must be a recognised AgencyOS lifecycle stage (Lead Won through Expansion Opportunity) |
| Contact | Must have a real business name (not test, sample, or placeholder) |
| MRR | Present or explicitly set to null (missing is fine; zero with no activity is a red flag) |

---

## What Should Be Excluded

| Record type | Why excluded | What happens to it |
|---|---|---|
| Old/archived leads | No current engagement | Excluded at fetch (wrong pipeline or status ≠ open) |
| Cold prospects | Not yet contracted | Not in active pipeline |
| Churned clients | Engagement ended | Stage `Churned` or lost status |
| Test records | Not real clients | Excluded at normalisation (name contains "test", "sample", "demo") |
| Historic opportunities | Closed deals | Status `won`/`lost` — not `open` |
| General contacts | Not opportunities | AgencyOS only reads opportunities, not contacts |
| Wrong pipeline | Different product/project pipeline | Excluded when `GHL_ACTIVE_PIPELINE_ID` is set |
| Missing pipeline ID | Can't determine which pipeline | Quarantined — not included in normalized output |

---

## How This Affects Each Layer

### GHL Fetch (`scripts/fetch-ghl-pipeline.js`)

When `GHL_ACTIVE_PIPELINE_ID` is set in `.env`:
- The fetch adds `pipeline_id` to the opportunity search query
- Only opportunities from that specific pipeline are fetched
- Opportunities from other pipelines never enter `ghl-pipeline.raw.live.json`

When `GHL_ACTIVE_PIPELINE_ID` is not set:
- A warning is printed: "No active pipeline filter configured — all open opportunities will be fetched"
- All open opportunities are fetched (more noise — not recommended for production)
- The normalizer then applies stage-based filtering as a second layer

### Normalization (`scripts/normalize-ghl-pipeline.js`)

The normalizer applies two exclusion checks:

1. **Pipeline check** — if pipeline metadata is present and the opportunity is not in the active pipeline, it is excluded from `active-clients.normalized.json` and written to `excluded-records.json`

2. **Stage check** — if the stage is `Churned`, or the status is not `open`, the record is excluded regardless of pipeline

3. **Test record check** — if the opportunity name or tags contain test/demo/sample indicators, it is excluded

Excluded records go to `data/live/excluded-records.json` with a reason code. They are never in the main normalized output.

When pipeline metadata is missing (manual export mode):
- Records with no pipeline association are flagged `confidence: low`
- They are excluded from live mode by default
- In mock/manual mode they pass through with a warning

### Briefings (`scripts/run-client-risk-briefing.js`)

The Client Risk Agent system prompt explicitly states:
> Only assess clients from the Active Clients Pipeline. Do not assess prospects, archived clients, general contacts, or records outside the selected active pipeline.

The agent cannot enforce this itself — it depends on the normalization layer to have already filtered the input. The prompt reinforces the boundary in case any uncertain records slip through.

### Dashboards (`app/index.html`, `app/client-command-center.html`, `app/briefings.html`)

Dashboards display what is in `active-clients.normalized.json`. If the pipeline rule is correctly applied upstream, dashboards show only active clients automatically.

The Live Data Status page (`app/live-data-status.html`) shows:
- Active pipeline filter: configured / not configured
- Records included (passed the pipeline filter)
- Records excluded (quarantine count)

### Client Command Center

Only clients in the normalized output appear in the Client Command Center. The pipeline filter upstream is what keeps this clean.

---

## How to Handle Uncertain Records

| Situation | Action |
|---|---|
| Record has no pipeline ID | Quarantine — write to `excluded-records.json` with reason `missing_pipeline_id` |
| Record is in an unknown pipeline | Quarantine with reason `unknown_pipeline` |
| Record name contains "test", "demo", "sample" | Exclude with reason `test_record` |
| Record has stage `Churned` | Exclude with reason `churned_stage` |
| Record has status `won` or `lost` | Exclude with reason `closed_status` |
| Record lacks MRR and has no meeting notes | Flag as `confidence: low` — include but disclose gap |
| Record is ambiguous (unclear if active or not) | Do not auto-include — add to quarantine, flag for human review |

Uncertain records should never be silently included. The default is exclusion, not inclusion.

---

## Human Review Requirement

**Adding a client to AgencyOS:**
1. Client contract is signed → Jesse or Delivery Lead moves the GHL opportunity to the Active Clients Pipeline manually
2. `npm run ghl:fetch` picks it up on the next run
3. Client appears in the next normalization output and briefing

**Removing a client from AgencyOS:**
1. Client churns or contract ends → GHL opportunity is marked as `won`, `lost`, or moved to a separate pipeline
2. `npm run ghl:fetch` will no longer return the record
3. Client drops out of the normalized output and briefings on the next run

No AgencyOS script adds or removes clients from GHL. That is always a manual human decision made in GHL itself. AgencyOS only reads what's there.

---

## Finding Your Active Pipeline ID

The Active Pipeline ID is the GHL pipeline that holds your active client engagements (distinct from a sales pipeline or lead pipeline).

To find it:
1. In GHL, go to the Location that holds your client pipeline
2. Go to **Opportunities** → your active client pipeline (e.g. "RT Digital Active Clients")
3. The pipeline ID appears in the URL: `app.gohighlevel.com/location/xxx/opportunities/`**`pipe_yyy`**
4. Or: use `npm run ghl:fetch` with no pipeline filter — the raw output includes pipeline IDs in each opportunity's `pipelineId` field

Add it to `.env`:
```
GHL_ACTIVE_PIPELINE_ID=your_pipeline_id_here
```

---

*See also: [GHL Read-Only Setup](ghl-readonly-setup.md) | [Live Data Architecture](live-data-architecture.md) | [Data Normalization Standard](data-normalization-standard.md)*
