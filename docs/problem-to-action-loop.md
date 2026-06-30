# Problem-to-Action Loop

**Purpose:** Document how AgencyOS moves from detecting a risk signal to proposing a specific, human-approved recovery action — and what the constraints are at each stage.

*Script: `scripts/build-problem-queue.js`*  
*Output: `data/live/problem-queue.output.json` + `app/generated/problem-queue.html`*  
*Last updated: 2026-06-30*

---

## Why AgencyOS Is Moving from Briefings to Problem-Solving

The briefing system (Sprint 5B) was the first version of intelligence. It reads client data, runs an AI analysis, and produces a structured narrative: who is at risk, why, what to do. That is genuinely useful. But it still leaves the operator to do the most time-consuming part: deciding which risk to act on first, finding the right client record, drafting the message, creating the task, and tracking whether it was resolved.

The decision queue (Sprint 14) moved the needle on prioritisation. It converts risk signals into a ranked list of specific action items — no more scanning the briefing to work out what to do. But the action items are still instructions: "reach out to this client." The drafting is still manual.

**The problem-to-action loop closes the gap.** Instead of telling you what to do, it prepares the work. The system detects the problem, gathers the evidence, proposes the exact recovery action, writes the draft task, writes the draft message, and presents all of it for your approval. You read, edit if needed, approve, and act in GHL. The system did the preparation. You made the decision.

This is not autonomy. It is human-approved problem resolution.

---

## First Supported Problem Type: `stale_contact_14_days`

Sprint 15 implements exactly one problem type, end-to-end.

### Why this one first

- **Bounded:** the detection criteria are clear and mechanical — stage and days since contact
- **Low-risk:** the worst outcome of a false positive is one unnecessary check-in message, which Jesse catches in review
- **High-value:** missed client contact is the most common early signal of churn
- **Uses existing data:** GHL stage + contact date are already in the normalised schema
- **Draft-safe:** a check-in message is the safest possible draft — no commitments, no promises, no internal language

### Detection criteria

A client is flagged as `stale_contact_14_days` when all of the following are true:

| Criterion | Value |
|---|---|
| Stage | `live` or `recently_launched` |
| Days since last contact | ≥ 14 |
| Client status | Not exiting, churned, or cancelled |
| Data confidence | Medium or high (low-confidence records are included with a warning) |

Stage aliases used in GHL that map to `live`: "Live > 1 month", "Live < 1 month", "Recently Launched", "Live".

### Priority thresholds

| Days since contact | Priority |
|---|---|
| 14–29 days | Medium |
| 30–44 days | High |
| 45+ days | Urgent |

---

## What the System Produces Per Problem

Each problem item includes:

### 1. Evidence record

Specific, traceable data points from GHL:
- Last contact date and number of days elapsed
- GHL stage (exact stage name, not just the slug)
- Data confidence level
- MRR (if set)
- Service package (if set)
- Go-live date (if set)
- Renewal risk (if flagged)
- Combined risk level (if intelligence file available)

The evidence is what makes the draft credible. Every draft is grounded in real data, not guessed.

### 2. Draft internal task

A task ready to be created in GHL (manually, after approval):

```
Title:       Follow up with [Company] — [X] days since last contact
Action:      Contact [Company] within [timeframe]. Confirm delivery is on track
             and check if anything is needed from the client's side.
Due date:    [calculated from priority — 1 business day for urgent, 2 for high/medium]
Assign to:   Account owner
```

### 3. Draft client message

A check-in message ready to be sent via GHL conversation or email (manually, after approval):

```
Hi [First name],

Just wanted to touch base and see how the [service context] is going for you.

If there's anything you need from us, or anything you'd like to talk through,
feel free to reply here or give me a call.

Cheers,
Jesse
RT Digital
```

The message is:
- Short (4–6 lines)
- Personal, not corporate
- References their service where known
- No internal risk language
- No assumptions about problems — it is a genuine check-in, not an alert
- Australian in tone and sign-off

### 4. Approval record

```json
{
  "approval_status": "pending_review",
  "allowed_actions": [
    "approve_task_draft",
    "approve_message_draft",
    "reject",
    "snooze",
    "escalate"
  ],
  "human_approval_required": true
}
```

---

## What Is Not Automated

This is an explicit list of what AgencyOS does not do in Sprint 15 — and will not do without a separate, reviewed sprint:

| Action | Status |
|---|---|
| Send client messages | **Not automated. Never.** Drafts require Jesse to copy, edit, and send manually. |
| Create GHL tasks | **Not automated.** Task drafts require Jesse to create them manually in GHL. |
| Update GHL contact dates | **Not automated.** Last contact date updates only when GHL records are updated. |
| Auto-approve any draft | **Not automated.** Every draft has `approval_status: pending_review` on every run. |
| Track whether actions were taken | **Not yet.** Future sprint — outcome tracking requires a persistent approval log. |
| Escalate without human review | **Not automated.** Escalate is an action option, not an automatic trigger. |
| Handle multiple problem types | **Not yet.** Sprint 15 covers `stale_contact_14_days` only. |

---

## The Draft-Only Approval Model

Every item in the problem queue has `human_approval_required: true`. This is not a preference — it is an architectural constraint. The problem queue is a read-only output. Nothing in AgencyOS can execute these actions.

The workflow is:

```
1. Run npm run daily (or npm run problems:build)
2. Open app/generated/problem-queue.html
3. Read each problem card
4. For each draft you approve:
   a. Task draft → open GHL, find client, create the task manually
   b. Message draft → open GHL or email, copy the draft, edit as needed, send manually
5. For items you reject → close the card, do nothing
6. For items to snooze → note the client name; re-run in 7 days
7. For escalations → flag to Jesse directly
```

The system does not track whether you acted. That is a future capability (outcome tracking sprint). For now: the queue is advisory, the action is yours.

---

## How Future Writeback Could Work Safely

When the decision is made to implement write actions, the sequence must be:

### Prerequisite checklist

- [ ] Audit trail active before first write — every action logged with timestamp, approver, evidence pointer
- [ ] Approval UI — a formal "Approved by Jesse Allan at [timestamp]" record, not just a browser action
- [ ] GHL sandbox testing — write integration tested on a sub-account with no real client data first
- [ ] Scope document — written list of exactly what actions the system may take, reviewed and signed off
- [ ] Prompt injection guardrails — any GHL field value entering a draft is sanitised before use
- [ ] Rate limiting — no more than N write actions per run, with a circuit breaker
- [ ] Rollback — every write action has a documented reversal procedure

### Safe order of write actions

1. **GHL task creation** — lowest risk; tasks are visible to the team and can be deleted
2. **GHL note updates** — medium risk; notes persist in contact history
3. **Message queuing** — higher risk; requires confirmation of recipient, channel, and content
4. **Contact field updates** (stage, owner, MRR) — high risk; must be constrained to a narrow field list

Each category requires its own sprint, its own sandbox test, and its own approval workflow before production use.

---

## Current Output (2026-06-30)

With 3 live GHL clients:

| Client | Stage | Days since contact | Detected? |
|---|---|---|---|
| Troy Rudoll / Patriot Homes | Live > 1 month | 28 | ✓ Yes — medium priority |
| Ben Baker | Building | 27 | ✗ No — not a live stage |
| Bruce Chaplin (BCTD) | Onboarding | 19 | ✗ No — not a live stage |

**1 problem item generated.** Draft task and message prepared for Troy Rudoll. Requires Jesse's review and manual execution in GHL.

---

*See also: [Decision Impact Principle](decision-impact-principle.md) | [AgencyOS Manifesto](agencyos-manifesto.md) | [Decision Impact Loop](decision-impact-loop.md) | [Stale Client Contact Agent](../agents/stale-client-contact-agent.md)*
