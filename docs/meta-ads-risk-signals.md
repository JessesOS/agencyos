# Meta Ads Risk Signals

**Purpose:** Define the campaign performance signals that AgencyOS detects, what each means, and what action it should trigger.

*Used by: Campaign Performance Agent, `scripts/normalize-meta-ads.js`, Client Risk Briefing*

---

## Signal Severity Levels

| Level | Meaning | Typical response time |
|---|---|---|
| `critical` | Campaign or client is at serious risk — immediate action required | Same day |
| `high` | Significant performance problem — action required this week | Within 2 business days |
| `medium` | Underperforming or at risk — monitor and plan response | Within 7 days |
| `low` | Informational — expected behaviour during specific phases | Monitor only |

---

## Risk Signal Reference

### 1. CPL Critically Above Target

**Code:** `CPL_CRITICALLY_ABOVE_TARGET`  
**Severity:** Critical  
**Trigger:** CPL is more than 50% above the client's agreed target CPL  

**What it means:**  
The campaign is generating leads, but at a cost significantly above what the client is paying for. If left unaddressed, this erodes the client's ROI and creates a retention risk. This is not a creative fatigue problem — at this level, it typically indicates a structural issue with audience, offer, landing page, or lead form.

**What it does not mean:**  
That the campaign should be paused immediately. A pause without a plan extends the problem without solving it.

**Recommended internal action:**  
Full campaign review — audience, creative, lead form, and landing page. Ads Manager drafts a restructure plan before Jesse discusses with the client.

---

### 2. CPL Significantly Above Target

**Code:** `CPL_SIGNIFICANTLY_ABOVE_TARGET`  
**Severity:** High  
**Trigger:** CPL is 25–50% above target  

**What it means:**  
The campaign is trending in the wrong direction. CPL at this range is recoverable with the right creative or audience intervention, but inaction will push it toward critical territory.

**Recommended internal action:**  
Urgent creative brief — 2–3 new concept directions. Test new hooks and one audience variant within the same campaign. Review lead form length and qualification questions.

---

### 3. CPL Above Target

**Code:** `CPL_ABOVE_TARGET`  
**Severity:** Medium  
**Trigger:** CPL is 10–25% above target  

**What it means:**  
Campaign is underperforming but not yet alarming. Often caused by creative fatigue (existing ads losing efficiency) or a minor audience saturation issue.

**Recommended internal action:**  
Creative refresh cycle — introduce at least one new image or video concept. Check ad frequency. Consider testing a secondary audience segment.

---

### 4. High Spend With Low Leads

**Code:** `HIGH_SPEND_LOW_LEADS`  
**Severity:** High  
**Trigger:** Spend exceeds $500 MTD and total leads are fewer than 10  

**What it means:**  
The campaign is spending but not converting. This could indicate a broken lead form, a tracking problem, a poor offer-to-audience match, or a landing page that isn't converting clicks to leads.

**Recommended internal action:**  
Audit the full conversion path: click → landing page → lead form → confirmation. Check that the lead form is submitting correctly and that events are firing in Meta Events Manager. If tracking is intact, review audience relevance and creative message match.

---

### 5. Low CTR

**Code:** `LOW_CTR`  
**Severity:** Medium  
**Trigger:** CTR below 1.5% (all-click, not link-click)  

**What it means:**  
Ads are being shown but not compelling people to click. This is almost always a creative problem — weak hook, unclear offer, poor image or video, or messaging that doesn't resonate with the audience.

**Benchmarks for context:**
- Below 1.0%: Poor — creative is not working
- 1.0–1.5%: Below average — needs improvement
- 1.5–2.5%: Average for lead gen in home services
- Above 2.5%: Strong performance

**Recommended internal action:**  
Creative refresh. Test a new primary image or video. Rewrite the headline to focus on the outcome (e.g., "Get a quote in 24 hours" vs "We're your local electricians"). Try a different format — carousel, video, or single image.

---

### 6. High Ad Frequency

**Code:** `HIGH_FREQUENCY`  
**Severity:** Medium (above 3.0) / High (above 4.0)  
**Trigger:** Average frequency exceeds 3.0 per person in the date range  

**What it means:**  
The same people are seeing the same ads multiple times. Above 3.0, ad fatigue begins to set in — click rates drop, CPL rises, and impressions become less valuable. Above 4.0, the audience is saturated and continuing to run the same creative wastes spend.

**Recommended internal action:**  
Introduce new creative immediately. Expand the audience size if possible (broader geographic or demographic targeting). Consider refreshing creative every 2–3 weeks as a standing practice for high-frequency accounts.

---

### 7. Campaign Paused

**Code:** `CAMPAIGN_PAUSED`  
**Severity:** High  
**Trigger:** `effective_status = PAUSED` and the pause was not flagged in a prior briefing as intentional  

**What it means:**  
No ads are running for this client. This could be intentional (Jesse or the team paused for restructure), a budget issue (ad account reached its spend limit), or an accidental pause.

**What it does not mean:**  
That something has gone wrong automatically. Pauses are sometimes correct. The signal surfaces it for human verification.

**Recommended internal action:**  
Confirm with the Ads Manager whether the pause was intentional. If it was not intentional, check: (1) ad account billing status, (2) daily budget exhaustion, (3) whether a team member paused for creative changes. Re-enable only after confirming the reason and ensuring the campaign is ready to deliver.

---

### 8. Campaign Inactive (Archived or Deleted)

**Code:** `CAMPAIGN_INACTIVE`  
**Severity:** High  
**Trigger:** `effective_status = ARCHIVED` or `DELETED` for a client who should have an active campaign  

**What it means:**  
The campaign no longer exists in an active state. This is usually intentional (old campaigns are archived when restructuring) but can indicate an error if the client is not aware their campaign is not running.

**Recommended internal action:**  
Confirm with Ads Manager. If a replacement campaign is not active, escalate to Jesse. Do not create a new campaign without Jesse's sign-off and a new brief.

---

### 9. Learning Limited

**Code:** `LEARNING_LIMITED_ADSET`  
**Severity:** Medium  
**Trigger:** One or more ad sets have `learning_stage_info.status = LEARNING_LIMITED`  

**What it means:**  
Meta's algorithm cannot find enough conversion events (typically leads) to exit the learning phase and optimise delivery. This is usually caused by an audience that's too small, a bid cap that's too restrictive, too many ad sets competing with each other, or genuinely insufficient conversion volume.

**Benchmarks:**  
An ad set typically needs 50 conversion events within 7 days to exit learning. Below that, it risks learning_limited status.

**Recommended internal action:**  
- Consolidate ad sets if multiple small ones are competing for the same audience
- Lower bid cap or switch to lowest-cost bidding if a bid cap is in place
- Broaden the audience if it's narrowly defined
- Consider extending the optimisation window (1-day click → 7-day click)

---

### 10. Ad Set in Learning Phase

**Code:** `ADSET_IN_LEARNING`  
**Severity:** Low  
**Trigger:** One or more ad sets have `learning_stage_info.status = LEARNING` (not learning_limited)  

**What it means:**  
This is normal and expected for new or recently edited ad sets. The Meta algorithm is still gathering data to optimise delivery. Performance metrics during this phase are less reliable and more volatile than after the learning phase is complete.

**Recommended internal action:**  
Do not edit the ad set during the learning phase. Monitor for 5–7 days. If it has not exited learning after 7 days, check whether it's approaching learning_limited status.

---

### 11. Spend Over Monthly Budget

**Code:** `SPEND_OVER_BUDGET`  
**Severity:** Medium (110–130%) / High (above 130%)  
**Trigger:** MTD spend exceeds the `monthly_budget` value in `meta-client-map.json`  

**What it means:**  
The campaign has spent more than the agreed monthly budget. This could be caused by daily budget rounding, audience size changes, or an error in the budget setup. The client may not be aware.

**Recommended internal action:**  
Verify daily budget settings against the agreed monthly amount. Review the campaign's daily budget cap and ensure it will not overspend for the remainder of the month. Discuss with the client if the overspend is significant (>15%).

---

### 12. No Meta Data for Client

**Code:** `NO_META_DATA`  
**Severity:** Medium  
**Trigger:** A client appears in `active-clients.normalized.json` but has no matching entry in `meta-ads.normalized.json`  

**What it means:**  
Either the client does not have Meta Ads running (expected for some service tiers), the Meta account is not mapped in `meta-client-map.json`, or the account was not returned by the fetch.

**Recommended internal action:**  
Check `meta-client-map.json` for the client's ad account entry. If the client should have Meta Ads running, confirm their ad account ID and add the mapping. If they are on a package that doesn't include Meta Ads, no action required — mark as `no_meta_ads_in_package` in the map.

---

### 13. Mismatch Between Package and Campaign Activity

**Code:** `PACKAGE_CAMPAIGN_MISMATCH`  
**Severity:** Medium  
**Trigger:** Client's `package` field (from GHL) includes Meta Ads but no active Meta campaign is found — or vice versa  

**What it means:**  
The client is paying for a service that is not currently running, or ads are running for a client whose package does not include Meta Ads management. Both indicate an admin or delivery gap.

**Recommended internal action:**  
Cross-reference client package in GHL with campaign activity. If a client is on a Meta package with no active campaign, escalate to the delivery team immediately. If ads are running for a client not on a Meta package, check for billing and scope alignment.

---

### 14. Insufficient Conversion Volume for Reliable CPL

**Code:** `INSUFFICIENT_CONVERSION_VOLUME`  
**Severity:** Low (informational)  
**Trigger:** Fewer than 10 leads MTD  

**What it means:**  
The CPL figure is not statistically meaningful. With very few conversion events, a single lead or non-lead can move CPL dramatically. Conclusions drawn from fewer than 10 leads should be treated as directional, not definitive.

**Recommended internal action:**  
Note the low volume in any reporting. Do not make major creative or audience changes based on this data alone. Allow the campaign to accumulate more data before drawing conclusions.

---

### 15. No Recent Performance Data

**Code:** `NO_RECENT_PERFORMANCE_DATA`  
**Severity:** Medium  
**Trigger:** The most recent fetch has no insights data for a campaign that was previously active  

**What it means:**  
The campaign may have been paused, archived, or the fetch may have failed for this account. Performance data is stale.

**Recommended internal action:**  
Re-run `npm run ghl:fetch` and `npm run meta:normalize`. If the issue persists, log into Meta Ads Manager and confirm the campaign status directly.

---

## Signal Priority in Briefing

When multiple signals are present for a single client, the briefing should lead with the highest-severity signal and list additional signals in descending severity order. Do not list more than 4 risk flags per client in the briefing — use the most actionable ones and note "additional signals detected" if more exist.

The overall `performance_status` of a campaign is derived from its highest-severity flag:

| Highest flag severity | Performance status |
|---|---|
| `critical` | `critical` |
| `high` | `at_risk` |
| `medium` or `low` only | `watch` |
| No flags | `healthy` |

---

## How Live Data Affects Signal Detection

With `META_DATA_MODE=example`, all signals are evaluated against static example data. When `META_DATA_MODE=live` is activated and `npm run meta:fetch` runs, the following signals become real-time:

### Signals That Require Live Data to Be Meaningful

**No Recent Spend**  
With live data, AgencyOS can detect campaigns that have spent nothing in the past 7 days despite being marked `ACTIVE`. In example mode this is static; in live mode it is calculated from the actual MTD spend relative to the campaign's last activity date. A campaign with `$0` spend and `ACTIVE` status indicates a billing or configuration issue.

**Rising CPL**  
Example mode shows a point-in-time CPL. Live mode shows the actual current-month CPL derived from real spend ÷ real leads. If the live CPL is above target, `CPL_ABOVE_TARGET` or higher flags fire with real figures, not illustrative ones.

**High Frequency**  
Frequency is meaningless in static data — it's always whatever was set in the example file. In live mode, frequency reflects the actual number of times each person in the audience has seen the ads in the current month. Above 3.0 in live data is a real audience saturation signal.

**Low CTR**  
Same as frequency — live CTR is derived from actual impressions vs actual clicks. A sub-1.5% CTR in live data is a real creative performance signal.

**Campaign Paused Without Explanation**  
In live mode, `CAMPAIGN_PAUSED` fires for a campaign that should be running based on the client's service package (from GHL), but where the Meta API is returning `effective_status = PAUSED`. This is a gap that only appears in live data — in example mode the statuses are pre-configured.

**Spend vs Budget Tracking**  
`SPEND_OVER_BUDGET` becomes meaningful only with live spend data compared against the `monthly_budget` value in `data/meta-client-map.json`. In example mode the budget comparison is illustrative.

**Missing Conversion Tracking**  
When live data shows spend and clicks but zero leads (`actions` array has no `lead` entry), this surfaces as `HIGH_SPEND_LOW_LEADS`. In real campaigns, this often indicates that the Meta pixel is not firing correctly on the lead confirmation page.

### Signals That Work in Both Modes

`CAMPAIGN_PAUSED`, `CAMPAIGN_INACTIVE`, `LEARNING_LIMITED_ADSET`, and `ADSET_IN_LEARNING` all fire correctly in both example and live modes because they rely on status fields, not metric ranges.

### Active Client With No Active Campaign (Cross-System Signal)

This signal requires both GHL data and Meta data to be live:

**Trigger:** Client appears in `active-clients.normalized.json` with `stage != cancelled` and `stage != exiting`, but has no matching record in `meta-ads.normalized.json`, or all matched campaigns have `performance_status = critical` and `campaign_status = PAUSED`.

**What it means:** A client is paying for Meta Ads management but has no active campaign. This is either intentional (restructure, client-requested pause) or an operational gap. Either way, the briefing should surface it for Jesse to review.

**How to detect it:** After both normalizers run, `run-client-risk-briefing.js` will join the two datasets on `ghl_client_id`. Clients present in GHL but absent in Meta, or present in Meta with all campaigns paused/inactive, will be flagged as `NO_ACTIVE_META_CAMPAIGN`.

This cross-system signal is only possible once both `GHL_DATA_MODE=live` and `META_DATA_MODE=live` are running. Until then, it cannot fire reliably.
