/**
 * build-client-intelligence.js
 *
 * Joins normalized GHL client data with normalized Meta Ads campaign data
 * to produce a unified client intelligence record per active client.
 *
 * Usage:
 *   npm run intelligence:build
 *   node scripts/build-client-intelligence.js
 *
 * Inputs (all local, gitignored):
 *   data/live/active-clients.normalized.json   (required)
 *   data/live/meta-ads.normalized.json         (optional — joined if present)
 *   data/meta-client-map.json                  (optional — used for account mapping)
 *
 * Output:
 *   data/live/client-intelligence.normalized.json  [gitignored]
 *
 * JOIN STRATEGY:
 *   1. Direct: campaign.client_id === ghl_client.id
 *   2. Map lookup: meta-client-map.json ghl_client_id → meta_ad_account_id
 *   3. Unmatched: flagged in missing_data, still included for GHL-only analysis
 *
 * READ-ONLY:
 *   Reads local files only. No API calls. No writeback to GHL or Meta.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

loadEnv({ path: path.join(ROOT, '.env'), override: true });

const GHL_PATH         = path.join(ROOT, 'data', 'live', 'active-clients.normalized.json');
const META_PATH        = path.join(ROOT, 'data', 'live', 'meta-ads.normalized.json');
const CLIENT_MAP_PATH  = path.join(ROOT, 'data', 'meta-client-map.json');
const OUTPUT_PATH      = path.join(ROOT, 'data', 'live', 'client-intelligence.normalized.json');

const META_DATA_MODE = process.env.META_DATA_MODE || process.env.DATA_MODE || 'example';

// ── Load inputs ───────────────────────────────────────────────────────────────

function loadInputs() {
  if (!fs.existsSync(GHL_PATH)) {
    console.error(`\n❌ GHL normalized data not found: ${path.relative(ROOT, GHL_PATH)}`);
    console.error('   Run: npm run ghl:fetch && npm run normalize\n');
    process.exit(1);
  }

  const ghl = JSON.parse(fs.readFileSync(GHL_PATH, 'utf8'));
  console.log(`✓  GHL clients: ${ghl.clients?.length || 0} records (mode: ${ghl._meta?.data_mode || 'unknown'})`);

  let meta = null;
  let metaNote = null;
  if (fs.existsSync(META_PATH)) {
    meta = JSON.parse(fs.readFileSync(META_PATH, 'utf8'));
    metaNote = meta._meta?.note || null;
    const campaignCount = meta.campaigns?.length || 0;
    const metaMode = meta._meta?.data_mode || 'unknown';
    console.log(`✓  Meta campaigns: ${campaignCount} records (mode: ${metaMode})`);
    if (metaNote) console.log(`   Note: ${metaNote}`);
  } else {
    console.log(`   Meta data not found at ${path.relative(ROOT, META_PATH)} — GHL-only join`);
    console.log('   Run: npm run meta:normalize to add Meta data');
  }

  let clientMap = [];
  if (fs.existsSync(CLIENT_MAP_PATH)) {
    try {
      const raw = JSON.parse(fs.readFileSync(CLIENT_MAP_PATH, 'utf8'));
      // Filter out placeholder entries
      clientMap = raw.filter(e =>
        e.meta_ad_account_id &&
        !e.meta_ad_account_id.includes('XXXXXXXXXX') &&
        !e.meta_ad_account_id.includes('YYYYYYYYYY')
      );
      console.log(`✓  Client map: ${clientMap.length} valid entr${clientMap.length === 1 ? 'y' : 'ies'} (of ${raw.length} total)`);
    } catch {
      console.warn(`   ⚠  Could not parse client map — join will use direct client_id match only`);
    }
  } else {
    console.log(`   No client map at ${path.relative(ROOT, CLIENT_MAP_PATH)}`);
  }

  return { ghl, meta, clientMap, metaNote };
}

// ── Match Meta campaigns to a GHL client ─────────────────────────────────────

function findCampaignsForClient(client, metaCampaigns, clientMap) {
  if (!metaCampaigns || metaCampaigns.length === 0) return [];

  // Strategy 1: direct client_id match
  const directMatches = metaCampaigns.filter(c => c.client_id && c.client_id === client.id);
  if (directMatches.length > 0) return directMatches;

  // Strategy 2: lookup via client map (ghl_client_id → meta_ad_account_id)
  const mapEntry = clientMap.find(e => e.ghl_client_id === client.id);
  if (mapEntry) {
    const mapMatches = metaCampaigns.filter(c => c.meta_ad_account_id === mapEntry.meta_ad_account_id);
    if (mapMatches.length > 0) return mapMatches;
  }

  return [];
}

// ── Summarise matched campaigns ───────────────────────────────────────────────

function summariseCampaigns(campaigns) {
  if (campaigns.length === 0) return null;

  const totalSpend  = campaigns.reduce((s, c) => s + (c.spend || 0), 0);
  const totalLeads  = campaigns.reduce((s, c) => s + (c.leads || 0), 0);
  const avgCpl      = totalSpend > 0 && totalLeads > 0 ? parseFloat((totalSpend / totalLeads).toFixed(2)) : null;

  // Worst performance status across all campaigns
  const statusPriority = { critical: 4, at_risk: 3, watch: 2, healthy: 1 };
  const worstStatus = campaigns.reduce((worst, c) => {
    const p = statusPriority[c.performance_status] || 0;
    return p > (statusPriority[worst] || 0) ? c.performance_status : worst;
  }, 'healthy');

  const activeCampaigns = campaigns.filter(c =>
    c.campaign_status === 'ACTIVE' || c.effective_status === 'ACTIVE'
  ).length;

  return {
    campaign_count:       campaigns.length,
    active_campaigns:     activeCampaigns,
    total_spend_mtd:      parseFloat(totalSpend.toFixed(2)),
    total_leads_mtd:      totalLeads,
    avg_cpl:              avgCpl,
    overall_performance:  worstStatus,
    date_range:           campaigns[0]?.date_range || null,
  };
}

// ── Aggregate risk flags from campaigns ───────────────────────────────────────

function aggregateCampaignRiskFlags(campaigns) {
  const allFlags = campaigns.flatMap(c =>
    (c.risk_flags || []).map(f => ({ ...f, campaign_name: c.campaign_name }))
  );

  // Deduplicate by code — keep highest severity per code
  const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
  const byCode = {};
  for (const flag of allFlags) {
    const existing = byCode[flag.code];
    if (!existing || (severityOrder[flag.severity] || 0) > (severityOrder[existing.severity] || 0)) {
      byCode[flag.code] = flag;
    }
  }

  return Object.values(byCode).sort((a, b) =>
    (severityOrder[b.severity] || 0) - (severityOrder[a.severity] || 0)
  );
}

// ── Derive delivery risk flags from GHL data ──────────────────────────────────

function deriveDeliveryRiskFlags(client) {
  const flags = [];
  const { stage, health_score, days_since_contact, renewal_risk, mrr, owner, launch_date } = client;

  if (stage === 'urgent') {
    flags.push({
      code: 'CLIENT_URGENT',
      severity: 'critical',
      detail: 'Client is in Urgent stage in GHL — needs immediate attention',
    });
  }

  if (health_score !== null && health_score < 40) {
    flags.push({
      code: 'LOW_HEALTH_SCORE',
      severity: 'high',
      detail: `Health score ${health_score}/100 — below critical threshold`,
    });
  } else if (health_score !== null && health_score < 60) {
    flags.push({
      code: 'BELOW_TARGET_HEALTH',
      severity: 'medium',
      detail: `Health score ${health_score}/100 — monitoring required`,
    });
  }

  if (days_since_contact !== null && days_since_contact > 21) {
    flags.push({
      code: 'NO_RECENT_CONTACT',
      severity: days_since_contact > 30 ? 'high' : 'medium',
      detail: `No contact in ${days_since_contact} days`,
    });
  }

  if (renewal_risk === 'critical') {
    flags.push({
      code: 'RENEWAL_RISK_CRITICAL',
      severity: 'critical',
      detail: 'Contract renewal flagged as critical risk',
    });
  } else if (renewal_risk === 'high') {
    flags.push({
      code: 'RENEWAL_RISK_HIGH',
      severity: 'high',
      detail: 'Contract renewal flagged as high risk',
    });
  }

  if (!mrr || mrr === 0) {
    flags.push({
      code: 'MISSING_MRR',
      severity: 'medium',
      detail: 'MRR not set in GHL — cannot calculate revenue at risk',
    });
  }

  if (!owner) {
    flags.push({
      code: 'NO_OWNER_ASSIGNED',
      severity: 'medium',
      detail: 'No account owner assigned in GHL',
    });
  }

  if (!launch_date && ['live', 'recently_launched'].includes(stage)) {
    flags.push({
      code: 'MISSING_LAUNCH_DATE',
      severity: 'low',
      detail: 'Client is live but no go-live date recorded in GHL',
    });
  }

  if (stage === 'paused') {
    flags.push({
      code: 'CLIENT_PAUSED',
      severity: 'medium',
      detail: 'Client is in Paused stage — confirm with client this is intentional',
    });
  }

  if (stage === 'exiting') {
    flags.push({
      code: 'CLIENT_EXITING',
      severity: 'high',
      detail: 'Client is in Exiting stage — churn imminent',
    });
  }

  return flags;
}

// ── Compute combined risk level ───────────────────────────────────────────────

function computeCombinedRiskLevel(deliveryFlags, campaignFlags) {
  const allFlags = [...deliveryFlags, ...campaignFlags];
  if (allFlags.some(f => f.severity === 'critical')) return 'critical';
  if (allFlags.some(f => f.severity === 'high'))     return 'at_risk';
  if (allFlags.some(f => f.severity === 'medium'))   return 'watch';
  return 'healthy';
}

// ── Recommended focus ─────────────────────────────────────────────────────────

function recommendedFocus(client, deliveryFlags, campaignFlags, metaMatched) {
  const criticalDelivery = deliveryFlags.filter(f => f.severity === 'critical');
  const criticalCampaign = campaignFlags.filter(f => f.severity === 'critical');
  const highDelivery     = deliveryFlags.filter(f => f.severity === 'high');
  const highCampaign     = campaignFlags.filter(f => f.severity === 'high');

  if (criticalDelivery.length > 0) return `URGENT: ${criticalDelivery[0].detail}`;
  if (criticalCampaign.length > 0) return `URGENT (campaign): ${criticalCampaign[0].detail}`;
  if (highDelivery.length > 0)     return `Action required: ${highDelivery[0].detail}`;
  if (highCampaign.length > 0)     return `Campaign action required: ${highCampaign[0].detail}`;
  if (!metaMatched)                return 'Add Meta account to client map to enable campaign intelligence';
  return 'Monitor — no immediate action required';
}

// ── Identify missing data ─────────────────────────────────────────────────────

function identifyMissingData(client, metaMatched) {
  const missing = [];
  if (!client.mrr)          missing.push('mrr');
  if (!client.owner)        missing.push('owner');
  if (!client.launch_date)  missing.push('launch_date');
  if (!client.package)      missing.push('service_package');
  if (!metaMatched)         missing.push('meta_campaign_data');
  return missing;
}

// ── Build intelligence record for one client ──────────────────────────────────

function buildIntelligenceRecord(client, matchedCampaigns, metaDataMode, hasMetaFile) {
  const metaMatched   = matchedCampaigns.length > 0;
  const campaignSummary = summariseCampaigns(matchedCampaigns);
  const campaignFlags   = aggregateCampaignRiskFlags(matchedCampaigns);
  const deliveryFlags   = deriveDeliveryRiskFlags(client);
  const combinedRisk    = computeCombinedRiskLevel(deliveryFlags, campaignFlags);
  const missingData     = identifyMissingData(client, metaMatched);
  const focus           = recommendedFocus(client, deliveryFlags, campaignFlags, metaMatched);

  return {
    client_id:           client.id,
    client_name:         client.name,
    company:             client.company || null,
    ghl_stage:           client.ghl_stage || null,
    stage:               client.stage || null,
    owner:               client.owner || null,
    service_package:     client.package || null,
    go_live_date:        client.launch_date || null,
    mrr:                 client.mrr || null,
    client_confidence:   client._meta?.confidence || null,
    health_score:        client.health_score,
    days_since_contact:  client.days_since_contact,
    renewal_risk:        client.renewal_risk || null,
    last_contact:        client.last_contact || null,
    meta_matched:        metaMatched,
    meta_account_id:     metaMatched ? matchedCampaigns[0].meta_ad_account_id : null,
    meta_data_mode:      metaDataMode,
    meta_data_available: hasMetaFile,
    campaigns:           matchedCampaigns.map(c => ({
      campaign_id:        c.campaign_id,
      campaign_name:      c.campaign_name,
      campaign_status:    c.campaign_status,
      spend:              c.spend,
      leads:              c.leads,
      cpl:                c.cpl,
      target_cpl:         c.target_cpl,
      cpl_vs_target_pct:  c.cpl_vs_target_pct,
      ctr:                c.ctr,
      frequency:          c.frequency,
      performance_status: c.performance_status,
      risk_flag_count:    c.risk_flags?.length || 0,
    })),
    campaign_summary:    campaignSummary,
    campaign_risk_flags: campaignFlags,
    delivery_risk_flags: deliveryFlags,
    combined_risk_level: combinedRisk,
    missing_data:        missingData,
    recommended_focus:   focus,
  };
}

// ── Main ──────────────────────────────────────────────────────────────────────

function main() {
  console.log('\n🔗 AgencyOS — Client Intelligence Join');
  console.log('   Joins GHL client data with Meta Ads campaign data.\n');

  const { ghl, meta, clientMap, metaNote } = loadInputs();

  const clients       = ghl.clients || [];
  const metaCampaigns = meta?.campaigns || [];
  const hasMetaFile   = !!meta;

  let matched   = 0;
  let unmatched = 0;

  const intelligenceRecords = clients.map(client => {
    const campaigns = findCampaignsForClient(client, metaCampaigns, clientMap);
    if (campaigns.length > 0) {
      matched++;
    } else {
      unmatched++;
    }
    return buildIntelligenceRecord(client, campaigns, META_DATA_MODE, hasMetaFile);
  });

  // Risk summary
  const byCombinedRisk = {};
  for (const r of intelligenceRecords) {
    byCombinedRisk[r.combined_risk_level] = (byCombinedRisk[r.combined_risk_level] || 0) + 1;
  }

  const output = {
    _meta: {
      schema_version:   '1.0',
      generated_at:     new Date().toISOString(),
      generated_by:     'scripts/build-client-intelligence.js',
      ghl_source:       path.relative(ROOT, GHL_PATH),
      meta_source:      hasMetaFile ? path.relative(ROOT, META_PATH) : null,
      meta_data_mode:   META_DATA_MODE,
      meta_data_note:   metaNote,
      client_count:     clients.length,
      meta_matched:     matched,
      meta_unmatched:   unmatched,
      risk_summary:     byCombinedRisk,
    },
    clients: intelligenceRecords,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');

  console.log(`\n✓  Joined ${clients.length} client(s)`);
  console.log(`   Meta matched:   ${matched}`);
  console.log(`   Meta unmatched: ${unmatched}`);
  if (unmatched > 0 && hasMetaFile) {
    console.log(`   → Update data/meta-client-map.json to link unmatched clients`);
  }
  console.log(`   Risk summary:   ${Object.entries(byCombinedRisk).map(([k,v]) => `${k}=${v}`).join('  ')}`);
  console.log(`\n✓  Written: ${path.relative(ROOT, OUTPUT_PATH)}`);
  console.log(`\n✅ Client intelligence build complete.\n`);
}

main();
