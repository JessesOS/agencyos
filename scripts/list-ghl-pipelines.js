/**
 * list-ghl-pipelines.js
 *
 * Lists all pipelines for the configured GHL location so you can identify
 * the Active Clients Pipeline ID to set as GHL_ACTIVE_PIPELINE_ID in .env.
 *
 * Usage:
 *   npm run ghl:pipelines
 *   node scripts/list-ghl-pipelines.js
 *
 * Prerequisites:
 *   GHL_LOCATION_ID and GHL_PRIVATE_INTEGRATION_TOKEN in .env
 *
 * READ-ONLY: This script makes a single GET request. No data is written to GHL.
 */

import path from 'path';
import { fileURLToPath } from 'url';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// .env is local-only and never committed
loadEnv({ path: path.join(ROOT, '.env') });

const GHL_BASE_URL = 'https://services.leadconnectorhq.com';
const GHL_API_VERSION = '2021-07-28';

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
    console.error('\n   See docs/ghl-readonly-setup.md for setup instructions.\n');
    process.exit(1);
  }

  return { locationId, token };
}

async function fetchPipelines(locationId, token) {
  const url = `${GHL_BASE_URL}/opportunities/pipelines?locationId=${encodeURIComponent(locationId)}`;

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
    if (response.status === 401) {
      throw new Error('401 Unauthorized — token is invalid or expired. Regenerate it in GHL Settings → Private Integrations.');
    }
    if (response.status === 422) {
      throw new Error('422 Bad Request — location ID may be incorrect. Check GHL_LOCATION_ID in .env.');
    }
    const detail = body.length < 200 ? ` (${body})` : '';
    throw new Error(`HTTP ${response.status} from GHL API${detail}`);
  }

  const data = await response.json();
  return data.pipelines || [];
}

async function main() {
  console.log('\n📋 AgencyOS — GHL Pipeline List');
  console.log('   Lists all pipelines for your GHL location (read-only)\n');

  const { locationId, token } = validateConfig();
  console.log(`   Location: ${locationId}\n`);

  let pipelines;
  try {
    pipelines = await fetchPipelines(locationId, token);
  } catch (err) {
    console.error(`❌ ${err.message}\n`);
    process.exit(1);
  }

  if (pipelines.length === 0) {
    console.log('   No pipelines found for this location.');
    console.log('   Check that GHL_LOCATION_ID points to a sub-account with opportunities enabled.\n');
    process.exit(0);
  }

  console.log(`Found ${pipelines.length} pipeline(s):\n`);

  const activePipelineId = process.env.GHL_ACTIVE_PIPELINE_ID;
  const activeIsSet = activePipelineId && !activePipelineId.includes('your_');

  for (const pipeline of pipelines) {
    const isActive = activeIsSet && pipeline.id === activePipelineId;
    const marker = isActive ? ' ← GHL_ACTIVE_PIPELINE_ID (current)' : '';
    const stageCount = (pipeline.stages || []).length;

    console.log(`  ${isActive ? '✅' : '  '} ${pipeline.name}${marker}`);
    console.log(`     ID:     ${pipeline.id}`);
    console.log(`     Stages: ${stageCount}`);
    if (stageCount > 0) {
      const stageNames = pipeline.stages.map(s => s.name).join(' → ');
      console.log(`             ${stageNames}`);
    }
    console.log();
  }

  if (!activeIsSet) {
    console.log('──────────────────────────────────────────────────────');
    console.log('GHL_ACTIVE_PIPELINE_ID is not set in .env');
    console.log('');
    console.log('Copy the ID of your Active Clients Pipeline above and add it to .env:');
    console.log('');
    console.log('  GHL_ACTIVE_PIPELINE_ID=<paste-pipeline-id-here>');
    console.log('');
    console.log('See docs/active-client-pipeline-only-rule.md for why this matters.');
    console.log('──────────────────────────────────────────────────────\n');
  }
}

main().catch(err => {
  console.error('Fatal error:', err.message);
  process.exit(1);
});
