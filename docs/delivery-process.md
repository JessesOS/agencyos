# RT Digital — Delivery Process

**Purpose:** Define how RT Digital delivers services consistently and on time.

---

## Delivery Principles

1. Every client gets the same structured process, regardless of package
2. No build starts without a signed contract and first payment
3. Every automation is tested before going live — no exceptions
4. Client approves creative and copy before launch
5. QA checklist is mandatory — not optional

---

## Delivery Team Responsibilities

| Role | Responsibility |
|---|---|
| Delivery lead | GHL builds, automations, QA, client handoff |
| Ads manager | Meta campaign setup, creative, targeting, optimisation |
| AI / support | AI agent configuration, support tickets, minor fixes |
| Jesse | Strategy, final approvals, client-facing escalations |

---

## Standard Delivery Timeline

### Week 1: Onboarding
- Day 1: Contract signed → welcome email sent → GHL sub-account created
- Day 2: Onboarding call (60 min) — gather all business info
- Day 3–4: Internal strategy session — brief delivery team
- Day 5: Confirm access to all tools (GHL, Meta, Google)

### Week 2–3: Build Phase
- GHL pipeline and automations built
- Ad creative drafted (copy + visual brief)
- Landing page / funnel configured
- AI agent trained on client FAQs and services (if included)
- Internal testing begins

### Week 4: QA and Launch
- QA checklist completed (see below)
- Client review call — walkthrough build
- Client approves campaigns
- Campaign goes live
- Launch confirmation sent to client

### Month 2+: Active Management
- Weekly internal optimisation review
- Monthly client report (automated where possible)
- Quarterly strategic review call

---

## GHL Build Checklist

### Sub-account Setup
- [ ] Sub-account created and named correctly
- [ ] Business address and timezone set
- [ ] Phone number purchased and configured
- [ ] Email domain connected and verified
- [ ] Twilio / Mailgun connected (if custom)
- [ ] Calendar created and configured

### Pipeline Configuration
- [ ] Pipeline stages match client sales process
- [ ] Lead source tags configured
- [ ] Custom fields added for client-specific data
- [ ] Opportunity templates created

### Automations
- [ ] Lead notification (SMS + email to owner)
- [ ] Lead auto-response (within 2 min)
- [ ] Follow-up sequence (Day 1, 3, 7, 14)
- [ ] Booking confirmation (automated)
- [ ] Booking reminder (24hr + 1hr)
- [ ] Review request (post-service)
- [ ] All automations tested with test contacts

### Forms and Funnels
- [ ] Lead capture form created
- [ ] Form connected to pipeline
- [ ] Thank-you page configured
- [ ] Funnel URL tested
- [ ] Pixel fired on form submission (if Meta Ads)

### AI Agent (if applicable)
- [ ] Bot trained on client's services and pricing
- [ ] Handoff to human configured correctly
- [ ] Tested with 10+ sample conversations
- [ ] Escalation trigger working

---

## Meta Ads Launch Checklist

- [ ] Business Manager access confirmed
- [ ] Ad account ID confirmed
- [ ] Pixel installed and verified (Events Manager)
- [ ] Campaign objective selected
- [ ] Audiences configured (lookalike, interest, retargeting)
- [ ] Ad creative approved by client
- [ ] UTM parameters added to all URLs
- [ ] Budget confirmed
- [ ] Campaign scheduled or live

---

## Quality Standards

| Standard | Target |
|---|---|
| Time to first lead for new client | < 10 days from contract signed |
| Automation test pass rate | 100% before launch |
| Client response time (support) | < 4 business hours |
| Monthly report delivery | By 5th of each month |
| Onboarding call within | 48 hours of contract signed |

---

## Escalation Process

If delivery is blocked or delayed:

1. Delivery team flags in internal Slack / comms within 24 hours
2. Jesse notified if delay will impact client timeline by 3+ days
3. Client proactively updated — never wait for client to ask "where are we?"
4. Root cause documented and SOP updated if systemic

---

*See also: [Client Lifecycle](client-lifecycle.md) | [GHL Integration Plan](../integrations/goHighLevel/ghl-integration-plan.md)*
