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

const OUTPUT_PATH = path.join(ROOT, 'data', 'live', 'ghl-pipeline.raw.live.json');
const MAX_OPPORTUNITIES = 500;    // safety cap — prevents runaway pagination
const PAGE_LIMIT = 100;           // GHL max per page

// ── Validation ────────────────────────────────────────────────────────────────

function validateConfig() {
  const locationId = process.env.GHL_LOCATION_ID;
  const token = process.env.GHL_PRIVATE_INTEGRATION_TOKEN;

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

  console.log('   Fetching opportunities (paginated)...');

  while (true) {
    const params = {
      location_id: locationId,
      limit: PAGE_LIMIT,
      status: 'open',   // active opportunities only
    };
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

    // Enrich each opportunity with resolved stage/pipeline names
    for (const opp of opps) {
      const stageInfo = stageLookup[opp.pipelineStageId] || null;
      opp._resolved = {
        stage_name: stageInfo?.stageName || null,
        pipeline_name: stageInfo?.pipelineName || null,
        stage_id_original: opp.pipelineStageId,
      };
    }

    allOpps.push(...opps);

    // Safety cap
    if (allOpps.length >= MAX_OPPORTUNITIES) {
      console.warn(`⚠️  Reached safety cap of ${MAX_OPPORTUNITIES} opportunities. Stopping pagination.`);
      console.warn('   If you have more active clients than this, increase MAX_OPPORTUNITIES in the script.');
      break;
    }

    // Check for next page
    const meta = data.meta || {};
    if (!meta.startAfterId || opps.length < PAGE_LIMIT) break;
    startAfterId = meta.startAfterId;
    page++;
  }

  return allOpps;
}

// ── Write raw output ──────────────────────────────────────────────────────────

function writeOutput(locationId, pipelines, opportunities) {
  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });

  const output = {
    // Metadata envelope — not part of the GHL API response
    _fetched_at: new Date().toISOString(),
    _source: 'ghl_private_integration_api',
    _location_id: locationId,
    _api_version: GHL_API_VERSION,
    _record_count: opportunities.length,
    _note: 'Raw GHL API response. Contains live client data — do not commit. Normalize with: npm run normalize',

    // Actual data
    pipelines,
    opportunities,
  };

  fs.writeFileSync(OUTPUT_PATH, JSON.stringify(output, null, 2), 'utf8');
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
    console.log('\n── DRY RUN — config valid, no API calls made ──────────────────\n');
    console.log('   GHL_LOCATION_ID:                 set ✓');
    console.log('   GHL_PRIVATE_INTEGRATION_TOKEN:   set ✓ (not printed)');
    console.log('\n   Remove --dry-run to execute the fetch.\n');
    return;
  }

  // Fetch
  let pipelines = [];
  let opportunities = [];

  try {
    pipelines = await fetchPipelines(locationId);
    const stageLookup = buildStageLookup(pipelines);
    opportunities = await fetchAllOpportunities(locationId, stageLookup);
  } catch (err) {
    console.error(`\n❌ Fetch failed: ${err.message}`);
    console.error('   Run npm run ghl:test to diagnose connection issues.\n');
    process.exit(1);
  }

  // Write
  writeOutput(locationId, pipelines, opportunities);

  console.log(`\n✓  Wrote ${opportunities.length} opportunities to ${path.relative(ROOT, OUTPUT_PATH)}`);
  console.log('\n⚠️  This file contains live client data. It is listed in .gitignore.');
  console.log('   Do not commit it. Do not share it without permission.');
  console.log('\n   Next step: npm run normalize');
  console.log('   This reads the raw file and produces active-clients.normalized.json\n');
  console.log('✅ GHL fetch complete.\n');
}

main().catch(err => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
