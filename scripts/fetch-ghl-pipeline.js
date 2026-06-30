/**
 * fetch-ghl-pipeline.js
 *
 * Fetches all open opportunities from GHL for the configured Location ID
 * using the official Private Integration Token (read-only).
 *
 * Usage:
 *   npm run ghl:fetch
 *   node scripts/fetch-ghl-pipeline.js
 *   node scripts/fetch-ghl-pipeline.js --dry-run   (check config only, no API call)
 *
 * Output:
 *   data/live/ghl-pipeline.raw.live.json
 *
 * Prerequisites:
 *   GHL_LOCATION_ID and GHL_PRIVATE_INTEGRATION_TOKEN in .env
 *   See docs/ghl-readonly-setup.md for setup instructions.
 *
 * READ-ONLY GUARANTEE:
 *   This script uses only HTTP GET requests.
 *   It never creates, updates, or deletes anything in GHL.
 *   It never sends messages or modifies pipeline stages.
 *   It writes only to a local file on your machine.
 *
 * After running, pipe into the normalizer:
 *   npm run normalize
 * (The normalizer reads the raw file and produces active-clients.normalized.json)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// .env is local-only, never committed
loadEnv({ path: path.join(ROOT, '.env') });

const GHL_BASE_URL = 'https://services.leadconnectorhq.com';
const GHL_API_VERSION = '2021-07-28';
const DRY_RUN = process.argv.includes('--dry-run');

const OUTPUT_PATH    = path.join(ROOT, 'data', 'live', 'ghl-pipeline.raw.live.json');
const EXCLUDED_PATH  = path.join(ROOT, 'data', 'live', 'ghl-pipeline.excluded.live.json');
const MAX_OPPORTUNITIES = parseInt(process.env.GHL_MAX_OPPORTUNITIES || '2000', 10);
const PAGE_LIMIT = 100;           // GHL max per page

// ── Validation ────────────────────────────────────────────────────────────────

function validateConfig() {
  const locationId = process.env.GHL_LOCATION_ID;
  const token = process.env.GHL_PRIVATE_INTEGRATION_TOKEN;
  const activePipelineId = process.env.GHL_ACTIVE_PIPELINE_ID;

  const errors = [];
  if (!locationId || locationId.includes('your_') || locationId.trim() === '') {
    errors.push('GHL_LOCATION_ID is not set in .env');
  }
  if (!token || token.includes('your_') || token.trim() === '') {
    errors.push('GHL_PRIVATE_INTEGRATION_TOKEN is not set in .env');
  }

  if (errors.length > 0) {
    console.error('\n❌ Configuration errors:');
    errors.forEach(e => console.error(`   - ${e}`));
    console.error('\n   See docs/ghl-readonly-setup.md for setup instructions.');
    console.error('   Run npm run ghl:test to verify credentials.\n');
    process.exit(1);
  }

  // Active pipeline filter — not required but strongly recommended
  if (!activePipelineId || activePipelineId.includes('your_') || activePipelineId.trim() === '') {
    console.warn('\n⚠️  WARNING: GHL_ACTIVE_PIPELINE_ID is not set in .env');
    console.warn('   All open opportunities will be fetched — including leads, prospects, and test records.');
    console.warn('   Set GHL_ACTIVE_PIPELINE_ID to restrict output to your active clients pipeline only.');
    console.warn('   See docs/active-client-pipeline-only-rule.md for instructions.\n');
  } else {
    console.log(`   Active pipeline filter: ${activePipelineId}`);
  }
}

// ── GHL API request helper ────────────────────────────────────────────────────

async function ghlGet(endpoint, params = {}) {
  const token = process.env.GHL_PRIVATE_INTEGRATION_TOKEN;
  const query = new URLSearchParams(params).toString();
  const url = `${GHL_BASE_URL}${endpoint}${query ? '?' + query : ''}`;

  const response = await fetch(url, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Version': GHL_API_VERSION,
      'Content-Type': 'application/json',
    },
  });

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    const msg = body.length < 200 ? ` — ${body}` : '';
    throw new Error(`GHL API error: HTTP ${response.status} on ${endpoint}${msg}`);
  }

  return response.json();
}

// ── Fetch pipelines (for context/metadata) ────────────────────────────────────
// Fetches pipeline and stage definitions so we can map IDs to names.

async function fetchPipelines(locationId) {
  console.log('   Fetching pipeline definitions...');
  try {
    const data = await ghlGet('/opportunities/pipelines', { locationId });
    const pipelines = data.pipelines || [];
    console.log(`✓  Found ${pipelines.length} pipeline(s)`);
    return pipelines;
  } catch (err) {
    // Pipeline fetch is best-effort — opportunities can still be fetched
    console.warn(`⚠️  Could not fetch pipelines: ${err.message}`);
    console.warn('   Stage IDs will not be resolved to names — this is non-critical.');
    return [];
  }
}

// ── Build stage ID → name lookup ──────────────────────────────────────────────

function buildStageLookup(pipelines) {
  const lookup = {};   // stageId → { stageName, pipelineName }
  for (const pipeline of pipelines) {
    for (const stage of (pipeline.stages || [])) {
      lookup[stage.id] = {
        stageName: stage.name,
        pipelineName: pipeline.name,
        pipelineId: pipeline.id,
      };
    }
  }
  return lookup;
}

// ── Fetch all opportunities (paginated) ───────────────────────────────────────

async function fetchAllOpportunities(locationId, stageLookup) {
  const allOpps = [];
  let startAfterId = null;
  let page = 1;
  let hitCap = false;

  const activePipelineId = process.env.GHL_ACTIVE_PIPELINE_ID;
  const usePipelineFilter = activePipelineId && !activePipelineId.includes('your_');

  // NOTE: pipeline_id (snake_case) is accepted by /opportunities/search and
  // correctly filters to that pipeline only. pipelineId (camelCase) returns 422.
  // When pipeline_id is set, GHL returns all statuses (open, won, lost) for that
  // pipeline — we do NOT add a status filter, since active clients commonly have
  // status:'won' after converting from the sales pipeline.
  if (usePipelineFilter) {
    console.log(`   Fetching active pipeline directly (pipeline_id=${activePipelineId})...`);
  } else {
    console.log(`   Fetching all opportunities (paginated, cap: ${MAX_OPPORTUNITIES})...`);
  }

  while (true) {
    const params = {
      location_id: locationId,
      limit: PAGE_LIMIT,
    };
    if (usePipelineFilter) params.pipeline_id = activePipelineId;
    if (startAfterId) params.startAfterId = startAfterId;

    let data;
    try {
      data = await ghlGet('/opportunities/search', params);
    } catch (err) {
      console.error(`\n❌ Failed to fetch page ${page}: ${err.message}`);
      throw err;
    }

    const opps = data.opportunities || [];
    console.log(`   Page ${page}: ${opps.length} opportunities`);

    // Enrich each opp with resolved stage/pipeline names from the lookup
    for (const opp of opps) {
      const stageInfo = stageLookup[opp.pipelineStageId] || null;
      opp._resolved = {
        stage_name:    stageInfo?.stageName   || null,
        pipeline_name: stageInfo?.pipelineName || null,
        pipeline_id:   stageInfo?.pipelineId  || null,
        stage_id_original: opp.pipelineStageId,
      };
    }

    allOpps.push(...opps);

    // Safety cap
    if (allOpps.length >= MAX_OPPORTUNITIES) {
      hitCap = true;
      console.warn(`⚠️  Reached safety cap of ${MAX_OPPORTUNITIES} opportunities. Stopping pagination.`);
      console.warn(`   To fetch more, set GHL_MAX_OPPORTUNITIES=5000 in .env and rerun.`);
      break;
    }

    // Check for next page
    const meta = data.meta || {};
    if (!meta.startAfterId || opps.length < PAGE_LIMIT) break;
    startAfterId = meta.startAfterId;
    page++;
  }

  console.log(`   Pages fetched:  ${page}`);
  console.log(`   Total fetched:  ${allOpps.length} opportunities${hitCap ? ' (cap reached)' : ''}`);

  return allOpps;
}

// ── Local pipeline filter ─────────────────────────────────────────────────────
// /opportunities/search does not support pipelineId as a query param.
// We resolve the pipeline for each opp via pipelineStageId → stageLookup,
// then split into included (active pipeline) and excluded (everything else).

function applyLocalPipelineFilter(opportunities, activePipelineId) {
  if (!activePipelineId || activePipelineId.includes('your_')) {
    // No filter configured — pass everything through with a warning
    console.warn('\n⚠️  No active pipeline filter — all fetched opportunities will be written to output.');
    console.warn('   Set GHL_ACTIVE_PIPELINE_ID in .env to restrict to your active clients pipeline.\n');
    return { included: opportunities, excluded: [] };
  }

  const included = [];
  const excluded = [];

  for (const opp of opportunities) {
    const resolvedPipelineId = opp._resolved?.pipeline_id || null;

    if (!resolvedPipelineId) {
      // Stage not in lookup — could not confirm pipeline membership
      excluded.push({
        id: opp.id,
        name: opp.name,
        exclusion_reason: 'unresolved_pipeline',
        exclusion_detail: `pipelineStageId '${opp.pipelineStageId}' not found in pipeline definitions — pipeline membership cannot be confirmed`,
        pipeline_stage_id: opp.pipelineStageId,
        review_required: true,
      });
    } else if (resolvedPipelineId !== activePipelineId) {
      excluded.push({
        id: opp.id,
        name: opp.name,
        exclusion_reason: 'wrong_pipeline',
        exclusion_detail: `Pipeline '${opp._resolved.pipeline_name || resolvedPipelineId}' does not match active pipeline (${activePipelineId})`,
        pipeline_id: resolvedPipelineId,
        pipeline_name: opp._resolved.pipeline_name,
        review_required: false,
      });
    } else {
      included.push(opp);
    }
  }

  return { included, excluded };
}

// ── Write output files ────────────────────────────────────────────────────────

function writeOutput(locationId, pipelines, included, excluded, activePipelineId) {
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });

  const fetchedAt = new Date().toISOString();
  const filterApplied = !!(activePipelineId && !activePipelineId.includes('your_'));

  // Main output — active pipeline records only
  const output = {
    _fetched_at: fetchedAt,
    _source: 'ghl_private_integration_api',
    _location_id: locationId,
    _api_version: GHL_API_VERSION,
    _record_count: included.length,
    _active_pipeline_id: filterApplied ? activePipelineId : null,
    _pipeline_filter_applied: filterApplied,
    _excluded_count: excluded.length,
    _note: 'Raw GHL API response. Contains live client data — do not commit. Normalize with: npm run normalize',
    pipelines,
    opportunities: included,
  };
  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');

  // Excluded records — always written when filter is active, even if empty
  if (filterApplied) {
    const quarantine = excluded.filter(e => e.review_required);
    const autoExcluded = excluded.filter(e => !e.review_required);
    const excludedOutput = {
      _fetched_at: fetchedAt,
      _active_pipeline_id: activePipelineId,
      _total_excluded: autoExcluded.length,
      _total_quarantine: quarantine.length,
      _note: 'Records excluded from ghl-pipeline.raw.live.json. Review quarantine entries in GHL.',
      excluded: autoExcluded,
      quarantine,
    };
    fs.writeFileSync(EXCLUDED_PATH, JSON.stringify(excludedOutput, null, 2), 'utf8');
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n📡 AgencyOS — GHL Pipeline Fetch');
  console.log('   Method: Private Integration Token (read-only GET requests only)');
  console.log(`   Output: ${path.relative(ROOT, OUTPUT_PATH)}\n`);

  validateConfig();

  const locationId = process.env.GHL_LOCATION_ID;
  console.log(`   Location ID: ${locationId}`);

  if (DRY_RUN) {
    const activePipelineId = process.env.GHL_ACTIVE_PIPELINE_ID;
    const pipelineSet = activePipelineId && !activePipelineId.includes('your_');
    console.log('\n── DRY RUN — config valid, no API calls made ──────────────────\n');
    console.log('   GHL_LOCATION_ID:                 set ✓');
    console.log('   GHL_PRIVATE_INTEGRATION_TOKEN:   set ✓ (not printed)');
    console.log(`   GHL_ACTIVE_PIPELINE_ID:          ${pipelineSet ? 'set ✓ — pipeline filter will apply' : '⚠️  not set — all open opportunities will be fetched'}`);
    console.log('\n   Remove --dry-run to execute the fetch.\n');
    return;
  }

  const activePipelineId = process.env.GHL_ACTIVE_PIPELINE_ID;
  const filterActive = !!(activePipelineId && !activePipelineId.includes('your_'));

  // Fetch
  let pipelines = [];
  let allOpportunities = [];

  try {
    pipelines = await fetchPipelines(locationId);
    const stageLookup = buildStageLookup(pipelines);
    allOpportunities = await fetchAllOpportunities(locationId, stageLookup);
  } catch (err) {
    console.error(`\n❌ Fetch failed: ${err.message}`);
    console.error('   Run npm run ghl:test to diagnose connection issues.\n');
    process.exit(1);
  }

  // Local pipeline filter (API does not support pipelineId query param)
  console.log(`\n── Pipeline filter ────────────────────────────────────────────`);
  console.log(`   Total fetched:      ${allOpportunities.length} opportunities`);
  if (filterActive) {
    console.log(`   Active pipeline ID: ${activePipelineId}`);
  } else {
    console.log(`   Active pipeline ID: not configured`);
  }

  const { included, excluded } = applyLocalPipelineFilter(allOpportunities, activePipelineId);

  console.log(`   Included:           ${included.length} (active pipeline)`);
  console.log(`   Excluded:           ${excluded.length} (other pipelines or unresolved)`);
  if (excluded.filter(e => e.review_required).length > 0) {
    console.log(`   Quarantine:         ${excluded.filter(e => e.review_required).length} (unresolved stage — review needed)`);
  }
  const uniqueContacts = new Set(included.map(o => o.contactId || o.id)).size;
  console.log(`   Unique clients:     ${uniqueContacts}`);

  // Write
  writeOutput(locationId, pipelines, included, excluded, activePipelineId);

  console.log(`\n✓  Wrote ${included.length} opportunities → ${path.relative(ROOT, OUTPUT_PATH)}`);
  if (filterActive && excluded.length > 0) {
    console.log(`✓  Wrote ${excluded.length} excluded records → ${path.relative(ROOT, EXCLUDED_PATH)}`);
  }
  console.log('\n⚠️  These files contain live client data. Both are listed in .gitignore.');
  console.log('   Do not commit them. Do not share without permission.');
  console.log('\n   Next step: npm run normalize');
  console.log('   (Ensure DATA_MODE=live is set in .env)\n');
  console.log('✅ GHL fetch complete.\n');
}

main().catch(err => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
