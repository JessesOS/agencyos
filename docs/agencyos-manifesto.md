# AgencyOS Manifesto

**Purpose:** The principles that govern how AgencyOS is designed, built, and extended.

*Last updated: 2026-06-30*

---

## What AgencyOS Is

AgencyOS is the operating layer for RT Digital — not a product, not a SaaS platform, not a dashboard. It is the operational brain of the agency: the system that ensures leadership sees the right information, at the right time, in a form they can act on.

It is built for a specific business, at a specific growth stage, to solve specific problems. Every decision in AgencyOS should serve that purpose before it serves any other.

---

## Core Principles

### 1. Workflow-first

Every agent, script, and document in AgencyOS must connect to a real workflow step. There are no features for their own sake. The test of any addition is: what does a real person do differently because this exists?

### 2. Narrow and deep beats broad and shallow

The system should solve one class of problem completely before tackling the next. A narrow system that works reliably is more valuable than a broad system that works intermittently. Generalise only after the specific case is proven.

### 3. Agents advise. Humans decide. Systems remember.

No agent in AgencyOS acts autonomously. Agents observe, synthesise, draft, and recommend. Humans read, approve, and execute. The system records what happened so decisions can be traced and learned from.

### 4. Read-only first

Every integration starts read-only. No write actions are implemented until the intelligence layer is stable, the approval model is explicit, and the audit trail is active. Data access precedes action capability.

### 5. Demo-ready is not a phase — it is a standard

Any output visible in a browser must be safe to show in a business conversation. No raw API fields. No internal notes. No development logs. If it opens in a browser, it should look like someone meant it to look like that.

### 6. Realistic data only

Sample data uses plausible Australian tradie business names, realistic MRR values, and actual delivery stages. Fake-looking data undermines trust in the real outputs. The system must be credible to be useful.

### 7. No over-engineering

MVP means useful in 24 hours, not perfect in 3 months. Build what is needed now. Document what is deferred. Abstractions should be earned by repeated patterns, not anticipated before they exist.

---

## The Problem-to-Action Principle

The most important single principle governing AgencyOS's evolution.

AgencyOS should not stop at noticing problems.

The intelligence layer — GHL risk signals, Meta campaign flags, combined risk levels, the daily briefing — is a foundation. It tells you what is wrong. But knowing what is wrong is not enough. An operator reading a briefing still has to decide what to do, find the right GHL record, draft a message, check whether it was sent, and follow up if nothing happened.

**The goal is to turn risks into proposed actions.** Not automatically. Not autonomously. Through a structured, human-approved loop that handles the routine work and surfaces the judgment call.

The system should detect a bounded problem, gather the evidence, propose a specific recovery action, draft the required task or message, queue it for human approval, and track whether it was resolved or escalated.

That is a problem-solving loop. That is the next level.

### What this means in practice

The system should solve narrow, real agency problems end-to-end before generalising. Start with one problem type — for example: *a client hasn't been contacted in 14+ days and is in a live stage* — and build a complete loop for it. Detection, evidence gathering, proposed action, draft, approval gate, outcome tracking. When that works reliably, expand to the next type.

Broad and shallow is the wrong direction. A system that detects thirty problem types and proposes nothing is less useful than a system that detects one problem type and resolves it.

### The evolution path

```
Briefing System    →   Observe, synthesise, flag
Decision System    →   Prioritise, structure, recommend
Problem-Solving    →   Detect, propose, draft, approve, track
```

AgencyOS is currently at the transition between Briefing and Decision. The decision queue (Sprint 14) is the bridge. Each decision item that moves from *recommended action* to *approved and executed* is a proof point for the problem-solving loop.

**The next level of AgencyOS is not autonomy. It is human-approved problem resolution.**

### What write actions require

Write actions — creating GHL tasks, queuing messages, updating records — may only be implemented after:

1. The read-only intelligence layer is stable and trusted
2. The approval model is explicit: a specific human approves each specific action
3. The audit trail is active: every action is traceable to the evidence that triggered it
4. The action scope is documented: a written list of what the system may and may not do
5. Testing occurs in a GHL sandbox before production access is granted

No shortcuts. The architecture of the read layer funds the credibility of the write layer.

---

## What AgencyOS Is Not

- A CRM replacement
- A client-facing product
- A fully autonomous agent
- A generic SaaS solution
- A proof of concept

It is a working internal system for a real business. That is its constraint and its advantage. It does not need to work for everyone. It needs to work reliably for RT Digital, every morning.

---

## How to Use This Document

When in doubt about whether to build something, add something, or integrate something, ask:

1. Does it help Jesse run the agency more clearly?
2. Does it help the team deliver better outcomes for clients?
3. Does it create a reusable workflow or SOP?
4. Does it reduce manual work through AI assistance?
5. Is it demo-ready and legible to someone seeing it for the first time?

If yes to 3 or more: build it. If yes to fewer: document it as a future consideration.

---

*See also: [Decision Impact Loop](decision-impact-loop.md) | [Briefing Operating System](briefing-operating-system.md) | [AgencyOS Audit Brief](agencyos-audit-brief.md)*
