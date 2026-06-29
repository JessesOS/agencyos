# Prospecting Agent

**Category:** Sales / Growth  
**Trigger:** On demand — when Jesse wants to run outbound prospecting for a specific ICP or location  
**Status:** Specified — not yet deployed

---

## Purpose

Generates personalised outreach sequences for cold prospecting to tradies and home services businesses. Given a target ICP and a list of prospects, produces:
- A 5-step outreach sequence (SMS, email, or LinkedIn)
- Personalised first messages for each prospect
- A qualification script for discovery calls
- Follow-up messaging if no response

Reduces time spent writing outreach from 2 hours to 15 minutes per campaign.

---

## Inputs

| Input | Source | Required |
|---|---|---|
| Target ICP | Sales overview / ICPs doc | Required |
| Target location / city | Jesse's direction | Required |
| Target industry (specific trade) | Jesse's direction | Required |
| Prospect list | Manual input or database export | Required (min 10) |
| Channel preference | Jesse's direction | Required |
| Offer to lead with | Products and Offers doc | Required |
| Any personalisation data per prospect | Research or LinkedIn | Optional |

**Prospect list format (minimum):**
- Business name
- Owner/contact name
- Phone or email
- City
- Industry

---

## Outputs

1. **Outreach sequence** — 5 touchpoints with timing and channel
2. **Message 1 (cold)** — personalised per prospect or easily customisable template
3. **Messages 2–5** — follow-up variations (different angle each time)
4. **Discovery call script** — qualification questions and flow
5. **Objection responses** — 5 most common objections with reply
6. **Disqualification criteria** — when to stop pursuing a prospect

---

## Tools Needed

- Claude API (sequence and copy generation)
- Read access to `docs/icps.md`
- Read access to `docs/products-and-offers.md`
- Read access to `departments/sales/overview.md`
- (Future) GHL API — create contacts and enrol in automation sequence
- (Future) LinkedIn Sales Navigator API
- (Future) Apollo or Clay integration for prospect data

---

## Human Approval Points

1. **Jesse reviews and approves** all outreach sequences before sending
2. **Each personalised message reviewed** before sending to a specific prospect
3. **No bulk sends** without Jesse's explicit sign-off

The agent drafts. Jesse sends (or approves automated send).

---

## Risks / Guardrails

| Risk | Guardrail |
|---|---|
| Generic, spammy messaging → damages RT Digital reputation | All messages must be specific to the prospect's industry and location |
| False claims about results | Only use actual client results (from sample data or real results); never invent statistics |
| Messaging that feels pressured or desperate | Tone must be consultative — "here's what we've seen" not "you NEED this" |
| Over-messaging / annoying prospects | Hard cap: max 5 touchpoints over 21 days; then move to nurture or close |
| Non-compliant SMS (spam) | All SMS outreach must comply with Australian Spam Act; include opt-out |

---

## Outreach Sequence Structure (Default)

| Touchpoint | Day | Channel | Angle |
|---|---|---|---|
| Message 1 | Day 0 | SMS or email | Specific insight or result |
| Message 2 | Day 3 | Same channel | Social proof / case study |
| Message 3 | Day 7 | Different channel | Direct offer or question |
| Message 4 | Day 12 | SMS or LinkedIn | Pattern interrupt / curiosity |
| Message 5 | Day 21 | Email | Soft close or breakup |

---

## Example Prompt

```
You are the Prospecting Agent for RT Digital. You write outreach sequences for tradies and home services businesses in Australia.

Create a 5-step outreach sequence for the following:

TARGET ICP: {icp_name}
INDUSTRY: {industry}
LOCATION: {location}
CHANNEL: {sms / email / linkedin}
LEAD WITH OFFER: {offer_name}
RESULT TO REFERENCE: {client_result_or_none}

PROSPECTS:
{prospect_list}

For each prospect, personalise Message 1 using their name, business name, and industry.

For Messages 2–5, write templates that can be used across all prospects with light personalisation ([name], [business], [city]).

Rules:
- Every message must be under 160 characters if SMS, under 5 sentences if email
- First message must not mention price
- Use a real result if provided — never invent statistics
- One clear call to action per message (book a call, reply yes/no, etc.)
- Australian English spelling and phrasing ("How ya going" is fine; "Hey there!" is not)
- End with a simple opt-out instruction on SMS messages
```

---

## Example Output (SMS sequence, Electricians — Brisbane)

```
SEQUENCE: Brisbane Electricians — Lead Machine — July 2026

---

MESSAGE 1 (Day 0) — Personalised per prospect:

To: Craig @ Sharp Edge Electrical
"Hey Craig, noticed you're running electrical in Brisbane — we've been helping tradies here get 12–20 inbound leads/month from Meta Ads. Happy to show you how it works? Reply YES and I'll send through a short example. — Jesse, RT Digital. Reply STOP to opt out."

---

MESSAGE 2 (Day 3) — Template:
"Hey [Name], following up from my last message. [Business in same city] went from 4 leads/month to 18 in their first 6 weeks with us — all from Facebook and Instagram. Worth a quick chat? Reply CALL and I'll send you a link. — Jesse"

---

MESSAGE 3 (Day 7) — Template:
"Hey [Name] — different question. Are you finding leads are inconsistent right now, or is it more a follow-up problem? We fix both but knowing which one you're dealing with helps. — Jesse, RT Digital"

---

MESSAGE 4 (Day 12) — Template:
"Hey [Name]. Last thing I'll send. We're taking on 2 more [trade] businesses in [city] this month. If timing's not right for you, totally understand — just wanted to make sure you saw this before we filled those spots. — Jesse"

---

MESSAGE 5 (Day 21) — Template:
"Hey [Name], closing the loop — if now's not the right time, no worries at all. I'll check back in a few months. If you ever want to see what we've built for other [trade] businesses, my calendar link is [link]. — Jesse"
```

---

*See also: [Sales Overview](../departments/sales/overview.md) | [ICPs](../docs/icps.md)*
