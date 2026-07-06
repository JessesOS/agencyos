# Workflow: Weekly Content Planning

**Purpose:** A weekly ritual that turns business signals — priorities, sales objections, client questions, campaign performance, and AgencyOS intelligence patterns — into a focused set of content themes and assigned production tasks.

**When to use:** Weekly, ideally Monday alongside the [Daily Agency Review](daily-agency-review.md).
**Owner:** Jesse Allan
**AI support:** Content Strategy Agent (theme proposals), Distribution Agent (distribution plan review)

---

## Overview

Content drifts without a weekly forcing function — ideas pile up, nothing gets prioritised, and production has no clear focus. This ritual gives the team one weekly checkpoint where business reality (what's actually happening with clients and sales) sets the content agenda, instead of content being driven by whatever's easiest to make.

---

## Steps

**Step 1 — Review Business Priorities (5 min)**

What matters most to the agency this week? New offer launch, a push on a specific service line, a seasonal angle (e.g. storm season for roofers)? This sets the ceiling priority for the week's content themes.

**Step 2 — Review Sales Objections (5 min)**

Pull recent sales call notes or team feedback. What objections came up repeatedly? Log each as a potential content insight (manual input — no sales call data is wired into AgencyOS yet).

**Step 3 — Review Client Questions (5 min)**

Pull recent CS/support notes. What are clients asking that a piece of content could answer once instead of repeatedly? Log each as a potential content insight.

**Step 4 — Review Campaign Performance (5 min)**

Open the [Live Client Command Centre](../app/generated/live-client-command-center.html) and check Meta campaign performance signals. What messaging angles are converting? What's flat? This informs ad creative and organic content angles alike.

**Step 5 — Review Decision Queue / Problem Queue Themes (10 min)**

Open the [Decision Queue](../app/generated/decision-queue.html) and [Problem Queue](../app/generated/problem-queue.html). Look for recurring patterns across multiple clients — not one-off items. A pattern that shows up 3+ times is a content candidate, not just a task list item.

Ask: *is this a one-off fix, or a content gap that would prevent this pattern recurring?*

**Step 6 — Choose Weekly Themes (10 min)**

From Steps 1–5, choose 1–3 themes for the week. Don't try to cover everything — a focused week produces better content than a scattered one.

Optionally run the Content Strategy Agent (see `agents/content-strategy-agent.md`) with this week's inputs to get theme and angle suggestions. Review its output — it proposes, you decide.

**Step 7 — Generate Content Ideas (10 min)**

For each chosen theme, log 1–3 content ideas into the pipeline (`data/content/content-pipeline.example.json` schema — a live file follows the same shape once this moves past demo data). Each idea needs: `title`, `content_type`, `target_icp`, `funnel_stage`, `source_insight`.

**Step 8 — Assign Production Tasks (5 min)**

For each idea moving forward this week, assign an `owner` and a realistic `due_date`. An idea with no owner does not move to Brief.

**Step 9 — Approve Distribution Plan (5 min)**

For content nearing Publish, review the Distribution Agent's recommendation (`agents/distribution-agent.md`) for platform, timing, format, and CTA. Approve or adjust. This is advisory — the agent does not publish anything.

**Step 10 — Review Previous Content Performance (10 min)**

Look at what published last week (and the week before). What worked? What didn't? Log the pattern as a new Insight for next week's Step 5/6 — this closes the loop described in the [Content Production Workflow](content-production-workflow.md#stage-11--learn).

---

## Outputs

| Output | Destination |
|---|---|
| Weekly themes (1–3) | Noted in planning notes / Content Command Centre |
| New content ideas | `data/content/content-pipeline.example.json` (or live equivalent) |
| Assigned production tasks | Content pipeline, `owner` + `due_date` fields |
| Approved distribution plan | Content pipeline, `distribution_channels` field |
| Performance learnings | Carried into next week's Step 5/6 |

---

## Human Approval Points

- Weekly themes are chosen by Jesse, not auto-selected by the Content Strategy Agent
- No content moves to Publish without passing through the Approval stage defined in the Content Production Workflow
- Distribution recommendations are reviewed, not auto-applied

---

## Example Prompt (Content Strategy Agent, Step 6)

```
You are the Content Strategy Agent for RT Digital.

This week's inputs:
- Business priority: {business_priority}
- Recurring sales objections: {objections_list}
- Recurring client questions: {questions_list}
- Campaign performance notes: {campaign_notes}
- Decision Queue / Problem Queue recurring patterns: {patterns_list}

Propose:
1. 1-3 weekly content themes, each with a one-sentence rationale tied to the inputs above
2. For each theme, 2-3 specific content angles (not just topics — an angle is a specific point of view)
3. Which funnel stage each angle targets (top_of_funnel_authority / consideration / decision / onboarding)

Do not invent client names, case studies, or results. If an angle would require a real client example, flag it as "needs a real, approved case study" rather than inventing one.
```

---

*See also: [Content Production Workflow](content-production-workflow.md) | [Content Production OS](../docs/content-production-os.md) | [Daily Agency Review](daily-agency-review.md) | [Content Strategy Agent](../agents/content-strategy-agent.md) | [Distribution Agent](../agents/distribution-agent.md)*
