/**
 * test-meta-connection.js
 *
 * Validates the Meta Marketing API access token by making a single
 * lightweight read-only request to /me/adaccounts.
 *
 * Usage:
 *   npm run meta:test
 *   node scripts/test-meta-connection.js
 *
 * What this does:
 *   1. Loads .env from project root
 *   2. Checks that META_ACCESS_TOKEN is set (without printing it)
 *   3. Calls GET /me/adaccounts (safest read-only discovery endpoint)
 *   4. If META_AD_ACCOUNT_IDS is set, tests access to each named account
 *   5. Reports connection result, account names, and permission status
 *
 * What this does NOT do:
 *   - Print or log the access token
 *   - Write any data to Meta
 *   - Create, update, or delete anything
 *   - Make more than one API call per run (unless account IDs provided)
 *
 * Prerequisites:
 *   - META_ACCESS_TOKEN in .env  (System User token, ads_read scope)
 *   - Optional: META_AD_ACCOUNT_IDS in .env  (comma-separated act_XXXXXXXXX IDs)
 *   See docs/meta-live-fetch-readiness.md for token setup instructions.
 */

import path from 'path';
import { fileURLToPath } from 'url';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const ENV_PATH = path.join(ROOT, '.env');
loadEnv({ path: ENV_PATH, override: true });

const META_BASE_URL = 'https://graph.facebook.com/v19.0';

// ── Check env vars ─────────────────────────────────────────────────────────────

function checkEnvVars() {
  const token = process.env.META_ACCESS_TOKEN;

  const isPlaceholder = v => !v || v.includes('your_') || v.trim() === '';

  if (isPlaceholder(token)) {
    console.error('\n❌ META_ACCESS_TOKEN is not set in .env.');
    console.error('   To set it up:');
    console.error('   1. Go to Meta Business Manager → Business Settings → System Users');
    console.error('   2. Create a System User with Employee role');
    console.error('   3. Assign ad accounts with Analyst access (read-only)');
    console.error('   4. Generate a token with scopes: ads_read, read_insights, business_management');
    console.error('   5. Add META_ACCESS_TOKEN=<token> to .env');
    console.error('\n   See docs/meta-live-fetch-readiness.md for full setup instructions.\n');
    process.exit(1);
  }

  if (token.length < 20) {
    console.error('\n❌ META_ACCESS_TOKEN looks too short to be a valid token.');
    console.error('   Expected a long access token from Meta Business Manager.\n');
    process.exit(1);
  }

  console.log('✓  META_ACCESS_TOKEN is set (not printed)');

  const accountIds = process.env.META_AD_ACCOUNT_IDS;
  if (accountIds && !isPlaceholder(accountIds)) {
    const ids = accountIds.split(',').map(s => s.trim()).filter(Boolean);
    console.log(`✓  META_AD_ACCOUNT_IDS: ${ids.length} account(s) configured`);
    ids.forEach(id => console.log(`   - ${id}`));
  } else {
    console.log('   META_AD_ACCOUNT_IDS: not set — will discover via /me/adaccounts');
  }
}

// ── Test /me/adaccounts ────────────────────────────────────────────────────────

async function testAdAccountDiscovery(token) {
  const url = `${META_BASE_URL}/me/adaccounts?fields=id,name,account_status,currency&limit=25&access_token=${token}`;

  console.log('\n   Testing: GET /me/adaccounts ...');

  let response;
  try {
    response = await fetch(url, { method: 'GET' });
  } catch (err) {
    console.error('\n❌ Network error — could not reach Meta API.');
    console.error(`   ${err.message}`);
    console.error('   Check your internet connection and try again.\n');
    process.exit(1);
  }

  if (response.status === 190 || response.status === 401 || response.status === 403) {
    const body = await response.json().catch(() => ({}));
    const code = body?.error?.code;
    const msg  = body?.error?.message || 'Unknown error';

    console.error('\n❌ Meta API authentication failed.');
    console.error(`   Error ${code || response.status}: ${msg}`);
    console.error('\n   Possible causes:');
    console.error('   - Token has expired (generate a new one in Meta Business Manager)');
    console.error('   - Token missing required scope (needs: ads_read, business_management)');
    console.error('   - Token was invalidated by a password change or security event');
    console.error('\n   See docs/meta-live-fetch-readiness.md → Required Meta API Scopes\n');
    process.exit(1);
  }

  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    const msg  = body?.error?.message || `HTTP ${response.status}`;
    console.error(`\n❌ Unexpected error from Meta API: ${msg}\n`);
    process.exit(1);
  }

  let data;
  try {
    data = await response.json();
  } catch {
    console.error('\n❌ Meta returned a non-JSON response. API may be down.\n');
    process.exit(1);
  }

  // Check for error inside 200 body (Meta sometimes does this)
  if (data.error) {
    const code = data.error.code;
    const msg  = data.error.message;
    console.error(`\n❌ Meta API error ${code}: ${msg}\n`);
    process.exit(1);
  }

  const accounts = data.data || [];
  return accounts;
}

// ── Test access to specific ad accounts ───────────────────────────────────────

async function testNamedAccounts(token, accountIds) {
  console.log(`\n   Testing access to ${accountIds.length} named account(s):`);

  const results = [];
  for (const accountId of accountIds) {
    const url = `${META_BASE_URL}/${accountId}?fields=id,name,account_status,currency&access_token=${token}`;

    let response;
    try {
      response = await fetch(url, { method: 'GET' });
    } catch (err) {
      results.push({ id: accountId, ok: false, error: err.message });
      continue;
    }

    const body = await response.json().catch(() => ({}));
    if (!response.ok || body.error) {
      const msg = body?.error?.message || `HTTP ${response.status}`;
      results.push({ id: accountId, ok: false, error: msg });
    } else {
      results.push({ id: accountId, ok: true, name: body.name, status: body.account_status, currency: body.currency });
    }
  }

  return results;
}

// ── Format account status ──────────────────────────────────────────────────────

function formatAccountStatus(statusCode) {
  const codes = {
    1: 'ACTIVE',
    2: 'DISABLED',
    3: 'UNSETTLED',
    7: 'PENDING_RISK_REVIEW',
    8: 'PENDING_SETTLEMENT',
    9: 'IN_GRACE_PERIOD',
    100: 'PENDING_CLOSURE',
    101: 'CLOSED',
    201: 'ANY_ACTIVE',
    202: 'ANY_CLOSED',
  };
  return codes[statusCode] || `STATUS_${statusCode}`;
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n🔌 AgencyOS — Meta Ads Connection Test');
  console.log('   Using: System User access token (read-only)');
  console.log(`   API:   ${META_BASE_URL}\n`);

  checkEnvVars();

  const token = process.env.META_ACCESS_TOKEN;
  const rawAccountIds = process.env.META_AD_ACCOUNT_IDS;
  const namedIds = rawAccountIds
    ? rawAccountIds.split(',').map(s => s.trim()).filter(s => s && !s.includes('your_'))
    : [];

  // Always test account discovery
  const discoveredAccounts = await testAdAccountDiscovery(token);

  console.log(`\n✅ Meta API connection successful!`);
  console.log(`   Accessible ad accounts: ${discoveredAccounts.length}`);

  if (discoveredAccounts.length > 0) {
    console.log('\n   Discovered accounts:');
    discoveredAccounts.forEach(acct => {
      const status = formatAccountStatus(acct.account_status);
      console.log(`   - ${acct.id}  ${acct.name || '(no name)'}  [${status}]  ${acct.currency || ''}`);
    });
  } else {
    console.log('\n   ⚠  No ad accounts found accessible with this token.');
    console.log('   Ensure the System User has been assigned ad accounts in Meta Business Manager.');
    console.log('   Business Settings → Accounts → Ad Accounts → Add People → select System User');
  }

  // Test named accounts if provided
  if (namedIds.length > 0) {
    const namedResults = await testNamedAccounts(token, namedIds);
    console.log('\n   Named account access results:');
    namedResults.forEach(r => {
      if (r.ok) {
        const status = formatAccountStatus(r.status);
        console.log(`   ✓  ${r.id}  ${r.name || '(no name)'}  [${status}]`);
      } else {
        console.log(`   ✗  ${r.id}  — ${r.error}`);
      }
    });

    const failed = namedResults.filter(r => !r.ok);
    if (failed.length > 0) {
      console.log(`\n   ⚠  ${failed.length} account(s) in META_AD_ACCOUNT_IDS could not be accessed.`);
      console.log('   Ensure the System User has Analyst access to each account.');
    }
  }

  console.log('\n   Connection verified.');
  console.log('   Next steps:');
  console.log('   1. Add META_AD_ACCOUNT_IDS=act_XXX,act_YYY to .env (if not already set)');
  console.log('   2. Update data/meta-client-map.json with real account IDs');
  console.log('   3. Set META_DATA_MODE=live in .env');
  console.log('   4. Run: npm run meta:fetch');
  console.log('   5. Run: npm run meta:normalize\n');
}

main().catch(err => {
  console.error(`\n   Fatal error: ${err.message}\n`);
  process.exit(1);
});
