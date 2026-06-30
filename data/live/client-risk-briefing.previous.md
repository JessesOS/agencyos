# Client Risk Briefing — 2026-06-30

---

## 1. Executive Summary

The active client portfolio has a critical data integrity problem: all 3 unique active clients (Bruce Chaplin / BCTD Management, Ben Baker, Troy Rudoll) are returning fully null records — no MRR, no health scores, no contact history, no campaign data — making any meaningful risk scoring impossible from the normalized feed alone. However, the open task queue and prior risk register surface real, time-sensitive risks for **Pristine Property Services**, **Ace Plumbing & Gas**, **Sharp Edge Electrical**, **GreenThumb Landscaping**, and **Breezy Air Conditioning** — none of whom appear in the normalized data feed, which is itself a data pipeline failure that needs immediate investigation. Total MRR at risk cannot be quantified today due to null financial fields across all records. The single most urgent action today is Jesse calling Karen at Pristine Property Services — this task is due **today, 2026-06-30**, and is flagged critical with 15 days already on the risk register.

---

## 2. Critical Client Risks

> ⚠️ **DATA PIPELINE NOTE:** The normalized client data feed returned only 3 unique clients, all with fully null fields and low confidence. Pristine Property Services, Ace Plumbing & Gas, and all other clients referenced in the task queue and risk register are **not present in the normalized feed**. Risk assessments below are derived entirely from the open task queue and prior risk register — not from live GHL/Meta metrics. All health scores, CPL figures, and MRR values are null.

---

**Pristine Property Services** (Health: null — insufficient data · MRR: null · Renews: unknown)

- **Risk signals:**
  - Critical-severity risk open for **15 days** in prior risk register — this is not a new issue
  - Campaign restructure task flagged critical, due **today 2026-06-30** — no completion confirmed
  - Personal call from Jesse to Karen flagged critical, due **today 2026-06-30** — not yet actioned (as of briefing generation)
  - Goodwill retention offer task also due **today** — suggests churn conversation is live or imminent
  - CPL vs target: null — cannot quantify, but the presence of a critical campaign restructure task implies performance is materially off
- **Internal action:** Jesse calls Karen today (2026-06-30) before EOB; Ads Manager delivers campaign restructure plan (new targeting + creative) today; Jesse prepares and presents goodwill retention offer in same conversation if Karen is receptive
- **⚠️ DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING**

  > Hi Karen, it's Jesse from RT Digital. I wanted to reach out personally today — I know things haven't been tracking the way we both want them to, and I take full ownership of that. I've got the team working on a full campaign restructure right now — new targeting and fresh creative — and I want to walk you through exactly what we're changing and why. Can we jump on a quick call today? I also want to make sure we're doing right by you, and I've got something I'd like to put on the table. Let me know what time suits — I'm flexible today. — Jesse

---

**Ace Plumbing & Gas** (Health: null — insufficient data · MRR: null · Renews: unknown)

- **Risk signals:**
  - High-severity risk open for **7 days** in prior risk register, status: in progress
  - Personal check-in message from Jesse due **today, 2026-06-30** — not yet confirmed sent
  - New creative brief (3 fresh ad concepts) due **tomorrow, 2026-07-01** — Ads Manager ownership
  - Reason for risk elevation unknown — no notes, CPL data, or sentiment signal in the data feed; risk inference is based solely on task queue signals
- **Internal action:** Jesse sends personal check-in message to Ace Plumbing & Gas contact today (2026-06-30); Ads Manager delivers 3 new ad concept briefs by 2026-07-01 EOD
- **⚠️ DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING**

  > Hey [Client Name], Jesse here. Just wanted to check in personally and see how things are feeling from your end. The team's been heads down on fresh creative for you and I want to make sure you're seeing the effort we're putting in. Let's catch up briefly this week — even a 15-minute call works. What does your schedule look like? — Jesse

---

> **No third Critical entry raised.** Only 2 clients have current critical or high-risk register entries with same-day deadlines. Elevating a third client to Critical without supporting data would breach the maximum-3 guardrail and misrepresent portfolio risk.

---

## 3. Watchlist

**Sharp Edge Electrical** — Low-severity flag opened today in the risk register; a Gold Coast expansion proposal is due 2026-07-05 (owned by Jesse). No performance data available in the feed. Monitor: proposal completion by 2026-07-05; escalate if proposal slips or client makes contact about timeline before Jesse delivers.

**GreenThumb Landscaping** — Currently blocked on brand assets from Sam (client-side dependency); funnel build cannot proceed until assets are received. Chase task due 2026-07-01, build due 2026-07-03. Escalate immediately if Sam has not responded by EOD 2026-07-01 — a build delay beyond 2026-07-03 risks onboarding dissatisfaction.

**Breezy Air Conditioning** — Second location proposal due 2026-07-07 (Jesse). No risk register entry, which reads as a growth/upsell signal rather than a risk. Monitor: ensure proposal is delivered on time; a missed deadline on an expansion conversation is a relationship risk. No escalation trigger yet.

**Bruce Chaplin / BCTD Management PTY LTD** — Stage: onboarding. All data fields null. Cannot assess health, engagement, or campaign performance. Escalation trigger: any null record in an active onboarding stage beyond 7 days without contact data is a delivery risk by default.

**Ben Baker** — Stage: building. All data fields null. Same position as Bruce Chaplin. Escalation trigger: if no contact or build progress is logged within the next 7 days.

**Troy Rudoll** — Stage: live. All data fields null. A live client with no contact history, no CPL data, and no GHL login data is the highest-risk of the three null records — they are actively receiving service (or should be). Escalate to account owner (GHL ID: gr66b6GNWYSluPqUkQFH) immediately to confirm this client is being serviced and is not silently churning.

---

## 4. Recommended Internal Actions

| Priority | Action | Owner | Due |
|---|---|---|---|
| 🔴 Critical | Call Karen at Pristine Property Services personally — retention conversation, present goodwill offer | Jesse | 2026-06-30 (today, EOB) |
| 🔴 Critical | Deliver campaign restructure plan for Pristine Property Services (new targeting + creative) | Ads Manager | 2026-06-30 (today, EOB) |
| 🔴 Critical | Send personal check-in message to Ace Plumbing & Gas contact | Jesse | 2026-06-30 (today, EOB) |
| 🟠 High | Deliver 3 new ad concept briefs for Ace Plumbing & Gas | Ads Manager | 2026-07-01 |
| 🟠 High | Chase Sam (GreenThumb Landscaping) for brand assets | Delivery Lead | 2026-07-01 |
| 🟠 High | Complete funnel build for GreenThumb Landscaping (pending asset receipt) | Delivery Lead | 2026-07-03 |
| 🟠 High | Draft and deliver Gold Coast expansion proposal for Sharp Edge Electrical | Jesse | 2026-07-05 |
| 🟠 High | Prepare second location proposal for Breezy Air Conditioning | Jesse | 2026-07-07 |
| 🟡 Medium | Investigate why Troy Rudoll (stage: live) has zero data in the normalized feed — confirm active servicing | Account Owner (GHL: gr66b6GNWYSluPqUkQFH) | 2026-07-01 |
| 🟡 Medium | Investigate and resolve data pipeline failure — 5 named active clients absent from normalized feed; 3 present records fully null | Ops / Integrations | 2026-07-01 |
| 🟡 Medium | Log contact records, package details, and MRR for Bruce Chaplin / BCTD Management (stage: onboarding) | Account Owner (GHL: LTCvdvM04WNgBk2tOAIi) | 2026-07-01 |
| 🟡 Medium | Log contact records, package details, and MRR for Ben Baker (stage: building) | Account Owner (GHL: T5xlj0lScWiUkLTC1Pfi) | 2026-07-01 |

---

## 5. Healthy Clients

No clients can be confirmed healthy this briefing. No client in the normalized feed has a health score, MRR, CPL, or any metric on record — all 3 unique normalized records return `health_score: null` with basis `insufficient_data`. Pristine Property Services, Ace Plumbing & Gas, Sharp Edge Electrical, GreenThumb Landscaping, and Breezy Air Conditioning are absent from the normalized feed entirely.

**Breezy Air Conditioning** is the only client with a positive signal (second location expansion proposal in the task queue — a growth indicator), but without health score, CPL, or MRR data, a "healthy" classification cannot be confirmed. It is noted as a likely growth client pending data.

---

## 6. Draft Client Messages

**Client:** Pristine Property Services · **Priority:** Critical
⚠️ DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING

> Hi Karen, it's Jesse from RT Digital. I wanted to reach out personally today — I know things haven't been tracking the way we both want them to, and I take full ownership of that. I've got the team working on a full campaign restructure right now — new targeting and fresh creative — and I want to walk you through exactly what we're changing and why. Can we jump on a quick call today? I also want to make sure we're doing right by you, and I've got something I'd like to put on the table. Let me know what time suits — I'm flexible today. — Jesse

---

**Client:** Ace Plumbing & Gas · **Priority:** High
⚠️ DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING

> Hey [Client Name], Jesse here. Just wanted to check in personally and see how things are feeling from your end. The team's been heads down on fresh creative for you and I want to make sure you're seeing the effort we're putting in. Let's catch up briefly this week — even a 15-minute call works. What does your schedule look like? — Jesse

---

## 7. Data Gaps and Low Confidence Items

This briefing has significant data quality issues that materially limit risk assessment. Full disclosure:

**Duplicate records in feed:** Each of the 3 unique clients (Bruce Chaplin, Ben Baker, Troy Rudoll) appears **5 times** in the raw feed (15 total records, 3 unique IDs). This suggests a pipeline or query looping fault. The deduplication was handled here by treating each unique ID once, but the root cause must be investigated — it indicates the data normalization layer is not functioning correctly.

**5 named active clients absent from normalized feed entirely:** Pristine Property Services, Ace Plumbing & Gas, Sharp Edge Electrical, GreenThumb Landscaping, and Breezy Air Conditioning all appear in the task queue and risk register but have **zero records in the normalized data feed**. This is the most significant data gap. All risk assessments for these clients are inferred from task metadata and the prior risk register only — no GHL metrics, no Meta CPL, no health scores, no MRR, no contact history. Confidence: low.

**All 3 normalized client records are fully null:** Every quantifiable field (MRR, health score, CPL, leads MTD, last contact, contract end date, GHL login data) is null for Bruce Chaplin, Ben Baker, and Troy Rudoll. Health score basis is `insufficient_data` for all three. No risk scoring, CPL variance, or renewal risk assessment is possible for these clients.

**Troy Rudoll is flagged stage: live with zero data.** A live client with no contact, no campaign metrics, and no GHL login data is a silent churn risk that cannot be quantified. This needs same-day investigation by the account owner.

**Owner fields are GHL system IDs only** (e.g., `LTCvdvM04WNgBk2tOAIi`) — no human names resolved. Action assignments for these three clients reference the ID only; ops team should map IDs to staff names before delegating.

**MRR at risk: cannot be calculated.** Every MRR field across all records is null. The "total MRR at risk" figure in Section 1 could not be produced. This is a critical business intelligence gap.

---

## Human Approval Required

---

This briefing is read-only output from the AgencyOS Client Risk Agent.

**No messages have been sent.**
**No records have been updated in GHL, Meta, or any live system.**
**No pipeline stages have been changed.**

Before taking any action based on this briefing:
1. Review all recommended actions and confirm you agree with the framing
2. Edit and personally approve any draft messages before sending
3. Assign owners and due dates before delegating

All critical escalations must be actioned by Jesse personally.

*Generated by Client Risk Agent · AgencyOS · Data mode: live · 2026-06-30T09:40:35.412Z*