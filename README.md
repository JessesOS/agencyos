# AgencyOS

**The AI-native operating hub for RT Digital.**

---

## What is AgencyOS?

AgencyOS is the central command center for RT Digital — a digital marketing and AI automation agency serving tradies, home services businesses, and SMBs across Australia.

It is not a CRM. It is not a project management tool. It is the operational brain of the agency — combining strategy, workflows, client delivery, sales, and AI-assisted execution into one coherent system.

AgencyOS is **workflow-first**. Every department, every process, every AI agent exists to help RT Digital move faster, deliver better outcomes for clients, and scale without chaos.

---

## Who is it for?

- **Jesse (CEO / Owner of RT Digital)** — command center, strategic overview, weekly reviews, AI briefings
- **The delivery team** — SOPs, GHL build checklists, launch processes, QA
- **Sales and growth** — ICPs, outreach sequences, lead qualification, offers
- **Customer success** — client health, churn risk, renewal opportunities, meeting summaries
- **AI agents** — automated briefings, risk detection, campaign strategy, prospecting

---

## What problem does it solve?

Running an AI agency without a system creates:
- Missed client risks and late churn signals
- Inconsistent delivery across GHL builds and Meta campaigns
- No single source of truth for strategy, SOPs, and priorities
- CEO spending time on ops instead of growth
- AI tools used ad hoc rather than systematically

AgencyOS fixes this by giving every part of the business a documented home, a clear workflow, and an AI agent to assist.

---

## Evolution Path

AgencyOS is built in layers. Each layer funds the next.

```
Briefing System       Observe, synthesise, flag
      ↓
Decision Queue        Prioritise, structure, recommend
      ↓
Problem-to-Action     Detect, propose, draft, queue for approval
      ↓
Human-approved        Write actions executed with full audit trail
Writeback
```

Today AgencyOS is at the transition between Briefing and Decision. The intelligence join (Sprint 13) and decision queue (Sprint 14) complete the observation layer. The next layer is human-approved problem resolution — the system prepares a proposed action and waits for Jesse's go-ahead before executing it.

**The next level is not autonomy. It is human-approved problem resolution.**

Write actions will only be enabled after: the intelligence layer is stable, the approval model is explicit, the audit trail is active, and sandbox testing is complete. No shortcuts.

See [docs/agencyos-manifesto.md](docs/agencyos-manifesto.md) and [docs/decision-impact-principle.md](docs/decision-impact-principle.md) for the full principles.

---

## MVP Scope

The MVP is designed to be useful within 24–36 hours and demo-ready for the agency owner.

**Included in MVP:**

- Agency command center dashboard (HTML prototype)
- 6 department sections: Executive, Sales, Marketing, Delivery/GHL, Customer Success, Intelligence
- Core documentation: RT Digital overview, products, ICPs, client lifecycle, delivery process, CS process
- Integration plans: GoHighLevel and Meta Business Suite
- 6 agent specifications: CEO Briefing, Client Risk, GHL Troubleshooter, Campaign Strategy, Prospecting, CS Reply
- Sample data for dashboard demonstration
- SOPs for key processes

**Not in MVP (Tier 2):**
- Live API integrations
- Real-time data pipelines
- Full multi-user auth
- Stripe billing
- Automated agent execution

---

## Folder Structure

```
agency-os/
├── README.md               — this file
├── CLAUDE.md               — AI collaboration instructions
├── docs/                   — core agency documentation
├── departments/            — one folder per department
│   ├── executive/
│   ├── sales/
│   ├── marketing/
│   ├── delivery/
│   ├── customer-success/
│   └── intelligence/
├── integrations/           — integration plans and specs
│   ├── goHighLevel/
│   ├── meta/
│   ├── google-workspace/
│   └── ...
├── SOPs/                   — standard operating procedures
├── prompts/                — reusable prompt templates
├── agents/                 — AI agent specifications
├── playbooks/              — step-by-step execution playbooks
├── app/                    — dashboard and interface files
│   ├── components/
│   ├── pages/
│   └── data/
└── sample-data/            — mock data for demos
```

---

## Tech Stack

| Layer | Tool |
|---|---|
| Dashboard prototype | HTML / CSS / JS (vanilla, no build step) |
| Documentation | Markdown |
| AI agents | Claude (Anthropic API) |
| CRM / Automation | GoHighLevel |
| Ads | Meta Marketing API |
| Workspace | Google Workspace |
| Database (future) | Supabase |
| Automation (future) | n8n / Make |

---

## Getting Started

1. Open `app/demo.html` in a browser — the AgencyOS home / navigation foyer
2. Run `npm run daily` to generate live pages from real GHL/Meta data
3. Read `docs/rt-digital-overview.md` to understand the business context
4. Review `agents/` to understand the AI agent architecture
5. Read `docs/client-scope-modes.md` to scope live pages to a specific client subset

**To generate a live briefing:**

```bash
npm install
npm run normalize          # normalize latest GHL export
npm run briefing           # run Client Risk Agent (requires ANTHROPIC_API_KEY in .env)
# output → data/live/client-risk-briefing.output.md
```

---

## Site Map

Everything starts at **`app/demo.html`** — the home page links to every other page below.

### Live — generated from real GHL/Meta data (`npm run daily`)

| Page | Built by | For |
|---|---|---|
| `app/generated/executive-summary.html` | `npm run build:exec-summary` | Leadership, partner/investor reviews |
| `app/generated/live-client-command-center.html` | `npm run build:live-ui` | Daily client review (Jesse, account owners) |
| `app/generated/decision-queue.html` | `npm run decisions:build` | Daily "what needs to change today" |
| `app/generated/problem-queue.html` | `npm run problems:build` | Approve/reject drafted client outreach |
| `app/generated/live-briefing.html` | `npm run briefing` | Deep-read risk analysis before client calls |
| `app/generated/agent-jobs.html` | `npm run jobs:daily` (or `node scripts/build-agent-jobs-dashboard.js`) | Observe the agentic job registry — what ran, when, status |
| `app/generated/client-source-of-truth-review.html` | `node scripts/build-client-source-of-truth.js` | The cleanup cockpit — verify mappings, channel coverage, contact-source confidence before trusting any other page |

All seven pages are read-only renders of normalized data or the job registry. None of them write back to GHL, Meta, or any external system, send a message, or trigger a job — they only draft, recommend, or report.

### Static — fixed concept/reference pages

| Page | Purpose |
|---|---|
| `app/index.html` | Original command-center concept/design reference |
| `app/client-command-center.html` | Original per-client deep-dive concept/design reference |
| `app/briefings.html` | Original briefing-viewer concept/design reference |
| `app/live-data-status.html` | Explains data source health and readiness checks |
| `app/content-command-center.html` | Content pipeline, approvals, distribution, repurposing — example data |

Each static page carries a banner linking to its live, generated counterpart (where one exists).

### Docs

| Doc | Purpose |
|---|---|
| `docs/agencyos-manifesto.md` | Core principles and the briefing → action evolution path |
| `docs/decision-impact-loop.md` | Logic behind the Decision Queue |
| `docs/problem-to-action-loop.md` | Detection + human-approval model behind the Problem Queue |
| `docs/client-scope-modes.md` | `active_pipeline` / `scale_clients` / `demo` scope modes |
| `docs/active-client-pipeline-only-rule.md` | Why only the Active Clients Pipeline is shown |
| `docs/meta-readonly-architecture.md` | Meta fetch/normalize/join architecture, GET-only |
| `docs/client-intelligence-join.md` | How GHL and Meta data are joined, channel-aware Meta matching |
| `docs/agencyos-audit-brief.md` | What AgencyOS is/isn't, evaluation criteria |
| `docs/rich-demo-narrative.md` | Demo walkthrough script for Rich |
| `docs/content-production-os.md` | What the Content Production OS is, inputs/outputs, human approval model |
| `workflows/content-production-workflow.md` | Insight → Idea → ... → Publish → Repurpose → Measure → Learn loop |
| `workflows/weekly-content-planning.md` | Weekly content planning ritual |
| `docs/google-ads-readiness.md` | Google Ads readiness layer — architecture only, no live connection yet |
| `docs/agentic-cron-system.md` | Agentic job model — Read → Reason → Draft → Queue → Approve, safety model |
| `docs/theme-system.md` | `theme-current` visual system, shared tokens, rollback, alternate-theme structure |
| `docs/client-source-of-truth-hardening.md` | Confirmed vs. inferred vs. proxy data model, how to verify a client |

**Meta coverage is channel-aware.** Not every Scale client runs Meta — some are Google Ads only, some have page access but no ad account. `data/meta-client-map.local.json` (gitignored) declares each client's actual channels (`meta`, `google`, or both). Google-only Scale clients are never treated as a "missing Meta mapping" problem — see [docs/client-intelligence-join.md](docs/client-intelligence-join.md).

**Google Ads is a readiness layer, not a live integration yet.** The schema, normalizer, and intelligence-join fields exist (`google_required`, `google_matched`, `google_status_flag`, `google_ads_customer_id`), but there is no live Google Ads connection, no OAuth flow, and no credentials anywhere in this repo. Meta-only clients are never treated as missing Google — see [docs/google-ads-readiness.md](docs/google-ads-readiness.md).

**Scheduled work runs through the job registry, not a second pipeline.** `npm run jobs:daily` runs every `cadence: "daily"` job in `data/jobs/agencyos-jobs.example.json`, in order — but every job dispatches to the *same* existing scripts `npm run daily` already uses (`fetch-ghl-pipeline.js`, `build-decision-queue.js`, etc.). There is one source of truth for what each step does; the registry only adds structure (ownership, risk level, approval requirements, run logs) around it. No job can write to an external system — `writeback_allowed` is hard-enforced as `false` in code, not just convention. See [docs/agentic-cron-system.md](docs/agentic-cron-system.md).

---

## How to Use AgencyOS Daily

### Morning (10–15 min)
1. Open `app/index.html` — scan the alert banner and KPIs
2. Run the CEO Briefing Agent prompt (`agents/ceo-briefing-agent.md`) with current data
3. Review `sample-data/current-priorities.json` — confirm top 3 actions for today
4. Check `sample-data/client-risks.json` — any new or escalated risks?
5. Confirm delivery standup is posted by the team

### During the day
- Update task statuses in `sample-data/tasks.json` as work completes
- Log new blockers in `sample-data/current-priorities.json`
- Use the Client Command Center (`app/client-command-center.html`) for deep client context before any call or outreach
- Draft client messages via the CS Reply Agent (`agents/cs-reply-agent.md`)

### End of day (5 min)
- Update `current-priorities.json` → `end_of_day_review` with what changed, what slipped, what follows up tomorrow

### Weekly (Monday morning)
- Run the Client Risk Review workflow (`workflows/client-risk-review.md`)
- Run the GHL Client Pipeline Review (`workflows/ghl-client-pipeline-review.md`)
- Update the Executive department overview with current KPIs and decisions

---

## Sprint History

### Sprint 1 — Scaffold (Completed)
*Goal: Create the foundation — architecture, docs, agents, dashboard.*

- README.md and CLAUDE.md
- Core docs: RT Digital overview, products, ICPs, client lifecycle, delivery, CS process
- 6 department overviews (Executive, Sales, Marketing, Delivery, CS, Intelligence)
- Integration plans: GoHighLevel and Meta
- 6 agent specs: CEO Briefing, Client Risk, GHL Troubleshooting, Campaign Strategy, Prospecting, CS Reply
- Sample data: clients, campaigns, pipeline
- `app/index.html` — command center dashboard

### Sprint 2 — Active Operating Layer (Completed)
*Goal: Turn the scaffold into a practical daily operating system for active clients.*

**Data model improvements:**
- `sample-data/clients.json` — full active client model with GHL/Meta status, tasks, blockers, meeting summaries, owner actions
- `sample-data/tasks.json` — all open tasks across clients and internal ops
- `sample-data/client-risks.json` — risk register with severity, MRR at risk, escalation status
- `sample-data/team.json` — team members, roles, capacity, and client ownership
- `sample-data/current-priorities.json` — today's priorities, decisions, blockers, EOD review
- `sample-data/active-pipeline.json` — enriched deal data with ICP scores and sources

**New documentation:**
- `docs/active-client-pipeline.md` — lifecycle stages, health scoring, blocker tracking, escalation logic
- `docs/ghl-readiness-checklist.md` — Phase 1 manual standards, Phase 2 API pre-conditions, data category mapping

**Workflows:**
- `workflows/daily-agency-review.md` — morning, during-day, and EOD rhythm
- `workflows/client-risk-review.md` — weekly risk scan process
- `workflows/delivery-standup.md` — async delivery team alignment
- `workflows/customer-success-check-in.md` — CS cadence and message drafting
- `workflows/ghl-client-pipeline-review.md` — weekly GHL health review per sub-account

**New interfaces:**
- `app/client-command-center.html` — per-client deep dive with stage indicator, health stats, GHL/Meta status, tasks, AI recommendations, suggested messages

**GHL integration layer:**
- `integrations/goHighLevel/active-client-pipeline-sync.md` — field mapping, sync schedule, alert logic, error handling, implementation checklist

**Navigation:**
- `app/index.html` — updated sidebar with Operations section linking to all Sprint 2 pages

### Sprint 3 — Demo Ready (Completed)
*Goal: Make AgencyOS demo-ready for a 10-minute presentation to Rich at RT Digital.*

**Demo assets:**
- `app/demo.html` — demo landing page with hero stats, suggested demo flow, and links to all key assets
- `docs/demo-script-for-rich.md` — full 10-minute demo script with opening framing, walkthrough notes, objection responses, and closing line

**Strategy and planning:**
- `docs/business-case.md` — current pain points, expected benefits, MVP vs future vision, risks of overbuilding, 30-day rollout
- `docs/sprint-3-roadmap.md` — 7-day, 30-day, and 90-day plan; what to integrate first, what to leave; success metrics

### Sprint 4 — Live Data Intake MVP (Completed)
*Goal: Build the infrastructure for real data to flow into AgencyOS — normalization pipeline, agent runtime, and live data status.*

**Data architecture:**
- `docs/live-data-architecture.md` — intake architecture, data modes (mock → live), consumption patterns
- `docs/data-normalization-standard.md` — canonical client JSON schema, confidence levels, null handling, schema versioning
- `docs/agent-runtime-model.md` — 6-level agent maturity ladder, tool permissions, non-negotiable approval points

**Normalization pipeline:**
- `data/live/raw-ghl-pipeline.example.json` — example GHL export (6 clients + Meta campaign data, safe to commit)
- `scripts/normalize-ghl-pipeline.js` — transforms GHL export into normalized AgencyOS client schema (`npm run normalize`)

**Client Risk Agent (Level 2 — file agent):**
- `scripts/run-client-risk-briefing.js` — reads normalized data, calls Claude API, writes briefing to file (`npm run briefing`)
- `agents/runtime/client-risk-agent-example.md` — how to run the agent, calibration notes, prompt architecture
- `data/live/client-risk-briefing.example.md` — example agent output

**Interface:**
- `app/live-data-status.html` — data source health, normalization stats, quality checks, integration roadmap

### Sprint 5A — GHL Read-Only Data Pipe (Completed)
*Goal: Build a real GHL data pipe using the official Private Integration Token. No browser token scraping, no internal APIs, no writebacks.*

**Setup documentation:**
- `docs/ghl-readonly-setup.md` — how to find Location ID, create a Private Integration Token, select read-only scopes, place secrets in .env, test connection, and troubleshoot

**Scripts:**
- `scripts/test-ghl-connection.js` — validates credentials with a single lightweight GET request; never prints the token (`npm run ghl:test`)
- `scripts/fetch-ghl-pipeline.js` — fetches all open opportunities via `GET /opportunities/search`, resolves stage names via `GET /opportunities/pipelines`, writes `data/live/ghl-pipeline.raw.live.json` (`npm run ghl:fetch`)

**Normalizer updates:**
- `scripts/normalize-ghl-pipeline.js` — now supports live API format: detects whether input is example-file format (flat `custom_fields` object) or real API format (camelCase + `customFields` array), converts automatically; `live` mode reads `ghl-pipeline.raw.live.json`

**Security:**
- `.env.example` updated: `GHL_API_KEY`/`GHL_AGENCY_ID` replaced with `GHL_LOCATION_ID`/`GHL_PRIVATE_INTEGRATION_TOKEN`
- `.gitignore` updated: `*.raw.live.json` added (raw live fetch output stays local only)
- All fetch scripts use HTTP GET only — no write requests ever

**Full pipeline when configured:**
```bash
npm run ghl:test    # verify token (safe)
npm run ghl:fetch   # pull live data from GHL
npm run normalize   # transform into AgencyOS schema (set DATA_MODE=live in .env)
npm run briefing    # generate Client Risk Briefing
```

### Sprint 5A Refinement — Active Clients Pipeline Only Rule (Completed)
*Goal: Enforce a strict data boundary — AgencyOS processes only clients in the designated Active Clients Pipeline. Excludes leads, prospects, churned clients, test records, and archived contacts.*

**New documentation:**
- `docs/active-client-pipeline-only-rule.md` — full policy: what counts as active, what gets excluded, how the boundary is enforced at each layer, how to find your pipeline ID

**Script updates:**
- `scripts/fetch-ghl-pipeline.js` — `GHL_ACTIVE_PIPELINE_ID` env var adds `pipelineId` query param to every page fetch; secondary client-side filter runs as belt-and-braces safety check; raw output envelope records whether filter was applied
- `scripts/normalize-ghl-pipeline.js` — `applyPipelineFilter()` exclusion logic: removes churned stages, closed statuses, test record name patterns, wrong pipeline, missing pipeline ID (quarantine); excluded records written to `data/live/excluded-records.json`
- `scripts/run-client-risk-briefing.js` — system prompt now includes explicit SCOPE block: "Only assess clients from the Active Clients Pipeline"

**Example data:**
- `data/live/excluded-records.example.json` — example of what excluded and quarantined records look like with reason codes

**Config:**
- `.env.example` — `GHL_ACTIVE_PIPELINE_ID` placeholder added
- `.gitignore` — `data/live/excluded-records.json` added (contains real exclusion data)

**Interface updates:**
- `app/live-data-status.html` — Active Clients Pipeline Boundary section with filter configured/not configured, included/excluded/quarantine counts
- `app/briefings.html` — meta-bar note: "Active Clients Pipeline only — prospects, archived, and churned records excluded"

**Documentation updates:**
- `docs/ghl-readonly-setup.md` — "Active Clients Pipeline Only" section added
- `docs/live-data-architecture.md` — core data boundary section added

### Sprint 5B — Operational Briefing System (Completed)
*Goal: Turn the Client Risk Agent output into a proper operational system with a briefing viewer, operating standards, and quality controls.*

**Briefing interface:**
- `app/briefings.html` — polished dark-mode briefing viewer with embedded example briefing, status strip, approval warning, draft messages, recommended actions table, and quick links

**Operating documentation:**
- `docs/briefing-operating-system.md` — how briefings fit the daily rhythm, who reads them, decision categories, human approval model, post-briefing actions, connected workflows
- `docs/briefing-quality-standard.md` — quality criteria (clear, specific, ranked, grounded, no invented facts, Australian tone, max 3 critical flags), quality checklist, common failures and fixes, calibration guide

**Output standard:**
- `agents/runtime/client-risk-briefing-output-standard.md` — exact 8-section format every briefing must follow: Executive Summary, Critical Risks, Watchlist, Recommended Actions, Healthy Clients, Draft Messages, Data Gaps, Human Approval Required

**Agent prompt improvements:**
- `scripts/run-client-risk-briefing.js` — updated system prompt with explicit guardrails block, numbered output sections, specific signal format requirements (actual vs target numbers), draft message labelling, max_tokens raised to 3,500
- `package.json` — added `npm run briefing` as canonical alias for `npm run risk-briefing`

---

## How to Run the Demo

**Setup (2 minutes before):**
1. Open `app/demo.html` in a browser — this is the start point
2. Open `app/index.html` in a second tab
3. Open `app/client-command-center.html` in a third tab
4. Read `docs/demo-script-for-rich.md` — especially the opening framing and objection responses

**Presentation flow:**
1. **`app/demo.html`** — introduce what AgencyOS is and the demo structure (30 sec)
2. **`app/index.html`** — alert banner, KPIs, client health table, AI recommendations (2 min)
3. **`app/client-command-center.html`** — click Pristine first (at-risk), then Sharp Edge (expansion), then Breezy (best performer) (3 min)
4. Explain the daily workflow rhythm and GHL readiness approach verbally (2 min)
5. Business case and next steps conversation (2.5 min)

**Total: ~10 minutes**

---

### Sprint 6 — Live UI Wiring (Completed)
*Goal: Make the AgencyOS UI reflect live normalized data without committing real client information.*

**The problem:** After Sprint 5A/5B the GHL fetch, normalization, and briefing were working, but the dashboards still showed static example data (Pristine, Sharp Edge, GreenThumb etc). Real client data can't be committed to git, and `file://` URLs block browser fetches of local JSON.

**The solution:** A build script that reads local gitignored data and generates self-contained HTML previews, also gitignored.

**New script:**
- `scripts/build-live-dashboard.js` — reads `active-clients.normalized.json` + `client-risk-briefing.output.md`, generates two HTML files (`npm run build:live-ui`)

**Generated pages (gitignored — never committed):**
- `app/generated/live-briefing.html` — rendered live briefing with markdown converted to HTML, human approval banner, active pipeline notice, source timestamp
- `app/generated/live-client-command-center.html` — client cards from live normalized data: name, stage, health score, MRR, last contact, renewal risk, confidence, data gaps, Meta status

**Safety:**
- `app/generated/` and `data/rendered/` added to `.gitignore`
- Every generated page has a "LIVE LOCAL PREVIEW" banner and an explicit "do not commit or share" notice
- No API keys or secrets in any generated file
- Build script is read-only — no API calls, no writes to GHL

**Interface updates:**
- `app/briefings.html` — live UI panel with full command sequence and direct links to generated pages
- `app/live-data-status.html` — Step 5 added to GHL pipe command sequence; Live Local UI section with links

**Documentation:**
- `docs/live-data-architecture.md` — explains static demo pages vs live generated pages; why HTML generation is safer than browser JSON fetch; safety rules

**Full pipeline (live mode):**
```bash
npm run ghl:fetch        # pull from GHL Active Clients Pipeline
npm run normalize        # transform (requires GHL_DATA_MODE=live in .env)
npm run briefing         # run Client Risk Agent
npm run build:live-ui    # generate app/generated/*.html
open app/generated/live-briefing.html
open app/generated/live-client-command-center.html
```

---

### Sprint 7 — Daily Operating Run Command (Completed)
*Goal: Collapse the full AgencyOS live loop into a single morning command.*

**New script:**
- `scripts/run-daily-agencyos.js` — runs the full 5-step sequence, prints a structured summary, opens generated pages in browser automatically (macOS)

**Sequence run by `npm run daily`:**
1. Test GHL connection
2. Fetch GHL Active Clients Pipeline (local pipeline filter via stage lookup)
3. Normalize data (`GHL_DATA_MODE=live`)
4. Generate Client Risk Briefing (Claude API)
5. Build live HTML preview pages → opens automatically

**Output format:**
```
═══════════════════════════════════════════════════════
  AgencyOS — Daily Operating Run
  Tuesday, 1 July 2026 at 08:14 am AEST
═══════════════════════════════════════════════════════

  Step 1/5  GHL Connection Test
  ✓  GHL connection verified

  Step 2/5  Fetch GHL Active Clients Pipeline
  ✓  Live data fetched
     Included: 8 (active pipeline)  |  Excluded: 4

  Step 3/5  Normalize Data
  ✓  8 active client(s) normalized

  Step 4/5  Generate Client Risk Briefing
  ✓  Briefing generated

  Step 5/5  Build Live Preview Pages
  ✓  Live preview pages generated

  ⚠  HUMAN REVIEW REQUIRED
  No actions have been taken in GHL, Meta, or any live system.
```

**New documentation:**
- `docs/daily-agencyos-ritual.md` — full operating ritual: when to run, what to review, what decisions it supports, what it does not do, human approval rules, morning/day/EOD rhythm

**Interface updates:**
- `app/demo.html` — Daily AgencyOS Ritual card (Sprint 7 badge)
- `app/briefings.html` — live UI panel updated: `npm run daily` is now the primary command

**package.json:**
```bash
npm run daily   # full daily operating loop
```

---

### Sprint 10 — Meta Ads Read-Only Intelligence Layer (Completed)

**Theme:** Architecture and normalisation for Meta Ads campaign performance data.

No live Meta API connection yet — this sprint establishes the full data model, normaliser, agent spec, and risk signal library so Phase 3 (live fetch) can be wired in cleanly.

**What was built:**

- `docs/meta-readonly-architecture.md` — full architecture: why Meta is next, required scopes, API endpoints, field reference, client mapping strategy, what outputs should look like, and what must never happen without approval
- `data/live/meta-ads.raw.example.json` — realistic example raw Meta API payload (5 example clients, multiple campaigns, ad set statuses, insights data)
- `data/live/meta-ads.normalized.example.json` — example normalised schema: CPL, CTR, frequency, risk flags, performance status, data confidence per campaign
- `scripts/normalize-meta-ads.js` — normaliser: reads raw example or live file, maps client accounts via `data/meta-client-map.json`, detects 15 risk signals, scores confidence, writes `meta-ads.normalized.json`
- `data/meta-client-map.json` — committed config file mapping Meta ad account IDs to GHL client IDs and agreed CPL targets (no secrets)
- `agents/campaign-performance-agent.md` — full agent spec: role, data access, 7-section output format, guardrails, approval rules. Explicitly no campaign edits, no budget changes, no client messages
- `docs/meta-ads-risk-signals.md` — 15 risk signal definitions with severity levels, what each means, what it doesn't mean, and recommended internal actions
- `package.json` — `meta:normalize` command added

**Key safety constraints:**
- No live Meta API call implemented
- No campaign creation, editing, or pausing
- No budget changes
- No client messaging
- `META_DATA_MODE=live` fails loudly with clear instructions until `scripts/fetch-meta-ads.js` is built in Phase 3
- Example files committed; live normalised output is gitignored

**To run the example normalisation:**
```bash
# META_DATA_MODE=example in .env (default)
npm run meta:normalize
```

**Phase 3 (next) — live Meta fetch:**
1. Create `scripts/fetch-meta-ads.js` using the Meta Marketing API (`/me/adaccounts`, `/{campaign-id}/insights`)
2. Add `META_ACCESS_TOKEN` and `META_BUSINESS_ID` to `.env`
3. Set `META_DATA_MODE=live` — the normaliser will pick up the live raw file automatically
4. Integrate `meta-ads.normalized.json` into the client risk briefing prompt

---

### Sprint 11 — Environment Mode Hardening (Completed)

**Theme:** Separate integration-specific data modes so GHL can run live while Meta stays on example data.

**Problem solved:** With a single `DATA_MODE=live` in `.env` and `override: true` in dotenv, shell env vars couldn't override it. Testing Meta example mode required editing `.env` by hand.

**Solution:** Integration-specific mode variables with a clear resolution order.

**Changes:**

- `.env.example` — added `GHL_DATA_MODE` and `META_DATA_MODE` with documentation
- `scripts/normalize-ghl-pipeline.js` — resolves mode as `GHL_DATA_MODE || DATA_MODE || 'mock'`
- `scripts/normalize-meta-ads.js` — resolves mode as `META_DATA_MODE || DATA_MODE || 'example'`
- `scripts/run-daily-agencyos.js` — prints both `GHL data mode` and `Meta data mode` in config check
- `docs/live-data-architecture.md` — Data Modes section rewritten to explain the three-layer resolution
- `README.md` — all `DATA_MODE` references updated to integration-specific equivalents

**Recommended `.env` setup:**
```
GHL_DATA_MODE=live       # reads live GHL data from ghl:fetch
META_DATA_MODE=example   # reads example Meta data (no credentials needed)
DATA_MODE=mock           # global fallback for any script without a specific var
```

**Commands (no .env changes needed between runs):**
```bash
npm run normalize        # GHL: live
npm run meta:normalize   # Meta: example
npm run daily            # GHL: live, Meta normalizer not yet in daily loop
```

---

### Sprint 12 — Meta Live Fetch Readiness (Completed)

**Theme:** Build the live Meta Ads fetch layer — read-only only, no write actions.

**What was built:**

- `docs/meta-live-fetch-readiness.md` — full guide: how live data enters AgencyOS, required permissions, token setup path, expected raw output schema, safety model, current limitations, what is intentionally not implemented, and how to activate once the token is available
- `scripts/test-meta-connection.js` — read-only connection test that validates the access token, calls `GET /me/adaccounts`, tests access to any named accounts in `META_AD_ACCOUNT_IDS`, and prints results without printing secrets
- `scripts/fetch-meta-ads.js` — live fetch script: requires `META_DATA_MODE=live`, validates token and account IDs, loops through each account fetching campaigns, insights (MTD), and ad set statuses via HTTP GET only. Writes `data/live/meta-ads.raw.live.json`
- `scripts/normalize-meta-ads.js` — updated loud fail: if `META_DATA_MODE=live` and raw file is missing, prints step-by-step fix instructions
- `docs/meta-ads-risk-signals.md` — new section: how live data affects each signal, which signals are only meaningful with live data (rising CPL, real frequency, spend vs zero leads), and the cross-system `NO_ACTIVE_META_CAMPAIGN` signal that requires both GHL and Meta to be live
- `.env.example` — added `META_AD_ACCOUNT_IDS` placeholder with setup comment
- `package.json` — `meta:test` and `meta:fetch` commands added

**Key safety constraints:**
- HTTP GET only — no write endpoint is called anywhere in fetch or test scripts
- `META_DATA_MODE=live` required before any API call — fails loudly otherwise
- Token checked for presence only — never printed or logged
- No campaign creation, editing, pausing, or budget changes
- Live output gitignored — never committed

**How to use once the Meta token is ready:**

```bash
# 1. Add to .env:
#    META_ACCESS_TOKEN=your_system_user_token
#    META_BUSINESS_ID=your_business_id
#    META_AD_ACCOUNT_IDS=act_123456789,act_987654321
#    META_DATA_MODE=example  ← keep example until test passes

# 2. Verify connection (META_DATA_MODE=example is fine for this step):
npm run meta:test

# 3. Switch to live and fetch:
#    META_DATA_MODE=live
npm run meta:fetch

# 4. Normalize:
npm run meta:normalize

# 5. Check output:
cat data/live/meta-ads.normalized.json | head -60
```

**What still needs to be done for full live Meta intelligence:**
- Add `META_ACCESS_TOKEN` and `META_AD_ACCOUNT_IDS` to `.env` with real values
- Update `data/meta-client-map.json` with real `meta_ad_account_id` values per client
- Update `scripts/run-client-risk-briefing.js` to read `meta-ads.normalized.json` alongside GHL data
- Add `npm run meta:fetch` to the daily run sequence in `scripts/run-daily-agencyos.js`

---

### Sprint 13 — Meta + GHL Intelligence Join (Completed)

**Theme:** Join normalized GHL client data with Meta Ads campaign data so AgencyOS can identify risk from both delivery health and campaign performance.

**What was built:**

- `scripts/build-client-intelligence.js` — reads `active-clients.normalized.json` + `meta-ads.normalized.json` (if present) + `data/meta-client-map.json`, joins by `client_id` or account ID map, derives delivery risk flags from GHL signals, aggregates campaign risk flags from Meta, computes a `combined_risk_level` per client, writes `data/live/client-intelligence.normalized.json`
- `scripts/run-client-risk-briefing.js` — updated to prefer `client-intelligence.normalized.json` as primary context. Falls back to `active-clients.normalized.json` if intelligence file not built. Prompt now includes `campaign_summary`, `campaign_risk_flags`, `delivery_risk_flags`, and `combined_risk_level` per client
- `scripts/build-live-dashboard.js` — client cards now show Meta campaign panel when intelligence file is present: spend MTD, total leads, avg CPL, campaign count, overall performance status, top risk flag. Combined risk level shown per card. Degrades gracefully if no intelligence file
- `scripts/run-daily-agencyos.js` — expanded from 6 to 8 steps: Step 4 (defensive Meta normalize, example mode), Step 5 (intelligence join). Meta normalize warning instead of failure if data is missing. All step counters updated
- `docs/client-intelligence-join.md` — full documentation: matching strategy, risk scoring logic, output schema, known limitations, safety model, what changes when Meta goes live
- `package.json` — `intelligence:build` command added

**Risk scoring:**
- Delivery risk flags from GHL: urgent stage, low health score, days since contact, renewal risk, missing MRR/owner
- Campaign risk flags from Meta normalization (15-signal library)
- `combined_risk_level` = worst severity across both sources: critical / at_risk / watch / healthy

**Current state:**
- GHL: live (real active client data)
- Meta: example mode (realistic but fake data)
- Join match rate: 0 of 3 live clients matched — update `data/meta-client-map.json` with real account IDs to enable joins

**Commands:**
```bash
npm run intelligence:build   # join GHL + Meta, write client-intelligence.normalized.json
npm run daily                # runs all 8 steps including Meta normalize + intelligence join
```

---

### Sprint 14 — Decision Impact Loop (Completed)

**Theme:** Turn client intelligence into a daily decision queue — specific, prioritised, actionable items that tell Jesse and the team exactly what to decide or do each morning.

**What was built:**

- `scripts/build-decision-queue.js` — reads `client-intelligence.normalized.json` (or fallback to `active-clients.normalized.json`) + `client-risk-briefing.output.md`; derives 10 decision types from delivery risk flags, campaign risk flags, and data quality gaps; writes `data/live/decision-queue.output.json` and `app/generated/decision-queue.html`
- `scripts/run-daily-agencyos.js` — expanded from 8 to 9 steps; Step 7 (decision queue build) inserted after briefing and before live UI; decision queue page added to auto-open set
- `package.json` — `decisions:build` command added
- `app/demo.html` — Decision Queue card added (Sprint 14 badge, red accent)
- `docs/decision-impact-loop.md` — full documentation: decision types, schema, priority calibration, safety model, what changes as data improves, current output
- `docs/rich-demo-narrative.md` — new section 7: "What decision does this change tomorrow morning?" — traces the direct effect of each data action on the next day's queue

**Decision types detected:**

| Type | Priority |
|---|---|
| `urgent_client_risk` | Urgent |
| `combined_delivery_campaign_risk` | High |
| `no_recent_contact_live_client` | High/Medium |
| `no_recent_contact_active_build` | High/Medium |
| `high_value_low_confidence` | High |
| `missing_mrr` | High/Medium |
| `missing_service_package` | Medium |
| `missing_go_live_date` | Medium |
| `missing_meta_mapping` | Medium |
| `no_meta_mappings_configured` | Medium |

**Current state (2026-06-30):**
- 9 decision items generated from 3 live GHL clients
- 0 urgent, 1 high (Ben Baker — 27 days no contact in building stage), 8 medium
- Main gaps: all 3 clients missing Meta account mapping; Ben Baker missing MRR

**Commands:**
```bash
npm run decisions:build   # build decision queue from current intelligence data
npm run daily             # full 9-step run — includes decision queue automatically
```

---

### Sprint 15 — First Problem-to-Action Loop: Stale Client Contact Recovery (Completed)

**Theme:** The first bounded problem-solving loop. Detects live clients with stale contact, gathers evidence, proposes a recovery action, and drafts an internal task and client message — all queued for human approval. Nothing sent or created automatically.

**What was built:**

- `scripts/build-problem-queue.js` — reads `client-intelligence.normalized.json` (or fallback to `active-clients.normalized.json`); detects clients in `live` or `recently_launched` stage with 14+ days no contact; builds evidence record per client; generates draft internal task and draft client check-in message; writes `data/live/problem-queue.output.json` and `app/generated/problem-queue.html`
- `scripts/run-daily-agencyos.js` — expanded from 9 to 10 steps; Step 8 (problem queue build) inserted after decision queue; problem queue page added to auto-open set
- `package.json` — `problems:build` command added
- `app/demo.html` — Problem Queue card added (Sprint 15 badge, purple accent)
- `docs/problem-to-action-loop.md` — full documentation: why this exists, detection criteria, what is produced per problem, what is not automated, draft-only approval model, how future writeback could work safely
- `agents/stale-client-contact-agent.md` — full agent spec: role, data access, detection criteria, output structure, draft task rules, draft message rules, guardrails, approval rules, future extensions

**Problem type: `stale_contact_14_days`**

| Criterion | Value |
|---|---|
| Target stages | `live`, `recently_launched` |
| Threshold | 14+ days since last contact |
| Priority | Medium (14–29d) → High (30–44d) → Urgent (45d+) |
| Output | Draft task + draft message, pending human review |

**Current state (2026-06-30):**
- 1 problem detected: Troy Rudoll / Patriot Homes — live, 28 days silent, medium priority
- Draft task: "Follow up with Patriot Homes — 28 days since last contact"
- Draft message: personal check-in ready for Jesse to edit and send from GHL
- Ben Baker and Bruce Chaplin not flagged — they are in building/onboarding stages, not live

**Safety model:**
- No GHL writeback of any kind
- No messages sent automatically
- No tasks created automatically
- `human_approval_required: true` on every item, every run
- All output files are gitignored

**Commands:**
```bash
npm run problems:build   # run problem queue independently
npm run daily            # full 10-step run — includes problem queue automatically
```

---

### Sprint 16 — Content Production OS (Completed)

**Theme:** Content development, production, repurposing, and distribution as a first-class AgencyOS operating layer — planning, approvals, production visibility, and performance learning. Not auto-posting, not a replacement for human creative direction.

**What was built:**

- `docs/content-production-os.md` — what the content layer is, why it matters, how it fits into AgencyOS, inputs/outputs, the human approval model, and how it ties to sales, campaigns, client education, onboarding, and retention
- `data/content/content-pipeline.example.json` — example content items covering every pipeline status (idea → archived), schema reference for a future live pipeline; demo data only, no real client claims
- `workflows/content-production-workflow.md` — the full Insight → Idea → Brief → Script → Production → Edit → Approval → Publish → Repurpose → Measure → Learn loop, with owner/input/output/approval gate/failure mode per stage
- `workflows/weekly-content-planning.md` — weekly ritual: review priorities, sales objections, client questions, campaign performance, Decision Queue / Problem Queue themes; choose weekly themes; assign production; approve distribution; review prior performance
- `agents/content-strategy-agent.md` — advisory agent: business context → content themes, priorities, campaign angles, audience education and sales enablement ideas. Never publishes.
- `agents/scriptwriting-agent.md` — draft-only agent: short-form scripts, VSL outlines, founder-led content, case study scripts, ad creative, client education and onboarding scripts. Requires human approval before use.
- `agents/repurposing-agent.md` — draft-only agent: one core asset → LinkedIn post, Skool post, email, short-form clips, ad hooks, landing page bullets, sales talking points, internal training notes. No publishing.
- `agents/distribution-agent.md` — advisory agent: recommends where/when/format/CTA to publish and what to hold for approval. No auto-posting, no platform API access.
- `app/content-command-center.html` — static/demo Content Command Centre: weekly themes, content pipeline (kanban), approvals needed, distribution queue, repurposing opportunities, performance signals. "Static concept page" banner.
- `app/demo.html` — Content Command Centre card added (Static / Concept)
- `package.json` — `open:content` command added

**Safety model:**
- No auto-posting, no scheduling, no platform API access from any agent in this layer
- No agent can send a message or publish content
- Example data only — no real client case studies, no unsupported claims, no fabricated results
- Every pipeline item requires explicit human approval before `scheduled`/`published`

**Commands:**
```bash
npm run open:content   # open the Content Command Centre + content docs
```

---

### Sprint 17 — Google Ads Readiness Layer (Completed)

**Theme:** Phase 1 readiness for Google Ads as AgencyOS's second paid channel — schema, normalizer, and channel-aware intelligence-join fields, mirroring the Meta architecture. No live API credentials, no OAuth flow, no developer token, no live fetch.

**What was built:**

- `docs/google-ads-readiness.md` — why Google Ads is the next channel layer, why Google-only clients must not be treated as missing Meta (and vice versa), what credential setup a future live sprint would need, `google_ads_customer_id` as the join key, full safety model
- `data/live/google-ads.raw.example.json` — example raw Google Ads payload (3 customers, 4 campaigns covering healthy/high-spend-low-conversions/paused/no-conversions scenarios). Example only — no real customer IDs, no live API call.
- `data/live/google-ads.normalized.example.json` — committed reference output showing what the normalizer produces
- `scripts/normalize-google-ads.js` — normalizes the example file into `customer_id`, `customer_name`, `campaign_id`, `campaign_name`, `campaign_status`, `spend`, `impressions`, `clicks`, `conversions`, `cost_per_conversion`, `risk_flags`, `risk_flag_details`. `GOOGLE_DATA_MODE=live` fails loudly — not implemented this sprint.
- `scripts/build-client-intelligence.js` — adds `google_required`, `google_matched`, `google_status_flag`, `google_ads_customer_id` to every client intelligence record. Optionally joins `data/live/google-ads.normalized.json` if present; works correctly when it isn't (no live fetch exists). The only actionable Google flag in this phase is a missing customer ID — an unmatched campaign is never flagged, since there's no live connection to expect a match from.
- `scripts/build-live-dashboard.js` — client cards show Google channel status (required/not required, matched/pending) neutrally — Google-only clients never see a Meta warning, and "pending" (no live connection yet) is never shown as an error
- `scripts/build-decision-queue.js` — new `missing_google_customer_id` decision item, low priority, fires only when `google_required` is true and `google_ads_customer_id` is absent — never fires for unmatched campaign data

**Safety model:**
- No OAuth flow, no developer token, no refresh token — none exist anywhere in this repo
- No live Google Ads API call is made or attempted
- `GOOGLE_DATA_MODE=live` is an explicit, loud failure — not a silent no-op
- No campaign mutation, no budget mutation — read-only on every channel, on principle
- Example data only — no real client names, no real customer IDs

**Commands:**
```bash
node scripts/normalize-google-ads.js          # GOOGLE_DATA_MODE defaults to example
GOOGLE_DATA_MODE=example node scripts/normalize-google-ads.js   # explicit override
npm run intelligence:build                    # picks up Google fields automatically
```

---

### Sprint 18 — Agentic Cron / Scheduled Agent Layer (Completed)

**Theme:** Formalises AgencyOS as a scheduled-agent operating system — a structured job registry where every job follows Read → Reason → Draft → Queue → Human Approval, with ownership, risk level, and audit logging. Consolidates with the existing daily pipeline rather than duplicating it: every job dispatches to the same scripts `npm run daily` already uses.

**What was built:**

- `docs/agentic-cron-system.md` — what an agentic cron job is and how it differs from a normal one, the Read → Reason → Draft → Queue → Approve model, why no writeback is allowed yet, how scheduled agents are observed and audited, and what "scheduled" does (and doesn't) mean in this sprint — no real OS-level cron is installed
- `data/jobs/agencyos-jobs.example.json` — 12 job definitions (9 daily-cadence prerequisite-ordered, 3 weekly) with `job_id`, `agent`, `schedule`, `cadence`, `inputs`, `outputs`, `owner`, `approval_required`, `writeback_allowed`, `risk_level`, `last_run`/`last_status`, `failure_policy`, `escalation_policy`. Every job has `writeback_allowed: false`.
- `scripts/run-agent-job.js` — runs a single job by `job_id`. Hard-refuses any job with `writeback_allowed: true` (code-enforced, not just a registry convention) and cross-checks every command against a fixed allowlist of existing, already-reviewed scripts before running anything. Logs every run to `data/jobs/runs/` (gitignored). Never opens a browser, sends a message, posts content, or mutates an external system.
- `scripts/run-agentic-daily.js` — a thin, registry-driven sequencer: runs every `cadence: "daily"` job in registry order via `run-agent-job.js`. Deliberately *not* a second implementation of the pipeline — `npm run daily` (`run-daily-agencyos.js`) remains the original hand-sequenced script; this one reuses the exact same underlying scripts through the registry, so there's one source of truth for what each step does.
- `scripts/jobs-list.js` — read-only listing of every registered job, grouped by cadence
- `scripts/build-agent-jobs-dashboard.js` — builds `app/generated/agent-jobs.html`, a generated, read-only observation dashboard (job name, agent, cadence, owner, last status, approval required, risk level, outputs, next manual review). Nothing on the page is clickable in a way that triggers an action.
- `package.json` — `jobs:list`, `jobs:daily`, `jobs:run` commands added

**Consolidation, not duplication:** the daily-cadence jobs in the registry were extended beyond the spec's example list to include the missing prerequisite steps (`ghl-sync`, `client-intelligence-build`, `live-dashboard-build`) so that `npm run jobs:daily` produces the exact same outputs as `npm run daily` — both call the same scripts in the same dependency order, just through different entry points.

**Safety model:**
- `writeback_allowed: false` on every job — enforced in `run-agent-job.js`, independent of what the registry file claims
- Commands are cross-checked against a fixed allowlist of existing scripts — an unknown command is refused, not attempted
- No job opens a browser window, sends an email/message, posts content, or mutates any CRM, campaign, or budget
- No real OS-level cron, scheduler, or recurring trigger is installed by this sprint — `schedule`/`cadence` are descriptive metadata only, every job runs manually/on-demand
- No secrets in the job registry; scripts read `.env` the same way every existing script already does
- `data/jobs/runs/` (run logs) is gitignored — local execution history only

**Commands:**
```bash
npm run jobs:list                              # list every registered job
npm run jobs:daily                              # run all daily-cadence jobs in order + rebuild the dashboard
npm run jobs:run -- daily-executive-briefing     # run a single job by ID
node scripts/build-agent-jobs-dashboard.js       # rebuild the jobs dashboard directly
```

---

### Sprint: Client Source-of-Truth Hardening (Completed)

**Theme:** This is the layer that makes AgencyOS trustworthy. A trace of one client's `last_contact` field found AgencyOS was treating `opportunity.updatedAt` as confirmed client contact — a proxy presented as a fact. This sprint doesn't just fix that one field (already corrected — see [Client Intelligence Join](docs/client-intelligence-join.md)); it generalises the principle across the whole client record: every fact on a client card is now labelled by how sure AgencyOS actually is of it — confirmed, mapped, inferred, proxy, or missing — instead of everything looking equally certain.

**What was built:**

- `scripts/normalize-ghl-pipeline.js` — added `ghl_opportunity_id`, `ghl_location_id`, `source_pipeline` so every record traces back to the exact GHL opportunity it came from
- `scripts/build-client-intelligence.js` — added `channel_coverage`, `meta_status`, `google_status` (friendly, card-ready status summaries), `data_confidence`, `contact_confidence`, `relationship_contact_available` (standardised aliases), `verification_required` (specific, actionable checklist per client), and `source_notes` (short provenance strings — where each key field actually came from). `CONTACT_ACTIVITY_NOT_AVAILABLE`'s wording tightened to: *"Actual client contact activity is not currently available from the current GHL opportunity fetch. Opportunity record has not been updated in X days."*
- `scripts/build-decision-queue.js` — new `source_of_truth_verification` decision items: data-quality/verification gaps (unmapped channels, unverified contact source, ambiguous Meta/Google requirements) are now classified separately from client-risk items, so a reviewer never mistakes "we're not sure" for "this client is at risk"
- `app/generated/client-source-of-truth-review.html` (new, via `scripts/build-client-source-of-truth.js`) — the cleanup cockpit: one row per client showing Package, GHL Opportunity, Stage, Channels, Meta Status, Google Status, Contact Source, Data Confidence, Missing Data, Verification Needed, and Recommended Fix
- `docs/client-source-of-truth-hardening.md` — the source-of-truth hierarchy (confirmed → mapped → inferred → proxy → missing), the full field reference, and how to verify a client end-to-end
- `app/demo.html` — Client Source-of-Truth Review card added (Live · Generated)

**Safety model:**
- No writeback, no CRM mutation, no campaign changes, no messages sent — this sprint only adds reporting fields and a review page
- No secrets in any new field or file
- `app/generated/client-source-of-truth-review.html` is gitignored, same as every other generated page

**Commands:**
```bash
npm run intelligence:build                        # now includes the new source-of-truth fields
node scripts/build-client-source-of-truth.js       # build the Client Source-of-Truth Review page
```

---

## Folder Structure

```
agency-os/
├── README.md                    — this file
├── CLAUDE.md                    — AI collaboration instructions
├── docs/                        — core agency documentation
├── departments/                 — one folder per department
├── integrations/                — integration plans and specs
│   ├── goHighLevel/
│   └── meta/
├── workflows/                   — daily operating workflows
├── SOPs/                        — standard operating procedures
├── prompts/                     — reusable prompt templates
├── agents/                      — AI agent specifications
├── playbooks/                   — step-by-step execution playbooks
├── app/                         — dashboard and interface files
│   ├── index.html               — command center
│   ├── client-command-center.html
│   ├── briefings.html           — briefing viewer (Sprint 5B)
│   ├── live-data-status.html    — data pipeline status (Sprint 4)
│   └── demo.html                — demo landing page
├── data/live/                   — normalized data + agent outputs (mostly gitignored)
│   └── *.example.*              — safe example files (committed)
├── scripts/                     — data pipeline + agent runtime scripts
│   ├── test-ghl-connection.js   — Sprint 5A: validate GHL credentials
│   ├── fetch-ghl-pipeline.js    — Sprint 5A: pull live GHL opportunity data
│   ├── normalize-ghl-pipeline.js— transform raw GHL data → AgencyOS schema
│   └── run-client-risk-briefing.js — Client Risk Agent runtime
└── sample-data/                 — mock data for demos
```

---

*AgencyOS is built and maintained by Jesse Allan. Powered by Claude.*
