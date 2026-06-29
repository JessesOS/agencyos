# GHL Readiness Checklist

**Purpose:** Define what needs to be true before RT Digital connects GoHighLevel live data to AgencyOS — and what to do in the meantime.

---

## Why This Matters

Connecting GHL too early creates noise, not signal. This checklist ensures we only connect data that:
1. Is clean and consistent across sub-accounts
2. Has a clear use in AgencyOS (dashboard, agent, or workflow)
3. Won't break client operations if something goes wrong

---

## Phase 1 (Current — Manual): What We Track Manually

Until the GHL API is connected, these fields are maintained manually in `sample-data/clients.json` under `ghl_status`:

| Field | Updated By | Frequency |
|---|---|---|
| `sub_account` (active/inactive) | Delivery Lead | On change |
| `pipeline_configured` | Delivery Lead | On change |
| `automations_live` | Delivery Lead | Weekly |
| `ai_agent` (type or null) | Delivery Lead | On change |
| `last_ghl_login_days_ago` | Delivery Lead | Weekly |
| `open_conversations` | Delivery Lead | Weekly |
| `booked_appointments_this_month` | Delivery Lead | Weekly |

**Rule:** If these fields aren't being updated, the data is stale. Stale data is worse than no data.

---

## Phase 2 (API Connection): Pre-Connection Checklist

Before connecting GHL to AgencyOS live:

### Sub-Account Standards
- [ ] All active client sub-accounts use consistent naming convention: `[ClientName] — [Location]`
- [ ] All sub-accounts have correct timezone set
- [ ] All sub-accounts have a verified sending domain (email)
- [ ] All sub-accounts have at least one active pipeline with named stages
- [ ] Pipeline stage names are consistent across sub-accounts (or mapped to standard names)

### Contact Data Standards
- [ ] Lead source tags are being applied consistently on all new contacts
- [ ] No duplicate contacts exist for active clients (run dedup before connecting)
- [ ] Custom fields are named consistently across sub-accounts (e.g., `Service_Type`, not `service type` in one and `ServiceType` in another)
- [ ] Opt-out / DND status is accurate (critical for sending compliance)

### Automation Standards
- [ ] All active workflows have clear names (not "Workflow 1" or "Copy of...")
- [ ] All automations have been tested with a test contact within the last 60 days
- [ ] Any deprecated or draft workflows have been archived or deleted

### API Access
- [ ] GHL Agency API access enabled
- [ ] System user created with correct scopes (see `integrations/goHighLevel/ghl-integration-plan.md`)
- [ ] Token stored securely in environment variable (never in code)
- [ ] Rate limiting strategy confirmed (cache responses, batch reads)

---

## GHL Data Categories and Their AgencyOS Use

### Contacts
**What it is:** All leads and customers in the sub-account.

| Use in AgencyOS | Department | Priority |
|---|---|---|
| Lead count per client (MTD) | CS, Dashboard | High |
| New lead velocity (week-on-week) | Executive, CS | High |
| Uncontacted leads (open conversations) | CS, Delivery | High |
| Contact source breakdown | Sales, Marketing | Medium |

**What to leave in GHL (not sync):** Full contact PII (name, phone, email) — privacy and security. AgencyOS only needs aggregate counts and status flags, not personal data.

---

### Opportunities (Pipeline)
**What it is:** Deals/leads moving through the client's sales pipeline.

| Use in AgencyOS | Department | Priority |
|---|---|---|
| Pipeline value per client | Executive, CS | High |
| Stage distribution (where leads are stuck) | Delivery, CS | Medium |
| Conversion rates by stage | Executive | Medium |

**Manual vs automated:** Stage names must be standardised before syncing. If client A has "Hot Lead" and client B has "Hot Prospect" for the same stage, the data is not comparable.

---

### Tasks
**What it is:** Tasks assigned inside GHL sub-accounts (often auto-created by workflows).

| Use in AgencyOS | Department | Priority |
|---|---|---|
| Overdue tasks per client | CS, Delivery | Medium |
| Task completion rate | Delivery | Low |

**Risk:** GHL tasks and AgencyOS tasks are different things. Do not merge them — maintain separate tracking for internal RT Digital tasks (in `tasks.json`) vs GHL tasks (inside client sub-accounts).

---

### Appointments / Calendars
**What it is:** Booked appointments from client calendar links.

| Use in AgencyOS | Department | Priority |
|---|---|---|
| Appointments booked MTD | CS, Executive | High |
| Show rate (booked vs attended) | CS, Delivery | Medium |
| Booking source (ad, organic, AI agent) | Marketing | Medium |

---

### Conversations
**What it is:** SMS, email, and chat threads with contacts.

| Use in AgencyOS | Department | Priority |
|---|---|---|
| Open / unread conversation count | CS, Delivery | High |
| Average response time | CS | Medium |
| AI agent vs human conversation split | Intelligence | Medium |

**Risk:** Conversations contain PII. AgencyOS should only pull counts and metadata — not message content.

---

### Workflows / Automations
**What it is:** Automated sequences and triggers in GHL.

| Use in AgencyOS | Department | Priority |
|---|---|---|
| Automation active/paused status | Delivery | High |
| Trigger counts (how many contacts entered) | Delivery | Medium |
| Failure rate (contacts exited without completing) | Delivery | Medium |

---

### Forms
**What it is:** Lead capture forms embedded on landing pages or funnels.

| Use in AgencyOS | Department | Priority |
|---|---|---|
| Form submission count MTD | Marketing, CS | Medium |
| Form conversion rate | Marketing | Low |

---

### Custom Fields and Tags
**What it is:** Custom data fields and labels applied to contacts.

| Use in AgencyOS | Department | Priority |
|---|---|---|
| Service type breakdown | Marketing, CS | Medium |
| Lead quality tags (e.g., qualified / unqualified) | Sales | Medium |

---

## What Should Remain Manually Reviewed

Some things should **not** be automated — they require human judgment:

| Decision | Why Manual |
|---|---|
| Client health score | Algorithm catches signals; human adds context about relationship |
| Escalation trigger (call Karen) | Automation can flag it; only Jesse decides to call |
| Campaign restructure decision | Data suggests it; human approves the direction |
| Renewal conversation timing | System can surface the date; Jesse decides the approach |
| Goodwill offers / credits | Always a commercial decision — never automate |

---

## Risks of Over-Automating Too Early

| Risk | Consequence | Mitigation |
|---|---|---|
| Inconsistent data across sub-accounts | Misleading dashboards | Standardise naming and fields first (Phase 1 checklist) |
| PII in AgencyOS | Privacy breach | Only pull aggregate counts — no contact-level data |
| Automation replacing relationship | Client feels like a number | Keep all client-facing comms human-reviewed |
| API errors causing missing data | False "healthy" status | Build in data freshness indicators (timestamp + staleness warning) |
| GHL API rate limits causing delays | Stale dashboard | Cache responses; batch reads; show last-updated timestamp |

---

## MVP Approach for Connecting GHL (Recommended)

**Month 1 of integration:**
1. Connect read-only access to one sub-account (Breezy Air — healthiest, least risk)
2. Pull: lead count, conversation count, appointment count, automation status
3. Display in Client Command Center dashboard
4. Run for 2 weeks — confirm data accuracy vs manual checks
5. Roll out to all sub-accounts once verified

**Month 2:**
1. Connect all sub-accounts
2. Set up open conversation alert (> 5 open for > 48 hours → flag in dashboard)
3. Set up automation health alert (workflow paused unexpectedly → flag)

**Month 3+:**
1. Add webhook subscriptions for real-time signals
2. Consider AI analysis of conversation patterns for client health signals

---

*See also: [GHL Integration Plan](../integrations/goHighLevel/ghl-integration-plan.md) | [Active Client Pipeline Sync](../integrations/goHighLevel/active-client-pipeline-sync.md)*
