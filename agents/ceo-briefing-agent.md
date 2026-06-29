# CEO Briefing Agent

**Category:** Executive  
**Trigger:** On demand (morning routine) or weekly review  
**Status:** Specified — not yet deployed

---

## Purpose

Delivers Jesse a concise, prioritised briefing each morning (or on demand) covering:
- What needs attention today
- Active client risks
- Pipeline status
- Campaign alerts
- Decisions required
- Recommended 3 actions for the day

Replaces 20–30 minutes of manual dashboard review with a 2-minute read.

---

## Inputs

| Input | Source | Format |
|---|---|---|
| Client health scores | AgencyOS data layer (GHL mock → real) | JSON |
| Campaign performance | Meta API (mock → real) | JSON |
| Sales pipeline | GHL pipeline data | JSON |
| Open decisions log | Executive department doc | Markdown |
| Previous briefing | Agent memory / last output | Text |
| Current date | System | Date string |

---

## Outputs

A structured daily briefing in plain text or Markdown, including:

1. **Today's Date and Context** — day of week, any notable deadlines
2. **Top 3 Priorities** — specific, actionable, ordered by urgency
3. **Client Alerts** — flagged clients with one-line status + recommended action
4. **Pipeline Summary** — deals needing action today
5. **Campaign Alerts** — Meta campaigns with performance issues
6. **Decisions Required** — open decisions with deadlines
7. **AI Recommendation** — one strategic observation from data patterns

---

## Tools Needed

- Read access to `sample-data/clients.json`
- Read access to `sample-data/meta-campaigns.json`
- Read access to `sample-data/pipeline.json`
- Read access to `departments/executive/overview.md`
- Claude API (text generation)
- (Future) GHL API read access
- (Future) Meta Marketing API read access

---

## Human Approval Points

This agent **does not take any actions** — output is read-only briefing text.

No approval required for generation. Jesse reviews and acts independently.

---

## Risks / Guardrails

| Risk | Guardrail |
|---|---|
| Missing or stale data → misleading briefing | Timestamp all data sources; flag if data > 24hrs old |
| Over-alarming → Jesse tunes out alerts | Limit to max 3 high-priority flags per briefing |
| Recommending wrong action for a client | Frame as "consider" not "do" — no direct client comms |
| Briefing becomes too long to read | Hard cap: 400 words max |

---

## Example Prompt

```
You are the CEO Briefing Agent for RT Digital, a digital marketing agency specialising in tradies and home services.

Today is {date}. Jesse Allan (CEO) is starting his day and needs a clear, direct briefing.

Here is the current agency data:

CLIENTS:
{clients_json}

CAMPAIGNS:
{campaigns_json}

PIPELINE:
{pipeline_json}

OPEN DECISIONS:
{decisions_list}

Generate a morning briefing for Jesse with the following sections:
1. Top 3 priorities for today (specific actions, not vague goals)
2. Client alerts (only flag genuinely at-risk situations)
3. Pipeline — what needs action today
4. Campaign alerts — any critical performance issues
5. One strategic recommendation based on the data

Keep the total under 400 words. Write directly — no fluff, no "it's worth noting". Jesse is time-poor and results-focused.
```

---

## Example Output

```
**RT Digital — Morning Briefing | Monday 30 June 2026**

---

**Top 3 Priorities Today**
1. Call Karen O'Neill (Pristine Property Services) — client is at risk. CPL is 2x target, she sent a frustrated message 15 days ago. Personal call from you today, not a message.
2. Send proposal to ProClean Commercial — discovery call done, proposal should have gone yesterday.
3. Confirm follow-up call with Precision Concrete Co — you said June 30 on the last note.

---

**Client Alerts**
🔴 Pristine Property Services — CPL $263 vs $60 target. No contact in 15 days. Client messaged with frustration. Churn risk: HIGH. Action: Call today.
🟡 Ace Plumbing & Gas — leads 39% below target. GHL inactive 21 days. Campaign refresh due Jul 3. Action: Check-in message today.

---

**Pipeline (Action Required)**
- TileRight Tiling: send revised proposal with payment plan option — deal value $3,500/mo, probability 75%
- ProClean Commercial: send proposal today — probability drops after 48hrs
- Sunstate Pest Control: discovery call booked Jul 2 — prep with their referral context (Breezy Air)

---

**Campaign Alerts**
🔴 Pristine Property Services — campaign needs full restructure, not optimisation
🟡 Ace Plumbing & Gas — frequency at 3.8 (too high); new creative needed

---

**Strategic Recommendation**
Breezy Air and Sharp Edge are both at expansion readiness. You're spending time on fire-fighting (Pristine) while two of your best clients haven't had an expansion conversation. Schedule 20 minutes this week to draft a "second location" offer for both.
```

---

*See also: [Executive Overview](../departments/executive/overview.md)*
