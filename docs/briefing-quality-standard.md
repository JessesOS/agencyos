# Briefing Quality Standard

**Purpose:** Define what makes an AgencyOS briefing good. Use this to evaluate agent output, calibrate prompts, and maintain a consistent bar across all briefing types.

---

## The Standard in Plain English

A good briefing tells Jesse what he needs to know, in the order he needs to know it, without inventing anything or burying the critical items. It reads in under 10 minutes. It produces at least one concrete action before the session ends.

A bad briefing:
- Repeats obvious information without analysis
- Buries the critical flag under neutral commentary
- Invents or infers data that isn't there
- Is too long, too vague, or too hedged to be useful
- Leaves Jesse with "okay, so what do I do?"

---

## Quality Criteria

### 1. Clear

- The briefing has a defined structure and the reader can navigate it without reading linearly
- Section headings tell you what's in the section before you read it
- Risk levels (Critical / High / Watch / Healthy) are immediately visible
- Plain English throughout — no jargon, no corporate padding

### 2. Specific

- Client names, dollar amounts, percentages, and dates are used wherever available
- "CPL is too high" is not specific. "CPL $263 vs $60 target — 4.4× over" is.
- "Client is at risk" is not specific. "Contract renews 24 Jul, Karen unanswered for 15 days" is.
- Every recommended action names an owner and a due date

### 3. Ranked by priority

- Critical items appear first, always
- The reader should never have to hunt for the most urgent item
- Maximum 3 Critical flags per briefing — if everything is critical, nothing is
- Watch and Healthy sections exist to confirm non-urgent status, not to inflate length

### 4. Grounded in data

- Every risk signal traces back to a field in the normalized data
- Confidence level is disclosed if any record has significant gaps
- Health score basis is visible — the reader can see what signals went into the score
- Data quality notes are included for any record with null fields or low confidence

### 5. No invented facts

This is the most important rule.

If a field is null, the briefing says so. If sentiment is unknown, it says "unknown — no clear signal." If a health score can't be calculated reliably, it says that rather than guessing.

An agent that invents data is worse than useless — it creates false confidence and bad decisions.

Specific examples of what not to invent:
- Positive sentiment from the absence of negative signals
- Lead counts from campaigns that didn't report
- Contract end dates that aren't in the source data
- Client emotions or intentions based on a single note

### 6. Plain-English Australian agency tone

- Direct, professional, practical
- Not corporate. Not formal. Not fluffy.
- Short sentences. Active voice. Clear outcomes.
- Write like a smart operator who knows the tradies space
- "Jesse calls Karen personally today. Do not delegate." — correct
- "It may be advisable to consider proactively reaching out to the client." — incorrect

### 7. Maximum 3 Critical flags

If more than 3 items are flagged Critical:
- The agent is over-flagging (calibration issue — tighten the threshold)
- Or there is a genuine portfolio crisis that requires a separate escalation process (very rare)

In normal operations, the ideal is 0–2 Critical flags per weekly briefing. More than 3 means something is wrong with either the portfolio or the prompt.

### 8. Clear owner, action, and date for every recommendation

Every recommended action must include:
- **What**: a specific task, not a vague direction
- **Who**: a named person or role
- **When**: a date or time window (today / 48h / EOD 1 Jul / before renewal call)

"Sort out the Pristine situation" is not a valid action. "Jesse calls Karen personally before 10am today and presents the creative recovery plan" is.

### 9. Draft messages labelled correctly

Every draft client message must include:
- The label `DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING`
- The draft itself written in the appropriate tone for the client relationship
- No internal team names in the client-facing copy unless they're publicly known

### 10. No automatic system changes

A briefing never executes anything. It never sends. It never updates. It never creates records in GHL, Meta, or any other system.

This rule is absolute. Any briefing that implies it has taken an action (other than writing its own output file) contains an error.

---

## Quality Checklist

Use this to evaluate any Agent briefing before acting on it:

```
STRUCTURE
[ ] Executive summary leads with overall portfolio health
[ ] At-risk clients listed first, ranked by severity
[ ] Watch clients listed separately from healthy clients
[ ] Systemic patterns identified (or explicitly noted as "none identified")
[ ] Recommended actions table at the end with owner + due date
[ ] Data quality notes present

CONTENT QUALITY
[ ] Every risk signal includes a specific number or date from the data
[ ] No sentiment claimed without a clear data signal
[ ] All null or missing fields are disclosed, not filled in
[ ] Health score basis is visible (what signals contributed)
[ ] No more than 3 Critical flags
[ ] Every recommended action has: what, who, when

TONE AND LANGUAGE
[ ] Plain-English Australian agency language throughout
[ ] No corporate filler phrases
[ ] Active voice — specific actions, specific people
[ ] Draft messages are written to the specific client's voice and situation

SAFETY AND APPROVAL
[ ] All draft messages labelled DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING
[ ] No implication that any external action has been taken
[ ] Read-only confirmation footer present
[ ] No API keys, tokens, or internal credentials referenced
```

---

## Common Quality Failures and Fixes

| Failure | Example | Fix |
|---|---|---|
| Vague signals | "Performance is below expectations" | Include actual vs target numbers |
| Invented sentiment | "Client seems satisfied" (based on nothing) | Replace with "sentiment: unknown — no recent signal" |
| Over-flagging | 5 Critical items in one briefing | Raise health score threshold for Critical classification |
| Missing owner | "Creative refresh needed" | "Ads Manager to deliver 2 new concepts by 2 Jul" |
| Missing date | "Contact the client soon" | "Jesse calls before 10am today" or specific date |
| Weak draft message | Generic check-in that could apply to any client | Reference specific CPL figures, specific client situation |
| Missing data note | Briefing doesn't disclose GreenThumb has no campaign data | Add data quality note: "no campaign data — pre-launch" |
| Corporate language | "It may be advisable to proactively engage the client" | "Call Karen today. Don't delegate this one." |

---

## How to Calibrate the Agent

If the briefing is consistently failing a quality criterion, update the relevant section of the prompt in `scripts/run-client-risk-briefing.js`:

| Quality issue | Where to fix |
|---|---|
| Over-flagging Critical | Raise the health_score or renewal_days threshold in system prompt |
| Weak specificity | Add "always include actual vs target numbers" to instructions |
| Corporate language | Add 2–3 tone examples to the system prompt |
| Missing data notes | Add "always include a data quality section even if all data is clean" |
| Draft messages too generic | Add "reference the specific CPL figure and timeline in every draft message" |

After updating the prompt, run a dry run first:
```bash
npm run briefing -- --dry-run
```

Then run with the API and review the new output against this checklist before relying on it operationally.

---

*See also: [Briefing Operating System](briefing-operating-system.md) | [Client Risk Briefing Output Standard](../agents/runtime/client-risk-briefing-output-standard.md) | [Agent Runtime Model](agent-runtime-model.md)*
