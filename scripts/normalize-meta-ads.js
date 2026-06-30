/**
 * normalize-meta-ads.js
 *
 * Normalises raw Meta Ads API data into the AgencyOS campaign schema.
 *
 * Usage: npm run meta:normalize
 *
 * Input (DATA_MODE=example):
 *   data/live/meta-ads.raw.example.json
 *
 * Input (DATA_MODE=live — not yet implemented):
 *   data/live/meta-ads.raw.live.json
 *   Fails loudly until scripts/fetch-meta-ads.js is built.
 *
 * Output:
 *   data/live/meta-ads.normalized.json  [gitignored]
 *
 * Client mapping:
 *   data/meta-client-map.json  [committed — no secrets]
 *
 * SAFETY:
 *   Read-only. No Meta API calls. No GHL writeback.
 *   Does not pause, edit, or create any campaign, ad set, or ad.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const ENV_PATH = path.join(ROOT, '.env');
const envResult = loadEnv({ path: ENV_PATH, override: true });

console.log('\n🔧 AgencyOS — Meta Ads Normalizer boot diagnostics');
console.log(`   cwd:          ${process.cwd()}`);
console.log(`   .env path:    ${ENV_PATH}`);
if (envResult.error) {
  console.error(`   .env load:    ❌ FAILED — ${envResult.error.message}`);
  process.exit(1);
} else {
  console.log(`   .env load:    ✓ (${Object.keys(envResult.parsed || {}).length} variable(s) loaded)`);
}

// Mode resolution: META_DATA_MODE → DATA_MODE → 'example'
const META_DATA_MODE = process.env.META_DATA_MODE || null;
const GLOBAL_MODE    = process.env.DATA_MODE || null;
const DATA_MODE      = META_DATA_MODE || GLOBAL_MODE || 'example';

console.log(`   META_DATA_MODE:   ${META_DATA_MODE ?? '(not set — using fallback)'}`);
console.log(`   DATA_MODE:        ${GLOBAL_MODE ?? '(not set)'}`);
console.log(`   Resolved mode:    ${DATA_MODE}`);

// ── Paths ──────────────────────────────────────────────────────────────────────

const INPUT_PATHS = {
  live:    path.join(ROOT, 'data', 'live', 'meta-ads.raw.live.json'),
  example: path.join(ROOT, 'data', 'live', 'meta-ads.raw.example.json'),
  mock:    path.join(ROOT, 'data', 'live', 'meta-ads.raw.example.json'),
};

const CLIENT_MAP_PATH = path.join(ROOT, 'data', 'meta-client-map.json');
const OUTPUT_PATH     = path.join(ROOT, 'data', 'live', 'meta-ads.normalized.json');

// ── Risk Signal Detection ──────────────────────────────────────────────────────
// Evaluates a normalised campaign record and returns an array of risk flags.
// Each flag has: code, severity (critical/high/medium/low), detail, recommended_action.

function detectRiskSignals(campaign, targetCpl) {
  const flags = [];
  const { spend, leads, cpl, ctr, frequency, campaign_status, adset_statuses,
          learning_limited, budget_utilisation_pct, monthly_budget } = campaign;

  const { has_insights, impressions } = campaign;

  // No performance data in the date range
  if (!has_insights) {
    flags.push({
      code: 'NO_RECENT_PERFORMANCE_DATA',
      severity: 'medium',
      detail: 'No performance data for this campaign in the selected date range',
      recommended_action: 'Check whether the campaign ran during this period; verify billing and delivery in Ads Manager',
    });
  }

  // Campaign paused or inactive
  if (campaign_status === 'PAUSED') {
    flags.push({
      code: 'CAMPAIGN_PAUSED',
      severity: 'high',
      detail: 'Campaign is currently paused — no ads running for this client',
      recommended_action: 'Confirm with client whether pause was intentional; check for billing issues',
    });
  }

  if (campaign_status === 'WITH_ISSUES') {
    flags.push({
      code: 'CAMPAIGN_WITH_ISSUES',
      severity: 'high',
      detail: 'Campaign is flagged WITH_ISSUES in Meta — delivery may be affected',
      recommended_action: 'Review campaign in Ads Manager — check for policy violations, billing issues, or creative rejections',
    });
  }

  if (campaign_status === 'ARCHIVED' || campaign_status === 'DELETED') {
    flags.push({
      code: 'CAMPAIGN_INACTIVE',
      severity: 'high',
      detail: `Campaign status is ${campaign_status} — no delivery`,
      recommended_action: 'Confirm campaign status with Ads Manager; restart if unintentional',
    });
  }

  // Active campaign with no spend in the period
  if (has_insights && (spend === null || spend === 0) && campaign_status === 'ACTIVE') {
    flags.push({
      code: 'NO_RECENT_SPEND',
      severity: 'high',
      detail: 'Campaign is active but shows $0 spend in the date range',
      recommended_action: 'Check billing and payment method in Ads Manager',
    });
  }

  // Has spend but zero leads tracked
  if (has_insights && spend !== null && spend > 0 && (leads === null || leads === 0)) {
    flags.push({
      code: 'NO_RECENT_LEADS',
      severity: 'high',
      detail: `$${spend.toFixed(2)} spent with 0 leads tracked — conversion tracking may be broken`,
      recommended_action: 'Verify lead form / conversion event is firing correctly; check Meta Events Manager',
    });
  }

  // CPL vs target
  if (targetCpl && cpl !== null) {
    const pctAbove = ((cpl - targetCpl) / targetCpl) * 100;
    if (pctAbove > 50) {
      flags.push({
        code: 'CPL_CRITICALLY_ABOVE_TARGET',
        severity: 'critical',
        detail: `CPL $${cpl.toFixed(2)} is ${pctAbove.toFixed(1)}% above target of $${targetCpl.toFixed(2)}`,
        recommended_action: 'Full campaign restructure required — new audience, creative, and lead form review',
      });
    } else if (pctAbove > 25) {
      flags.push({
        code: 'CPL_SIGNIFICANTLY_ABOVE_TARGET',
        severity: 'high',
        detail: `CPL $${cpl.toFixed(2)} is ${pctAbove.toFixed(1)}% above target of $${targetCpl.toFixed(2)}`,
        recommended_action: 'Urgent campaign review — new creative brief and audience test required',
      });
    } else if (pctAbove > 10) {
      flags.push({
        code: 'CPL_ABOVE_TARGET',
        severity: 'medium',
        detail: `CPL $${cpl.toFixed(2)} is ${pctAbove.toFixed(1)}% above target of $${targetCpl.toFixed(2)}`,
        recommended_action: 'Review creative performance; test new hooks or landing page variants',
      });
    }
  }

  // High spend, low leads
  if (spend > 500 && leads !== null && leads < 10) {
    flags.push({
      code: 'HIGH_SPEND_LOW_LEADS',
      severity: 'high',
      detail: `Only ${leads} leads from $${spend.toFixed(2)} spend — low volume relative to spend`,
      recommended_action: 'Audit audience size, creative relevance, and lead form optimisation',
    });
  }

  // Low CTR
  if (ctr !== null && ctr < 1.5) {
    flags.push({
      code: 'LOW_CTR',
      severity: 'medium',
      detail: `CTR ${ctr.toFixed(2)}% — below typical 1.5% threshold for lead gen in this vertical`,
      recommended_action: 'Creative refresh — new hook, image or video concept, stronger CTA',
    });
  }

  // High frequency
  if (frequency !== null && frequency > 3.0) {
    flags.push({
      code: 'HIGH_FREQUENCY',
      severity: frequency > 4.0 ? 'high' : 'medium',
      detail: `Ad frequency ${frequency.toFixed(2)} — audience may be experiencing fatigue`,
      recommended_action: 'Introduce new creative variation; consider expanding audience size',
    });
  }

  // Spend over budget
  if (monthly_budget && budget_utilisation_pct !== null && budget_utilisation_pct > 110) {
    flags.push({
      code: 'SPEND_OVER_BUDGET',
      severity: budget_utilisation_pct > 130 ? 'high' : 'medium',
      detail: `Spend is ${budget_utilisation_pct.toFixed(1)}% of monthly budget — over agreed limit`,
      recommended_action: 'Review daily budget cap; discuss with client before next billing cycle',
    });
  }

  // Learning limited
  if (learning_limited) {
    flags.push({
      code: 'LEARNING_LIMITED_ADSET',
      severity: 'medium',
      detail: 'One or more ad sets are in learning_limited state — not enough conversions to exit learning',
      recommended_action: 'Broaden audience, consolidate ad sets, or lower bid cap if applicable',
    });
  }

  // Ad set still in learning (informational)
  if (adset_statuses && adset_statuses.includes('LEARNING') && !learning_limited) {
    flags.push({
      code: 'ADSET_IN_LEARNING',
      severity: 'low',
      detail: 'Ad set is in learning phase — performance data may be volatile until stable',
      recommended_action: 'Monitor for 7 days; avoid editing the ad set while in learning',
    });
  }

  return flags;
}

// ── Performance Status ──────────────────────────────────────────────────────────
// Derives a simple status label from risk flags and CPL vs target.

function derivePerformanceStatus(flags, cplVsTargetPct) {
  const hasCritical = flags.some(f => f.severity === 'critical');
  const hasHigh     = flags.some(f => f.severity === 'high');

  if (hasCritical) return 'critical';
  if (hasHigh)     return 'at_risk';
  if (cplVsTargetPct !== null && cplVsTargetPct > 10) return 'watch';
  if (flags.length > 0) return 'watch';
  return 'healthy';
}

// ── Data Confidence ─────────────────────────────────────────────────────────────

function scoreConfidence(campaign) {
  const { leads, campaign_status, adset_statuses, spend, impressions } = campaign;
  const notes = [];

  // No data at all
  if (!spend || spend === 0) {
    notes.push('No spend data');
    return { confidence: 'low', notes: notes.join('; ') };
  }

  // Campaign paused — partial data
  if (campaign_status === 'PAUSED') {
    notes.push('Campaign paused — partial data only');
    return { confidence: 'medium', notes: notes.join('; ') };
  }

  // In learning — data volatile
  if (adset_statuses && adset_statuses.includes('LEARNING')) {
    notes.push('Ad set in learning phase — data volume growing');
    return { confidence: 'medium', notes: notes.join('; ') };
  }

  // Insufficient conversion volume for reliable CPL
  if (leads !== null && leads < 5) {
    notes.push('Fewer than 5 leads — CPL not statistically reliable');
    return { confidence: 'medium', notes: notes.join('; ') };
  }

  // No lead tracking
  if (leads === null || leads === 0) {
    notes.push('No lead events tracked — conversion tracking may be missing');
    return { confidence: 'low', notes: 'No lead tracking data' };
  }

  return { confidence: 'high', notes: 'Lead tracking active, stable delivery' };
}

// ── Parse actions array ────────────────────────────────────────────────────────

function getActionValue(actions, actionType) {
  if (!actions) return null;
  const match = actions.find(a => a.action_type === actionType);
  return match ? parseFloat(match.value) : null;
}

function getCostPerAction(costArray, actionType) {
  if (!costArray) return null;
  const match = costArray.find(a => a.action_type === actionType);
  return match ? parseFloat(match.value) : null;
}

// ── Normalize a single campaign ────────────────────────────────────────────────

function normalizeCampaign(account, campaign, clientMapping) {
  const insights = campaign.insights || {};
  const adsets = campaign.adsets || [];

  const spend       = insights.spend ? parseFloat(insights.spend) : null;
  const impressions = insights.impressions ? parseInt(insights.impressions, 10) : null;
  const reach       = insights.reach ? parseInt(insights.reach, 10) : null;
  const clicks      = insights.clicks ? parseInt(insights.clicks, 10) : null;
  const linkClicks  = insights.inline_link_clicks ? parseInt(insights.inline_link_clicks, 10) : null;
  const ctr         = insights.ctr ? parseFloat(insights.ctr) : null;
  const cpm         = insights.cpm ? parseFloat(insights.cpm) : null;
  const cpc         = insights.cpc ? parseFloat(insights.cpc) : null;
  const frequency   = insights.frequency ? parseFloat(insights.frequency) : null;

  const leads       = getActionValue(insights.actions, 'lead');
  const purchases   = getActionValue(insights.actions, 'purchase');
  const cplApi      = getCostPerAction(insights.cost_per_action_type, 'lead');
  const cpl         = (spend && leads && leads > 0) ? spend / leads : (cplApi || null);
  const cpa         = (spend && leads && leads > 0) ? spend / leads : null;

  // ROAS: only meaningful if purchase value is tracked
  const purchaseValue = getActionValue(insights.actions, 'purchase_roas');
  const roas = purchaseValue && spend ? purchaseValue : null;

  const adsetStatuses   = adsets.map(a => a.effective_status || a.status);
  const learningLimited = adsets.some(a => a.learning_stage_info?.status === 'LEARNING_LIMITED');

  const monthlyBudget    = clientMapping?.monthly_budget || null;
  const targetCpl        = clientMapping?.target_cpl || null;
  const budgetUtilPct    = (spend && monthlyBudget) ? parseFloat(((spend / monthlyBudget) * 100).toFixed(1)) : null;
  const cplVsTargetPct   = (cpl && targetCpl) ? parseFloat(((cpl - targetCpl) / targetCpl * 100).toFixed(1)) : null;

  // Assemble partial record for risk detection
  const hasInsights = campaign.insights !== null && campaign.insights !== undefined;
  const partial = {
    spend, leads, cpl, ctr, frequency, impressions,
    has_insights: hasInsights,
    campaign_status: campaign.effective_status || campaign.status,
    adset_statuses: adsetStatuses,
    learning_limited: learningLimited,
    budget_utilisation_pct: budgetUtilPct,
    monthly_budget: monthlyBudget,
  };

  const riskFlagDetails   = detectRiskSignals(partial, targetCpl);
  const riskFlags         = riskFlagDetails.map(f => f.code.toLowerCase());
  const performanceStatus = derivePerformanceStatus(riskFlagDetails, cplVsTargetPct);
  const { confidence, notes: confNotes } = scoreConfidence(partial);

  return {
    _meta: {
      schema_version: '1.1',
      source: 'meta_marketing_api',
      source_record_id: campaign.id,
      normalized_at: new Date().toISOString(),
      data_confidence: confidence,
      confidence_notes: confNotes,
    },
    client_id:           clientMapping?.ghl_client_id || null,
    client_name:         clientMapping?.client_name || account.name || null,
    account_name:        account.name || null,
    meta_ad_account_id:  account.id,
    campaign_id:         campaign.id,
    campaign_name:       campaign.name,
    campaign_status:     campaign.effective_status || campaign.status,
    objective:           campaign.objective || null,
    date_range: {
      start: insights.date_start || null,
      end:   insights.date_stop  || null,
    },
    spend,
    monthly_budget:      monthlyBudget,
    budget_utilisation_pct: budgetUtilPct,
    impressions,
    reach,
    clicks,
    link_clicks:         linkClicks,
    leads,
    purchases,
    cpl:                 cpl ? parseFloat(cpl.toFixed(2)) : null,
    cpa:                 cpa ? parseFloat(cpa.toFixed(2)) : null,
    ctr,
    cpm,
    cpc,
    frequency,
    roas,
    target_cpl:          targetCpl,
    cpl_vs_target_pct:   cplVsTargetPct,
    performance_status:  performanceStatus,
    adset_statuses:      adsetStatuses,
    learning_limited:    learningLimited,
    risk_flags:          riskFlags,
    risk_flag_details:   riskFlagDetails,
  };
}

// ── Main ───────────────────────────────────────────────────────────────────────

function main() {
  console.log(`\n📊 AgencyOS — Meta Ads Normalizer`);
  console.log(`   Data mode: ${DATA_MODE}`);

  // Live mode: fail loudly if raw file hasn't been fetched yet
  if (DATA_MODE === 'live') {
    const liveRawPath = INPUT_PATHS.live;
    if (!fs.existsSync(liveRawPath)) {
      console.error(`\n❌ META_DATA_MODE=live but live Meta raw file is missing.`);
      console.error(`   Expected: ${path.relative(ROOT, liveRawPath)}`);
      console.error('\n   To fetch live data:');
      console.error('   1. Ensure META_ACCESS_TOKEN and META_AD_ACCOUNT_IDS are set in .env');
      console.error('   2. Run: npm run meta:test  (verify connection first)');
      console.error('   3. Run: npm run meta:fetch');
      console.error('\n   To use example data instead, set META_DATA_MODE=example in .env.\n');
      process.exit(1);
    }
  }

  const inputPath = INPUT_PATHS[DATA_MODE] || INPUT_PATHS.example;
  console.log(`   Input:     ${path.relative(ROOT, inputPath)}`);
  console.log(`   Output:    ${path.relative(ROOT, OUTPUT_PATH)}\n`);

  if (!fs.existsSync(inputPath)) {
    console.error(`❌ Input file not found: ${path.relative(ROOT, inputPath)}`);
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(inputPath, 'utf8'));

  // Load client mapping (optional — if missing, client IDs will be null)
  let clientMap = [];
  if (fs.existsSync(CLIENT_MAP_PATH)) {
    try {
      clientMap = JSON.parse(fs.readFileSync(CLIENT_MAP_PATH, 'utf8'));
      console.log(`✓  Loaded client map (${clientMap.length} entr${clientMap.length === 1 ? 'y' : 'ies'})`);
    } catch {
      console.warn(`⚠  Could not parse ${path.relative(ROOT, CLIENT_MAP_PATH)} — client IDs will be null`);
    }
  } else {
    console.log(`   No client map found at ${path.relative(ROOT, CLIENT_MAP_PATH)} — client IDs will be null`);
    console.log(`   Create data/meta-client-map.json to link Meta accounts to GHL clients.`);
  }

  // Normalise all campaigns across all ad accounts
  const normalizedCampaigns = [];
  const adAccounts = raw.accounts || raw.ad_accounts || [];

  let totalCampaignsFound   = 0;
  let campaignsWithInsights = 0;
  let campaignsPaused       = 0;
  let campaignsWithIssues   = 0;

  console.log(`\n   Accounts found: ${adAccounts.length}`);
  for (const account of adAccounts) {
    const campaigns = account.campaigns || [];
    console.log(`   → ${account.name || account.id}: ${campaigns.length} campaign(s)`);
    totalCampaignsFound += campaigns.length;

    for (const campaign of campaigns) {
      const status = (campaign.effective_status || campaign.status || '').toUpperCase();
      if (campaign.insights !== null && campaign.insights !== undefined) campaignsWithInsights++;
      if (status === 'PAUSED')      campaignsPaused++;
      if (status === 'WITH_ISSUES') campaignsWithIssues++;

      const mapping = clientMap.find(m => m.meta_ad_account_id === account.id) || null;
      const normalised = normalizeCampaign(account, campaign, mapping);
      normalizedCampaigns.push(normalised);
    }
  }

  const campaignsWithoutInsights = totalCampaignsFound - campaignsWithInsights;

  console.log(`\n   Total campaigns found:      ${totalCampaignsFound}`);
  console.log(`   Campaigns with insights:    ${campaignsWithInsights}`);
  console.log(`   Campaigns without insights: ${campaignsWithoutInsights}`);
  console.log(`   Paused campaigns:           ${campaignsPaused}`);
  console.log(`   With-issues campaigns:      ${campaignsWithIssues}`);

  const output = {
    _meta: {
      schema_version: '1.1',
      normalized_at: new Date().toISOString(),
      data_mode: DATA_MODE,
      source_file: path.relative(ROOT, inputPath),
      generated_by: 'scripts/normalize-meta-ads.js',
      date_range: raw.date_range || raw._date_range || null,
      record_count: normalizedCampaigns.length,
      note: raw._note || null,
    },
    campaigns: normalizedCampaigns,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');

  // Summary
  const byStatus = {};
  const totalSpend = normalizedCampaigns.reduce((s, c) => s + (c.spend || 0), 0);
  const totalLeads = normalizedCampaigns.reduce((s, c) => s + (c.leads || 0), 0);
  const withRiskFlags = normalizedCampaigns.filter(c => c.risk_flags.length > 0).length;
  for (const c of normalizedCampaigns) {
    byStatus[c.performance_status] = (byStatus[c.performance_status] || 0) + 1;
  }

  console.log(`\n✓  Normalized campaigns written: ${normalizedCampaigns.length}`);
  console.log(`   Total spend:      $${totalSpend.toFixed(2)}`);
  console.log(`   Total leads:      ${totalLeads}`);
  console.log(`   Avg CPL:          ${totalLeads > 0 ? '$' + (totalSpend / totalLeads).toFixed(2) : '—'}`);
  console.log(`   With risk flags:  ${withRiskFlags}`);
  console.log(`   Status breakdown: ${Object.entries(byStatus).map(([k, v]) => `${k}=${v}`).join('  ')}`);
  console.log(`✓  Written to ${path.relative(ROOT, OUTPUT_PATH)}`);
  console.log(`\n✅ Meta Ads normalisation complete.\n`);
}

main();
