/**
 * test-ghl-connection.js
 *
 * Validates your GHL Private Integration Token and Location ID by making a
 * single lightweight read-only request to the GHL API.
 *
 * Usage:
 *   npm run ghl:test
 *   node scripts/test-ghl-connection.js
 *
 * What this does:
 *   1. Loads .env
 *   2. Checks that required env vars are present (without printing them)
 *   3. Makes a GET /opportunities/search request with limit=1
 *   4. Reports success or a diagnostic failure message
 *
 * What this does NOT do:
 *   - Print or log the token
 *   - Write any data
 *   - Create, update, or delete anything in GHL
 *
 * Prerequisites:
 *   - GHL_LOCATION_ID in .env
 *   - GHL_PRIVATE_INTEGRATION_TOKEN in .env
 *   See docs/ghl-readonly-setup.md for how to obtain these.
 */

import path from 'path';
import { fileURLToPath } from 'url';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// .env is local-only, never committed
loadEnv({ path: path.join(ROOT, '.env') });

const GHL_BASE_URL = 'https://services.leadconnectorhq.com';
const GHL_API_VERSION = '2021-07-28';

// ── Check env vars ─────────────────────────────────────────────────────────────

function checkEnvVars() {
  const required = {
    GHL_LOCATION_ID: process.env.GHL_LOCATION_ID,
    GHL_PRIVATE_INTEGRATION_TOKEN: process.env.GHL_PRIVATE_INTEGRATION_TOKEN,
  };

  const missing = Object.entries(required)
    .filter(([, val]) => !val || val.includes('your_') || val.trim() === '')
    .map(([key]) => key);

  if (missing.length > 0) {
    console.error('\n❌ Missing or placeholder values in .env:\n');
    missing.forEach(key => {
      console.error(`   ${key} — not set`);
    });
    console.error('\n   See docs/ghl-readonly-setup.md for setup instructions.\n');
    process.exit(1);
  }

  // Validate token looks plausible (starts with a long string, not a placeholder)
  const token = process.env.GHL_PRIVATE_INTEGRATION_TOKEN;
  if (token.length < 20) {
    console.error('\n❌ GHL_PRIVATE_INTEGRATION_TOKEN looks too short to be valid.');
    console.error('   Expected a long bearer token from GHL Private Integration settings.\n');
    process.exit(1);
  }

  console.log('✓  GHL_LOCATION_ID is set');
  console.log('✓  GHL_PRIVATE_INTEGRATION_TOKEN is set (not printed)');
  console.log(`   Location: ${process.env.GHL_LOCATION_ID}`);
}

// ── Test API connection ────────────────────────────────────────────────────────

async function testConnection() {
  const locationId = process.env.GHL_LOCATION_ID;
  const token = process.env.GHL_PRIVATE_INTEGRATION_TOKEN;

  const url = `${GHL_BASE_URL}/opportunities/search?location_id=${encodeURIComponent(locationId)}&limit=1`;

  console.log(`\n   Testing: GET /opportunities/search (limit=1) ...`);

  let response;
  try {
    response = await fetch(url, {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Version': GHL_API_VERSION,
        'Content-Type': 'application/json',
      },
    });
  } catch (err) {
    console.error('\n❌ Network error — could not reach GHL API.');
    console.error(`   ${err.message}`);
    console.error('   Check your internet connection and try again.\n');
    process.exit(1);
  }

  // Handle auth/config errors without printing the token
  if (response.status === 401) {
    console.error('\n❌ Authentication failed (401 Unauthorized).');
    console.error('   Your GHL_PRIVATE_INTEGRATION_TOKEN may be:');
    console.error('   - Expired (tokens expire if the integration is revoked)');
    console.error('   - Copied incorrectly (check for leading/trailing whitespace)');
    console.error('   - From the wrong sub-account (token must match the Location ID)');
    console.error('\n   See docs/ghl-readonly-setup.md → "Creating a Private Integration Token"\n');
    process.exit(1);
  }

  if (response.status === 422 || response.status === 400) {
    const body = await response.json().catch(() => ({}));
    console.error('\n❌ Request rejected (validation error).');
    console.error(`   Status: ${response.status}`);
    console.error(`   Message: ${body?.message || body?.error || 'No message returned'}`);
    console.error('\n   Check that GHL_LOCATION_ID matches your sub-account location ID.');
    console.error('   See docs/ghl-readonly-setup.md → "Finding your Location ID"\n');
    process.exit(1);
  }

  if (!response.ok) {
    const body = await response.text().catch(() => '');
    console.error(`\n❌ Unexpected error from GHL API (HTTP ${response.status}).`);
    if (body && body.length < 300) console.error(`   Response: ${body}`);
    console.error('\n   If this persists, check GHL API status or raise in the AgencyOS repo.\n');
    process.exit(1);
  }

  // Parse response
  let data;
  try {
    data = await response.json();
  } catch {
    console.error('\n❌ GHL returned a non-JSON response. API may be down.\n');
    process.exit(1);
  }

  // Report success
  const opps = data.opportunities || [];
  const meta = data.meta || {};

  console.log('\n✅ GHL API connection successful!');
  console.log(`   Location ID:      ${locationId}`);
  console.log(`   Total opps found: ${meta.total ?? '(not returned)'}`);
  console.log(`   Sample returned:  ${opps.length}`);

  if (opps.length > 0) {
    const first = opps[0];
    // Print non-sensitive preview — name only, no contact details
    console.log(`   First opp name:   ${first.name || '(unnamed)'}`);
    console.log(`   Pipeline stage:   ${first.pipelineStageId || '(unknown)'}`);
  }

  console.log('\n   Connection verified. Run npm run ghl:fetch to pull full data.\n');
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n🔌 AgencyOS — GHL Connection Test');
  console.log('   Using: Private Integration Token (read-only)');
  console.log(`   API:   ${GHL_BASE_URL}\n`);

  checkEnvVars();
  await testConnection();
}

main().catch(err => {
  console.error('\nFatal error:', err.message);
  process.exit(1);
});
