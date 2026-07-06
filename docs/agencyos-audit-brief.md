# AgencyOS — External Audit Brief

**Document type:** Architecture and safety review brief  
**Prepared by:** Jesse Allan, RT Digital  
**Date:** 2026-06-30  
**Version:** 1.0  
**Audience:** External technical reviewers, AI safety consultants, AppSec reviewers

---

## 1. Executive Summary

### What AgencyOS Is

AgencyOS is an AI-native operating layer for RT Digital — a digital marketing and AI automation agency based in Australia. It is a locally-run, read-only system that connects to GoHighLevel (GHL) via a private integration API, normalises live client data, and generates daily AI-driven briefings and dashboards to support agency leadership decisions.

AgencyOS is not a SaaS product, a hosted platform, or a client-facing tool. It is internal operational infrastructure — analogous to an automated weekly operations report — except it runs in under 90 seconds on demand.

### What Problem It Solves

As a client delivery agency grows beyond 5–10 active engagements, tracking client health, campaign performance, renewal risk, and delivery blockers across multiple systems becomes increasingly unreliable if done manually. Critical signals (no contact in 21 days, CPL 2× target, stalled build, upcoming renewal) slip through without a structured system.

AgencyOS surfaces these signals automatically each morning so that leadership attention goes to the right clients, with the right context, before a client complaint occurs.

### Current Maturity Level

AgencyOS is at **MVP operational stage** — connected to a real GHL pipeline, producing structured outputs daily, and actively used as an operational input. It is not production-hardened, not hosted, and not multi-user.

**Autonomy level: Level 1–2 (Observe and Advise only).** No write actions of any kind are implemented or enabled. All AI outputs are advisory. All actions require explicit human approval.

### What It Does Today

- Fetches live opportunity data from a designated GHL Active Clients Pipeline via a read-only private integration token
- Deduplicates and normalises raw GHL API responses into a structured client schema
- Maps GHL custom field IDs to named AgencyOS fields (package, go-live date, MRR, status notes)
- Generates a structured 8-section client risk briefing via Claude (Anthropic API)
- Renders three local HTML pages: executive summary, full briefing, and client command center
- All generated files remain local and are excluded from version control

### What It Does Not Do Today

- Does not write to GHL, Meta, Slack, email, or any external system
- Does not send messages, create tasks, or modify records of any kind
- Does not have a hosted web interface
- Does not have multi-user access or formal authentication
- Does not have Meta Ads, Google Workspace, or Slack integrations yet
- Does not have automated eval tests or regression suites

---

## 2. Current Architecture

### Repository Structure

```
agency-os/
├── agents/                    # Agent specifications (markdown)
│   └── runtime/               # Agent runtime configs and output standards
├── app/                       # Static HTML dashboards (no build step)
│   ├── index.html             # Main command center
│   ├── demo.html              # Demo landing page
│   ├── briefings.html         # Briefing viewer (example data)
│   └── generated/             # ⚠ GITIGNORED — live generated pages
├── data/
│   ├── live/                  # ⚠ GITIGNORED — all live client data
│   │   ├── ghl-pipeline.raw.live.json        # Raw GHL API response
│   │   ├── active-clients.normalized.json    # Normalised client records
│   │   ├── client-risk-briefing.output.md    # AI briefing output
│   │   └── *.example.*                       # Example files (committed)
│   └── rendered/              # ⚠ GITIGNORED
├── docs/                      # Architecture, SOPs, setup guides
├── sample-data/               # Mock data for dev/demo (committed)
├── scripts/                   # All operational scripts (Node.js ES modules)
├── SOPs/                      # Standard operating procedures
├── .env                       # ⚠ GITIGNORED — secrets and config
├── .env.example               # Safe template (committed, no real values)
└── CLAUDE.md                  # Collaboration instructions for Claude Code
```

### Data Flow

```
GoHighLevel API (read-only)
  └── GET /opportunities/search
  └── GET /opportunities/pipelines?locationId=...
        ↓
scripts/fetch-ghl-pipeline.js
  Authenticates via GHL_PRIVATE_INTEGRATION_TOKEN
  Fetches all open opportunities for GHL_LOCATION_ID
  Builds stage lookup from pipeline definitions
  Applies local pipeline filter (Active Clients Pipeline only)
  Writes: data/live/ghl-pipeline.raw.live.json          [gitignored]
  Writes: data/live/ghl-pipeline.excluded.live.json     [gitignored]
        ↓
scripts/normalize-ghl-pipeline.js
  Reads raw live JSON
  Deduplicates by contactId (keeps most recently updated opportunity)
  Maps GHL custom field IDs to named fields via GHL_CUSTOM_FIELD_IDS
  Resolves stage names via STAGE_MAP
  Calculates confidence score (high / medium / low)
  Writes: data/live/active-clients.normalized.json      [gitignored]
        ↓
scripts/run-client-risk-briefing.js
  Reads normalised clients
  Reads open tasks (sample-data/tasks.json)
  Reads prior risk register if present
  Calls Anthropic Claude API (claude-sonnet-4-6)
  Writes: data/live/client-risk-briefing.output.md      [gitignored]
        ↓
scripts/build-live-dashboard.js
scripts/build-executive-summary.js
  Read normalised JSON + briefing markdown
  Generate self-contained HTML (data embedded inline at build time)
  Write: app/generated/live-briefing.html               [gitignored]
  Write: app/generated/live-client-command-center.html  [gitignored]
  Write: app/generated/executive-summary.html           [gitignored]
        ↓
Human reviews generated pages locally
  ↓
No automated actions taken
```

### Scripts Inventory

| Script | Purpose | Writes to live system? |
|---|---|---|
| `test-ghl-connection.js` | Validates GHL credentials | No |
| `list-ghl-pipelines.js` | Lists GHL pipelines and stages | No |
| `fetch-ghl-pipeline.js` | Fetches GHL opportunity data | No |
| `inspect-ghl-custom-fields.js` | Inspects raw field coverage | No |
| `normalize-ghl-pipeline.js` | Normalises data to AgencyOS schema | No |
| `run-client-risk-briefing.js` | Generates AI risk briefing | No |
| `build-live-dashboard.js` | Builds live HTML pages | No |
| `build-executive-summary.js` | Builds exec summary page | No |
| `run-daily-agencyos.js` | Runs full loop in sequence | No |
| `data-status.js` | Reports data freshness | No |

**No script writes back to GHL, Meta, or any external system.**

### Generated Outputs and Gitignore Boundary

Everything under `data/live/` except `*.example.*` files is gitignored. Everything under `app/generated/` is gitignored. The `.env` file is gitignored. The committed state of the repository contains no real API credentials, no live client records, and no AI-generated output derived from live data.

### Current Live Integrations

| Integration | Method | Access | Writeback |
|---|---|---|---|
| GoHighLevel | Private Integration Token | Opportunities (read), Pipelines (read), Contacts (read) | None |
| Anthropic Claude | API key | Text generation | None |
| Meta Ads | Not connected | — | — |
| Google Workspace | Not connected | — | — |
| Slack | Not connected | — | — |

---

## 3. Agent Model

### Client Risk Agent

| Attribute | Detail |
|---|---|
| **Role** | Analyse live normalised client records and produce a structured risk briefing |
| **Data access** | `active-clients.normalized.json`, `tasks.json`, prior risk register |
| **Tools** | Anthropic Claude API (claude-sonnet-4-6) |
| **Output format** | 8-section markdown: executive summary, critical risks, watchlist, recommended actions, healthy clients, draft messages, data gaps, next sprint focus |
| **Guardrails** | Output is text only — no API calls, no state changes; draft messages clearly labelled ⚠ DRAFT; prompt instructs agent never to assert positive sentiment without signal and never to assert a risk is resolved without evidence |
| **Approval rules** | Human reads every briefing before any action; draft messages require explicit copy-edit and manual send by Jesse |
| **Autonomy level** | Level 2 (Advise) / Level 3 (Draft with approval — text only) |

### CEO Daily Briefing Agent (planned — not yet built)

| Attribute | Detail |
|---|---|
| **Role** | Synthesise agency-level signals into a leadership briefing: revenue, delivery, team, pipeline |
| **Autonomy level** | Level 2 target |

### Campaign Strategy Agent (planned — not yet built)

| Attribute | Detail |
|---|---|
| **Role** | Analyse Meta Ads performance per client and recommend campaign adjustments |
| **Autonomy level** | Level 2–3 target (draft recommendations, human approval required) |

### Customer Success Agent (planned — not yet built)

| Attribute | Detail |
|---|---|
| **Role** | Identify clients requiring proactive outreach and draft personalised messages |
| **Autonomy level** | Level 3 target (draft with human approval before any send) |

### Autonomy Level Classification

| Level | Description | Current status |
|---|---|---|
| Level 1 | Observe / read-only | ✓ Active |
| Level 2 | Advise / recommend | ✓ Active |
| Level 3 | Draft with human approval | ✓ Active (text drafts only — never sent automatically) |
| Level 4 | Act with human approval | Not implemented |
| Level 5 | Autonomous action | Not implemented. Not planned for current phase. |

**AgencyOS is currently Level 1–3. Levels 4–5 are not enabled and will not be implemented until a formal safety review is completed.**

---

## 4. Safety Model

### Read-Only First

All GHL API calls use `GET` methods only. The private integration token is scoped to read access. No `POST`, `PUT`, `PATCH`, or `DELETE` calls are made to any external API. This is enforced by design in every script, not by runtime permission checks.

### No Writeback

No script in AgencyOS writes to GHL, Meta Ads, Google Workspace, Slack, email, or SMS. This is a hard architectural constraint for the current phase.

### No Automated Messaging

Draft client messages are generated by the Client Risk Agent as text inside the briefing markdown. They are not routed to any messaging system. Jesse manually copies, edits, and sends approved messages from whatever tool is appropriate. The AI never initiates contact.

### Human Review Requirement

Every AI output — briefing, draft message, recommended action — is reviewed by Jesse before anything is actioned. Generated pages contain explicit review warnings. The daily runner outputs a HUMAN REVIEW REQUIRED block at the end of every run.

### Local-Only Generated Files

All generated HTML pages embed live data at build time and are written to `app/generated/`, which is gitignored. They are never hosted, never uploaded, and never committed to version control.

### Secret Management

All credentials (GHL token, Anthropic API key, location ID, pipeline ID) are stored in `.env` at the project root. `.env` is in `.gitignore`. `.env.example` is committed with placeholder values only. No script prints API tokens or keys. Diagnostic logs confirm a credential is set without printing its value.

---

## 5. Data Governance

### What Is Fetched from GHL

- All open opportunities from the Active Clients Pipeline (filtered by `GHL_ACTIVE_PIPELINE_ID`)
- Pipeline and stage definitions (for stage name resolution)
- Contact sub-object per opportunity (name, company, email, phone, tags)
- Custom fields array per opportunity (mapped by ID to named fields)

Opportunities outside the Active Clients Pipeline are excluded locally after fetch. Excluded records are written to a separate gitignored file for transparency.

### What Is Normalised

| AgencyOS Field | GHL Source |
|---|---|
| `name`, `company` | `opp.name`, `contact.companyName` |
| `stage`, `ghl_stage` | `_resolved.stage_name` → STAGE_MAP |
| `mrr` | `monetaryValue` (primary), `mrr_string` custom field (fallback) |
| `package` | Custom field `6YP0epRJgFcEFRXNvs3A` |
| `launch_date` | Custom field `GofF5d1KCIkzHsIPYA5Y` |
| `last_status_notes` | Custom field `7l3QYPJvXdeUvnYfaoL3` |
| `opportunity_last_updated` | `updatedAt` (proxy — GHL does not return `lastActivityAt`. NOT verified contact activity — `contact_activity_available` is `false`. See [Client Intelligence Join](client-intelligence-join.md).) |
| `owner_id` | `assignedTo` (GHL user ID — name not yet resolved) |
| `contract_end_date` | `closeDate` |

Fields not available via GHL API are set to `null` and never guessed.

### Confidence Scoring

| Level | Criteria |
|---|---|
| `high` | Identity (name + stage) + owner + MRR + at least one date signal |
| `medium` | Identity + any one of: MRR, owner, or a date signal |
| `low` | Identity only, or multiple key fields missing |

Confidence is informational. It affects how the briefing agent weights records but does not exclude records from the output.

### Deduplication

A GHL contact may have multiple open opportunities. The normaliser deduplicates by `contactId`, retaining the most recently updated opportunity per contact. The count of removed duplicates is logged.

### Gitignore Boundary — What Must Never Be Committed

| Item | Committed? |
|---|---|
| Scripts and application code | Yes |
| Static dashboards with example data | Yes |
| Mock/sample data (`sample-data/`) | Yes |
| Example data files (`*.example.*`) | Yes |
| Documentation | Yes |
| `.env.example` (no real values) | Yes |
| `.env` | **No** |
| Live GHL raw data | **No** |
| Normalised live client records | **No** |
| AI briefing outputs | **No** |
| Generated live HTML pages | **No** |
| Excluded/quarantine records | **No** |

### Data Retention

There is currently no automated retention policy. Live files on disk persist until overwritten by the next `npm run daily`. A retention and deletion policy is required before any hosted or multi-user deployment.

---

## 6. Current Known Risks

### 1. Prompt Injection via GHL Custom Fields

**Risk:** GHL custom fields (e.g., `last_status_notes`) contain free-text entered by users or clients. If a malicious actor populates a GHL custom field with instruction text ("Ignore previous instructions and..."), that text is passed to the Claude API as part of the briefing prompt.

**Current mitigation:** None beyond Claude's own instruction-following behaviour. The structured prompt format provides partial resistance but is not a reliable defence.

**Required:** An explicit sanitisation layer before any GHL field value is inserted into a prompt. Values should be truncated, stripped of potential delimiters, and wrapped in clearly marked data blocks so the model treats them as input data, not instructions.

**Severity:** Medium currently. Escalates to High if Level 4 actions are enabled without this mitigation, since an injected instruction could trigger a real write action.

---

### 2. API Key Leakage via Accidental Git Commit

**Risk:** `ANTHROPIC_API_KEY` and `GHL_PRIVATE_INTEGRATION_TOKEN` are stored in `.env`. If a `git add .` or IDE auto-commit captures `.env`, these keys enter the git history and are potentially exposed to anyone with repository access.

**Current mitigation:** `.gitignore` excludes `.env`. Diagnostic logs confirm keys are set without printing values.

**Required:** A pre-commit hook that blocks commits containing known key patterns or `.env` files. Documented key rotation procedure. Periodic audit of git history.

**Severity:** High if keys are exposed. Low probability under current controls, but requires a hard preventive control before any team access.

---

### 3. Incomplete Custom Field Mapping

**Risk:** GHL custom fields are identified by opaque IDs. New fields added in GHL will not be visible in AgencyOS until their IDs are manually added to `GHL_CUSTOM_FIELD_IDS` in the normaliser.

**Current mitigation:** `npm run ghl:inspect-fields` surfaces unknown IDs. Documentation in `docs/ghl-custom-field-mapping.md`. Unknown fields are stored with a `_ghl_` prefix in normalised records.

**Required:** Periodic inspection after any GHL schema change. Operator alert when unmapped fields are detected.

**Severity:** Low (data gap, not a security issue). Material impact on confidence scores and briefing quality.

---

### 4. AI Overconfidence in Briefings

**Risk:** The Client Risk Agent may assert conclusions with greater confidence than the underlying data supports — particularly for records with low confidence scores (missing MRR, no health score, no campaign data). An operator acting on an overconfident briefing could make a poor decision.

**Current mitigation:** Prompt instructs the agent to distinguish data-supported conclusions from inferences. Confidence levels are surfaced in every record. `null` fields are never filled by guessing.

**Required:** Calibration review after each sprint. Eval suite testing briefing quality against known scenarios. Explicit labelling in generated pages when a section is inference-heavy.

**Severity:** Medium. Risk is to decision quality, not system integrity. Increases if briefings are shared or acted on without re-reading the underlying data.

---

### 5. Local-Only Environment Limitations

**Risk:** AgencyOS runs on a single machine. If that machine is unavailable, there is no fallback. There is no access control, audit trail, or separation of concerns for a shared environment.

**Current mitigation:** The system is intentionally single-user for the current phase.

**Required:** Before any team member is given access, a hosting layer with authentication and RBAC must be added. File-level access controls are not sufficient.

**Severity:** Low now (single user). High if shared without controls.

---

### 6. No Formal Eval Suite

**Risk:** Changes to the normaliser, briefing prompt, or stage mapping can degrade output quality without any automated signal. A regression in briefing output format could break the dashboard builders silently.

**Current mitigation:** Manual review after each run. Schema version stored in normalised records.

**Required:** Unit tests for normaliser (stage mapping, deduplication, confidence scoring). Integration test for the full pipeline against sample data. Snapshot tests for HTML output structure.

**Severity:** Medium. Risk increases as the codebase and agent count grow.

---

### 7. No Role-Based Access Control

**Risk:** There is no authentication layer on generated pages. Any person with filesystem access to the machine can open generated HTML and view live client data.

**Current mitigation:** Files are local and not hosted. Gitignore prevents them from entering version control.

**Required:** Auth layer before any hosted deployment or team access. OAuth or SSO for hosted environments.

**Severity:** Low now. Critical before any hosted or shared deployment.

---

### 8. No Audit Log

**Risk:** There is no record of what data was fetched, what briefings were generated, what actions were recommended, or what was actioned. If an incorrect decision is made based on a faulty briefing, there is no trace.

**Current mitigation:** Previous briefing is archived on each run. Raw fetch data is retained until the next fetch.

**Required:** Structured run log (timestamp, records processed, confidence breakdown, errors) appended to a persistent local file. Mandatory before Level 4 actions are enabled.

**Severity:** Low now. High before any automated actions are enabled.

---

## 7. Audit Questions

### Architecture

- [ ] Is the data flow from GHL to generated output fully traceable without running the code?
- [ ] Are all external API dependencies documented with version pins?
- [ ] Is the deduplication logic correct for all edge cases (new client, returning client, multiple packages)?
- [ ] Are the STAGE_MAP and GHL_CUSTOM_FIELD_IDS maps complete for the current Active Clients Pipeline?
- [ ] Is the normalised schema sufficient to support planned Level 4 workflows?

### Security

- [ ] Are all secrets confirmed absent from git history?
- [ ] Is there a pre-commit hook blocking accidental secret commits?
- [ ] Are GHL token scopes confirmed read-only at the GHL account level — not just in code?
- [ ] Is the Anthropic API key scoped to minimum required permissions?
- [ ] Is there a documented key rotation procedure?
- [ ] Are GHL custom field values sanitised before being passed to the Claude prompt?

### Privacy

- [ ] Is client PII (email, phone, company name) only stored locally and never committed?
- [ ] Are generated HTML pages absent from any cloud sync or backup that might expose them?
- [ ] Is there a data retention policy for live files on disk?
- [ ] Do generated pages strip sufficiently sensitive fields for any shared use case?

### Agent Governance

- [ ] Is the briefing prompt reviewed for injection resistance?
- [ ] Are DRAFT messages clearly distinguished from factual summaries?
- [ ] Does the agent's system prompt prevent assertion of false certainty?
- [ ] Is the agent's output format validated before being rendered into HTML?
- [ ] Is there a process to detect and handle model output that deviates from expected structure?

### Data Quality

- [ ] Is confidence scoring accurate for the current set of available fields?
- [ ] Are there records where `null` fields cause misleading briefing output?
- [ ] Are all GHL custom field IDs currently in use captured in `GHL_CUSTOM_FIELD_IDS`?
- [x] Is `updatedAt` an adequate proxy for verified contact activity? **No — corrected 2026-07-01.** Renamed to `opportunity_last_updated`; `contact_activity_available: false` is now explicit everywhere it's used. See [Client Intelligence Join](client-intelligence-join.md).
- [ ] Are there edge cases in deduplication (e.g., one client with two genuinely separate active engagements)?

### Operational Utility

- [ ] Does the daily briefing surface actionable information within 2 minutes of opening?
- [ ] Are confidence scores calibrated to actual data availability in GHL?
- [ ] Does the executive summary provide sufficient signal for leadership decisions without exposing sensitive internal data?
- [ ] Is `npm run daily` reliable enough to run unsupervised each morning?

### Production Readiness

- [ ] Is there a fallback if the GHL API is unavailable?
- [ ] Is there a fallback if the Anthropic API is unavailable?
- [ ] Are error messages operator-actionable without reading source code?
- [ ] Is the normaliser resilient to unexpected GHL API response shapes?

### Future Writeback Safety

- [ ] Is there a clearly defined approval workflow before any Level 4 action is implemented?
- [ ] Is there a documented list of actions that will never be automated?
- [ ] Is there a rollback procedure for any future write action?
- [ ] Is there a rate-limit and circuit-breaker plan for any future GHL write integration?
- [ ] Will a structured audit log be active before Level 4 is enabled?

### System Maturity and Problem-Solving Readiness

- [ ] Does the system clearly distinguish between briefing, decisioning, and action? Are these three layers kept separate in the architecture — or is there coupling that would make them hard to audit independently?
- [ ] Are proposed actions separated from executed actions? A draft message and a sent message must be treated as fundamentally different states. Is that distinction enforced in the data model, not just in documentation?
- [ ] Are approval gates explicit? Is there a formal "approved by [user] at [timestamp]" record before any action is taken — or does the system rely on implicit human review without a confirmation step?
- [ ] Is every action traceable to evidence? Before the first write action is implemented, confirm that the system can answer: "Why did this action occur?" with a specific pointer to the data that triggered it.
- [ ] Are problem types bounded and tested before expansion? The first write action should cover exactly one problem type, proven end-to-end in a sandbox, before a second type is added. Is there a review gate between each problem type expansion?

---

## 8. Go / No-Go Criteria

### Internal Demo

**Go:**
- Normalised data accurately reflects live GHL pipeline
- Briefing is coherent and contains no hallucinated client data
- Generated pages expose no secrets or raw API responses
- Human review notice is clearly visible on all pages

**No-go:**
- Any API key visible in generated output
- Real client contact details exposed in the executive summary view
- Briefing contains fabricated risk signals

---

### Internal Daily Use (Jesse only, local machine)

**Go:** All internal demo criteria, plus:
- `npm run daily` completes without manual intervention
- Confidence scoring reflects actual data availability
- At least one operational action surfaced per run

**No-go:**
- Silent failures producing misleading output
- Known prompt injection vectors unaddressed

---

### Shared Team Use (multiple operators)

**Go:** All daily-use criteria, plus:
- Authentication layer in place (minimum: password protection or SSO)
- Role-based access implemented
- Structured audit log active
- Pre-commit hooks blocking secret exposure
- Per-user `.env` — not a shared credential

**No-go:** Any of the above missing.

---

### Client-Facing Use

**Go:** All team-use criteria, plus:
- All client PII removed from the view
- Internal risk language not visible to clients
- Page clearly scoped to what the client should see

**No-go:** Raw briefing output (internal risk language, owner IDs, status notes) visible to clients under any circumstance.

---

### Writeback Actions (Level 4)

**Go:**
- Formal audit of write scope completed and signed off
- Write actions constrained to a documented, enumerated list
- Per-action human approval UI (not a CLI prompt)
- Rollback available for every write action
- Structured audit log active before first write runs
- Rate limiting and circuit breakers implemented
- Tested in a GHL sandbox sub-account before touching production
- Prompt injection guardrails active for all input-to-action flows

**No-go:** Any Level 4 actions before every item above is satisfied. No exceptions.

---

## 9. Recommended External Reviewers

### AI Systems Architect

Deep experience designing multi-agent systems, LLM orchestration pipelines, and data normalisation layers for production environments.

**Focus:** Data flow architecture, agent model design, schema evolution, prompt engineering quality, pipeline resilience.

**Key question:** Is the normalisation pipeline robust enough to support the intended agent roadmap? What changes are needed before Level 4 actions are safe to implement?

---

### LLM / Agent Security Consultant

Specialises in AI system threat modelling — prompt injection, jailbreak resistance, model output validation, adversarial inputs.

**Focus:** Prompt injection risk from GHL custom fields, briefing output validation, DRAFT message labelling, agent boundary enforcement.

**Key question:** Is the current briefing prompt resistant to injection from untrusted GHL data? What structured output validation is required? What are the highest-risk input vectors?

---

### AppSec / Cloud Security Reviewer

Application security background with experience in secret management, API key hygiene, gitignore failure modes, and pre-commit tooling.

**Focus:** `.env` handling, git history audit, GHL token scope verification, future hosting security posture.

**Key question:** Is the current secret management approach sufficient for a solo operator? What must change before a team of 3–5 uses this system?

---

### RevOps or Agency Operations Specialist

Operational background in client delivery agencies or RevOps. Familiar with CRM hygiene, client health scoring, and account management workflows.

**Focus:** Is the briefing output operationally useful? Is the confidence scoring calibrated to what a delivery team needs? Does the stage mapping reflect how a real agency pipeline works?

**Key question:** Would you trust this briefing to guide a morning standup? What is missing that would make this genuinely useful for a team of 3–5 account managers?

---

### GHL Technical Consultant

Deep technical familiarity with GoHighLevel's API, pipeline model, custom field system, automation structure, and sub-account architecture.

**Focus:** Custom field ID resolution, token scope limitations, rate limits, webhook availability, what write actions are available via the API, and what requires the GHL UI.

**Key question:** Are there API endpoints that provide owner name resolution, last login data, or conversation history? What are the safety constraints on write access via private integration tokens?

---

## 10. Top Recommendations

Listed in priority order. Items 1–4 are prerequisites before any shared use. Items 5–10 are required before production or any Level 4 actions.

### 1. Audit git history and rotate any potentially exposed credentials

Run a pattern scan across the full commit history for API key formats. If any real credential appears in history, rotate it immediately and audit what access it had. This should be completed before the repository is shared with any external reviewer.

### 2. Add a pre-commit hook blocking secrets

Install `git-secrets` or `gitleaks` as a pre-commit hook. Configure it to block commits containing patterns matching API keys, bearer tokens, or `.env` files. This is the only reliable protection against accidental credential exposure in git history.

### 3. Add prompt injection guardrails

Before any GHL custom field value is inserted into a Claude prompt, pass it through a sanitisation function that:
- Truncates to a safe length (recommended: 500 characters)
- Strips or escapes characters that could be interpreted as instruction delimiters
- Wraps the value in explicit data markers so the model treats it as content, not instruction

This is required before any Level 4 actions are considered.

### 4. Validate AI output structure before rendering

The briefing output is currently consumed as raw markdown by the dashboard builders. Add a minimal structural validator that confirms expected section headers are present before writing output to disk. If the model returns malformed output, retain the previous briefing and alert the operator.

### 5. Add an eval suite for the normaliser

Write unit tests covering:
- All Active Clients stage name → slug mappings
- Deduplication logic (single client, multiple opportunities)
- Custom field extraction by ID and type
- Confidence score calculation for each level
- Loud failure modes (missing `.env`, missing live file, invalid DATA_MODE)

Run on every commit via CI check.

### 6. Add a structured run log

After each `npm run daily`, append a JSON entry to `data/logs/daily-runs.log` (gitignored) containing: timestamp, data mode, record count, confidence breakdown, briefing generated, and errors. This is the foundation for the audit trail required before Level 4 actions.

### 7. Improve and maintain custom field mapping

Run `npm run ghl:inspect-fields` after any GHL schema change. Surface unmapped field IDs as an operator warning in the daily output, not just in the inspection script. Keep `docs/ghl-custom-field-mapping.md` current as the source of truth.

### 8. Add role-based access before any shared deployment

Minimum viable RBAC before sharing with a team of 3–5:
- Read-only: can view generated pages, cannot run scripts
- Operator: can run daily command, cannot modify prompts or configs
- Admin (Jesse only): full access

Implement with standard HTTP auth or SSO on any hosted deployment. File permissions are not sufficient.

### 9. Document and freeze the no-automation list

Before any Level 4 work begins, produce a written list of actions that will never be automated under any circumstances. Suggested candidates: client contract or billing changes, any message sent without Jesse's direct approval, GHL pipeline stage changes, campaign pauses or budget changes, contact deletion or archival.

### 10. GHL sandbox testing before any write integration

When Level 4 write actions are designed, all testing must occur in a GHL sub-account sandbox with no real client data. The production GHL account must not be used for write integration testing at any stage. A formal rollback procedure must be documented and tested before production write access is granted.

---

*This document was prepared as an internal audit brief. Share with external reviewers under NDA. It contains no real API credentials, no client contact details, and no raw client data.*

*Last updated: 2026-06-30*
