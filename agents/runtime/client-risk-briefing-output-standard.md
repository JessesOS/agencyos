# Client Risk Briefing — Output Standard

**Purpose:** Define the exact expected output format for the Client Risk Agent. Every briefing the agent produces must conform to this structure. Use this when reviewing agent output, calibrating the prompt, or training new team members to read briefings.

---

## File Details

| Property | Value |
|---|---|
| Output file | `data/live/client-risk-briefing.output.md` |
| Prior run | `data/live/client-risk-briefing.previous.md` |
| Format | Markdown |
| Expected length | 600–1,200 words (excluding tables) |
| Max critical flags | 3 |
| Required sections | 8 (see below) |

---

## Required Section Structure

Every briefing must contain all 8 sections in this order.

---

### Section 1: Executive Summary

**Purpose:** One paragraph giving Jesse an immediate read on overall portfolio health. Should be scannable in 30 seconds.

**Must include:**
- Overall portfolio characterisation (e.g. "split: two at risk, three healthy, one pre-launch")
- Total MRR at risk (sum of at-risk and critical client MRR)
- The single most urgent item to act on today

**Must not include:**
- More than 4 sentences
- Data that contradicts the detailed sections below
- Invented figures or sentiment

**Example:**
> Portfolio health is mixed. Two clients require immediate intervention — Pristine (critical, contract renews in 24 days) and Ace (elevated CPL, creative fatigue). Three accounts are healthy and performing on or below CPL targets. Total MRR at risk: $7,800. The critical action today is Jesse calling Karen at Pristine personally before the renewal window closes.

---

### Section 2: Critical Client Risks

**Purpose:** Detailed breakdown of clients with health_score < 50 OR renewal_risk = critical. Maximum 3 entries.

**Per entry must include:**

```
Client name + health score + MRR + renewal date (if within 60 days)
Risk signals: specific, numbered, with actual values vs targets
Internal action: specific task, named owner, time window
Draft client message: full message text, labelled clearly as draft
```

**Risk signals must use numbers, not adjectives:**
- ✅ "CPL $263 vs $60 target — 4.4× over"
- ❌ "CPL is very high compared to target"

**Draft message must:**
- Be labelled: `⚠️ DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING`
- Reference the specific client situation (not a generic template)
- Be written in the appropriate relationship tone (direct with long-term clients, more formal with newer ones)
- Not include internal team names unless publicly known to the client

**If no clients qualify for Critical:** write "No clients currently at critical risk. See Watch Clients below."

---

### Section 3: Watchlist

**Purpose:** Clients with health_score 50–74, OR clients in "At Risk" stage with health above 50, OR pre-launch clients with blockers.

**Per entry:** one to two sentences covering the specific signal to monitor and the trigger for escalation.

**Example:**
> **GreenThumb Landscaping** (Health: 75/100 · MRR: $2,800): Pre-launch — build blocked on brand assets due from Sam 1 Jul. Escalate to Critical if assets not received by EOD 1 Jul.

---

### Section 4: Recommended Internal Actions

**Purpose:** A prioritised action table covering all tiers — Critical, High, Watch, Growth, and Upsell.

**Format:** Markdown table with 4 columns: Priority · Action · Owner · Due

**Rules:**
- Every action must have a named owner (person or role, not "the team")
- Every action must have a specific due date or time window
- Critical actions must appear in the first 1–3 rows
- Growth and Upsell actions must appear last — they're not urgent

**Table format:**

```markdown
| Priority | Action | Owner | Due |
|---|---|---|---|
| 🔴 Critical | [specific action] | [owner] | [date] |
| 🔴 High | [specific action] | [owner] | [date] |
| 🟡 Watch | [specific action] | [owner] | [date] |
| 🟢 Growth | [specific action] | [owner] | [date] |
```

---

### Section 5: Healthy Clients

**Purpose:** Brief confirmation that healthy accounts are on track. Signals expansion or upsell opportunities.

**Per client:** Two to three sentences covering health score, key performance metric (CPL actual vs target, leads MTD), any notable signal (expansion conversation, referral activity, upsell trigger).

**Must not:** Repeat information already in the Critical or Watch sections.

---

### Section 6: Draft Client Messages

**Purpose:** Collect all draft messages in one section for easy review and action in a single session.

This section aggregates the draft messages from Section 2 for clients who have a recommended outreach, making it easy to approve and send them without scrolling back through the briefing.

**Format per message:**

```
Client: [Name]
Priority: [Critical / High / Watch]
⚠️ DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING

[Full message text]
```

**If no draft messages are needed:** write "No draft client messages required this briefing."

---

### Section 7: Data Gaps and Low Confidence Items

**Purpose:** Disclose any records with null fields, inferred values, or low confidence ratings. This is a transparency section — the reader must know how much to trust the briefing.

**Must include:**
- Any client where a key field was null or inferred
- Any client where `_meta.confidence` is `medium` or `low`
- An explicit note when sentiment is `unknown`
- An explanation of how the gap affected the analysis (e.g. "health score calculated without campaign data — may be inflated")

**If all records are high confidence:** write "All 6 client records are high confidence. No significant data gaps identified."

---

### Section 8: Human Approval Required

**Purpose:** Explicit sign-off section. Must appear at the bottom of every briefing, verbatim.

```markdown
---
## Human Approval Required

This briefing is read-only output from the AgencyOS Client Risk Agent.

**No messages have been sent.**
**No records have been updated in GHL, Meta, or any live system.**
**No pipeline stages have been changed.**

Before taking any action based on this briefing:
1. Review all recommended actions and confirm you agree with the framing
2. Edit and personally approve any draft messages before sending
3. Assign owners and due dates before delegating

All critical escalations must be actioned by Jesse personally.

*Generated by Client Risk Agent · AgencyOS · Data mode: [mode] · [timestamp]*
```

---

## Optional Section: Systemic Patterns

Include this section when the same issue is appearing across 2+ client accounts. It sits between Section 5 (Healthy Clients) and Section 6 (Draft Messages).

**Format:** 1–3 paragraphs, each covering a single pattern with:
- What the pattern is (specific, with numbers)
- Which clients are affected
- The likely root cause
- One recommended structural fix

**Example:**
> Creative fatigue is the leading indicator of CPL blowout across the portfolio. Both at-risk accounts (Pristine: 4.2 frequency, Ace: 3.8) are showing elevated CPL that tracks directly to ad fatigue. Healthy accounts are all below 2.5 frequency. Recommend setting a frequency alert at 3.0 — any account hitting 3.0+ triggers an automatic creative review task.

---

## What the Agent Must Never Include

| Prohibited content | Reason |
|---|---|
| Invented sentiment without a clear signal | Produces misleading confidence |
| Calculated health scores with fewer than 2 data inputs | Results unreliable — return null instead |
| Instructions for the agent to take live system actions | Read-only constraint |
| API keys, tokens, or internal credentials | Security |
| More than 3 Critical flags | Produces alert fatigue |
| Vague actions without owners or dates | Unactionable |
| Client names in system output paths or file names | Accidental data exposure |
| Messages sent or actions taken confirmation | Nothing is sent; never imply otherwise |

---

## Format Reminders

- Section headings: `## Section Name` (H2)
- Client entries within sections: bold client name, then signals, action, and draft
- Recommended actions: always in a Markdown table
- Draft messages: always preceded by the `⚠️ DRAFT` label
- Footer: always ends with the Human Approval Required section verbatim

---

*See also: [Client Risk Agent Spec](../client-risk-agent.md) | [Briefing Quality Standard](../../docs/briefing-quality-standard.md) | [Briefing Operating System](../../docs/briefing-operating-system.md)*
