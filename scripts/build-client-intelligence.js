/**
 * build-client-intelligence.js
 *
 * Joins normalized GHL client data with normalized Meta Ads campaign data
 * to produce a unified client intelligence record per active client.
 *
 * SPRINT 17 — also adds Google Ads readiness fields (google_required,
 * google_matched, google_status_flag, google_ads_customer_id). This is
 * architecture-only: there is no live Google Ads connection, so these
 * fields work correctly whether or not data/live/google-ads.normalized.json
 * exists. See docs/google-ads-readiness.md.
 *
 * Usage:
 *   npm run intelligence:build
 *   node scripts/build-client-intelligence.js
 *
 * Inputs (all local, gitignored):
 *   data/live/active-clients.normalized.json   (required)
 *   data/live/meta-ads.normalized.json         (optional — joined if present)
 *   data/live/google-ads.normalized.json       (optional — joined if present, Sprint 17 readiness)
 *   data/meta-client-map.json                  (optional — used for account mapping)
 *
 * Output:
 *   data/live/client-intelligence.normalized.json  [gitignored]
 *
 * JOIN STRATEGY (Meta):
 *   1. Direct: campaign.client_id === ghl_client.id
 *   2. Map lookup: meta-client-map.json ghl_client_id → meta_ad_account_id
 *   3. Unmatched: flagged in missing_data, still included for GHL-only analysis
 *
 * JOIN STRATEGY (Google — readiness layer):
 *   1. Map lookup: meta-client-map.json ghl_client_id → google_ads_customer_id
 *   2. No live data normally exists yet — unmatched is expected, not flagged
 *
 * READ-ONLY:
 *   Reads local files only. No API calls. No writeback to GHL, Meta, or Google Ads.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

loadEnv({ path: path.join(ROOT, '.env'), override: true });

const GHL_PATH              = path.join(ROOT, 'data', 'live', 'active-clients.normalized.json');
const META_PATH             = path.join(ROOT, 'data', 'live', 'meta-ads.normalized.json');
const GOOGLE_PATH           = path.join(ROOT, 'data', 'live', 'google-ads.normalized.json');
const CLIENT_MAP_PATH       = path.join(ROOT, 'data', 'meta-client-map.json');
const CLIENT_MAP_LOCAL_PATH = path.join(ROOT, 'data', 'meta-client-map.local.json');
const OUTPUT_PATH           = path.join(ROOT, 'data', 'live', 'client-intelligence.normalized.json');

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

  // Google Ads is Sprint 17 readiness-layer only — no live fetch exists yet,
  // so this file is normally absent. Reading it is optional and never an
  // error; google_required clients without it simply show as "pending".
  let google = null;
  if (fs.existsSync(GOOGLE_PATH)) {
    google = JSON.parse(fs.readFileSync(GOOGLE_PATH, 'utf8'));
    const campaignCount = google.campaigns?.length || 0;
    const googleMode = google._meta?.data_mode || 'unknown';
    console.log(`✓  Google Ads campaigns: ${campaignCount} records (mode: ${googleMode})`);
  } else {
    console.log(`   Google Ads data not found at ${path.relative(ROOT, GOOGLE_PATH)} — readiness fields only, no live connection yet`);
  }

  // Prefer the gitignored local map (real client data) over the committed
  // template (placeholder only). Real client names/IDs never live in the
  // tracked data/meta-client-map.json file.
  let clientMap = [];
  const mapPath = fs.existsSync(CLIENT_MAP_LOCAL_PATH) ? CLIENT_MAP_LOCAL_PATH : CLIENT_MAP_PATH;
  if (fs.existsSync(mapPath)) {
    try {
      const raw = JSON.parse(fs.readFileSync(mapPath, 'utf8'));
      // Filter out the template/placeholder entry
      clientMap = raw.filter(e =>
        e.ghl_client_id &&
        !e.ghl_client_id.includes('XXXXXXXXXX')
      );
      console.log(`✓  Client map: ${clientMap.length} valid entr${clientMap.length === 1 ? 'y' : 'ies'} (of ${raw.length} total) — ${path.relative(ROOT, mapPath)}`);
    } catch {
      console.warn(`   ⚠  Could not parse client map — join will use direct client_id match only`);
    }
  } else {
    console.log(`   No client map at ${path.relative(ROOT, mapPath)}`);
  }

  return { ghl, meta, google, clientMap, metaNote };
}

// ── Channel info for a GHL client ─────────────────────────────────────────────
//
// Not every Scale client runs Meta — some are Google-only, some have page
// access but no ad account. This reads data/meta-client-map.json to determine
// whether Meta is actually required for a client before flagging it as missing.

function getChannelInfo(client, clientMap) {
  const mapEntry = clientMap.find(e => e.ghl_client_id === client.id);

  if (!mapEntry) {
    // No map entry — unknown channel mix. Treat as Meta-required (legacy
    // default) so existing unmapped clients still surface for review.
    // Google has no such legacy default — Sprint 17 is readiness-only, so an
    // unmapped client is simply not Google-required rather than flagged.
    return {
      channels: ['meta'],
      metaRequired: true,
      googleRequired: false,
      mappingStatus: 'pending',
      metaAdAccountId: null,
      googleAdsCustomerId: null,
      metaPageAccess: false,
      mapEntry: null,
    };
  }

  const channels = Array.isArray(mapEntry.channels) ? mapEntry.channels : [];
  return {
    channels,
    metaRequired: channels.includes('meta'),
    googleRequired: channels.includes('google'),
    mappingStatus: mapEntry.mapping_status || 'pending',
    metaAdAccountId: mapEntry.meta_ad_account_id || null,
    googleAdsCustomerId: mapEntry.google_ads_customer_id || null,
    metaPageAccess: !!mapEntry.meta_page_access,
    mapEntry,
  };
}

// ── Match Google Ads campaigns to a GHL client ────────────────────────────────
//
// Sprint 17 readiness layer — google_ads_customer_id is the join key, same
// role meta_ad_account_id plays for Meta. No live Google data exists yet, so
// googleCampaigns is normally an empty array; this still works correctly
// when it is.

function findGoogleCampaignsForClient(client, googleCampaigns, channelInfo) {
  if (!googleCampaigns || googleCampaigns.length === 0) return [];
  if (!channelInfo.googleRequired) return [];
  if (!channelInfo.googleAdsCustomerId) return [];

  return googleCampaigns.filter(c => c.customer_id === channelInfo.googleAdsCustomerId);
}

// ── Derive the Google status flag for queues / dashboard ─────────────────────
//
// Sprint 17 readiness layer. Unlike Meta, AgencyOS does not yet have a live
// Google Ads connection — so an unmatched campaign is expected and NOT
// flagged as a problem. The only actionable Google signal in this phase is
// a missing join key on a client that actually runs Google.
//   null                            → not required, or customer ID is on file
//   'missing_google_customer_id'    → channel is "google" but no customer ID recorded

function computeGoogleStatusFlag(channelInfo) {
  if (!channelInfo.googleRequired) return null;
  if (!channelInfo.googleAdsCustomerId) return 'missing_google_customer_id';
  return null;
}

// ── Match Meta campaigns to a GHL client ─────────────────────────────────────

function findCampaignsForClient(client, metaCampaigns, channelInfo) {
  if (!metaCampaigns || metaCampaigns.length === 0) return [];
  if (!channelInfo.metaRequired) return [];

  // Strategy 1: direct client_id match
  const directMatches = metaCampaigns.filter(c => c.client_id && c.client_id === client.id);
  if (directMatches.length > 0) return directMatches;

  // Strategy 2: lookup via client map (ghl_client_id → meta_ad_account_id)
  if (channelInfo.metaAdAccountId) {
    const mapMatches = metaCampaigns.filter(c => c.meta_ad_account_id === channelInfo.metaAdAccountId);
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
  // risk_flag_details carries the full {code, severity, detail, recommended_action}
  // objects; risk_flags is just lowercase string codes for badges/filtering.
  const allFlags = campaigns.flatMap(c =>
    (c.risk_flag_details || []).map(f => ({ ...f, campaign_name: c.campaign_name }))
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
  const { stage, health_score, days_since_opportunity_update, renewal_risk, mrr, owner, launch_date } = client;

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

  // NOT a verified contact gap — opportunity_last_updated is a proxy from
  // opportunity.updatedAt, which GHL returns in place of real activity data.
  // This is a data-confidence signal, not a "client hasn't been contacted"
  // claim. See docs/client-intelligence-join.md.
  if (days_since_opportunity_update !== null && days_since_opportunity_update > 21) {
    flags.push({
      code: 'CONTACT_ACTIVITY_NOT_AVAILABLE',
      severity: days_since_opportunity_update > 30 ? 'high' : 'medium',
      detail: `Actual client contact activity is not currently available from the current GHL opportunity fetch. Opportunity record has not been updated in ${days_since_opportunity_update} days.`,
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

function recommendedFocus(client, deliveryFlags, campaignFlags, metaMatched, channelInfo) {
  const criticalDelivery = deliveryFlags.filter(f => f.severity === 'critical');
  const criticalCampaign = campaignFlags.filter(f => f.severity === 'critical');
  const highDelivery     = deliveryFlags.filter(f => f.severity === 'high');
  const highCampaign     = campaignFlags.filter(f => f.severity === 'high');

  if (criticalDelivery.length > 0) return `URGENT: ${criticalDelivery[0].detail}`;
  if (criticalCampaign.length > 0) return `URGENT (campaign): ${criticalCampaign[0].detail}`;
  if (highDelivery.length > 0)     return `Action required: ${highDelivery[0].detail}`;
  if (highCampaign.length > 0)     return `Campaign action required: ${highCampaign[0].detail}`;
  if (!metaMatched && channelInfo.metaRequired) {
    if (channelInfo.mappingStatus === 'page_access_only') {
      return 'Meta page access exists but no ad account found — confirm account access in Meta Business Manager';
    }
    if (channelInfo.mappingStatus === 'mapped' && channelInfo.metaAdAccountId) {
      return `Ad account ${channelInfo.metaAdAccountId} is mapped but Meta returned no campaigns — check the account is active and fetched`;
    }
    return 'Add Meta ad account to client map to enable campaign intelligence';
  }
  return 'Monitor — no immediate action required';
}

// ── Identify missing data ─────────────────────────────────────────────────────

function identifyMissingData(client, metaMatched, channelInfo) {
  const missing = [];
  if (!client.mrr)          missing.push('mrr');
  if (!client.owner)        missing.push('owner');
  if (!client.launch_date)  missing.push('launch_date');
  if (!client.package)      missing.push('service_package');
  // Only flag missing Meta data when Meta is an actual channel for this client.
  if (channelInfo.metaRequired && !metaMatched) missing.push('meta_campaign_data');
  return missing;
}

// ── Derive the Meta status flag for queues / dashboard ────────────────────────
//
// Distinct from mapping_status (stored verbatim from the client map): this is
// the specific signal queues use to decide whether to raise an action item.
//   null                      → no action needed (not_applicable, or mapped + matched)
//   'meta_page_access_only'   → Meta channel confirmed, page access only, no ad account
//   'missing_meta_ad_account' → Meta channel confirmed, no page access and no ad account
//   'meta_account_no_campaigns' → ad account mapped, but Meta returned no campaigns for
//                                  it (data-availability gap, not a mapping problem)

function computeMetaStatusFlag(channelInfo, metaMatched) {
  if (!channelInfo.metaRequired) return null;
  if (metaMatched) return null;
  if (channelInfo.mappingStatus === 'page_access_only') return 'meta_page_access_only';
  if (channelInfo.mappingStatus === 'mapped' && channelInfo.metaAdAccountId) return 'meta_account_no_campaigns';
  return 'missing_meta_ad_account';
}

// ── Client Source-of-Truth Hardening ──────────────────────────────────────────
// Sprint: Client Source-of-Truth Hardening. Adds friendly, card-ready status
// summaries and a verification checklist so every client card can show what's
// confirmed vs. inferred vs. missing. See docs/client-source-of-truth-hardening.md.

// A single friendly value for "Channel coverage" on a client card.
function computeChannelCoverage(channelInfo) {
  const hasMeta = channelInfo.channels.includes('meta');
  const hasGoogle = channelInfo.channels.includes('google');
  if (hasMeta && hasGoogle) return 'meta_and_google';
  if (hasMeta) return 'meta_only';
  if (hasGoogle) return 'google_only';
  return 'none';
}

// A single friendly value for "Meta Status" on a client card — collapses
// meta_mapping_status + meta_status_flag + meta_matched into one of:
//   not_required | mapped | pending | no_campaigns_returned |
//   missing_ad_account | page_access_only
function computeMetaStatus(channelInfo, metaMatched, metaStatusFlag) {
  if (!channelInfo.metaRequired) return 'not_required';
  if (metaMatched) return 'mapped';
  if (metaStatusFlag === 'meta_page_access_only') return 'page_access_only';
  if (metaStatusFlag === 'meta_account_no_campaigns') return 'no_campaigns_returned';
  if (metaStatusFlag === 'missing_meta_ad_account') return 'missing_ad_account';
  return 'pending';
}

// Same idea for Google — readiness-layer only (Sprint 17), so "pending" here
// means "no live Google connection exists yet," not an error.
function computeGoogleStatus(channelInfo, googleMatched, googleStatusFlag) {
  if (!channelInfo.googleRequired) return 'not_required';
  if (googleMatched) return 'mapped';
  if (googleStatusFlag === 'missing_google_customer_id') return 'missing_customer_id';
  return 'pending';
}

// Specific, actionable verification items — this is what turns a vague
// "low confidence" into something a human can actually go check. Each entry
// is a short human-readable string, not a code, since these are meant to be
// read directly on client cards and the Source-of-Truth Review page.
function computeVerificationRequired(channelInfo, metaStatus, googleStatus, contactConfidence) {
  const items = [];

  if (!channelInfo.mapEntry) {
    items.push('Verify client-channel mapping — no entry in meta-client-map.local.json');
  }
  if (metaStatus === 'missing_ad_account') {
    items.push('Verify Meta ad account for this client');
  }
  if (metaStatus === 'page_access_only') {
    items.push('Verify Meta ad account status — page access confirmed, no ad account found yet');
  }
  if (metaStatus === 'no_campaigns_returned') {
    items.push('Verify Meta campaign status — account mapped but Meta returned no campaigns');
  }
  if (googleStatus === 'missing_customer_id') {
    items.push('Verify Google Ads customer ID for this client');
  }
  if (channelInfo.mapEntry && channelInfo.channels.length === 0) {
    items.push('Confirm whether this client should have any paid channel (Meta or Google)');
  }
  if (contactConfidence === 'unverified') {
    items.push('Verify relationship contact source — actual contact activity is not currently fetched');
    items.push('Confirm whether client relationship communication is logged in the agency subaccount, client subaccount, or outside GHL.');
  }

  return items;
}

// A single at-a-glance value for "is this client's record trustworthy" —
// collapses everything else on this record into one of five buckets, most
// severe first. Meant to be scannable on the Review page without reading
// every column.
//   missing_critical_source → no channel mapping at all, or a required
//                              account ID is missing entirely
//   needs_verification      → a specific, non-contact gap needs a human check
//                              (Meta/Google account status, channel mapping)
//   proxy_only               → the only open gap is the contact-activity
//                              proxy — everything else about this client is
//                              mapped/confirmed
//   partial                  → some optional data missing, nothing critical
//   healthy                  → key fields confirmed, channels mapped, no
//                              major missing sources
function computeSourceHealth(channelInfo, metaStatus, googleStatus, contactConfidence, missingData, verificationRequired) {
  if (!channelInfo.mapEntry) return 'missing_critical_source';
  if (metaStatus === 'missing_ad_account' || googleStatus === 'missing_customer_id') return 'missing_critical_source';

  const nonContactVerification = verificationRequired.filter(v =>
    !v.toLowerCase().includes('contact source') && !v.toLowerCase().includes('subaccount')
  );
  if (nonContactVerification.length > 0) return 'needs_verification';
  if (contactConfidence === 'unverified') return 'proxy_only';
  if (missingData.length > 0) return 'partial';
  return 'healthy';
}

// Confidence specifically in the client-to-system MAPPING (not the client's
// business health) — how much of what ties this GHL client to the rest of
// AgencyOS (channels, Meta account, Google account) is actually confirmed
// rather than defaulted or missing. Scored as a simple ratio across the
// mapping facts that apply to this client, then bucketed.
function computeMappingConfidence(client, channelInfo, metaStatus, googleStatus) {
  // No local client-map entry at all — there is nothing to have confidence
  // in; channels were defaulted, not confirmed.
  if (!channelInfo.mapEntry) return 'unverified';

  let score = 0;
  let total = 0;

  // GHL opportunity confidence (identity + stage + owner + MRR + date signal)
  total++;
  if ((client._meta?.confidence) === 'high') score++;

  // Service package confidence
  total++;
  if (client.package) score++;

  // Channel coverage confidence — explicitly mapped, not defaulted-empty
  total++;
  if (channelInfo.channels.length > 0 || channelInfo.mappingStatus === 'not_applicable') score++;

  // Meta account mapping confidence — only counts if Meta actually applies
  if (channelInfo.metaRequired) {
    total++;
    if (metaStatus === 'mapped') score++;
  }

  // Google account mapping confidence — only counts if Google actually applies
  if (channelInfo.googleRequired) {
    total++;
    if (googleStatus === 'mapped') score++;
  }

  const ratio = total > 0 ? score / total : 0;
  if (ratio === 1) return 'high';
  if (ratio >= 0.6) return 'medium';
  return 'low';
}

// Short provenance notes — where did each key field actually come from.
// Not exhaustive; covers the fields most likely to be mistaken for
// confirmed data when they're actually inferred or proxy values.
function computeSourceNotes(client, channelInfo) {
  const notes = [];

  notes.push('opportunity_last_updated is sourced from opportunity.updatedAt — a proxy, not verified contact activity.');

  if (client.package) {
    notes.push(`service_package: GHL custom field on the opportunity record ("${client.package}").`);
  } else {
    notes.push('service_package: not set in GHL — inferred nowhere, left null.');
  }

  if (channelInfo.mapEntry) {
    notes.push(`channels: manual mapping in data/meta-client-map.local.json (mapping_status: "${channelInfo.mappingStatus}").`);
  } else {
    notes.push('channels: no client-map entry found — defaulted to Meta-required for review, not confirmed.');
  }

  if (client.relationship_last_contact_source) {
    notes.push(`relationship_last_contact sourced from: ${client.relationship_last_contact_source}.`);
  } else {
    notes.push('relationship_last_contact: no source available yet — contact_activity_available is false.');
  }

  return notes;
}

// ── Build intelligence record for one client ──────────────────────────────────

function buildIntelligenceRecord(client, matchedCampaigns, metaDataMode, hasMetaFile, channelInfo, matchedGoogleCampaigns) {
  const metaMatched   = matchedCampaigns.length > 0;
  const googleMatched = matchedGoogleCampaigns.length > 0;
  const campaignSummary = summariseCampaigns(matchedCampaigns);
  const campaignFlags   = aggregateCampaignRiskFlags(matchedCampaigns);
  const deliveryFlags   = deriveDeliveryRiskFlags(client);
  const combinedRisk    = computeCombinedRiskLevel(deliveryFlags, campaignFlags);
  const missingData     = identifyMissingData(client, metaMatched, channelInfo);
  const focus           = recommendedFocus(client, deliveryFlags, campaignFlags, metaMatched, channelInfo);
  const metaStatusFlag  = computeMetaStatusFlag(channelInfo, metaMatched);
  const googleStatusFlag = computeGoogleStatusFlag(channelInfo);

  const channelCoverage = computeChannelCoverage(channelInfo);
  const metaStatus      = computeMetaStatus(channelInfo, metaMatched, metaStatusFlag);
  const googleStatus    = computeGoogleStatus(channelInfo, googleMatched, googleStatusFlag);
  const contactConfidence = client.contact_risk_confidence || 'unverified';
  const verificationRequired = computeVerificationRequired(channelInfo, metaStatus, googleStatus, contactConfidence);
  const sourceNotes = computeSourceNotes(client, channelInfo);
  const dataConfidence = client._meta?.confidence || null;
  const sourceHealth = computeSourceHealth(channelInfo, metaStatus, googleStatus, contactConfidence, missingData, verificationRequired);
  const mappingConfidence = computeMappingConfidence(client, channelInfo, metaStatus, googleStatus);

  return {
    client_id:           client.id,
    client_name:         client.name,
    company:             client.company || null,

    // Source-of-truth identity — traces every card back to the exact GHL
    // opportunity it came from. See docs/client-source-of-truth-hardening.md.
    ghl_opportunity_id:  client.ghl_opportunity_id || null,
    ghl_location_id:     client.ghl_location_id || null,
    source_pipeline:     client.source_pipeline || null,

    ghl_stage:           client.ghl_stage || null,
    stage:               client.stage || null,
    owner:               client.owner || null,
    service_package:     client.package || null,
    go_live_date:        client.launch_date || null,
    mrr:                 client.mrr || null,
    client_confidence:   client._meta?.confidence || null,
    data_confidence:     dataConfidence,
    // Explicit top-level summary fields — a scannable "is this record
    // trustworthy" pair for the Review page. See docs/client-source-of-truth-hardening.md.
    source_health:       sourceHealth,
    mapping_confidence:  mappingConfidence,
    health_score:        client.health_score,
    days_since_opportunity_update: client.days_since_opportunity_update,
    opportunity_last_updated:      client.opportunity_last_updated || null,
    contact_activity_available:    client.contact_activity_available ?? false,
    relationship_contact_available:   client.contact_activity_available ?? false,
    relationship_last_contact:        client.relationship_last_contact ?? null,
    relationship_last_contact_source: client.relationship_last_contact_source ?? null,
    contact_risk_confidence:          client.contact_risk_confidence || 'unverified',
    contact_confidence:               contactConfidence,
    renewal_risk:        client.renewal_risk || null,
    channels:            channelInfo.channels,
    channel_coverage:    channelCoverage,
    meta_required:        channelInfo.metaRequired,
    meta_matched:        metaMatched,
    meta_mapping_status: channelInfo.mappingStatus,
    meta_status_flag:    metaStatusFlag,
    meta_status:         metaStatus,
    meta_account_id:     metaMatched ? matchedCampaigns[0].meta_ad_account_id : channelInfo.metaAdAccountId,
    meta_page_access:    channelInfo.metaPageAccess,
    google_required:        channelInfo.googleRequired,
    google_matched:         googleMatched,
    google_status_flag:     googleStatusFlag,
    google_status:          googleStatus,
    google_ads_customer_id: channelInfo.googleAdsCustomerId,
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
    verification_required: verificationRequired,
    source_notes:        sourceNotes,
    recommended_focus:   focus,
  };
}

// ── Main ──────────────────────────────────────────────────────────────────────

function main() {
  console.log('\n🔗 AgencyOS — Client Intelligence Join');
  console.log('   Joins GHL client data with Meta Ads campaign data.\n');

  const { ghl, meta, google, clientMap, metaNote } = loadInputs();

  const clients         = ghl.clients || [];
  const metaCampaigns   = meta?.campaigns || [];
  const googleCampaigns = google?.campaigns || [];
  const hasMetaFile     = !!meta;

  let matched        = 0;
  let unmatched       = 0;
  let metaRequiredCnt = 0;
  let notApplicable   = 0;

  let googleRequiredCnt = 0;
  let googleMissingId   = 0;

  const intelligenceRecords = clients.map(client => {
    const channelInfo = getChannelInfo(client, clientMap);
    const campaigns = findCampaignsForClient(client, metaCampaigns, channelInfo);
    const googleCampaignsForClient = findGoogleCampaignsForClient(client, googleCampaigns, channelInfo);

    if (channelInfo.metaRequired) {
      metaRequiredCnt++;
      if (campaigns.length > 0) matched++; else unmatched++;
    } else {
      notApplicable++;
    }

    if (channelInfo.googleRequired) {
      googleRequiredCnt++;
      if (!channelInfo.googleAdsCustomerId) googleMissingId++;
    }

    return buildIntelligenceRecord(client, campaigns, META_DATA_MODE, hasMetaFile, channelInfo, googleCampaignsForClient);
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
      meta_required:    metaRequiredCnt,
      meta_matched:     matched,
      meta_unmatched:   unmatched,
      meta_not_applicable: notApplicable,
      google_source:    google ? path.relative(ROOT, GOOGLE_PATH) : null,
      google_required:  googleRequiredCnt,
      google_missing_customer_id: googleMissingId,
      risk_summary:     byCombinedRisk,
    },
    clients: intelligenceRecords,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');

  console.log(`\n✓  Joined ${clients.length} client(s)`);
  console.log(`   Meta required:      ${metaRequiredCnt} (channels includes "meta")`);
  console.log(`   Meta matched:       ${matched}`);
  console.log(`   Meta unmatched:     ${unmatched}`);
  console.log(`   Meta not applicable: ${notApplicable} (Google-only or no Meta channel)`);
  if (unmatched > 0 && hasMetaFile) {
    console.log(`   → Update data/meta-client-map.json to link unmatched clients`);
  }
  console.log(`   Google required:    ${googleRequiredCnt} (channels includes "google", readiness layer — Sprint 17)`);
  console.log(`   Google missing ID:  ${googleMissingId} (only actionable Google gap in this phase)`);
  if (!google) {
    console.log('   Google Ads data not connected yet — no live fetch exists (see docs/google-ads-readiness.md)');
  }
  console.log(`   Risk summary:   ${Object.entries(byCombinedRisk).map(([k,v]) => `${k}=${v}`).join('  ')}`);
  console.log(`\n✓  Written: ${path.relative(ROOT, OUTPUT_PATH)}`);
  console.log(`\n✅ Client intelligence build complete.\n`);
}

main();
