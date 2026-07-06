/**
 * normalize-google-ads.js
 *
 * Normalises raw Google Ads data into the AgencyOS campaign schema.
 *
 * SPRINT 17 — Google Ads Readiness Layer (Phase 1). This is architecture and
 * normalizer work only. There is no live Google Ads API connection. No OAuth
 * flow, developer token, or refresh token exists anywhere in this repo.
 *
 * Usage: node scripts/normalize-google-ads.js
 *
 * Input (GOOGLE_DATA_MODE=example, the only supported mode in this sprint):
 *   data/live/google-ads.raw.example.json
 *
 * Input (GOOGLE_DATA_MODE=live — NOT IMPLEMENTED):
 *   Fails loudly. Live Google Ads fetch requires its own credentialed sprint
 *   (OAuth2 client ID/secret, developer token, refresh token) — see
 *   docs/google-ads-readiness.md.
 *
 * Output:
 *   data/live/google-ads.normalized.json  [gitignored]
 *
 * Client mapping:
 *   google_ads_customer_id on each GHL client's channel map entry
 *   (data/meta-client-map.local.json) is the join key — matching happens in
 *   scripts/build-client-intelligence.js, not here.
 *
 * SAFETY:
 *   Read-only. No Google Ads API calls. No writeback, no campaign mutation,
 *   no budget mutation. Example data only in this sprint.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const ENV_PATH = path.join(ROOT, '.env');
loadEnv({ path: ENV_PATH, override: true });

console.log('\n🔧 AgencyOS — Google Ads Normalizer boot diagnostics');
console.log('   Sprint 17 — Google Ads Readiness Layer (Phase 1, no live connection)');

// Mode resolution: GOOGLE_DATA_MODE → DATA_MODE → 'example'.
// 'live' is intentionally unimplemented in this sprint.
const GOOGLE_DATA_MODE = process.env.GOOGLE_DATA_MODE || null;
const GLOBAL_MODE      = process.env.DATA_MODE || null;
const DATA_MODE        = GOOGLE_DATA_MODE || GLOBAL_MODE || 'example';

console.log(`   GOOGLE_DATA_MODE: ${GOOGLE_DATA_MODE ?? '(not set — using fallback)'}`);
console.log(`   DATA_MODE:        ${GLOBAL_MODE ?? '(not set)'}`);
console.log(`   Resolved mode:    ${DATA_MODE}`);

const INPUT_PATHS = {
  example: path.join(ROOT, 'data', 'live', 'google-ads.raw.example.json'),
  mock:    path.join(ROOT, 'data', 'live', 'google-ads.raw.example.json'),
};

const OUTPUT_PATH = path.join(ROOT, 'data', 'live', 'google-ads.normalized.json');

// ── Risk Signal Detection ───────────────────────────────────────────────────
// Phase 1 — no per-client cost-per-conversion target exists yet (that
// requires a real client agreement, not example data), so flags are limited
// to delivery/tracking health signals, mirroring the Meta normalizer's
// earliest, target-independent flags.

function detectRiskSignals(campaign) {
  const flags = [];
  const { status, spend, conversions, has_metrics } = campaign;

  if (!has_metrics) {
    flags.push({
      code: 'NO_RECENT_PERFORMANCE_DATA',
      severity: 'medium',
      detail: 'No performance data for this campaign in the selected date range',
      recommended_action: 'Check whether the campaign ran during this period; verify billing and delivery in Google Ads',
    });
  }

  if (status === 'PAUSED') {
    flags.push({
      code: 'CAMPAIGN_PAUSED',
      severity: 'high',
      detail: 'Campaign is currently paused — no ads running for this client',
      recommended_action: 'Confirm with client whether pause was intentional; check for billing issues',
    });
  }

  if (status === 'REMOVED') {
    flags.push({
      code: 'CAMPAIGN_INACTIVE',
      severity: 'high',
      detail: 'Campaign status is REMOVED — no delivery',
      recommended_action: 'Confirm campaign status in Google Ads; restart if unintentional',
    });
  }

  if (has_metrics && status === 'ENABLED' && (spend === null || spend === 0)) {
    flags.push({
      code: 'NO_RECENT_SPEND',
      severity: 'high',
      detail: 'Campaign is enabled but shows $0 spend in the date range',
      recommended_action: 'Check billing and payment method in Google Ads',
    });
  }

  if (has_metrics && spend !== null && spend > 0 && (conversions === null || conversions === 0)) {
    flags.push({
      code: 'NO_CONVERSIONS_WITH_SPEND',
      severity: 'high',
      detail: `$${spend.toFixed(2)} spent with 0 conversions tracked — conversion tracking may be broken`,
      recommended_action: 'Verify conversion action is firing correctly; check Google Ads conversion tracking setup',
    });
  }

  if (spend !== null && spend > 500 && conversions !== null && conversions > 0 && conversions < 10) {
    flags.push({
      code: 'HIGH_SPEND_LOW_CONVERSIONS',
      severity: 'high',
      detail: `Only ${conversions} conversion(s) from $${spend.toFixed(2)} spend — low volume relative to spend`,
      recommended_action: 'Audit keyword match types, search terms, and landing page relevance',
    });
  }

  return flags;
}

// ── Performance status ──────────────────────────────────────────────────────

function derivePerformanceStatus(flags) {
  if (flags.some(f => f.severity === 'critical')) return 'critical';
  if (flags.some(f => f.severity === 'high'))     return 'at_risk';
  if (flags.length > 0)                           return 'watch';
  return 'healthy';
}

// ── Data confidence ──────────────────────────────────────────────────────────

function scoreConfidence(campaign) {
  const { has_metrics, status, spend, conversions } = campaign;
  if (!has_metrics) return { confidence: 'low', notes: 'No performance data in range' };
  if (status === 'PAUSED') return { confidence: 'medium', notes: 'Campaign paused — partial data only' };
  if (spend === null || spend === 0) return { confidence: 'low', notes: 'No spend data' };
  if (conversions === null || conversions === 0) return { confidence: 'low', notes: 'No conversion tracking data' };
  if (conversions < 5) return { confidence: 'medium', notes: 'Fewer than 5 conversions — not statistically reliable' };
  return { confidence: 'high', notes: 'Conversion tracking active, stable delivery' };
}

// ── Normalize a single campaign ──────────────────────────────────────────────

function normalizeCampaign(customer, campaign) {
  const metrics = campaign.metrics || null;
  const hasMetrics = !!metrics;

  const spend       = hasMetrics && metrics.cost_micros != null ? parseInt(metrics.cost_micros, 10) / 1_000_000 : null;
  const impressions = hasMetrics && metrics.impressions != null ? parseInt(metrics.impressions, 10) : null;
  const clicks       = hasMetrics && metrics.clicks != null ? parseInt(metrics.clicks, 10) : null;
  const conversions  = hasMetrics && metrics.conversions != null ? parseFloat(metrics.conversions) : null;
  const costPerConversion = spend !== null && conversions !== null && conversions > 0
    ? parseFloat((spend / conversions).toFixed(2))
    : null;

  const partial = { status: campaign.status, spend, conversions, has_metrics: hasMetrics };
  const riskFlagDetails   = detectRiskSignals(partial);
  const riskFlags         = riskFlagDetails.map(f => f.code.toLowerCase());
  const performanceStatus = derivePerformanceStatus(riskFlagDetails);
  const { confidence, notes } = scoreConfidence(partial);

  return {
    _meta: {
      schema_version: '1.0',
      source: 'google_ads_api_example',
      source_record_id: campaign.id,
      normalized_at: new Date().toISOString(),
      data_confidence: confidence,
      confidence_notes: notes,
    },
    customer_id: customer.id,
    customer_name: customer.descriptive_name || null,
    campaign_id: campaign.id,
    campaign_name: campaign.name,
    campaign_status: campaign.status,
    advertising_channel_type: campaign.advertising_channel_type || null,
    spend: spend !== null ? parseFloat(spend.toFixed(2)) : null,
    impressions,
    clicks,
    conversions,
    cost_per_conversion: costPerConversion,
    performance_status: performanceStatus,
    risk_flags: riskFlags,
    risk_flag_details: riskFlagDetails,
  };
}

// ── Main ──────────────────────────────────────────────────────────────────────

function main() {
  console.log('\n🔄 AgencyOS — Google Ads Normalizer');
  console.log(`   Data mode: ${DATA_MODE}`);

  if (DATA_MODE === 'live') {
    console.error('\n❌ GOOGLE_DATA_MODE=live is not implemented in Sprint 17.');
    console.error('   Google Ads readiness is architecture-only this sprint — no OAuth flow,');
    console.error('   developer token, or refresh token exists. See docs/google-ads-readiness.md.\n');
    process.exit(1);
  }

  const inputPath = INPUT_PATHS[DATA_MODE] || INPUT_PATHS.example;
  console.log(`   Input:  ${path.relative(ROOT, inputPath)}`);
  console.log(`   Output: ${path.relative(ROOT, OUTPUT_PATH)}`);

  if (!fs.existsSync(inputPath)) {
    console.error(`\n❌ Input file not found: ${path.relative(ROOT, inputPath)}\n`);
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
  const customers = raw.customers || [];

  console.log(`✓  Customers found: ${customers.length}`);

  const campaigns = [];
  for (const customer of customers) {
    const customerCampaigns = customer.campaigns || [];
    console.log(`   ${customer.descriptive_name || customer.id}: ${customerCampaigns.length} campaign(s)`);
    for (const campaign of customerCampaigns) {
      campaigns.push(normalizeCampaign(customer, campaign));
    }
  }

  const pausedCount = campaigns.filter(c => c.campaign_status === 'PAUSED').length;
  const withIssuesCount = campaigns.filter(c => c.performance_status === 'at_risk' || c.performance_status === 'critical').length;

  console.log(`✓  Total campaigns normalized: ${campaigns.length}`);
  console.log(`   Paused: ${pausedCount}  |  At risk / critical: ${withIssuesCount}`);

  const output = {
    _meta: {
      schema_version: '1.0',
      normalized_at: new Date().toISOString(),
      data_mode: DATA_MODE,
      source_file: path.relative(ROOT, inputPath),
      generated_by: 'scripts/normalize-google-ads.js',
      date_range: raw._date_range || null,
      record_count: campaigns.length,
      note: 'EXAMPLE DATA ONLY — no real client data, no real customer IDs. Sprint 17 — Google Ads Readiness Layer (Phase 1, no live connection).',
    },
    campaigns,
  };

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');

  console.log(`\n✓  Written: ${path.relative(ROOT, OUTPUT_PATH)}`);
  console.log('\n✅ Google Ads normalization complete (example data only — no live connection).\n');
}

main();
