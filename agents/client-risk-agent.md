# Client Risk Agent

**Category:** Customer Success  
**Trigger:** Weekly (automated) or on demand  
**Status:** Specified — not yet deployed

---

## Purpose

Scans all active client data and identifies accounts at risk of churn or dissatisfaction. Produces a prioritised risk report with recommended actions for Jesse and the CS team.

Catches problems before the client mentions them.

---

## Inputs

| Input | Source | Format |
|---|---|---|
| Client health data | AgencyOS / GHL data | JSON |
| Last contact dates | GHL conversations | Date |
| Campaign performance | Meta API data | JSON |
| Invoice status | Stripe / manual log | JSON |
| Client messages (recent) | GHL conversations | Text |
| Contract renewal dates | Client records | Date |

---

## Outputs

A risk report containing:

1. **Risk Summary** — count of at-risk, watch, and healthy accounts
2. **At-Risk Accounts** — detailed entry for each 🔴 client
3. **Watch Accounts** — brief entry for each 🟡 client
4. **Recommended Actions** — specific, prioritised actions per client
5. **Pattern Observation** — any systemic trends (e.g., cleaning industry CPL always high)

---

## Health Scoring Logic

Scores 0–100 based on weighted signals:

| Signal | Deduction |
|---|---|
| Last contact > 14 days | -20 |
| Leads > 30% below target | -25 |
| CPL > 2x target | -20 |
| Client complaint message | -30 |
| Invoice unpaid > 7 days | -20 |
| GHL no logins 30+ days | -10 |
| Contract renewal < 30 days | -10 |

**Score thresholds:**
- 🟢 75–100: Healthy
- 🟡 50–74: Watch
- 🔴 0–49: At Risk

---

## Tools Needed

- Read access to `sample-data/clients.json`
- Read access to `sample-data/meta-campaigns.json`
- Claude API (analysis and recommendations)
- (Future) GHL conversations API
- (Future) Stripe webhooks for invoice status

---

## Human Approval Points

The agent **generates recommendations only**. No client communication is sent without human review and approval.

Before any outreach to an at-risk client, Jesse reviews the recommended action and approves the message or call approach.

---

## Risks / Guardrails

| Risk | Guardrail |
|---|---|
| False positive flags cause unnecessary alarm | Require 2+ signals before flagging as at-risk |
| Agent recommends wrong tone for a client relationship | All outreach drafts require Jesse or CS review before sending |
| Missing data → missed at-risk signal | Flag data gaps explicitly; don't assume healthy if data is stale |
| Overly generic recommendations | Recommendations must reference specific client data, not generic CS templates |

---

## Example Prompt

```
You are the Client Risk Agent for RT Digital. Your job is to identify which clients are at risk of churning and recommend specific actions to retain them.

Today is {date}. Here is the current client data:

{clients_json}

Here is the current campaign performance data:

{campaigns_json}

For each client:
1. Calculate a health score (0–100) based on the signal deductions defined in the scoring rubric
2. Assign a status: Healthy (75+), Watch (50–74), or At Risk (0–49)
3. For At-Risk clients: write a specific 2–3 sentence recommended action
4. For Watch clients: write a 1-sentence monitoring note

End with a pattern observation — any systemic issues visible across multiple clients.

Be specific. Reference actual numbers from the data. Do not write generic advice.
```

---

## Example Output (partial)

```
**Client Risk Report — 29 June 2026**

Summary: 4 Healthy | 1 Watch | 1 At Risk

---

🔴 AT RISK: Pristine Property Services (Score: 32/100)

Signals: Client message with frustration (-30), last contact 15 days ago (-20), CPL $263 vs $60 target (-20), leads 68% below target (-25)

Recommended action: Jesse to call Karen O'Neill this week — do not email. Acknowledge the performance gap directly. Come prepared with a concrete restructure plan (new creative direction, tighter geo targeting, adjusted CPL target for first 90 days). If she's not retained, this is a $4,800 MRR loss.

---

🟡 WATCH: Ace Plumbing & Gas (Score: 58/100)

Signals: Last contact 11 days ago (-15), leads 39% below target (-20), GHL inactive 21 days (-10)

Note: Send check-in message today. Don't reference the performance numbers yet — lead with "how are you finding everything?" and use the call to surface any frustration before it becomes a complaint.

---

Pattern Observation: Two of three underperforming campaigns are in non-trades verticals (cleaning, plumbing gas work). CPL targets set at onboarding may be underestimating the cost of leads in these industries. Consider adjusting ICP scoring to flag this at intake.
```

---

*See also: [Customer Success Overview](../departments/customer-success/overview.md) | [Client Lifecycle](../docs/client-lifecycle.md)*
