# AgencyOS Sprint 3 Roadmap

**Last updated:** June 2026  
**Current state:** Sprint 2 complete — active client operating layer built, demo-ready  
**Sprint 3 goal:** Validate the manual system, document delivery SOPs, and prepare for live GHL integration

---

## 7-Day Roadmap (Immediate Sprint)

### Day 1–2: Demo and validate
- [ ] Demo AgencyOS to Rich using `docs/demo-script-for-rich.md`
- [ ] Capture feedback: what's useful, what's confusing, what's missing
- [ ] Jesse runs the daily review workflow for the first time (`workflows/daily-agency-review.md`)
- [ ] Call Karen (Pristine) — use CS Reply Agent draft as prep

### Day 3–4: SOP — Client Onboarding
- [ ] Create `SOPs/client-onboarding-sop.md` — day-by-day checklist from contract signed to campaign live
- [ ] Include: GHL setup steps, campaign brief template, asset collection checklist, QA gate
- [ ] Walk Delivery Lead through it — verify it matches reality

### Day 5–6: SOP — Monthly Reporting
- [ ] Create `SOPs/monthly-reporting-sop.md` — step-by-step report generation process
- [ ] Include: who collects what data, when, in what format, who reviews, how it's sent
- [ ] Target: any team member can run this without Jesse

### Day 7: GHL readiness audit (all 6 sub-accounts)
- [ ] Run through `docs/ghl-readiness-checklist.md` for each sub-account
- [ ] Document what's non-standard in a simple spreadsheet or text file
- [ ] Create tasks in `sample-data/tasks.json` for each standardisation item

---

## 30-Day Roadmap

### Week 1 (Days 1–7): Validation + SOPs
As above.

### Week 2 (Days 8–14): Playbooks
- [ ] Create `playbooks/client-onboarding-playbook.md` — narrative guide for what good onboarding looks like, common mistakes, client expectations
- [ ] Create `playbooks/campaign-launch-playbook.md` — from creative brief to first lead, including Meta campaign structure
- [ ] Create `playbooks/database-reactivation-playbook.md` — end-to-end process for reactivation campaigns

### Week 3 (Days 15–21): Team workflows
- [ ] Ariana runs the CS check-in workflow independently (with oversight) for all 6 clients
- [ ] Delivery Lead updates GHL status fields in `clients.json` after the weekly GHL review
- [ ] First use of the CS Reply Agent in production — draft a real client message, review and send

### Week 4 (Days 22–30): GHL standardisation
- [ ] Standardise pipeline stage names across all 6 sub-accounts
- [ ] Standardise custom field naming convention
- [ ] Clean up deprecated/draft workflows in all sub-accounts
- [ ] Dedup contacts in any sub-account with known duplicates
- [ ] Confirm API scopes needed (see `integrations/goHighLevel/ghl-integration-plan.md`)

### End of 30 days: Integration decision
- Has the manual system proven its value?
- Is the team using it consistently?
- Are sub-accounts standardised enough to connect?

If yes: kick off Phase 2 GHL integration.

---

## 90-Day Vision

### What AgencyOS looks like at day 90

**For Jesse (CEO):**
- Morning briefing runs in 5 minutes — CEO Briefing Agent reads live GHL and Meta data
- Client risk review surfaces automatically every Monday morning
- No client goes 14+ days without contact — the system flags it before Jesse forgets
- Expansion opportunities are tracked and actioned proactively
- Weekly board-level summary (KPIs, MRR, pipeline, risks) available on demand

**For the team:**
- Delivery Lead runs GHL pipeline review from the AgencyOS dashboard — no manual data entry
- Ariana handles monthly reports, CS check-ins, and support ticket drafts from documented workflows
- Rich uses GHL Troubleshooting Agent as first-line diagnosis for technical issues
- Ben has a brief bank of campaign angles and creative frameworks per ICP

**For clients:**
- Faster onboarding (10 days vs 21) because the process is documented and not reinvented each time
- More proactive communication (CS check-ins are cadenced, not reactive)
- Consistent reporting format across all clients
- Earlier risk intervention — problems caught at "watch" rather than "at risk"

**For the business:**
- Scale from 6 to 12+ active clients without additional headcount
- Churn rate under 3% per month (from current unknown baseline)
- Average onboarding time ≤ 12 days
- Monthly reporting turnaround ≤ 2 hours per client

---

## What to Integrate First

When live API connections are ready, this is the priority order:

| Priority | Integration | Data Points | Why First |
|---|---|---|---|
| 1 | GHL — Breezy Air sub-account (pilot) | Lead count, open convs, automations, bookings | Healthiest account, lowest risk to pilot on |
| 2 | GHL — all sub-accounts | Same data model as above | Validate the pilot, then roll out |
| 3 | Meta — all active ad accounts | Spend, leads, CPL, frequency | Second-highest value data for daily decisions |
| 4 | GHL webhooks (real-time) | New contact created, appointment booked, stage change | Move from polling to event-driven |
| 5 | Stripe | Invoice status, MRR confirmation | Billing visibility in AgencyOS |
| 6 | Google Workspace (Calendar) | Meeting schedules, next client call | Contextual data for daily review |

---

## What Not to Integrate Yet

| Integration | Reason to Wait |
|---|---|
| Full GHL conversation content | Privacy — AgencyOS only needs counts, not content |
| Google Analytics / GA4 | Client website data — not enough value at current scale |
| LinkedIn Sales Navigator | Outbound sales not yet systematised |
| Supabase / database | Overkill — JSON files work fine at 6–15 clients |
| Zapier / Make (complex automation) | Build the manual system first, then automate proven flows |
| Slack integration | Nice to have; not blocking anything today |

---

## Success Metrics

### 7-Day Metrics
- [ ] Daily review run every weekday without skipping
- [ ] Demo delivered to Rich — feedback captured
- [ ] At least 2 client tasks updated in `tasks.json` each day
- [ ] Pristine Property Services retention outcome known (call made, plan in place)

### 30-Day Metrics
- [ ] All 6 GHL sub-accounts pass Phase 1 readiness checklist
- [ ] Client onboarding SOP documented and tested on one real onboarding
- [ ] Ariana running CS check-in workflow independently
- [ ] Zero clients with no contact for 14+ days (system is catching them)
- [ ] At least one client risk caught and addressed before the client raised it

### 90-Day Metrics
- [ ] GHL API connected for all active sub-accounts
- [ ] Average client health score above 75 across portfolio
- [ ] Onboarding time ≤ 12 days (down from 21)
- [ ] Monthly report production time ≤ 2 hours per client
- [ ] Active client count at 8+ (from 6)
- [ ] Jesse spending < 2 hours/day on routine operational overhead (vs 4+ currently)

---

## Parking Lot (Good Ideas — Not Yet)

These ideas have merit but are not Sprint 3 priorities:

- **AgencyOS public proposal template** — use the data model to generate client-facing proposals
- **Competitor intelligence feed** — automated monitoring of LocalDigital, TradiePro, etc.
- **Client portal** — lightweight read-only view for clients to see their own dashboard
- **AI voice call summaries** — auto-populate `last_meeting_summary` from GHL call recordings
- **Referral tracking** — structured tracking of which clients refer others (Breezy has referred 2)

---

*"Sprint 3 is not about adding more features. It's about making the features we have stick."*
