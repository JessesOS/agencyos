# GoHighLevel Integration Plan

**Purpose:** Define how AgencyOS connects with GoHighLevel to power client delivery, reporting, and automation.

---

## Why GHL is Central

GoHighLevel is RT Digital's primary delivery platform. Every client sub-account lives in GHL. It handles:
- CRM and lead pipeline
- Automations and workflows
- AI chat and voice agents
- Booking and calendar
- Forms and funnels
- SMS and email communication
- Review generation

AgencyOS needs to read from and write to GHL to provide:
- Real-time client health scores
- Delivery queue status
- Lead and pipeline reporting
- Automation QA monitoring
- AI agent performance tracking

---

## Authentication

| Method | Detail |
|---|---|
| API type | REST API (GHL API v2) |
| Auth | OAuth 2.0 (Agency-level token) |
| Scopes needed | contacts.read, contacts.write, opportunities.read, conversations.read, locations.read, workflows.read |
| Token storage | Environment variable (never hardcoded) |

---

## Key Endpoints (MVP)

### Locations (Sub-accounts = Clients)
```
GET /locations — list all client sub-accounts
GET /locations/{locationId} — get single client details
```

### Contacts / Leads
```
GET /contacts — get leads for a location
POST /contacts — create new lead
PUT /contacts/{contactId} — update lead status or tags
```

### Opportunities (Pipeline)
```
GET /opportunities/search — get pipeline deals
PUT /opportunities/{id} — update deal stage
```

### Conversations
```
GET /conversations/search — get messages / support activity
GET /conversations/{id}/messages — get thread
```

### Workflows / Automations
```
GET /workflows — list automations per location
```

---

## Data Flow: Client Health Score

```
GHL (contacts, conversations, opportunities)
    ↓ API pull (hourly or on-demand)
AgencyOS data layer
    ↓ Health scoring logic
Dashboard — client health cards
    ↓ If at-risk
Client Risk Agent → CS team alert
```

---

## MVP Integration Scope

For MVP, we use **mock data** that mirrors the GHL data structure. Real API calls are planned for Phase 2.

**Mock data available in:** `sample-data/ghl-clients.json`

**Phase 2 live integrations (post-MVP):**
- Real-time lead count per client
- Pipeline value by stage
- Automation health (triggered / failed)
- AI agent conversation summaries
- Revenue and invoice data

---

## GHL Webhook Events (Future)

When live, subscribe to these GHL webhooks:

| Event | Use in AgencyOS |
|---|---|
| `contact.created` | New lead alert |
| `opportunity.stageChange` | Pipeline movement |
| `conversation.unread` | Unresponded lead |
| `appointment.booked` | Booking confirmation |
| `invoice.paid` | Payment confirmation |
| `workflow.trigger` | Automation activity log |

---

## Risks and Constraints

| Risk | Mitigation |
|---|---|
| GHL API rate limits | Cache responses; batch reads |
| GHL API changes / deprecations | Monitor GHL changelog; version lock key endpoints |
| Sub-account token scope changes | Test token permissions on each deploy |
| PII in API responses | Never log contact PII; mask in dashboards |

---

## GHL Resources

- GHL API Docs: https://highlevel.stoplight.io/docs/integrations
- GHL Developer Community: community.highlevel.com
- GHL Changelog: (monitor via RSS or GHL updates Slack)

---

*See also: [Delivery Process](../../docs/delivery-process.md) | [Meta Integration Plan](../meta/meta-integration-plan.md)*
