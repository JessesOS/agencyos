/**
 * fetch-meta-ads.js
 *
 * Fetches live Meta Ads campaign and performance data for all configured
 * ad accounts and writes the raw output to data/live/meta-ads.raw.live.json.
 *
 * Usage:
 *   npm run meta:fetch
 *   node scripts/fetch-meta-ads.js
 *
 * Prerequisites:
 *   - META_DATA_MODE=live in .env
 *   - META_ACCESS_TOKEN in .env  (System User token, ads_read + read_insights scopes)
 *   - META_AD_ACCOUNT_IDS in .env  (comma-separated: act_123456789,act_987654321)
 *   - data/meta-client-map.json updated with real account IDs
 *   Run `npm run meta:test` first to verify token and account access.
 *
 * Output:
 *   data/live/meta-ads.raw.live.json  [gitignored — contains real client data]
 *
 * READ-ONLY GUARANTEE:
 *   This script uses HTTP GET requests only.
 *   It does not create, edit, pause, or delete any campaign, ad set, or ad.
 *   It does not change any budget.
 *   It does not upload creative assets.
 *   It does not send messages.
 *   No write endpoint is called.
 *
 * After fetching, run:
 *   npm run meta:normalize
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const ENV_PATH = path.join(ROOT, '.env');
const envResult = loadEnv({ path: ENV_PATH, override: true });

const META_BASE_URL = 'https://graph.facebook.com/v19.0';
const OUTPUT_PATH   = path.join(ROOT, 'data', 'live', 'meta-ads.raw.live.json');

// ── Boot diagnostics ──────────────────────────────────────────────────────────

console.log('\n🔧 AgencyOS — Meta Ads Fetch boot diagnostics');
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
const resolvedMode   = META_DATA_MODE || GLOBAL_MODE || 'example';

console.log(`   META_DATA_MODE: ${META_DATA_MODE ?? '(not set)'}`);
console.log(`   Resolved mode:  ${resolvedMode}`);

// ── Mode guard — require live ─────────────────────────────────────────────────

if (resolvedMode !== 'live') {
  console.error('\n❌ META_DATA_MODE must be set to "live" to run a live fetch.');
  console.error(`   Current resolved mode: ${resolvedMode}`);
  console.error('\n   To use example data instead:');
  console.error('      npm run meta:normalize   (META_DATA_MODE=example)');
  console.error('\n   To activate live fetch:');
  console.error('   1. Run npm run meta:test to verify your token first');
  console.error('   2. Set META_DATA_MODE=live in .env');
  console.error('   3. Re-run npm run meta:fetch\n');
  process.exit(1);
}

// ── Require token ─────────────────────────────────────────────────────────────

function checkEnvVars() {
  const token      = process.env.META_ACCESS_TOKEN;
  const accountIds = process.env.META_AD_ACCOUNT_IDS;

  const isPlaceholder = v => !v || v.includes('your_') || v.trim() === '';

  if (isPlaceholder(token)) {
    console.error('\n❌ META_ACCESS_TOKEN is not set in .env.');
    console.error('   Run npm run meta:test and follow the setup instructions.\n');
    process.exit(1);
  }

  if (isPlaceholder(accountIds)) {
    console.error('\n❌ META_AD_ACCOUNT_IDS is not set in .env.');
    console.error('   Set it to a comma-separated list of ad account IDs:');
    console.error('   META_AD_ACCOUNT_IDS=act_123456789,act_987654321');
    console.error('\n   Find account IDs in Meta Business Manager → Accounts → Ad Accounts.');
    console.error('   IDs always start with "act_".\n');
    process.exit(1);
  }

  console.log('✓  META_ACCESS_TOKEN is set (not printed)');
  const ids = accountIds.split(',').map(s => s.trim()).filter(Boolean);
  console.log(`✓  META_AD_ACCOUNT_IDS: ${ids.length} account(s)`);
  return { token, accountIds: ids };
}

// ── Date range helpers ────────────────────────────────────────────────────────

function getDateRange() {
  const fmt = d => d.toISOString().slice(0, 10);
  const since = process.env.META_SINCE;
  const until = process.env.META_UNTIL;

  if (since && until) {
    return { start: since, end: until, mode: 'explicit (META_SINCE / META_UNTIL)' };
  }

  const lookback = parseInt(process.env.META_LOOKBACK_DAYS || '30', 10);
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const startDate = new Date(today);
  startDate.setDate(today.getDate() - lookback);
  return { start: fmt(startDate), end: fmt(today), mode: `last ${lookback} days (META_LOOKBACK_DAYS)` };
}

// ── API fetch helpers ─────────────────────────────────────────────────────────

async function apiFetch(endpoint, token, params = {}) {
  const url = new URL(`${META_BASE_URL}/${endpoint}`);
  url.searchParams.set('access_token', token);
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== null) url.searchParams.set(k, String(v));
  }

  let response;
  try {
    response = await fetch(url.toString(), { method: 'GET' });
  } catch (err) {
    throw new Error(`Network error calling /${endpoint}: ${err.message}`);
  }

  const body = await response.json().catch(() => null);

  if (!response.ok || (body && body.error)) {
    const msg = body?.error?.message || `HTTP ${response.status}`;
    const code = body?.error?.code || response.status;
    throw new Error(`Meta API error ${code} on /${endpoint}: ${msg}`);
  }

  return body;
}

// ── Fetch campaign list for an account ───────────────────────────────────────

async function fetchCampaigns(accountId, token) {
  const data = await apiFetch(`${accountId}/campaigns`, token, {
    fields: 'id,name,status,effective_status,objective,daily_budget,lifetime_budget',
    limit: 50,
  });
  return data.data || [];
}

// ── Fetch account-level insights (MTD) ───────────────────────────────────────
// Returns a map of campaign_id → insights for the date range.

async function fetchInsights(accountId, token, dateRange) {
  const data = await apiFetch(`${accountId}/insights`, token, {
    fields: [
      'campaign_id', 'campaign_name',
      'spend', 'impressions', 'reach', 'clicks', 'inline_link_clicks',
      'ctr', 'cpm', 'cpc', 'frequency',
      'actions', 'cost_per_action_type',
    ].join(','),
    level:        'campaign',
    time_range:   JSON.stringify({ since: dateRange.start, until: dateRange.end }),
    limit:        50,
  });

  const byId = {};
  for (const row of (data.data || [])) {
    byId[row.campaign_id] = row;
  }
  return byId;
}

// ── Fetch ad set statuses for a campaign ─────────────────────────────────────

async function fetchAdsets(campaignId, token) {
  const data = await apiFetch(`${campaignId}/adsets`, token, {
    fields: 'id,name,status,effective_status,learning_stage_info',
    limit:  25,
  });
  return data.data || [];
}

// ── Fetch a single account ────────────────────────────────────────────────────

async function fetchAccount(accountId, token, dateRange) {
  console.log(`\n   Fetching: ${accountId}`);

  // Account name
  let accountMeta = { id: accountId, name: null };
  try {
    const meta = await apiFetch(accountId, token, { fields: 'id,name,account_status,currency' });
    accountMeta = { id: meta.id, name: meta.name, account_status: meta.account_status, currency: meta.currency };
    console.log(`   Account:  ${meta.name || '(no name)'}`);
  } catch (err) {
    console.log(`   ⚠  Could not read account metadata: ${err.message}`);
  }

  // Campaigns
  let campaigns = [];
  try {
    campaigns = await fetchCampaigns(accountId, token);
    console.log(`   Campaigns: ${campaigns.length} found`);
  } catch (err) {
    console.log(`   ⚠  Could not fetch campaigns: ${err.message}`);
    return { ...accountMeta, campaigns: [] };
  }

  // Insights (batch at account level — one call for all campaigns)
  let insightMap = {};
  try {
    insightMap = await fetchInsights(accountId, token, dateRange);
    console.log(`   Insights:  ${Object.keys(insightMap).length} campaign(s) with data`);
  } catch (err) {
    console.log(`   ⚠  Could not fetch insights: ${err.message}`);
  }

  // Ad sets (per campaign — only for active/paused campaigns)
  const enrichedCampaigns = [];
  for (const campaign of campaigns) {
    let adsets = [];
    if (['ACTIVE', 'PAUSED'].includes(campaign.effective_status || campaign.status)) {
      try {
        adsets = await fetchAdsets(campaign.id, token);
      } catch (err) {
        // Non-fatal — adsets optional
      }
    }

    enrichedCampaigns.push({
      id:               campaign.id,
      name:             campaign.name,
      status:           campaign.status,
      effective_status: campaign.effective_status,
      objective:        campaign.objective || null,
      daily_budget:     campaign.daily_budget || null,
      lifetime_budget:  campaign.lifetime_budget || null,
      insights:         insightMap[campaign.id] || null,
      adsets,
    });
  }

  return { ...accountMeta, campaigns: enrichedCampaigns };
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n📥 AgencyOS — Meta Ads Live Fetch');

  const { token, accountIds } = checkEnvVars();
  const dateRange = getDateRange();

  console.log(`\n   Date range: ${dateRange.start} to ${dateRange.end}`);
  console.log(`   Range mode: ${dateRange.mode}`);
  console.log(`   Accounts:   ${accountIds.length} to fetch`);

  const accounts = [];
  let totalCampaigns = 0;
  let fetchErrors = 0;

  for (const accountId of accountIds) {
    try {
      const account = await fetchAccount(accountId, token, dateRange);
      accounts.push(account);
      totalCampaigns += account.campaigns?.length || 0;
    } catch (err) {
      console.error(`\n   ✗  Failed to fetch ${accountId}: ${err.message}`);
      fetchErrors++;
    }
  }

  if (accounts.length === 0) {
    console.error('\n❌ No accounts were successfully fetched. Check token and account IDs.\n');
    process.exit(1);
  }

  // Write raw output
  const output = {
    _note:       'Generated by fetch-meta-ads.js — do not commit',
    _source:     'Meta Marketing API',
    fetched_at:  new Date().toISOString(),
    date_range:  dateRange,
    accounts,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');

  console.log(`\n✅ Meta Ads live fetch complete`);
  console.log(`   Accounts fetched:   ${accounts.length}`);
  console.log(`   Total campaigns:    ${totalCampaigns}`);
  if (fetchErrors > 0) console.log(`   ⚠  Fetch errors:    ${fetchErrors} account(s) failed`);
  console.log(`   Output:             ${path.relative(ROOT, OUTPUT_PATH)}`);
  console.log('\n   Next step: npm run meta:normalize\n');
}

main().catch(err => {
  console.error(`\n   Fatal error: ${err.message}\n`);
  process.exit(1);
});
