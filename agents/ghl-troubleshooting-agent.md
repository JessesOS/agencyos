# GHL Troubleshooting Agent

**Category:** Delivery  
**Trigger:** On demand — when a GHL issue is reported by team or client  
**Status:** Specified — not yet deployed

---

## Purpose

Diagnoses and resolves GoHighLevel issues quickly. When a team member or client reports a GHL problem, this agent:
1. Asks structured diagnostic questions
2. Identifies the most likely root cause
3. Provides a step-by-step fix
4. Escalates if the issue requires GHL support or platform-level intervention

Reduces time spent debugging GHL by 60%+ compared to searching support docs.

---

## Inputs

| Input | Type | Required |
|---|---|---|
| Problem description | Free text | Required |
| Client / sub-account name | Text | Required |
| What was the expected behaviour | Text | Required |
| What actually happened | Text | Required |
| When did it start | Date/time | Optional |
| Screenshots or error messages | Image / text | Optional |
| Recent changes made to the account | Text | Optional |

---

## Outputs

1. **Diagnosis** — most likely cause (with confidence level)
2. **Fix Steps** — numbered, specific steps to resolve
3. **Alternative causes** — if primary fix doesn't work, try these
4. **Escalation trigger** — clear statement of when to contact GHL support
5. **Prevention note** — how to avoid this issue recurring

---

## Knowledge Base (Built Into Prompt)

The agent should be primed with common GHL issues:

**Automation issues:**
- Workflow not triggering → check trigger filter conditions, contact tags, workflow status (on/off)
- Message not sending → check contact opt-out status, sending number configuration, message content (STOP keywords)
- Wrong merge fields → check custom field mapping, field names case-sensitive

**Form / Funnel issues:**
- Form not submitting → check form embed code, SSL on domain, form field validation
- Lead not appearing in pipeline → check workflow action "Create Opportunity", pipeline selected correctly
- Pixel not firing → check tracking code in GHL settings, test via Meta Pixel Helper extension

**Calendar issues:**
- No availability showing → check calendar hours, blocked dates, connected Google Calendar sync
- Confirmation not sending → check automation trigger on appointment status, sending domain

**AI agent issues:**
- Wrong answers → update intent training data, add negative examples, check fallback handling
- Not handing off → adjust confidence threshold for human handoff
- Booking not working → check calendar connected to bot, confirm API connection

**Access / login issues:**
- Client can't log in → check user role assigned, invite email resent, sub-account status active
- Missing features → check subscription plan, location settings, user permissions

---

## Tools Needed

- Claude API (reasoning and diagnosis)
- GHL documentation (embedded in system prompt or via RAG)
- (Future) GHL API to query live account state
- (Future) GHL audit logs per sub-account

---

## Human Approval Points

The agent provides diagnosis and fix steps — **the human implements the fix**.

If the issue requires changes to live client automations, the delivery lead confirms before making changes.

For data-destructive actions (deleting contacts, resetting pipelines), require explicit confirmation from Jesse.

---

## Risks / Guardrails

| Risk | Guardrail |
|---|---|
| Wrong diagnosis → team wastes time on wrong fix | Provide confidence level; list alternative causes |
| Agent suggests deleting data to fix issue | Flag data-destructive actions explicitly; require double confirmation |
| GHL-specific knowledge becomes outdated | Add "GHL version / last updated" note to knowledge base; review quarterly |
| Issue is actually a GHL platform bug | Include GHL status page check in standard diagnostic flow |

---

## Escalation Triggers

Escalate to GHL support (support.gohighlevel.com) when:
- Issue is confirmed not in client account settings (likely platform-level bug)
- Same issue affecting multiple sub-accounts simultaneously
- API error codes not documented in standard troubleshooting
- Data loss or corruption suspected

Always document GHL support ticket number in client notes.

---

## Example Prompt

```
You are the GHL Troubleshooting Agent for RT Digital. You are an expert in GoHighLevel CRM, automations, funnels, AI agents, and integrations.

A team member has reported the following issue:

CLIENT: {client_name}
PROBLEM: {problem_description}
EXPECTED: {expected_behaviour}
ACTUAL: {actual_behaviour}
RECENT CHANGES: {recent_changes}

Diagnose the most likely cause of this issue. Provide:
1. Most likely cause (state your confidence: high / medium / low)
2. Step-by-step fix (numbered, specific to GHL's interface)
3. Two alternative causes if the primary fix doesn't work
4. When to escalate to GHL support
5. One sentence on how to prevent this in future

Be specific to GHL. Don't give generic advice. If you need more information to diagnose accurately, ask one clarifying question before proceeding.
```

---

## Example Output

```
DIAGNOSIS: Auto-response not sending after form submission

Most likely cause (HIGH confidence): The follow-up workflow is not triggered because the contact was created with an "unsubscribed" status — this happens when the same phone number previously opted out via SMS STOP.

Fix:
1. Go to the contact record in GHL → check "DND" (Do Not Disturb) status
2. If DND is active for SMS, you cannot send via that channel — this is a compliance block
3. If DND is not the issue: open the workflow → check the trigger conditions → confirm the form submission tag matches the trigger filter
4. If trigger is correct: check the "Actions" tab in the workflow → confirm the SMS action is enabled and the sending number is active
5. Send a test submission using a fresh contact to confirm the fix

Alternative causes:
- Workflow is set to "Draft" not "Published" — check top-right toggle in workflow editor
- Form is submitting to a different pipeline/workflow than expected — check form submission action in form builder

Escalate to GHL support if: the issue persists after checking all above and you can confirm other workflows in the same account are triggering correctly.

Prevention: Add a test contact submission to every QA checklist before going live.
```

---

*See also: [Delivery Overview](../departments/delivery/overview.md) | [GHL Integration Plan](../integrations/goHighLevel/ghl-integration-plan.md)*
