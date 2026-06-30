# Stale Client Contact Agent

**Category:** Customer Success / Problem-to-Action  
**Sprint:** 15 — First Problem-to-Action Loop  
**Trigger:** Daily (automated as part of `npm run daily`) or on demand (`npm run problems:build`)  
**Status:** Active — draft-only mode. No writeback.

---

## Purpose

Detects live and recently-launched clients who have not been contacted in 14 or more days. For each client detected, the agent:

- Assembles the available evidence from GHL and Meta data
- Proposes a specific recovery action
- Drafts an internal task for the account owner
- Drafts a client check-in message

All drafts are queued for human review in `app/generated/problem-queue.html`. Nothing is sent or created automatically.

---

## Role

This agent is a **drafter and proposer**, not an executor. Its output is a structured problem item with a draft resolution. A human reads every item, approves or rejects each draft, and executes the approved actions manually in GHL.

The agent does not:
- Send messages
- Create GHL tasks
- Update contact records
- Access Meta Ads in write mode
- Make decisions autonomously

---

## Data Access

| Data source | File | Access type |
|---|---|---|
| Client intelligence (GHL + Meta join) | `data/live/client-intelligence.normalized.json` | Read-only |
| GHL-only normalized data (fallback) | `data/live/active-clients.normalized.json` | Read-only |
| AI risk briefing (context only) | `data/live/client-risk-briefing.output.md` | Read-only |

The agent does not call the GHL API, the Meta API, or the Anthropic API. It reads pre-built local files only.

---

## Detection Criteria

A client is included in the problem queue when **all** of the following are true:

| Field | Condition |
|---|---|
| `stage` | `live` OR `recently_launched` |
| `days_since_contact` | ≥ 14 |
| `stage` (exclusions) | NOT `exiting`, `churned`, `cancelled`, `paused` |
| `days_since_contact` | Not null — if missing, client is excluded with a data-quality flag |

Data confidence (high / medium / low) does not exclude a client but is included in the evidence so the reviewer knows how reliable the record is.

---

## Priority Rules

| Days since contact | Priority assigned |
|---|---|
| 14–29 days | `medium` |
| 30–44 days | `high` |
| 45+ days | `urgent` |

Priority determines the urgency label in the HTML view and the due date on the draft internal task.

---

## Output Structure

Each problem item written to `data/live/problem-queue.output.json`:

```json
{
  "problem_id": "prob_20260630_001",
  "problem_type": "stale_contact_14_days",
  "client_id": "cli_ghl_EFfxKsr4nOE7JifaAcWz",
  "client_name": "Troy Rudoll",
  "company": "Patriot Homes",
  "priority": "medium",
  "evidence": [
    "Last contact: 2026-06-02 (28 days ago)",
    "Stage: Live > 1 month",
    "Data confidence: high",
    "MRR: $1,100",
    "Service package: TAI - Respond",
    "Go-live date: 2026-05-25"
  ],
  "why_it_matters": "Troy Rudoll is live with no contact in 28 days...",
  "proposed_recovery_action": "Contact Troy Rudoll to confirm delivery is on track...",
  "draft_internal_task": {
    "title": "Follow up with Patriot Homes — 28 days since last contact",
    "description": "...",
    "due_date": "2026-07-02",
    "assigned_to": "Account owner",
    "action": "Contact Patriot Homes within 48 hours...",
    "note": "⚠ DRAFT — not created in GHL. Requires human approval before any action is taken."
  },
  "draft_client_message": {
    "to": "Patriot Homes",
    "subject": "Checking in — Patriot Homes",
    "body": "Hi Troy,\n\nJust wanted to touch base...",
    "channel": "GHL conversation or email — confirm preferred channel before sending",
    "note": "⚠ DRAFT — not sent. Edit before use. Requires human approval before sending."
  },
  "recommended_owner": "Account owner",
  "approval_status": "pending_review",
  "allowed_actions": [
    "approve_task_draft",
    "approve_message_draft",
    "reject",
    "snooze",
    "escalate"
  ],
  "human_approval_required": true,
  "created_at": "2026-06-30T...",
  "source_files": ["data/live/client-intelligence.normalized.json"]
}
```

---

## Draft Task Rules

The draft internal task is generated from a template. The agent fills in:

- **Title:** `Follow up with [Company] — [X] days since last contact`
- **Due date:** 1 business day from today for urgent/high; 2 business days for medium
- **Action:** Contextualised instruction to contact the client, confirm delivery status, check what the client needs
- **Assigned to:** "Account owner" (GHL user name resolution is a future sprint)

### What the draft task must NOT contain

- Internal risk language not appropriate for a task visible to the team ("churn risk", "about to leave", "NPS concern")
- Claims that are not evidenced (e.g., asserting the client is unhappy without signal)
- Specific commitments ("promise to deliver by X") that haven't been agreed
- Revenue amounts that could be misread if the task is seen by someone outside the core team

---

## Draft Client Message Rules

The draft message is generated from a template. The agent fills in:

- **Greeting:** First name only, extracted from GHL contact name
- **Context line:** References the service package in plain language (e.g., "AI chat and response setup" for TAI - Respond)
- **CTA:** Invitation to reply or call — no urgency, no pressure
- **Sign-off:** Jesse / RT Digital

### What the draft message must NOT contain

- Internal data (days since contact, health score, MRR, risk level)
- Apologies for not reaching out sooner (draws attention to the gap)
- Marketing language or upsell content
- Assumptions about the client's situation ("we noticed you might be having trouble")
- Any claim about campaign performance without live Meta data to support it
- Information about other clients

### What the draft message must contain

- A genuine, personal tone appropriate for a tradie client
- A reference to their work that grounds the message (service type)
- A clear, low-friction way to respond (reply here, give me a call)
- Australian sign-off (Cheers, not Best regards)

---

## Guardrails

### Detection guardrails

- Never flag a client in an exit, churn, or cancelled stage — contact is irrelevant
- Never flag a client with `days_since_contact: null` without surfacing the data gap explicitly
- Apply the 14-day threshold strictly — do not lower it without a new sprint spec

### Draft guardrails

- Draft messages must read as genuine human outreach, not AI-generated templates
- Draft messages must never include the word "AI", "automated", "system", or reference AgencyOS
- Draft tasks must never assert that the client has complained or is unhappy — report the signal, not the interpretation
- All drafts must include a DRAFT warning label so the reviewer cannot accidentally treat them as sent

### Approval guardrails

- `approval_status` is always `pending_review` on every run — it never advances automatically
- `human_approval_required` is always `true` — there are no exceptions
- The allowed actions list is informational — AgencyOS cannot execute any of them

---

## Approval Rules

The human reviewing the problem queue may take the following actions:

| Action | What it means | How to execute |
|---|---|---|
| `approve_task_draft` | Create this task in GHL | Open GHL → client contact → Tasks → create manually using draft title and description |
| `approve_message_draft` | Send this message | Open GHL → client conversation or email → copy draft → edit as needed → send manually |
| `reject` | Do not act on this item | Close the card. Item reappears next run if not yet resolved in GHL. |
| `snooze` | Hold for 7 days | Note the client name. Suppress manually or wait — item reappears each daily run until resolved. |
| `escalate` | Needs Jesse directly | Bring to Jesse's attention outside the system — Slack, call, or in-person. |

All actions are executed by the human in GHL or by direct communication. The system cannot execute any action on the human's behalf.

---

## Future Extensions

When the sprint roadmap advances to Level 4 (human-approved writeback), this agent's architecture will extend as follows:

| Extension | Precondition |
|---|---|
| Automatic GHL task creation after approval | Approval UI + audit trail + sandbox testing complete |
| Message queuing in GHL after approval | Same as above, plus channel confirmation step |
| Outcome tracking (was the problem resolved?) | Persistent approval log + re-detection logic |
| Additional problem types | `stale_contact_14_days` fully proven first |
| Owner name resolution (show team member name, not GHL ID) | GHL user directory lookup sprint |

No extension is implemented until its precondition is met. The order is intentional.

---

*See also: [Problem-to-Action Loop](../docs/problem-to-action-loop.md) | [AgencyOS Manifesto](../docs/agencyos-manifesto.md) | [AgencyOS Audit Brief](../docs/agencyos-audit-brief.md)*
