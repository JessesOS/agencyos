# Agent Runtime Model

**Purpose:** Define what an agent is in AgencyOS, how agents are built, how they run, and what guardrails they operate under.

---

## What an Agent Is

In AgencyOS, an **agent** is a specialised AI worker with a defined role, constrained data access, a specific output format, and clear approval rules.

An agent is not:
- A chatbot (it doesn't hold ongoing conversation)
- A general assistant (it has a specific job)
- Autonomous (it produces outputs, not actions)

An agent is:
- A script + a prompt + a schema
- Triggered manually or on a schedule
- Reads data, generates structured output, writes to file
- A human reviews the output before anything happens

---

## Agent Definition Schema

Every AgencyOS agent is defined by these eight properties:

```
Agent: [Name]

role:         What this agent specialises in
instructions: What it does, what it must not do, how to think
data_access:  Which files or APIs it reads from
tools:        What capabilities it has (file read, API call, etc.)
memory:       What context it carries (prior briefings, client history)
output_format: What structure the output takes
guardrails:   Hard limits — things the agent cannot output or do
approval_rules: What requires human sign-off before acting
```

---

## The Agent Maturity Ladder

AgencyOS agents are designed to progress up this ladder deliberately and slowly. Do not jump levels.

```
Level 1 — PROMPT AGENT
────────────────────────────────────────────
What it does: Claude is given a prompt manually in a chat interface.
              Human pastes data in; Claude outputs text; human acts.
Data source:  Copy-pasted text
Tools:        None
Output:       Chat message
Approval:     Implicit — human reads and decides
Example:      "Here is our client list. What are the risks?"
Status:       ✅ Where AgencyOS started (Sprints 1–3)

Level 2 — FILE AGENT
────────────────────────────────────────────
What it does: Agent reads from a local file and writes to a local file.
              Still triggered manually. No API connections.
Data source:  Local JSON / Markdown files
Tools:        fs.readFile, fs.writeFile
Output:       Markdown or JSON file in data/live/
Approval:     Human reads output file before acting
Example:      run-client-risk-briefing.js reads normalized JSON, outputs briefing.md
Status:       ✅ Where AgencyOS is moving in Sprint 4

Level 3 — DATA AGENT
────────────────────────────────────────────
What it does: Agent pulls live data from an API before processing.
              Still read-only. Still triggered manually or on schedule.
Data source:  GHL API, Meta API, Google Sheets API
Tools:        HTTP fetch (read-only), file write
Output:       Normalized JSON + briefing output
Approval:     Human reviews output; human takes action in live systems
Example:      fetch-ghl.js → normalize → run-client-risk-briefing.js
Status:       🔲 Planned for Phase 2 (after GHL standardisation)

Level 4 — DRAFTING AGENT
────────────────────────────────────────────
What it does: Agent drafts client-facing content (messages, reports)
              for human review. Still no sending or writing to live systems.
Data source:  Normalized data + client history
Tools:        Same as Level 3 + Claude for writing
Output:       Draft messages, reports, proposals — all require approval
Approval:     Every piece of drafted content must be explicitly approved
              before sending. No auto-send under any circumstances.
Example:      CS Reply Agent drafts a message → Jesse reads → Jesse sends
Status:       🔲 Planned for Phase 2 (CS Reply, monthly reports)

Level 5 — ACTION AGENT
────────────────────────────────────────────
What it does: Agent takes a specific, bounded action in a live system
              after receiving explicit approval for that specific action.
Data source:  Normalized data + live API
Tools:        API write (bounded scope), file write, notification send
Output:       Confirmation of action taken + audit log entry
Approval:     Per-action approval required. No batch actions.
              Action is logged and reversible where possible.
Example:      "Approve sending this message to Tony?" → human clicks Yes
              → agent sends → logs the send.
Status:       🔲 Future — not before Phase 3 and explicit decision

Level 6 — AUTONOMOUS AGENT
────────────────────────────────────────────
What it does: Agent operates on a schedule without per-action approval.
              Has defined boundaries and escalation triggers.
Data source:  Live APIs
Tools:        Full read/write within defined scope
Output:       Actions taken + escalation alerts for edge cases
Approval:     Policy-level approval (rules set in advance, not per-action)
Example:      "If no one responds to a new lead within 30 minutes,
              send the auto-response sequence" — policy set by Jesse.
Status:       🔲 Not in scope until Level 3–4 are proven and stable
```

**Current AgencyOS target: Level 2 (functional) → Level 3 (next 30 days)**

---

## How AgencyOS Agents Run

### Manual execution (current)

```bash
# Normalize raw data
npm run normalize

# Run client risk briefing agent
npm run risk-briefing

# Output is written to data/live/
# Human reads the output file
# Human decides what to do
```

### Scheduled execution (Phase 2)

A cron job or GitHub Actions workflow runs the normalize + briefing scripts on a schedule (e.g., 6am AEST daily). Output is written to a file. Jesse reads it during the morning review.

No Slack posting. No email sending. Just a file.

### Agent-triggered escalation (Phase 3)

If the briefing output contains a `severity: critical` flag, a notification is sent to Jesse via Slack. Still no action taken — just an alert.

---

## Tool Permissions

Each agent has an explicit list of tools it is permitted to use. Any tool not on the list is off limits.

| Tool | Level 1 | Level 2 | Level 3 | Level 4 | Level 5 |
|---|---|---|---|---|---|
| Read local files | ✓ | ✓ | ✓ | ✓ | ✓ |
| Write local files | — | ✓ | ✓ | ✓ | ✓ |
| Read from GHL API | — | — | ✓ | ✓ | ✓ |
| Read from Meta API | — | — | ✓ | ✓ | ✓ |
| Draft client messages | — | — | — | ✓ | ✓ |
| Send client messages | — | — | — | — | ✓ (approved) |
| Write to GHL (pipeline) | — | — | — | — | ✓ (approved) |
| Send Slack notification | — | — | — | ✓ | ✓ |
| Autonomous scheduling | — | — | — | — | Level 6 only |

---

## Human Approval Points

These are non-negotiable approval gates. They cannot be bypassed by any agent at any level:

1. **Client-facing communication** — Every message to a client, regardless of channel, requires a human to read and explicitly approve it before it is sent. The agent drafts; the human sends.

2. **Live system state change** — Any action that modifies data in GHL, Meta, or any other live system (pipeline stage, automation pause, campaign budget change) requires explicit per-action human approval.

3. **Financial decisions** — Any agent output that recommends a credit, refund, discount, or pricing change requires Jesse's explicit sign-off.

4. **At-risk client escalation** — When an agent flags a client as critical risk, Jesse must be notified and must decide the response personally. The agent does not decide how to handle a critical client situation.

5. **New contact creation** — No agent creates contacts in live systems without explicit approval.

---

## Guardrails

Hard limits built into every agent prompt:

```
GUARDRAILS (include in every agent system prompt):

- You are a read-only analysis and drafting agent. You do not take actions.
- You do not send messages, update records, or modify any live system.
- You do not invent data that is not in your input. If a field is missing, say so.
- You do not make confident claims about client sentiment without data to support it.
- You do not recommend immediate automated actions — only human actions.
- All client messages you draft are marked as drafts requiring human review.
- You do not include real API keys, tokens, or credentials in any output.
- If you are uncertain, say "uncertain — recommend human verification" rather than guessing.
```

---

## Example: Client Risk Agent

```
Agent: Client Risk Agent

role:
  Analyse active client data to identify accounts at risk of churning
  or performing below expectations. Produce a prioritised risk report.

instructions:
  - Read the normalized client data provided
  - Calculate a health score (0–100) based on the scoring rubric
  - Identify the top risk signals for each client
  - Produce a prioritised list: Critical → High → Medium → Low
  - For each at-risk client, recommend one specific internal action
    (what the team should do) and one suggested client message (draft only)
  - Flag any systemic patterns across the portfolio
  - Do not invent data. If a field is null, note it as missing.
  - Do not send messages. Do not update GHL. Do not change pipeline stages.

data_access:
  - data/live/active-clients.normalized.json (required)
  - sample-data/tasks.json (optional context)
  - sample-data/client-risks.json (prior risk register for comparison)

tools:
  - Read local files
  - Write output to data/live/client-risk-briefing.output.md

memory:
  - Prior briefing (if available): data/live/client-risk-briefing.previous.md
  - Compare: are risks new or ongoing?

output_format:
  - Markdown file
  - Sections: Summary | At-Risk Clients | Watch Clients | Healthy Clients
    | Systemic Patterns | Recommended Actions Table
  - Each at-risk entry: client name, health score, risk signals, internal action,
    draft client message (clearly marked as DRAFT — REQUIRES HUMAN APPROVAL)

guardrails:
  - Max 3 critical flags per briefing (more = noise, team will tune out)
  - Never recommend autonomous actions
  - All drafted messages must include: "DRAFT — review before sending"
  - Do not reference internal team members by full name in client-facing drafts

approval_rules:
  - Briefing output: no approval needed to read
  - Suggested internal actions: Jesse or CS lead reviews before assigning
  - Draft client messages: explicit human approval before sending
  - Critical escalation calls: Jesse personally — no delegation
```

---

## Agent File Naming Convention

| File | Purpose |
|---|---|
| `agents/[name]-agent.md` | Spec: what the agent does, inputs, outputs, example prompt |
| `agents/runtime/[name]-agent-example.md` | Example output showing what the agent produces |
| `scripts/run-[name].js` | Runtime script that invokes the agent via Claude API |
| `data/live/[name].output.md` | Where the agent writes its output |
| `data/live/[name].previous.md` | Prior run — used for comparison (memory) |

---

*See also: [Live Data Architecture](live-data-architecture.md) | [Data Normalization Standard](data-normalization-standard.md)*
