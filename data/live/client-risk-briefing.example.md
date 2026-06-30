## Client Risk Briefing — 2026-06-30

### Summary

Portfolio health is split: two clients are performing well, one is a genuine churn risk requiring Jesse's personal attention this week, one needs a creative intervention, and two are pre-launch with no campaign data yet. Total MRR at risk: $7,800. The critical flag is Pristine — the contract renews in 24 days and Karen has had an unanswered message for 15 days. Everything else is manageable.

---

### 🔴 At-Risk Clients

- **Pristine Property Services** (Health: 34/100 · MRR: $4,800)
  - Risk signals: Contract renews 24 Jul (24 days). CPL $263 vs $60 target — 4.4× over. Frequency 4.2 — severe creative fatigue. Karen sent a frustrated message on 14 Jun; 15 days unanswered. Stage: At Risk. Renewal risk: critical.
  - Internal action: **Jesse calls Karen personally today.** Do not delegate. Acknowledge the CPL issue directly, take ownership, and present a specific recovery plan (new creative, audience reset) before the renewal conversation. Loop in Ads Manager this week for the creative refresh.
  - DRAFT client message ⚠️ DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING:

    > Hi Karen — I wanted to reach out personally. I can see the recent lead costs haven't been where we need them, and I want to make sure we're addressing that directly with you. I've reviewed the campaign and have a clear plan to get performance back on track. Can we jump on a call this week? I'll walk you through what we're changing and what you can expect. Let me know what works for you.
    >
    > — Jesse

- **Ace Plumbing & Gas** (Health: 61/100 · MRR: $3,000)
  - Risk signals: CPL $135 vs $75 target — 1.8× over. Frequency 3.8 — creative fatigue starting. Tony described leads as "feeling slow" in the last call (18 Jun). No upcoming appointments booked. Stage marked At Risk despite a health score that says Watch — the stage flag is the stronger signal here.
  - Internal action: Book a proactive check-in call with Tony this week. Lead with the creative refresh plan — have 2–3 new creative concepts ready before the call. Ads Manager should action the creative brief within 48 hours.
  - DRAFT client message ⚠️ DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING:

    > Hey Tony — checking in to give you an update on the campaign. We've identified an opportunity to refresh the creative which we expect will bring the cost per lead back down. We're already working on it. Can we grab 20 mins this week to walk you through what we're changing?
    >
    > — RT Digital

---

### 🟡 Watch Clients

- **GreenThumb Landscaping** (Health: 75/100 · MRR: $2,800): Pre-launch — build blocked on brand assets due from Sam 1 Jul. Flag immediately if assets don't arrive by EOD tomorrow. No Meta data yet.

---

### 🟢 Healthy Clients

**Sharp Edge Electrical** (Health: 88/100 · MRR: $5,500): CPL $68 vs $80 target. 24 leads MTD. Craig engaged and referring clients. Expansion conversation (Gold Coast second location) is live — draft proposal before the Jul 15 review.

**Breezy Air Conditioning** (Health: 91/100 · MRR: $5,000): Best performer. CPL $89 vs $100 target. 31 leads MTD. AI voice agent booking 40% of inbound unassisted. Second location expansion confirmed for Q3. Expansion strategy call booked for 7 Jul. Strong referral source — treat this account as a case study candidate.

**Total Roof Solutions** (Health: 82/100 · MRR: $2,000): CPL $70 vs $80 target. 14 leads MTD. Darren mentioned follow-up volume is getting hard to manage — this is an upsell signal (GHL AI agent for follow-up). Expansion conversation tentatively booked for 10 Jul.

---

### Systemic Patterns

**Creative fatigue is the leading indicator of CPL blowout.** Both at-risk accounts (Pristine: 4.2 frequency, Ace: 3.8 frequency) are showing elevated CPL that tracks directly to ad fatigue. The healthy accounts (Sharp Edge: 2.1, Breezy: 2.3, Total Roof: 1.9) are all below 2.5 frequency and performing on or below CPL targets. Recommendation: set a frequency threshold alert at 3.0 — any account hitting 3.0+ should trigger an automatic creative review task.

**Follow-up capacity is becoming a constraint at the healthy end.** Total Roof and Breezy are both generating leads faster than their manual follow-up can handle. This is a good problem — but if not addressed, lead waste will erode results and create churn risk at what are currently the best accounts. AI voice agent deployment is the natural next step for both.

---

### Recommended Actions Table

| Priority | Action | Owner | Due |
|---|---|---|---|
| 🔴 Critical | Call Karen at Pristine personally — acknowledge CPL issue and present recovery plan | Jesse | Today |
| 🔴 Critical | Creative refresh for Pristine — new concepts to Jesse for approval | Ads Manager | 2 Jul |
| 🔴 High | Book check-in with Tony at Ace — have creative refresh plan ready | Jesse / CS | 2 Jul |
| 🟡 Watch | Confirm GreenThumb brand assets received from Sam | Delivery Lead | 1 Jul EOD |
| 🟢 Growth | Draft Gold Coast expansion proposal for Sharp Edge (for Jul 15 review) | Jesse | 10 Jul |
| 🟢 Growth | Breezy second-location expansion strategy — prepare for 7 Jul call | Jesse | 7 Jul |
| 🟢 Upsell | Explore AI voice agent for Total Roof to handle follow-up volume | Jesse | 10 Jul |

---

### Data Quality Notes

- **GreenThumb Landscaping**: No Meta campaign data (launch_date null, meta_campaign_id null) — campaign performance cannot be assessed. Health score reflects pre-launch status only.
- **Pristine Property Services**: Health score of 34 is calculated from available signals. The `days_since_contact` field (15+ days) and `renewal_risk: critical` are the strongest inputs. Confidence: high — signals are consistent across notes, stage, and custom fields.
- **Ace Plumbing & Gas**: Stage listed as "At Risk" in GHL but health score is 61 (Watch threshold). The stage classification is treated as the authority here since it reflects manual owner assessment, which may include information not captured in the normalized record.
- All other records: confidence high. No significant missing fields.

---

*Generated by Client Risk Agent · AgencyOS · Data mode: ghl_export*
*All draft messages require human review before sending. No actions have been taken in GHL, Meta, or any live system.*
*Run `npm run risk-briefing` to generate a live briefing from current normalized data.*
