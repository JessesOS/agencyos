# AgencyOS Demo Script — For Rich

**Audience:** Rich (RT Digital team)  
**Duration:** 10 minutes  
**Format:** Screen share — open `app/demo.html` as the start point  
**Goal:** Rich understands what AgencyOS is, why it matters to RT Digital, and what we want to do next.

---

## Before You Start

Have these open in browser tabs (in order):
1. `app/demo.html` — the demo landing page
2. `app/index.html` — the command center
3. `app/client-command-center.html` — client deep dives

Have ready to reference (but don't necessarily open):
- `docs/business-case.md`
- `workflows/daily-agency-review.md`

---

## Opening Framing (1 minute)

**Say:**

> "What I want to show you today is something I've been building called AgencyOS. It's not a new tool we're buying — it's an operating system we're building on top of everything we already use. GHL, Meta, our client data, our internal processes — it all lives in one place.
>
> The problem I kept running into: when something goes wrong with a client, or when we onboard someone new, the knowledge is scattered. It's in my head, in a Slack message, in a GHL sub-account nobody's logged into in three weeks. AgencyOS fixes that.
>
> I'll show you the working prototype. This is two sprints of build. It's already useful."

*[Open `app/demo.html`]*

> "This is the entry point. Think of it as the front door."

---

## Demo Landing Page (30 seconds)

*[On `app/demo.html`]*

**Say:**

> "From here we can get to anything. The Command Center for the daily view. The Client Command Center for a deep dive on any specific client. The workflows for how we run the day. The GHL readiness plan for when we want to connect live data.
>
> Let me take you through the most important pieces."

*[Click → Command Center]*

---

## Dashboard Walkthrough (2 minutes)

*[On `app/index.html`]*

**Say:**

> "This is the Command Center. This is what I'd open every morning. The red banner at the top — that's Pristine Property Services. Karen is frustrated, CPL is four times the target, contract renews in three weeks. That's not something I should be finding out by accident. AgencyOS surfaces it."

*[Point to KPI row]*

> "$23K MRR. 6 active clients. Pipeline at $18.5K potential. Average CPL across the portfolio is $87 — target is under $75. That's the one number that tells me something needs fixing in the campaign layer."

*[Scroll to client health table]*

> "Every client at a glance. Colour-coded. Pristine is red — at risk. Ace Plumbing is yellow — watch. Everyone else is green. I can see who's performing, who's drifting, and who needs a call today without opening GHL or Meta."

*[Point to AI Recommendations section]*

> "These AI recommendations at the bottom — they come from the data. 'Breezy Air has referred two clients and is at 124% of lead target — start the expansion conversation now.' That's a revenue opportunity I could easily miss if I'm heads-down."

---

## Client Command Center Walkthrough (3 minutes)

*[Switch to `app/client-command-center.html`]*

**Say:**

> "This is where the detail lives. Each client has their own card. Watch what happens when I click Pristine Property Services — the most urgent account right now."

*[Click Pristine tab — it loads first by default]*

> "There's the blocker banner. 'Jesse to call today — not email.' Karen sent a frustrated message 15 days ago. The contract renews in 24 days. $4,800 MRR at risk. That information didn't exist in one place before — it was in my head, in a GHL message, in a note somewhere."

*[Point to the stage bar]*

> "This is the client lifecycle. You can see they're sitting in At Risk — stage 8 of 10. Everything before that is done. The next step is a retention conversation."

*[Point to GHL status and Meta status blocks]*

> "GHL: 14 open conversations, client hasn't logged in for 18 days. Meta: $263 CPL against a $60 target. The campaign needs a full restructure — not tweaks. That's what I'm taking into the call with Karen."

*[Point to AI Recommendations]*

> "And then here — the AI has drafted a suggested message to send after the call. I don't have to write it from scratch. I review it, adjust it, send it. That saves time every single day across six clients."

*[Click Sharp Edge tab]*

> "Compare that to Sharp Edge — our best client. Health score 88, 24 leads at $38 CPL, contract renewing in 32 days. The AI recommendation here isn't a risk — it's an expansion opportunity. 'Craig mentioned a Gold Coast second location — prepare the proposal.' Same system, completely different action."

---

## Active Pipeline + Daily Rhythm (1.5 minutes)

*[Stay on client-command-center.html or go back to index.html]*

**Say:**

> "The backbone of this is a data model. Every client has a structured record: their health score, their GHL automation status, their meta campaign performance, their open tasks, what's blocking us, what the next action is — for us and for them.
>
> In the morning, I run a daily review. Ten minutes. What matters today? Which clients are at risk? What's blocked? What needs a decision? At the end of the day, I log what changed and what slipped. It's a simple discipline, but without the system it just doesn't happen consistently."

*[Reference the workflows folder if asked]*

> "The actual step-by-step for that is documented in the workflows folder. It's the kind of thing we could hand to Ariana to run once we've proven it works."

---

## GHL Readiness Explanation (1 minute)

**Say:**

> "One thing I want to be clear about: right now, the data in AgencyOS is maintained manually. We update it — it doesn't pull automatically from GHL or Meta yet. That's intentional. We're not connecting live data until we've proven the system is worth connecting to.
>
> The GHL readiness checklist documents exactly what needs to be true before we flip that switch — consistent sub-account naming, standardised pipeline stages, clean custom fields. Once that's in order, we can connect the API and this goes from a manual dashboard to a live one. That's probably a 4–6 week project.
>
> The reason we're not doing it yet: I don't want to build infrastructure for a system we haven't validated. Let's validate it first."

---

## Why This Matters Commercially (45 seconds)

**Say:**

> "Here's the business case simply: we're at $23K MRR with 6 clients. We want to get to 10+ clients. At 10 clients without a system like this, someone drops the ball — a churn signal gets missed, an onboarding drags out, a campaign runs hot for six weeks before anyone notices. Each one of those is a $3–5K MRR loss.
>
> AgencyOS makes it harder to miss things. It doesn't replace judgment — it creates the conditions for better judgment. And when we bring someone new onto the team, they're not starting from scratch. The knowledge is here."

---

## Recommended Next Steps (30 seconds)

**Say:**

> "Here's what I'd like to get your read on. There are three things we could do next:
>
> One — we keep using this manually for 30 days and validate whether it changes how we work.
>
> Two — we identify the two or three GHL data points that would be most valuable to pull live and plan that integration.
>
> Three — we document the client onboarding process properly inside AgencyOS so anyone on the team can run a build without me.
>
> I think we start with one. What do you think?"

---

## Closing Line

**Say:**

> "That's AgencyOS. The goal isn't to have a fancy dashboard — it's to run RT Digital in a way where we catch problems early, onboard consistently, and create space for the agency to grow past what one person can hold in their head. This is that foundation."

---

## Objections to Prepare For

| Objection | Response |
|---|---|
| "Is this another tool we have to maintain?" | "It lives in our project files — it's Markdown and JSON. No subscription, no vendor lock-in. If it's not useful we stop using it." |
| "When does it connect to GHL for real?" | "When we've proven the system is worth connecting. 4–6 weeks away if we validate first. Checklist is documented." |
| "Who maintains this day to day?" | "Right now, Jesse. Once the workflows are documented and tested, we could bring Ariana into the daily review process." |
| "Why not just use a spreadsheet?" | "Spreadsheets don't have AI agents, workflows, or a structured delivery process baked in. And they don't scale." |

---

*Demo built in: 2 sprints (~4 hours of build). Demo time: 10 minutes.*
