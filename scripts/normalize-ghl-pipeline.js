/**
 * normalize-ghl-pipeline.js
 *
 * Reads a raw GHL pipeline export (or API response) and normalizes it
 * into the AgencyOS active client schema.
 *
 * Usage:
 *   npm run normalize
 *   node scripts/normalize-ghl-pipeline.js
 *   node scripts/normalize-ghl-pipeline.js --input data/live/raw-ghl-pipeline.example.json
 *
 * Output:
 *   data/live/active-clients.normalized.json
 *
 * Data mode:
 *   Set DATA_MODE in .env to control which input is used:
 *   - mock      → uses sample-data/clients.json (no transformation, for demos)
 *   - manual    → reads --input file or data/live/raw-ghl-pipeline.example.json
 *   - semi-live → reads data/live/raw-ghl-pipeline.example.json (manual export)
 *   - live      → reads data/live/ghl-pipeline.raw.live.json (from npm run ghl:fetch)
 *
 * READ-ONLY: This script never writes to GHL or any live system.
 * It only reads an input file and writes a local output file.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// ── Load .env ─────────────────────────────────────────────────────────────────
// override:true ensures .env values win even if the shell already exported
// the variable (e.g. from a prior `export DATA_MODE=mock`).

const ENV_PATH = path.join(ROOT, '.env');
const envResult = loadEnv({ path: ENV_PATH, override: true });

// Diagnostics — printed before anything else so failures are visible
console.log('\n🔧 AgencyOS — Normalizer boot diagnostics');
console.log(`   cwd:              ${process.cwd()}`);
console.log(`   script root:      ${ROOT}`);
console.log(`   .env path:        ${ENV_PATH}`);
if (envResult.error) {
  console.error(`   .env load:        ❌ FAILED — ${envResult.error.message}`);
  console.error('   DATA_MODE cannot be read. Add .env to the project root.');
  process.exit(1);
} else {
  const loadedKeys = Object.keys(envResult.parsed || {});
  console.log(`   .env load:        ✓ (${loadedKeys.length} variable(s) loaded)`);
}

// ── Config ────────────────────────────────────────────────────────────────────
// Mode resolution: GHL_DATA_MODE → DATA_MODE → 'mock'

const GHL_DATA_MODE = process.env.GHL_DATA_MODE || null;
const GLOBAL_MODE   = process.env.DATA_MODE || null;
const DATA_MODE     = GHL_DATA_MODE || GLOBAL_MODE || 'mock';

console.log(`   GHL_DATA_MODE:    ${GHL_DATA_MODE ?? '(not set — using fallback)'}`);
console.log(`   DATA_MODE:        ${GLOBAL_MODE ?? '(not set)'}`);
console.log(`   Resolved mode:    ${DATA_MODE}`);

const VALID_MODES = ['mock', 'manual', 'semi-live', 'live'];
if (!VALID_MODES.includes(DATA_MODE)) {
  console.error(`\n❌ Resolved mode "${DATA_MODE}" is not recognised.`);
  console.error(`   Set GHL_DATA_MODE or DATA_MODE to one of: ${VALID_MODES.join(' | ')}\n`);
  process.exit(1);
}

// ── Client scope ──────────────────────────────────────────────────────────────
// AGENCYOS_CLIENT_SCOPE controls which subset of normalized clients is kept.
// active_pipeline  (default) — all clients in the active pipeline
// scale_clients               — only clients with a Scale-tier package
// demo                        — same as scale_clients, tagged for demo use
//
// Manual include/exclude lists can be provided in data/config/client-scope.local.json
// (gitignored). The example schema is at data/config/client-scope.example.json.

const CLIENT_SCOPE = process.env.AGENCYOS_CLIENT_SCOPE || 'active_pipeline';
const VALID_SCOPES = ['active_pipeline', 'scale_clients', 'demo'];
if (!VALID_SCOPES.includes(CLIENT_SCOPE)) {
  console.warn(`\n⚠️  AGENCYOS_CLIENT_SCOPE="${CLIENT_SCOPE}" is not recognised — falling back to active_pipeline.`);
}

const SCOPE_CONFIG_LOCAL   = path.join(ROOT, 'data', 'config', 'client-scope.local.json');
const SCOPE_CONFIG_EXAMPLE = path.join(ROOT, 'data', 'config', 'client-scope.example.json');

function loadScopeConfig() {
  const p = fs.existsSync(SCOPE_CONFIG_LOCAL)   ? SCOPE_CONFIG_LOCAL
           : fs.existsSync(SCOPE_CONFIG_EXAMPLE) ? SCOPE_CONFIG_EXAMPLE
           : null;
  if (!p) return null;
  try {
    return JSON.parse(fs.readFileSync(p, 'utf8'));
  } catch {
    console.warn(`⚠️  Could not parse scope config at ${path.relative(ROOT, p)} — ignoring.`);
    return null;
  }
}

function applyScopeFilter(clients, scope, scopeConfig) {
  if (!VALID_SCOPES.includes(scope) || scope === 'active_pipeline') {
    return { included: clients, excluded: [], scope_applied: false };
  }

  const includeNames = (scopeConfig?.include_client_names || []).map(n => n.toLowerCase());
  const includeIds   = new Set(scopeConfig?.include_ghl_client_ids || []);

  const included = [];
  const excluded = [];

  for (const client of clients) {
    // Manual include list takes precedence
    if (includeIds.has(client.id)) {
      included.push({ ...client, _scope_reason: 'manual_id_include' });
      continue;
    }
    if (includeNames.length > 0 && includeNames.includes((client.name || '').toLowerCase())) {
      included.push({ ...client, _scope_reason: 'manual_name_include' });
      continue;
    }

    // Package-based: Scale tier
    if (scope === 'scale_clients' || scope === 'demo') {
      const pkg = (client.package || '').toLowerCase();
      if (pkg.includes('scale')) {
        included.push({ ...client, _scope_reason: 'scale_package' });
        continue;
      }
    }

    excluded.push({ name: client.name, package: client.package || null, reason: 'not_in_scope' });
  }

  return { included, excluded, scope_applied: true };
}

// Parse --input flag
const inputFlagIndex = process.argv.indexOf('--input');
const customInput = inputFlagIndex !== -1 ? process.argv[inputFlagIndex + 1] : null;

const INPUT_PATHS = {
  mock:        path.join(ROOT, 'sample-data', 'clients.json'),
  manual:      customInput || path.join(ROOT, 'data', 'live', 'raw-ghl-pipeline.example.json'),
  'semi-live': customInput || path.join(ROOT, 'data', 'live', 'raw-ghl-pipeline.example.json'),
  live:        customInput || path.join(ROOT, 'data', 'live', 'ghl-pipeline.raw.live.json'),
};

const OUTPUT_PATH = path.join(ROOT, 'data', 'live', 'active-clients.normalized.json');
const EXCLUDED_PATH = path.join(ROOT, 'data', 'live', 'excluded-records.json');

// ── Stage Mapping ─────────────────────────────────────────────────────────────
// Maps GHL pipeline stage names to AgencyOS lifecycle stages.
// Update this map if your GHL stage names differ.

// GHL stage name → AgencyOS normalised stage slug.
// The slug is what briefings and dashboards use — keep it stable even if GHL stage names change.
const STAGE_MAP = {
  // ── Active Clients Pipeline stages ──────────────────────────────────────────
  'Urgent':                          'urgent',
  'Onboarding':                      'onboarding',
  'Building':                        'building',
  'Recently Launched, Checkins #1/2':'recently_launched',
  'Live > 1 month':                  'live',
  'Paused':                          'paused',
  'Exiting':                         'exiting',
  'Cancelled':                       'cancelled',

  // ── Legacy / alternate stage names (kept for backwards compat) ───────────────
  'Lead Won':              'onboarding',
  'Assets Pending':        'building',
  'Build In Progress':     'building',
  'Internal QA':           'building',
  'Client Review':         'recently_launched',
  'Live':                  'live',
  'Optimisation':          'live',
  'Optimization':          'live',
  'At Risk':               'urgent',
  'Expansion Opportunity': 'live',
  'Churned':               'cancelled',
};

// ── Health Score Calculator ───────────────────────────────────────────────────
// Calculates a 0–100 health score from available signals.
// Returns null if too many inputs are missing to calculate reliably.

function calculateHealthScore(client, metaCampaign) {
  const signals = [];
  let deductions = 0;
  let dataPoints = 0;

  // Days since the opportunity record was last updated — a proxy signal,
  // NOT verified contact activity. GHL does not return real contact/activity
  // data in the current fetch. See docs/client-intelligence-join.md.
  if (client.opportunity_last_updated) {
    const daysSince = daysSinceDate(client.opportunity_last_updated);
    dataPoints++;
    if (daysSince > 14) { deductions += 20; signals.push(`no_opportunity_update_${daysSince}d`); }
    else if (daysSince > 7) { deductions += 8; }
  }

  // Lead performance vs target
  if (metaCampaign && metaCampaign.leads_mtd != null && metaCampaign.target_cpl != null) {
    dataPoints++;
    const cplRatio = metaCampaign.cpl / metaCampaign.target_cpl;
    if (cplRatio > 2.0) { deductions += 25; signals.push('cpl_critical'); }
    else if (cplRatio > 1.5) { deductions += 15; signals.push('cpl_elevated'); }
    else if (cplRatio > 1.2) { deductions += 8; }
  }

  // Renewal risk
  if (client.renewal_risk) {
    dataPoints++;
    if (client.renewal_risk === 'critical') { deductions += 20; signals.push('renewal_critical'); }
    else if (client.renewal_risk === 'high') { deductions += 15; signals.push('renewal_high'); }
    else if (client.renewal_risk === 'medium') { deductions += 8; }
  }

  // Has a blocker
  if (client.main_blocker) {
    dataPoints++;
    deductions += 10;
    signals.push('has_blocker');
  }

  // Ad frequency too high
  if (metaCampaign && metaCampaign.frequency > 3.5) {
    dataPoints++;
    deductions += 12;
    signals.push('high_ad_frequency');
  }

  // Require at least 2 data points to calculate
  if (dataPoints < 2) return { score: null, basis: ['insufficient_data'] };

  const score = Math.max(0, Math.min(100, 100 - deductions));
  return { score, basis: signals.length > 0 ? signals : ['no_negative_signals'] };
}

// ── Sentiment Inference ───────────────────────────────────────────────────────
// Infers sentiment from available signals. Returns 'unknown' when uncertain.
// Never asserts positive sentiment without explicit signal.

function inferSentiment(rawOpportunity) {
  const notes = (rawOpportunity.notes || []).map(n => n.body.toLowerCase()).join(' ');
  const tags = rawOpportunity.tags || [];
  const stageName = rawOpportunity.stage_name || '';
  const lastMeetingNotes = (rawOpportunity.custom_fields?.last_meeting_notes || '').toLowerCase();

  const negativeSignals = ['frustrated', 'unhappy', 'complaint', 'cancel', 'disappointed',
                           'not working', 'at-risk', 'urgent', 'not happy'];
  const positiveSignals = ['happy', 'great', 'expansion', 'referred', 'strong performer',
                            'upgrade', 'second location'];

  const allText = notes + ' ' + lastMeetingNotes;

  const hasNegative = negativeSignals.some(s => allText.includes(s) || tags.includes(s));
  const hasPositive = positiveSignals.some(s => allText.includes(s) || tags.includes(s));

  if (hasNegative) return { sentiment: 'negative', basis: 'note_or_tag_signal' };
  if (hasPositive) return { sentiment: 'positive', basis: 'note_or_tag_signal' };
  return { sentiment: 'unknown', basis: 'no_clear_signal' };
}

// ── Date Utilities ────────────────────────────────────────────────────────────

function daysSinceDate(dateStr) {
  if (!dateStr) return null;
  const date = new Date(dateStr);
  const now = new Date();
  return Math.floor((now - date) / (1000 * 60 * 60 * 24));
}

function toISODate(dateStr) {
  if (!dateStr) return null;
  try {
    return new Date(dateStr).toISOString().split('T')[0];
  } catch {
    return null;
  }
}

// ── Normalization ─────────────────────────────────────────────────────────────

function normalizeFromMockData(rawClients) {
  // Mock mode: sample-data/clients.json is already close to normalized schema.
  // Add _meta fields and return.
  const clients = rawClients.clients || rawClients;
  return clients.map(c => ({
    _meta: {
      schema_version: '1.0',
      source: 'mock',
      source_record_id: c.id,
      normalized_at: new Date().toISOString(),
      data_mode: 'mock',
      confidence: 'medium',
      missing_fields: [],
      notes: 'Mock data — not from a live system',
    },
    ...c,
    opportunity_last_updated: c.opportunity_last_updated || c.last_contact || null,
    days_since_opportunity_update: (c.opportunity_last_updated || c.last_contact) ? daysSinceDate(c.opportunity_last_updated || c.last_contact) : null,
    contact_activity_available: false,
    relationship_last_contact: null,
    relationship_last_contact_source: null,
    contact_risk_confidence: 'unverified',
  }));
}

// ── Active Pipeline Exclusion Filter ─────────────────────────────────────────
// Checks each raw opportunity and separates it into:
//   included  — passes all checks → goes to normalizeFromGHLExport
//   excluded  → written to excluded-records.json, never in normalized output
//   quarantine → written to excluded-records.json with review_required: true
//
// Only applies in live mode when opportunities have pipeline metadata.

const TEST_RECORD_PATTERNS = ['test', 'sample', 'demo', 'example', 'placeholder'];
const EXCLUDED_STAGES = ['churned'];

function applyPipelineFilter(opportunities, activePipelineId, sourcePipelineId) {
  const included = [];
  const excluded = [];
  const excludedAt = new Date().toISOString();

  for (const opp of opportunities) {
    const name = (opp.name || '').toLowerCase();
    const stageName = (opp.stage_name || '').toLowerCase();
    const status = (opp.status || 'open').toLowerCase();
    const pipelineId = opp.pipeline_id || null;

    // Test record check
    if (TEST_RECORD_PATTERNS.some(p => name.includes(p))) {
      excluded.push({
        source_id: opp.id,
        name: opp.name,
        exclusion_reason: 'test_record',
        exclusion_detail: `Opportunity name matches test pattern — treated as non-production record`,
        pipeline_id: pipelineId,
        status: opp.status,
        stage_name: opp.stage_name,
        monetary_value: opp.monetary_value,
        review_required: false,
        excluded_at: excludedAt,
      });
      continue;
    }

    // Churned stage check
    if (EXCLUDED_STAGES.includes(stageName)) {
      excluded.push({
        source_id: opp.id,
        name: opp.name,
        exclusion_reason: 'churned_stage',
        exclusion_detail: `Stage is '${opp.stage_name}' — client is no longer active`,
        pipeline_id: pipelineId,
        status: opp.status,
        stage_name: opp.stage_name,
        monetary_value: opp.monetary_value,
        review_required: false,
        excluded_at: excludedAt,
      });
      continue;
    }

    // NOTE: Do NOT exclude by status:'won' or status:'lost' here.
    // In GHL, active clients in the Active Clients Pipeline commonly have
    // status:'won' because they converted from the sales pipeline. The stage
    // (Cancelled, Churned) is the correct exclusion signal, not the status.

    // Pipeline filter — only applies when activePipelineId is set
    if (activePipelineId) {
      if (!pipelineId) {
        // Can't confirm pipeline membership — quarantine
        excluded.push({
          source_id: opp.id,
          name: opp.name,
          exclusion_reason: 'missing_pipeline_id',
          exclusion_detail: 'Record has no pipeline_id — cannot confirm it belongs to the Active Clients Pipeline',
          pipeline_id: null,
          status: opp.status,
          stage_name: opp.stage_name,
          monetary_value: opp.monetary_value,
          review_required: true,
          review_note: 'Check GHL — if active, assign to Active Clients Pipeline and re-run npm run ghl:fetch.',
          excluded_at: excludedAt,
        });
        continue;
      }

      if (pipelineId !== activePipelineId) {
        excluded.push({
          source_id: opp.id,
          name: opp.name,
          exclusion_reason: 'wrong_pipeline',
          exclusion_detail: `Opportunity is in pipeline '${opp.pipeline_name || pipelineId}', not the Active Clients Pipeline (${activePipelineId})`,
          pipeline_id: pipelineId,
          status: opp.status,
          stage_name: opp.stage_name,
          monetary_value: opp.monetary_value,
          review_required: true,
          review_note: 'If this client has converted and should be in the Active Clients Pipeline, move the opportunity in GHL manually.',
          excluded_at: excludedAt,
        });
        continue;
      }
    }

    included.push(opp);
  }

  return { included, excluded };
}

function normalizeFromGHLExport(raw) {
  const opportunities = raw.opportunities || [];
  const metaCampaigns = raw.meta_campaign_data || [];
  const exportedAt = raw._exported_at || new Date().toISOString();
  const warnings = [];

  const normalized = opportunities.map(opp => {
    const cf = opp.custom_fields || {};
    const parsed = opp._parsed || {};  // shortcuts set by convertLiveApiToExportFormat

    // opportunity_last_updated: use last_activity_at (proxy from updatedAt in
    // live mode) — NOT verified contact activity. See docs/client-intelligence-join.md.
    const lastActivityDate = toISODate(opp.last_activity_at);
    const daysSince = daysSinceDate(lastActivityDate);
    const metaCampaign = metaCampaigns.find(m => m.client_opp_id === opp.id) || null;

    // Stage mapping
    const mappedStage = STAGE_MAP[opp.stage_name];
    if (!mappedStage) {
      warnings.push(`Unknown stage "${opp.stage_name}" for ${opp.name} — defaulting to "unknown"`);
    }

    // MRR: live path uses opp.mrr (set by converter); export path uses cf.mrr
    const mrr = opp.mrr
      ? opp.mrr
      : (cf.mrr ? parseInt(cf.mrr, 10) : null);

    // Package: live path uses _parsed.service_package; export path uses cf.package
    const servicePackage = parsed.service_package || cf.package || null;

    // Launch/go-live date: live path uses _parsed.go_live_date; export path uses cf.launch_date
    const launchDate = parsed.go_live_date || toISODate(cf.launch_date) || null;

    // Last contact notes (live only — from GHL custom field)
    const statusNotes = parsed.last_status_notes || cf.last_meeting_notes || null;

    // Owner: GHL returns user ID, not name — store as-is for now
    const owner = opp.assigned_to || cf.owner || null;

    const { score: healthScore, basis: healthBasis } = calculateHealthScore(
      {
        opportunity_last_updated: lastActivityDate,
        renewal_risk: cf.renewal_risk || null,
        main_blocker: cf.blocker || null,
      },
      metaCampaign
    );

    const explicitScore = cf.health_score ? parseInt(cf.health_score, 10) : null;
    const finalScore = (explicitScore !== null && explicitScore >= 0 && explicitScore <= 100)
      ? explicitScore
      : healthScore;

    const { sentiment, basis: sentimentBasis } = inferSentiment(opp);

    // Confidence scoring:
    //   high   = identity + stage + owner + MRR + at least one date signal
    //   medium = identity + stage + (MRR or owner or launch_date)
    //   low    = identity + stage only, or missing multiple key fields
    const missingFields = [];
    if (!mrr)        missingFields.push('mrr');
    if (!owner)      missingFields.push('owner');
    if (!launchDate) missingFields.push('launch_date');
    if (!metaCampaign) missingFields.push('meta_status');
    if (!lastActivityDate) missingFields.push('opportunity_last_updated');

    let confidence;
    const hasIdentity  = !!(opp.name && mappedStage);
    const hasOwner     = !!owner;
    const hasMRR       = !!mrr;
    const hasDateSignal = !!(launchDate || lastActivityDate);
    if (hasIdentity && hasOwner && hasMRR && hasDateSignal) {
      confidence = 'high';
    } else if (hasIdentity && (hasMRR || hasOwner || hasDateSignal)) {
      confidence = 'medium';
    } else {
      confidence = 'low';
    }

    return {
      _meta: {
        schema_version: '1.2',
        source: raw._source === 'ghl_live_api' ? 'ghl_live_api' : (raw._example ? 'ghl_export_example' : 'ghl_export'),
        source_record_id: opp.id,
        normalized_at: new Date().toISOString(),
        data_mode: DATA_MODE,
        confidence,
        missing_fields: missingFields,
        notes: warnings.filter(w => w.includes(opp.name)).join('; ') || null,
      },

      id: `cli_ghl_${opp.id}`,
      name: opp.name.replace(/ — .*$/, '').trim(),
      company: opp.contact_company || null,
      contact_email: opp.contact_email || null,
      contact_phone: opp.contact_phone || null,
      industry: inferIndustry(opp.tags || opp.contact_tags || [], opp.name),
      location: inferLocation(opp.tags || opp.contact_tags || []),
      package: servicePackage,
      mrr,

      // Source-of-truth identity — traces every client record back to the
      // exact GHL opportunity it came from. See docs/client-source-of-truth-hardening.md.
      ghl_opportunity_id: opp.id,
      ghl_location_id: raw._location_id || null,
      source_pipeline: opp.pipeline_name || opp.pipeline_id || null,

      stage: mappedStage || 'unknown',
      ghl_stage: opp.stage_name || null,
      owner,
      owner_id: opp.assigned_to || null,
      launch_date: launchDate,
      contract_end_date: toISODate(opp.close_date),

      health_score: finalScore,
      health_score_basis: healthBasis,

      sentiment,
      sentiment_basis: sentimentBasis,

      main_blocker: cf.blocker || null,
      next_action: null,

      // opportunity_last_updated is a proxy from opportunity.updatedAt — GHL
      // does not return real contact/activity data in the current fetch.
      // It is NOT the same as verified last client contact. See
      // docs/client-intelligence-join.md and docs/ghl-custom-field-mapping.md.
      opportunity_last_updated: lastActivityDate,
      days_since_opportunity_update: daysSince,
      renewal_risk: cf.renewal_risk || null,
      last_status_notes: statusNotes,

      // Real contact/activity fields — not yet fetched from GHL. See
      // docs/client-intelligence-join.md "Future: Real Contact Activity".
      contact_activity_available: false,
      relationship_last_contact: null,
      relationship_last_contact_source: null,
      contact_risk_confidence: 'unverified',

      ghl_status: {
        sub_account: cf.ghl_sub_account ? 'active' : 'unknown',
        pipeline_configured: true,
        automations_live: null,
        ai_agent: null,
        last_ghl_login_days_ago: null,
        open_conversations: null,
        booked_appointments_this_month: countUpcomingAppointments(opp.appointments),
        _source: raw._source === 'ghl_live_api' ? 'ghl_live_api' : 'ghl_export',
        _synced_at: exportedAt,
      },

      meta_status: metaCampaign ? {
        campaign_active: true,
        monthly_spend: metaCampaign.spend_mtd,
        budget: metaCampaign.budget,
        leads_mtd: metaCampaign.leads_mtd,
        cpl: metaCampaign.cpl,
        target_cpl: metaCampaign.target_cpl,
        alert: metaCampaign.alert,
        _source: 'ghl_export_meta_section',
        _synced_at: exportedAt,
      } : {
        campaign_active: null,
        monthly_spend: null,
        budget: null,
        leads_mtd: null,
        cpl: null,
        target_cpl: null,
        alert: null,
        _source: null,
        _synced_at: null,
      },

      open_tasks: [],
      notes: (opp.notes || []).map(n => n.body).join('\n\n') || null,
      last_meeting_summary: cf.last_meeting_notes || null,
      next_internal_owner_action: null,
      next_client_action: null,
    };
  });

  if (warnings.length > 0) {
    console.warn('\n⚠️  Normalization warnings:');
    warnings.forEach(w => console.warn(`   ${w}`));
  }

  return normalized;
}

// ── Helper: Infer industry from tags and name ─────────────────────────────────

function inferIndustry(tags, name) {
  const industryMap = {
    electrical: 'Electrical',
    plumbing: 'Plumbing',
    roofing: 'Roofing',
    cleaning: 'Cleaning',
    landscaping: 'Landscaping',
    hvac: 'HVAC',
    fencing: 'Fencing',
    tiling: 'Tiling',
    concreting: 'Concreting',
    'pest-control': 'Pest Control',
  };

  const combined = ([...tags, name.toLowerCase()]).join(' ');
  for (const [key, value] of Object.entries(industryMap)) {
    if (combined.includes(key)) return value;
  }
  return null;
}

// ── Helper: Infer location from tags ─────────────────────────────────────────

function inferLocation(tags) {
  const locationMap = {
    brisbane: 'Brisbane, QLD',
    sydney: 'Sydney, NSW',
    melbourne: 'Melbourne, VIC',
    perth: 'Perth, WA',
    adelaide: 'Adelaide, SA',
    'gold-coast': 'Gold Coast, QLD',
  };

  for (const [key, value] of Object.entries(locationMap)) {
    if (tags.includes(key)) return value;
  }
  return null;
}

// ── Helper: Count upcoming appointments ──────────────────────────────────────

function countUpcomingAppointments(appointments) {
  if (!appointments || appointments.length === 0) return 0;
  const now = new Date();
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0);
  return appointments.filter(a => {
    const d = new Date(a.start_time);
    return d >= now && d <= monthEnd && a.status !== 'cancelled';
  }).length;
}

// ── GHL Custom Field ID Map ───────────────────────────────────────────────────
// GHL custom fields are identified by opaque IDs, not human-readable keys.
// Map known IDs to AgencyOS field names here.
// Run: npm run ghl:inspect-fields to discover new IDs.

const GHL_CUSTOM_FIELD_IDS = {
  '6YP0epRJgFcEFRXNvs3A': 'service_package',   // array  — e.g. ["TAI - Scale"]
  '7l3QYPJvXdeUvnYfaoL3': 'last_status_notes',  // string — last status / blocker note
  'GofF5d1KCIkzHsIPYA5Y': 'go_live_date',        // date   — ms timestamp
  'KRc5ChYFVmA0vG8NNDPS': 'mrr_string',          // string — e.g. "AU $1100 - TAI Respond"
};

// Extract the actual value from a GHL customField object (supports all field types).
function extractCustomFieldValue(field) {
  if (field.fieldValueArray  != null) return field.fieldValueArray;
  if (field.fieldValueString != null) return field.fieldValueString;
  if (field.fieldValueDate   != null) return field.fieldValueDate;   // ms timestamp
  if (field.fieldValueNumber != null) return field.fieldValueNumber;
  if (field.field_value      != null) return field.field_value;      // legacy key fallback
  return null;
}

// ── Live API format converter ─────────────────────────────────────────────────
// The real GHL API (/opportunities/search) returns a different shape from the
// example export file. Key differences:
//   - camelCase fields (monetaryValue, pipelineStageId, assignedTo)
//   - customFields is an ARRAY of {id, type, fieldValueString/Array/Date} objects
//     NOT a flat key→value object, and NOT keyed by human-readable names
//   - lastActivityAt is NOT returned by the API — use updatedAt as proxy
//   - stage_name resolved from _resolved helper added by fetch-ghl-pipeline.js
//   - A contact may have multiple opportunities — deduplicate by contactId
//   - No embedded meta_campaign_data (Meta data is a separate API — Phase 3)

function convertLiveApiToExportFormat(liveData) {
  const opportunities = liveData.opportunities || [];
  const fetchedAt = liveData._fetched_at || new Date().toISOString();

  const converted = opportunities.map(opp => {
    // Parse customFields array by ID → flat named object
    const customFields = {};
    for (const field of (opp.customFields || [])) {
      const agencyName = GHL_CUSTOM_FIELD_IDS[field.id];
      const val = extractCustomFieldValue(field);
      if (agencyName && val != null) {
        customFields[agencyName] = val;
      }
      // Always store unmapped fields by their raw ID so inspect can still see them
      if (!agencyName && val != null) {
        customFields[`_ghl_${field.id}`] = val;
      }
    }

    // Parse MRR: prefer monetary_value (numeric), fall back to parsing mrr_string
    let mrr = opp.monetaryValue > 0 ? opp.monetaryValue : null;
    if (!mrr && customFields.mrr_string) {
      const parsed = parseInt(String(customFields.mrr_string).replace(/[^0-9]/g, ''), 10);
      if (!isNaN(parsed) && parsed > 0) mrr = parsed;
    }

    // Go-live date: stored as ms timestamp in GHL date fields
    let goLiveDate = null;
    if (customFields.go_live_date) {
      goLiveDate = new Date(customFields.go_live_date).toISOString().slice(0, 10);
    }

    // Service package: stored as array ["TAI - Scale"] → first value as string
    const servicePackage = Array.isArray(customFields.service_package)
      ? customFields.service_package[0] || null
      : customFields.service_package || null;

    // Use the resolved stage name added by the fetch script
    const stageName = opp._resolved?.stage_name || opp.pipelineStageId || null;

    // last_activity_at: GHL does not return this field — use updatedAt as proxy
    const lastActivityAt = opp.updatedAt || opp.lastStageChangeAt || null;

    return {
      id: opp.id,
      name: opp.name || '',
      contact_id: opp.contactId || opp.contact?.id || null,
      contact_name: opp.contact?.name || null,
      contact_company: opp.contact?.companyName || null,
      contact_email: opp.contact?.email || null,
      contact_phone: opp.contact?.phone || null,
      contact_tags: opp.contact?.tags || [],
      pipeline_id: opp.pipelineId || null,
      pipeline_name: opp._resolved?.pipeline_name || null,
      stage_id: opp.pipelineStageId || null,
      stage_name: stageName,
      status: opp.status || 'open',
      monetary_value: opp.monetaryValue || null,
      mrr,
      assigned_to: opp.assignedTo || null,
      created_at: opp.createdAt || null,
      updated_at: opp.updatedAt || null,
      last_activity_at: lastActivityAt,
      close_date: opp.closeDate || null,
      tags: opp.tags || opp.contact?.tags || [],
      custom_fields: customFields,
      // Parsed custom field shortcuts — used directly by normalizeFromGHLExport
      _parsed: {
        service_package: servicePackage,
        go_live_date: goLiveDate,
        last_status_notes: customFields.last_status_notes || null,
        mrr_string: customFields.mrr_string || null,
      },
      notes: opp.notes || [],
      appointments: opp.appointments || [],
    };
  });

  // Deduplicate: one active opportunity per contact.
  // When a contact has multiple opps, keep the most recently updated one.
  const byContact = new Map();
  for (const opp of converted) {
    const key = opp.contact_id || opp.id;
    const existing = byContact.get(key);
    if (!existing || (opp.updated_at || '') > (existing.updated_at || '')) {
      byContact.set(key, opp);
    }
  }
  const deduped = Array.from(byContact.values());

  if (deduped.length < converted.length) {
    const removed = converted.length - deduped.length;
    console.log(`   ℹ️  Deduplication: removed ${removed} duplicate opportunit${removed === 1 ? 'y' : 'ies'} (kept most recent per contact)`);
  }

  return {
    _source: 'ghl_live_api',
    _fetched_at: fetchedAt,
    _location_id: liveData._location_id,
    opportunities: deduped,
    // Meta campaign data is not available via GHL API — must come from Meta API (Phase 3)
    meta_campaign_data: [],
  };
}

// ── Main ──────────────────────────────────────────────────────────────────────

function main() {
  console.log(`\n🔄 AgencyOS — GHL Pipeline Normalizer`);
  console.log(`   Data mode: ${DATA_MODE}`);

  const inputPath = INPUT_PATHS[DATA_MODE] || INPUT_PATHS.manual;
  console.log(`   Input:     ${path.relative(ROOT, inputPath)}`);
  console.log(`   Output:    ${path.relative(ROOT, OUTPUT_PATH)}\n`);

  // Loud fail: live mode requires the raw live file from ghl:fetch
  if (DATA_MODE === 'live' && !fs.existsSync(inputPath)) {
    console.error(`❌ DATA_MODE=live but live GHL raw file is missing.`);
    console.error(`   Expected: ${path.relative(ROOT, inputPath)}`);
    console.error(`   Run: npm run ghl:fetch`);
    console.error(`   Then retry: npm run normalize\n`);
    process.exit(1);
  }

  // Read input
  if (!fs.existsSync(inputPath)) {
    console.error(`❌ Input file not found: ${path.relative(ROOT, inputPath)}`);
    if (DATA_MODE === 'mock') console.error(`   Expected at: sample-data/clients.json`);
    else console.error(`   Drop your export at: data/live/raw-ghl-pipeline.example.json`);
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(inputPath, 'utf8'));
  console.log(`✓  Read input file`);

  // Normalize
  let normalized;

  if (DATA_MODE === 'mock') {
    // Mock mode: sample-data/clients.json — already in AgencyOS format
    normalized = normalizeFromMockData(raw);
    console.log(`✓  Normalized ${normalized.length} records from mock data`);
  } else if (DATA_MODE === 'live' && raw._source === 'ghl_private_integration_api') {
    // Live mode: output from scripts/fetch-ghl-pipeline.js (real GHL API format)
    // The live API returns camelCase fields and custom fields as an array.
    const liveRaw = convertLiveApiToExportFormat(raw);

    // Apply Active Pipeline exclusion filter before normalization
    const activePipelineId = raw._active_pipeline_id || process.env.GHL_ACTIVE_PIPELINE_ID || null;
    const pipelineFilterApplied = raw._pipeline_filter_applied || false;

    if (!pipelineFilterApplied && !activePipelineId) {
      console.warn('\n⚠️  No active pipeline filter applied — all open opportunities will be normalized.');
      console.warn('   Set GHL_ACTIVE_PIPELINE_ID in .env to restrict to your active clients pipeline.\n');
    }

    const { included, excluded } = applyPipelineFilter(
      liveRaw.opportunities,
      activePipelineId,
      raw._active_pipeline_id
    );

    // Write excluded records if any
    if (excluded.length > 0) {
      const quarantine = excluded.filter(e => e.review_required);
      const autoExcluded = excluded.filter(e => !e.review_required);
      const excludedOutput = {
        _generated_at: new Date().toISOString(),
        _active_pipeline_id: activePipelineId,
        _total_fetched: (liveRaw.opportunities || []).length,
        _total_included: included.length,
        _total_excluded: autoExcluded.length,
        _total_quarantine: quarantine.length,
        excluded: autoExcluded,
        quarantine,
        review_instructions: 'Records in quarantine require human review. To add a quarantined client: verify they are active, move their GHL opportunity into the Active Clients Pipeline in GHL, then re-run npm run ghl:fetch && npm run normalize.',
      };
      fs.mkdirSync(path.dirname(EXCLUDED_PATH), { recursive: true });
      fs.writeFileSync(EXCLUDED_PATH, JSON.stringify(excludedOutput, null, 2));
      console.log(`⚠️  Excluded ${autoExcluded.length} record(s), quarantined ${quarantine.length} record(s) → ${path.relative(ROOT, EXCLUDED_PATH)}`);
      if (quarantine.length > 0) {
        console.log(`   Quarantine requires human review — check ${path.relative(ROOT, EXCLUDED_PATH)}`);
      }
    }

    const filteredLiveRaw = { ...liveRaw, opportunities: included };
    normalized = normalizeFromGHLExport(filteredLiveRaw);
    console.log(`✓  Normalized ${normalized.length} records from GHL live API (${excluded.length} excluded)`);
  } else {
    // Manual / semi-live: GHL example export format (flat custom_fields object)
    normalized = normalizeFromGHLExport(raw);
    console.log(`✓  Normalized ${normalized.length} records from GHL export`);
  }

  // Apply client scope filter (post-normalization)
  const scopeConfig = loadScopeConfig();
  const preScopeCount = normalized.length;
  const { included: scopedClients, excluded: scopeExcluded, scope_applied } = applyScopeFilter(normalized, CLIENT_SCOPE, scopeConfig);

  console.log(`\n   Client scope:     ${CLIENT_SCOPE}`);
  console.log(`   Before scope:     ${preScopeCount} client(s)`);
  if (scope_applied) {
    normalized = scopedClients;
    console.log(`   After scope:      ${normalized.length} client(s) included`);
    if (scopeExcluded.length > 0) {
      console.log(`   Scope excluded:   ${scopeExcluded.map(c => `${c.name} (${c.package || 'no package'})`).join(', ')}`);
    }
    if (scopeConfig) {
      const source = fs.existsSync(SCOPE_CONFIG_LOCAL) ? 'client-scope.local.json' : 'client-scope.example.json';
      console.log(`   Scope config:     ${source}`);
    }
  } else {
    console.log(`   After scope:      ${normalized.length} client(s) (no filter applied)`);
  }

  // Build output envelope
  // Read excluded count from file if it was written this run (live mode only)
  let excludedCount = 0;
  let quarantineCount = 0;
  if (DATA_MODE === 'live' && fs.existsSync(EXCLUDED_PATH)) {
    try {
      const ex = JSON.parse(fs.readFileSync(EXCLUDED_PATH, 'utf8'));
      excludedCount = ex._total_excluded || 0;
      quarantineCount = ex._total_quarantine || 0;
    } catch { /* non-fatal */ }
  }

  const output = {
    _meta: {
      schema_version: '1.1',
      normalized_at: new Date().toISOString(),
      data_mode: DATA_MODE,
      client_scope: CLIENT_SCOPE,
      scope_total_before: preScopeCount,
      scope_total_after: normalized.length,
      record_count: normalized.length,
      excluded_count: excludedCount,
      quarantine_count: quarantineCount,
      active_pipeline_filter_applied: DATA_MODE === 'live',
      source_file: path.relative(ROOT, inputPath),
      generated_by: 'scripts/normalize-ghl-pipeline.js',
    },
    clients: normalized,
  };

  // Write output
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2));

  console.log(`✓  Written to ${path.relative(ROOT, OUTPUT_PATH)}`);
  console.log(`\n   Records normalized: ${normalized.length}`);

  const highConf = normalized.filter(c => c._meta.confidence === 'high').length;
  const medConf  = normalized.filter(c => c._meta.confidence === 'medium').length;
  const lowConf  = normalized.filter(c => c._meta.confidence === 'low').length;
  console.log(`   Confidence:  high=${highConf}  medium=${medConf}  low=${lowConf}`);

  const atRisk = normalized.filter(c =>
    c.health_score !== null && c.health_score < 50
  ).length;
  if (atRisk > 0) {
    console.log(`\n⚠️  At-risk clients detected: ${atRisk} — run 'npm run briefing' to generate a briefing`);
  }

  console.log(`\n✅ Normalization complete.\n`);
}

main();
