# Delivery / GoHighLevel Department

**Owner:** Delivery Lead (+ Jesse for strategy)  
**Purpose:** Build, launch, and maintain GHL systems for clients. Execute Meta Ads setup. QA everything before it goes live.

---

## Delivery Queue (Current)

| Client | Phase | Due | Owner | Status |
|---|---|---|---|---|
| GreenThumb Landscaping | Build — automations | Jul 5 | Delivery lead | 🟡 In progress |
| TileRight Tiling (if closes) | Onboarding prep | Jul 7 | Delivery lead | ⚪ Pending close |
| Pristine Property Svcs | Campaign restructure | Jun 30 | Ads manager | 🔴 Urgent |
| Ace Plumbing & Gas | Ad set refresh | Jul 3 | Ads manager | 🟡 In progress |

---

## GHL Build Standards

All GHL builds must follow the standard configuration. See [Delivery Process](../../docs/delivery-process.md) for full checklist.

### Non-negotiables
- Every automation is tested before going live
- Every client has a dedicated pipeline with named stages
- Lead notifications go to the business owner within 2 minutes
- Follow-up sequence runs for minimum 14 days after lead comes in
- Review request is automated post-service (not manual)

### Build Order
1. Sub-account setup and access
2. Pipeline configuration
3. Lead capture form and funnel
4. Follow-up automation (Day 1, 3, 7, 14)
5. Booking calendar + confirmation automations
6. Review generation automation
7. AI agent (if included in package)
8. QA and testing
9. Client walkthrough call
10. Launch

---

## AI Agent Configuration (GHL)

### Chat Agent Setup
1. Define intent categories: booking, pricing, FAQs, location, emergency
2. Write response templates for each intent
3. Configure handoff trigger (unrecognised intent → human)
4. Test with 20+ sample conversations before live
5. Train on client's specific services, pricing, and geographic area

### Voice Agent Setup
1. Define call flow: greeting → qualify → book or transfer
2. Configure voice (gender, accent — match client's brand)
3. Set working hours and overflow rules
4. Test with live calls before activating
5. Monitor first 50 calls for accuracy

---

## QA Checklist (Pre-Launch)

**Forms and Funnels**
- [ ] Form submits successfully (test with real data)
- [ ] Lead appears in pipeline correctly tagged
- [ ] Thank-you page loads and confirms submission
- [ ] Meta pixel fires on submission (if applicable)
- [ ] Mobile experience tested

**Automations**
- [ ] Lead notification fires within 2 minutes
- [ ] Auto-response sends correctly formatted message
- [ ] Sequence triggers at correct intervals
- [ ] All merge fields populate correctly (no [first_name] blanks)
- [ ] Review request fires at correct trigger point

**AI Chat Agent**
- [ ] Greets correctly
- [ ] Handles top 5 FAQs accurately
- [ ] Books appointment or captures contact details
- [ ] Hands off to human when appropriate
- [ ] No hallucinations about pricing or services

**Calendar / Bookings**
- [ ] Correct availability showing
- [ ] Confirmation SMS and email sends
- [ ] Reminder sends 24 hours before
- [ ] Cancellation and reschedule working

---

## GHL Troubleshooting Quick Reference

| Problem | Likely Cause | Fix |
|---|---|---|
| Auto-response not sending | Contact opt-out status or automation off | Check contact tags; check workflow trigger conditions |
| Leads not appearing in pipeline | Form not connected to pipeline stage | Check form submission action in workflow |
| Pixel not firing | Pixel code missing on page | Re-install via GHL tracking section; verify in Events Manager |
| Booking confirmation not sending | Email domain not verified | Verify sending domain in settings |
| AI agent giving wrong info | Training data outdated or vague | Update intent responses; add negative examples |
| Voicemail drop not working | Twilio configuration issue | Check Twilio account and number settings |

---

*Agent support: [GHL Troubleshooting Agent](../../agents/ghl-troubleshooting-agent.md)*
