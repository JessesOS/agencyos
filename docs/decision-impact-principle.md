# Decision Impact Principle

**Purpose:** Define what makes a decision item in AgencyOS genuinely useful — and how the decision queue evolves from a prioritised list into the foundation of a problem-solving loop.

*Last updated: 2026-06-30*

---

## What is Decision Impact?

Decision impact is the measure of whether an item in the decision queue changes what someone does today.

A decision item with high impact:
- Names a specific client and a specific problem
- Explains why it matters in terms of business risk (revenue, relationship, delivery)
- Proposes a concrete next action the owner can take immediately
- Disappears from the queue once the action is taken and the data reflects it

A decision item with low impact:
- Describes a general data gap without a named client
- Uses vague language ("review this client's situation")
- Cannot be resolved by taking a single clear action
- Persists in the queue regardless of what the team does

The goal is to push every item toward high impact and eliminate low-impact noise.

---

## Decision Impact Is the Bridge

Decision impact is the bridge between dashboards and problem-solving.

Dashboards show the state of the business. They are passive — they require the operator to look, interpret, and decide what to do. A good dashboard reduces the cognitive effort of that process, but it does not eliminate it.

A good decision item goes further. It tells you:
- What is wrong
- Why it matters
- What to do about it
- Who should do it

That is active. The system is doing work the operator would otherwise have to do mentally each morning.

But there is a next step beyond the decision item. A decision item that says "send Ben Baker a check-in message" is still asking the operator to draft the message, open GHL, find the client, and send it. Every one of those steps is friction. Multiply by 10 clients and 5 problem types and the friction compounds.

**A good decision item should eventually become a proposed action.** Not a recommendation. A proposed action: a draft message ready to send, a GHL task ready to create, a briefing ready to share. The human still approves. But the system has done the work.

That is the direction AgencyOS is heading.

---

## The Three Layers

| Layer | What it produces | What the human does |
|---|---|---|
| Briefing | Narrative risk analysis | Reads, forms mental model, decides what matters |
| Decision queue | Prioritised action items | Reviews, judges, decides what to do |
| Problem-solving loop | Proposed actions with evidence | Approves or rejects each proposal |

Each layer reduces the gap between "knowing what is wrong" and "doing something about it."

The briefing removes the work of synthesis. The decision queue removes the work of prioritisation. The problem-solving loop removes the work of drafting — while keeping the human in the loop on every execution.

---

## When a Decision Item Is Ready to Become a Proposed Action

A decision item is ready to become a proposed action when:

1. **The problem type is well-understood.** The system has seen this type of problem enough times that the proposed action is reliably correct, not just plausible.

2. **The evidence is sufficient.** The item is grounded in specific, traceable data — not inference or low-confidence signals.

3. **The action scope is bounded.** There is one correct next action, not several competing options. Judgment calls belong in the human layer, not the system layer.

4. **The approval gate is explicit.** The human approves the specific action before it is taken. The system does not proceed without confirmation.

5. **The outcome is trackable.** After the action is taken, the system can determine whether the problem was resolved — because the underlying data will change if it was.

When all five conditions are met, a decision item can be proposed as an action. Until then, it stays as a recommendation.

---

## Example: Contact Gap Decision → Proposed Action

**Current state (decision item):**

> [HIGH] Ben Baker — no recent contact in 27 days (building stage).  
> Recommended: Send a progress update within 48 hours.  
> Next action: Draft a short message referencing what's been built and asking what's needed.

The human reads this, opens a blank email or GHL message, thinks about what to write, composes something, and sends it.

**Future state (proposed action):**

> [HIGH] Ben Baker — 27 days no contact.  
> Proposed: Send the following message. [Draft ready to review]  
> "Hi Ben — just checking in on the build. We've completed [X] and are moving to [Y] this week. Anything you need from your side to keep things moving? Happy to jump on a quick call if it helps."  
> ⚠ Approve to queue for send / Edit before sending / Reject — do not send

The human reads the draft, decides it's right or edits it, and approves. The system queues it. Jesse sends it from GHL in one click.

That is the difference between a decision system and a problem-solving system.

---

## Safety Model

Every proposed action requires:

- **Explicit human approval** before execution — not implicit
- **Traceable evidence** — the action is linked to the specific data point that triggered it
- **Reversibility** — actions that cannot be undone require an extra confirmation step
- **Audit trail** — the action, the evidence, and the approval are all logged

Actions that violate any of these conditions are not implemented. There are no exceptions.

---

## Current Status

AgencyOS is currently at the decision queue layer. The problem-solving loop — draft proposals, approval gates, outcome tracking — is the next architectural layer. It requires:

- A write action layer in GHL (task creation, message queuing)
- A problem queue: structured inbox to submit problems, track status, and log outcomes
- Tool use / function calling: the model orchestrating actions, not just generating text

The decision queue in Sprint 14 is the proof-of-concept that the detection and prioritisation logic works. The next step is the first write action behind an approval gate.

*See also: [AgencyOS Manifesto](agencyos-manifesto.md) | [Decision Impact Loop](decision-impact-loop.md) | [AgencyOS Audit Brief](agencyos-audit-brief.md)*
