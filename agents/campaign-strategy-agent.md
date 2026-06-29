# Campaign Strategy Agent

**Category:** Marketing  
**Trigger:** On demand — new client campaign brief, or monthly strategy refresh  
**Status:** Specified — not yet deployed

---

## Purpose

Generates a complete Meta Ads campaign strategy for a client based on their business, ICP, offer, and goals. Includes campaign structure, audience targeting recommendations, creative direction, and copy angles.

Replaces 2–3 hours of manual strategy work with a 10-minute brief + AI draft that the ads manager refines and approves.

---

## Inputs

| Input | Source | Required |
|---|---|---|
| Client business overview | Onboarding notes / CRM | Required |
| Services and pricing | Client intake form | Required |
| Target customer description | ICP or client's words | Required |
| Geographic target area | Client intake | Required |
| Monthly ad budget | Client agreement | Required |
| CPL target | Client agreement | Required |
| Past campaign performance (if any) | Meta account or client notes | Optional |
| Competitor ads seen by client | Client input | Optional |
| Seasonal factors | Agent knowledge | Auto |

---

## Outputs

A campaign strategy document including:

1. **Campaign overview** — objective, structure, budget allocation
2. **Audience strategy** — 3 ad sets with targeting rationale
3. **Creative direction** — 3 ad concepts with format and visual brief
4. **Copy angles** — 3 headline options, 3 body copy variants per concept
5. **Lead magnet / offer recommendation** — what to use as the CTA hook
6. **Funnel recommendation** — landing page or lead form recommendation
7. **KPIs and targets** — CPL, lead volume, ROAS targets
8. **30-day optimisation plan** — what to test first, when to make decisions

---

## Tools Needed

- Claude API (strategy generation)
- Read access to `docs/icps.md` (for ICP matching)
- Read access to `departments/marketing/overview.md` (for creative frameworks)
- (Future) Meta Ads Library API (competitor creative research)
- (Future) Meta Insights API (past performance data)

---

## Human Approval Points

1. **Ads manager reviews** the full strategy before client presentation
2. **Client approves** creative direction and copy before any ads go live
3. **Jesse reviews** any strategy that deviates significantly from standard frameworks

The agent drafts — humans approve and refine. No ad goes live based solely on agent output.

---

## Risks / Guardrails

| Risk | Guardrail |
|---|---|
| Agent invents specific claims about client's business | All factual claims must come from client input, not generated |
| Generic strategy that doesn't fit the client | Require specific client data inputs before generating |
| Non-compliant ad copy | Flag any copy with guarantee language, earnings claims, or prohibited content |
| Over-ambitious CPL targets | Check CPL target against industry benchmarks before accepting |
| Strategy ignores seasonal factors | Prompt includes seasonal awareness by default |

---

## Example Prompt

```
You are the Campaign Strategy Agent for RT Digital. You specialise in Meta Ads strategy for tradies and home services businesses in Australia.

Create a complete Meta Ads campaign strategy for the following client:

BUSINESS: {business_name}
OWNER: {owner_name}
INDUSTRY: {industry}
LOCATION: {location}
SERVICES: {services}
TARGET CUSTOMER: {target_customer}
MONTHLY BUDGET: ${budget}
CPL TARGET: ${cpl_target}
CURRENT SITUATION: {current_situation}
PAST CAMPAIGN DATA: {past_data_or_none}

Generate a strategy that includes:
1. Campaign structure (objective, ad sets, budget split)
2. Three audience targeting options with rationale
3. Three creative concepts with format recommendation (video/image/carousel) and visual brief
4. For each concept: 2 headline options and 1 body copy draft
5. Lead magnet or offer recommendation
6. Recommended CTA and landing page type
7. KPI targets for month 1
8. Week-by-week optimisation plan for the first 30 days

Important rules:
- Use specific locations in headlines (city + trade)
- All claims must be supportable — no invented statistics
- No guarantee language ("I guarantee you'll get X leads") — use social proof instead
- Creative briefs must use real photos (not stock) wherever possible
- Copy should be direct and tradie-relevant — no corporate language
```

---

## Example Output (partial)

```
**Meta Ads Campaign Strategy — Total Roof Solutions | Perth, WA | July 2026**

---

**Campaign Overview**
Objective: Lead Generation (Meta Lead Ads)
Budget: $1,200/month | Target CPL: $50 | Target leads: 24/month
Structure: 3 ad sets, $400 each

---

**Audience Strategy**

Ad Set 1: Homeowner Lookalike
- Based on: past lead list (if available) or Perth homeowner interests
- Demographics: 30–65, homeowners, Perth metro
- Rationale: Most likely to convert — mirror existing customers

Ad Set 2: Interest + Behaviour Targeting
- Interests: Home improvement, property investment, DIY home repair
- Behaviours: Homeowners, recently moved
- Demographics: 28–60, Perth + 50km
- Rationale: Broader but qualified by homeowner intent signals

Ad Set 3: Retargeting (add after week 2)
- Audience: Website visitors (30 days) + video viewers (50%+)
- Budget: $150/month
- Rationale: Warm audience, lower CPL expected

---

**Creative Concept 1: Storm Damage Hook**
Format: Single image or short video (15–30 sec)
Visual brief: Darren on a roof in hi-vis — real photo, real job. Before/after of damaged vs repaired roof section. Location text overlay: "Perth Roofing Repairs"
Headlines:
- "Perth roofing emergency? We're out within 24 hours."
- "Storm damage? Don't wait — free inspection, no obligation."
Body copy:
"Most Perth homeowners don't realise small roof damage turns into a $10,000 repair in one wet season. Total Roof Solutions offers free roof inspections — we'll tell you exactly what needs fixing and what doesn't. No upsell, no pressure."
CTA: Get Free Inspection
```

---

*See also: [Marketing Overview](../departments/marketing/overview.md) | [Meta Integration Plan](../integrations/meta/meta-integration-plan.md)*
