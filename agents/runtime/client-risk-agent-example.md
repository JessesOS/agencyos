# Client Risk Agent — Example Output

**Purpose:** Show what the Client Risk Agent produces when run against the example normalized data. Use this as a reference when reviewing real briefings, calibrating the prompt, or demonstrating AgencyOS to stakeholders.

---

## How to Generate a Real Briefing

```bash
# Step 1: Normalize the latest data
npm run normalize

# Step 2: Run the agent (requires ANTHROPIC_API_KEY in .env)
npm run risk-briefing

# Step 3: Read the output
open data/live/client-risk-briefing.output.md
```

The agent reads `data/live/active-clients.normalized.json`, `sample-data/tasks.json`, and `sample-data/client-risks.json` — then calls Claude and writes output to `data/live/client-risk-briefing.output.md`.

No messages are sent. No live systems are modified. A human reviews and acts.

---

## Inputs Used for This Example

| Input | File | Records |
|---|---|---|
| Normalized clients | `data/live/active-clients.normalized.json` | 6 clients |
| Open tasks | `sample-data/tasks.json` | 15 tasks (critical + high filtered) |
| Prior risk register | `sample-data/client-risks.json` | 4 risk entries |

Data mode: `ghl_export` (example data — not real client information)

---

## Example Output

See [`data/live/client-risk-briefing.example.md`](../../data/live/client-risk-briefing.example.md) for the full example briefing.

Key sections produced:

1. **Summary** — one-paragraph portfolio health overview with MRR at risk figure
2. **🔴 At-Risk Clients** — Pristine (health 34, critical) and Ace (health 61, at-risk stage)
3. **🟡 Watch Clients** — GreenThumb (pre-launch, assets pending)
4. **🟢 Healthy Clients** — Sharp Edge, Breezy, Total Roof with expansion notes
5. **Systemic Patterns** — creative fatigue frequency correlation, follow-up capacity constraint
6. **Recommended Actions Table** — 7 prioritised actions with owners and due dates
7. **Data Quality Notes** — GreenThumb has no campaign data; Ace stage/score mismatch flagged

---

## Prompt Architecture

The agent uses a two-part prompt:

**System prompt:** Sets the agent role, constraints (read-only, no invented data, max 3 critical flags, Australian agency language), and output format.

**User prompt:** Injects the normalized client summaries (slimmed from the full schema to 17 key fields), urgent task list (critical + high priority only), and prior risk register for comparison. Specifies the exact Markdown sections to produce.

The prompt is built in `scripts/run-client-risk-briefing.js` in the `buildPrompt()` function.

---

## Calibration Notes

| Behaviour | How to adjust |
|---|---|
| Too many critical flags | Raise the health_score threshold in the system prompt (currently <50) |
| Draft messages are too formal | Add tone examples to the system prompt |
| Missing context on a client | Add more fields to the `clientSummaries` map in `buildPrompt()` |
| Agent invents data | Reinforce the guardrails block in the system prompt |
| Output sections in wrong order | Re-specify the section order in the user prompt |

---

## Human Approval Points

Every Client Risk Agent briefing includes:

1. **Draft client messages** — clearly marked `DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING`
2. **Internal actions** — reviewed by Jesse or CS lead before assigning
3. **Critical escalations** — Jesse handles personally; no delegation flagged in the briefing

The agent outputs text. Humans decide what to do.

---

*See also: [Client Risk Agent Spec](../client-risk-agent.md) | [Agent Runtime Model](../../docs/agent-runtime-model.md) | [Data Normalization Standard](../../docs/data-normalization-standard.md)*
