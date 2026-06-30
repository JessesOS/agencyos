/**
 * run-daily-agencyos.js
 *
 * The AgencyOS daily operating run.
 * Runs the full live data loop in a single command:
 *
 *   npm run daily
 *
 * Sequence:
 *   1.  Test GHL connection
 *   2.  Fetch GHL Active Clients Pipeline
 *   3.  Normalize GHL data into AgencyOS schema
 *   4.  Normalize Meta Ads data (defensive — example mode only until Phase 3)
 *   5.  Build client intelligence (join GHL + Meta risk signals)
 *   6.  Generate Client Risk Briefing (Claude API)
 *   7.  Build decision queue (structured daily action items)
 *   8.  Build problem queue (first problem-to-action loop: stale contact)
 *   9.  Build live local HTML preview pages
 *  10.  Build executive summary
 *  11.  Open generated pages in browser (macOS)
 *
 * READ-ONLY GUARANTEE:
 *   This script and all child scripts use HTTP GET only.
 *   Nothing is written to GHL, Meta, or any live system.
 *   All generated files stay on your machine and are gitignored.
 *   A human must review and approve every action before acting.
 *
 * Prerequisites:
 *   GHL_LOCATION_ID, GHL_PRIVATE_INTEGRATION_TOKEN, GHL_ACTIVE_PIPELINE_ID,
 *   ANTHROPIC_API_KEY, DATA_MODE=live — all in .env
 */

import fs from 'fs';
import path from 'path';
import os from 'os';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

loadEnv({ path: path.join(ROOT, '.env') });

// ── Output file paths (all gitignored) ───────────────────────────────────────

const RAW_PATH         = path.join(ROOT, 'data', 'live', 'ghl-pipeline.raw.live.json');
const NORMALIZED_PATH  = path.join(ROOT, 'data', 'live', 'active-clients.normalized.json');
const META_NORM_PATH   = path.join(ROOT, 'data', 'live', 'meta-ads.normalized.json');
const INTEL_PATH       = path.join(ROOT, 'data', 'live', 'client-intelligence.normalized.json');
const BRIEFING_PATH    = path.join(ROOT, 'data', 'live', 'client-risk-briefing.output.md');
const DECISION_PAGE    = path.join(ROOT, 'app', 'generated', 'decision-queue.html');
const PROBLEM_PAGE     = path.join(ROOT, 'app', 'generated', 'problem-queue.html');
const BRIEFING_PAGE    = path.join(ROOT, 'app', 'generated', 'live-briefing.html');
const DASHBOARD_PAGE   = path.join(ROOT, 'app', 'generated', 'live-client-command-center.html');
const EXEC_PAGE        = path.join(ROOT, 'app', 'generated', 'executive-summary.html');

// ── Display helpers ───────────────────────────────────────────────────────────

const LINE  = '─'.repeat(54);
const DLINE = '═'.repeat(54);

function header(text) {
  console.log(`\n${DLINE}`);
  console.log(`  ${text}`);
  console.log(DLINE);
}

function step(n, total, label) {
  console.log(`\n  Step ${n}/${total}  ${label}`);
  console.log(`  ${'─'.repeat(40)}`);
}

function ok(msg)   { console.log(`  ✓  ${msg}`); }
function warn(msg) { console.log(`  ⚠  ${msg}`); }
function fail(msg) { console.log(`  ✗  ${msg}`); }
function info(msg) { console.log(`     ${msg}`); }

// ── Run a child script ────────────────────────────────────────────────────────
// Runs `node scripts/<name>.js` and captures output.
// On failure: prints captured output so the user can diagnose.
// Returns { ok, stdout, stderr, durationMs }

function runScript(name, args = []) {
  const scriptPath = path.join(ROOT, 'scripts', name);
  const start = Date.now();

  const result = spawnSync('node', [scriptPath, ...args], {
    cwd: ROOT,
    env: process.env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const durationMs = Date.now() - start;
  const succeeded = result.status === 0 && !result.error;

  if (!succeeded) {
    // Surface the script's own output so the user can fix it
    const out = (result.stdout || '').trim();
    const err = (result.stderr || '').trim();
    if (out) out.split('\n').forEach(l => console.log(`  │  ${l}`));
    if (err) err.split('\n').forEach(l => console.log(`  │  ${l}`));
    if (result.error) console.log(`  │  ${result.error.message}`);
  }

  return { ok: succeeded, durationMs };
}

// ── Read output files for metrics (safe — no re-running) ─────────────────────

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch {
    return null;
  }
}

// ── Check config ──────────────────────────────────────────────────────────────

function checkConfig() {
  const locationId     = process.env.GHL_LOCATION_ID;
  const token          = process.env.GHL_PRIVATE_INTEGRATION_TOKEN;
  const pipelineId     = process.env.GHL_ACTIVE_PIPELINE_ID;
  const anthropicKey   = process.env.ANTHROPIC_API_KEY;
  const ghlMode        = process.env.GHL_DATA_MODE || process.env.DATA_MODE || 'mock';
  const metaMode       = process.env.META_DATA_MODE || process.env.DATA_MODE || 'example';
  const model          = process.env.AGENT_MODEL || 'claude-sonnet-4-6';

  const clientScope    = process.env.AGENCYOS_CLIENT_SCOPE || 'active_pipeline';

  const isSet  = v => v && !v.includes('your_') && v.trim() !== '';

  info(`Location ID:       ${isSet(locationId) ? locationId : '⚠ NOT SET'}`);
  info(`Active pipeline:   ${isSet(pipelineId) ? pipelineId + ' ✓' : '⚠ NOT SET — all pipelines will be fetched'}`);
  info(`Client scope:      ${clientScope}`);
  info(`GHL data mode:     ${ghlMode}`);
  info(`Meta data mode:    ${metaMode}`);
  info(`Anthropic model:   ${model}`);
  info(`API key:           ${isSet(anthropicKey) ? 'set ✓ (not printed)' : '⚠ NOT SET — briefing will fail'}`);
  info(`Token:             ${isSet(token) ? 'set ✓ (not printed)' : '⚠ NOT SET — GHL fetch will fail'}`);

  const hardErrors = [];
  if (!isSet(locationId)) hardErrors.push('GHL_LOCATION_ID is not set in .env');
  if (!isSet(token))      hardErrors.push('GHL_PRIVATE_INTEGRATION_TOKEN is not set in .env');
  if (!isSet(anthropicKey)) hardErrors.push('ANTHROPIC_API_KEY is not set in .env — briefing step will fail');
  if (ghlMode !== 'live') {
    console.log();
    warn(`GHL data mode is '${ghlMode}' — should be 'live' to use real GHL data.`);
    info(`Set GHL_DATA_MODE=live in .env and rerun.`);
    console.log();
  }

  if (hardErrors.length > 0) {
    console.log();
    hardErrors.forEach(e => fail(e));
    console.log();
    console.log('  See docs/ghl-readonly-setup.md for setup instructions.');
    console.log();
    process.exit(1);
  }
}

// ── Open generated pages in browser ──────────────────────────────────────────

function openPages() {
  if (os.platform() !== 'darwin') return;  // `open` is macOS-only

  const pages = [EXEC_PAGE, PROBLEM_PAGE, DECISION_PAGE, BRIEFING_PAGE, DASHBOARD_PAGE];
  for (const p of pages) {
    if (fs.existsSync(p)) {
      spawnSync('open', [p], { stdio: 'ignore' });
    }
  }
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  const runStart = Date.now();
  const now = new Date();
  const dateStr = now.toLocaleString('en-AU', {
    weekday: 'long', day: 'numeric', month: 'long', year: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
  });

  header(`AgencyOS — Daily Operating Run\n  ${dateStr}`);

  // ── Config check ─────────────────────────────────────────────────────────

  console.log(`\n  Configuration`);
  console.log(`  ${LINE}`);
  checkConfig();

  const results = {};

  // ── Step 1: GHL connection test ───────────────────────────────────────────

  step(1, 10, 'GHL Connection Test');
  const connResult = runScript('test-ghl-connection.js');
  results.connection = connResult.ok;

  if (!connResult.ok) {
    fail('GHL connection failed — stopping.');
    info('Run npm run ghl:test for full diagnostics.');
    info('Check GHL_LOCATION_ID and GHL_PRIVATE_INTEGRATION_TOKEN in .env.');
    process.exit(1);
  }
  ok('GHL connection verified');

  // ── Step 2: Fetch GHL pipeline ────────────────────────────────────────────

  step(2, 10, 'Fetch GHL Active Clients Pipeline');
  const fetchResult = runScript('fetch-ghl-pipeline.js');
  results.fetch = fetchResult.ok;

  if (!fetchResult.ok) {
    fail('GHL fetch failed — stopping.');
    info('Run npm run ghl:fetch for full diagnostics.');
    process.exit(1);
  }

  // Read metrics from output file
  const rawData = readJson(RAW_PATH);
  if (rawData) {
    ok(`Live data fetched`);
    info(`Fetched:           ${(rawData._record_count || 0) + (rawData._excluded_count || 0)} opportunities`);
    info(`Included:          ${rawData._record_count || 0} (active pipeline)`);
    info(`Excluded:          ${rawData._excluded_count || 0} (other pipelines)`);
    if (!rawData._pipeline_filter_applied) {
      warn('No active pipeline filter was applied. Set GHL_ACTIVE_PIPELINE_ID in .env.');
    }
  } else {
    ok('Live data fetched');
  }

  // ── Step 3: Normalize GHL ────────────────────────────────────────────────

  step(3, 10, 'Normalize GHL Data');
  const normResult = runScript('normalize-ghl-pipeline.js');
  results.normalize = normResult.ok;

  if (!normResult.ok) {
    fail('Normalization failed — stopping.');
    info('Run npm run normalize for full diagnostics.');
    info('Ensure GHL_DATA_MODE=live is set in .env.');
    process.exit(1);
  }

  const normData = readJson(NORMALIZED_PATH);
  if (normData) {
    const clients   = normData.clients || [];
    const highConf  = clients.filter(c => c._meta?.confidence === 'high').length;
    const medConf   = clients.filter(c => c._meta?.confidence === 'medium').length;
    const lowConf   = clients.filter(c => c._meta?.confidence === 'low').length;
    const atRisk    = clients.filter(c => c.health_score !== null && c.health_score < 50).length;
    const dataMode  = normData._meta?.data_mode || 'unknown';

    const scope         = normData._meta?.client_scope || 'active_pipeline';
    const scopeBefore   = normData._meta?.scope_total_before;
    const scopeAfter    = normData._meta?.scope_total_after;

    ok(`${clients.length} active client(s) normalized`);
    info(`Data mode:         ${dataMode}`);
    info(`Client scope:      ${scope}`);
    if (scope !== 'active_pipeline' && scopeBefore != null) {
      info(`Scoped clients:    ${scopeAfter} of ${scopeBefore} (${scopeBefore - scopeAfter} excluded by scope)`);
    }
    info(`Confidence:        high=${highConf}  medium=${medConf}  low=${lowConf}`);
    if (atRisk > 0) warn(`${atRisk} client(s) with health score < 50 — check briefing`);
    if (normData._meta?.excluded_count > 0) info(`Excluded records:  ${normData._meta.excluded_count} (see excluded-records.json)`);
    if (normData._meta?.quarantine_count > 0) warn(`Quarantine:        ${normData._meta.quarantine_count} record(s) need GHL review`);
  } else {
    ok('GHL data normalized');
  }

  // ── Step 4: Normalize Meta (defensive — example mode only, no live fetch) ──

  step(4, 10, 'Normalize Meta Ads Data');
  const metaMode = process.env.META_DATA_MODE || process.env.DATA_MODE || 'example';
  if (metaMode === 'live' && !fs.existsSync(META_NORM_PATH)) {
    warn(`META_DATA_MODE=live but meta-ads.raw.live.json not yet fetched.`);
    info('Run npm run meta:fetch to pull live Meta data.');
    info('Continuing with example Meta data for intelligence join.');
    results.metaNormalize = false;
  } else {
    const metaNormResult = runScript('normalize-meta-ads.js');
    results.metaNormalize = metaNormResult.ok;
    if (!metaNormResult.ok) {
      warn('Meta normalization failed — continuing without Meta data.');
      info('Run npm run meta:normalize for diagnostics.');
    } else {
      const metaNormData = readJson(META_NORM_PATH);
      if (metaNormData) {
        const campaignCount = metaNormData.campaigns?.length || 0;
        ok(`${campaignCount} Meta campaign(s) normalized  (mode: ${metaNormData._meta?.data_mode || 'unknown'})`);
        if (metaNormData._meta?.note) info(`Note: ${metaNormData._meta.note}`);
      } else {
        ok('Meta data normalized');
      }
    }
  }

  // ── Step 5: Build client intelligence (join GHL + Meta) ───────────────────

  step(5, 10, 'Build Client Intelligence');
  const intelResult = runScript('build-client-intelligence.js');
  results.intelligence = intelResult.ok;

  if (!intelResult.ok) {
    warn('Intelligence join failed — briefing will use GHL data only.');
    info('Run npm run intelligence:build for diagnostics.');
  } else {
    const intelData = readJson(INTEL_PATH);
    if (intelData) {
      const riskSummary = intelData._meta?.risk_summary || {};
      const matched = intelData._meta?.meta_matched || 0;
      ok(`Client intelligence built  (${intelData.clients?.length || 0} clients)`);
      info(`Meta matched:      ${matched} / ${intelData.clients?.length || 0}`);
      info(`Risk summary:      ${Object.entries(riskSummary).map(([k,v]) => `${k}=${v}`).join('  ') || 'n/a'}`);
    } else {
      ok('Client intelligence built');
    }
  }

  // ── Step 6: Generate briefing ─────────────────────────────────────────────

  step(6, 10, 'Generate Client Risk Briefing');
  const briefResult = runScript('run-client-risk-briefing.js');
  results.briefing = briefResult.ok;

  if (!briefResult.ok) {
    fail('Briefing generation failed.');
    info('Check ANTHROPIC_API_KEY in .env.');
    info('Run npm run briefing for full diagnostics.');
    info('Continuing to UI build with previous briefing if one exists...');
  } else {
    if (fs.existsSync(BRIEFING_PATH)) {
      const stat = fs.statSync(BRIEFING_PATH);
      const size = (stat.size / 1024).toFixed(1);
      ok(`Briefing generated  (${size} KB)`);
    } else {
      ok('Briefing generated');
    }
  }

  // ── Step 7: Build decision queue ─────────────────────────────────────────

  step(7, 10, 'Build Decision Queue');
  const decisionsResult = runScript('build-decision-queue.js');
  results.decisions = decisionsResult.ok;

  if (!decisionsResult.ok) {
    warn('Decision queue build failed — continuing without decision queue.');
    info('Run npm run decisions:build for diagnostics.');
  } else {
    const decisionData = readJson(path.join(ROOT, 'data', 'live', 'decision-queue.output.json'));
    if (decisionData) {
      const ps = decisionData._meta?.priority_summary || {};
      ok(`${decisionData._meta?.decision_count || 0} decision item(s) generated`);
      info(`Priority:          urgent=${ps.urgent || 0}  high=${ps.high || 0}  medium=${ps.medium || 0}  low=${ps.low || 0}`);
      info(`Needs approval:    ${decisionData._meta?.human_approval_required || 0} item(s)`);
    } else {
      ok('Decision queue built');
    }
  }

  // ── Step 8: Build problem queue ──────────────────────────────────────────

  step(8, 10, 'Build Problem Queue');
  const problemsResult = runScript('build-problem-queue.js');
  results.problems = problemsResult.ok;

  if (!problemsResult.ok) {
    warn('Problem queue build failed — continuing without problem queue.');
    info('Run npm run problems:build for diagnostics.');
  } else {
    const problemData = readJson(path.join(ROOT, 'data', 'live', 'problem-queue.output.json'));
    if (problemData) {
      const ps = problemData._meta?.priority_summary || {};
      const n  = problemData._meta?.problem_count || 0;
      if (n > 0) {
        ok(`${n} problem item(s) requiring review`);
        info(`Priority:          urgent=${ps.urgent || 0}  high=${ps.high || 0}  medium=${ps.medium || 0}`);
        info(`All items:         draft-only — human approval required before any action`);
      } else {
        ok('Problem queue built — no stale contacts detected');
      }
    } else {
      ok('Problem queue built');
    }
  }

  // ── Step 9: Build live UI ─────────────────────────────────────────────────

  step(9, 10, 'Build Live Preview Pages');
  const uiResult = runScript('build-live-dashboard.js');
  results.ui = uiResult.ok;

  if (!uiResult.ok) {
    fail('Live UI build failed.');
    info('Run npm run build:live-ui for full diagnostics.');
    info('Ensure active-clients.normalized.json exists (Step 3 must have succeeded).');
  } else {
    ok('Live preview pages generated');
    info(`Briefing:          ${path.relative(ROOT, BRIEFING_PAGE)}`);
    info(`Client dashboard:  ${path.relative(ROOT, DASHBOARD_PAGE)}`);
  }

  // ── Step 10: Build executive summary ─────────────────────────────────────

  step(10, 10, 'Build Executive Summary');
  const execResult = runScript('build-executive-summary.js');
  results.execSummary = execResult.ok;

  if (!execResult.ok) {
    fail('Executive summary build failed.');
    info('Run npm run build:exec-summary for full diagnostics.');
  } else {
    ok('Executive summary generated');
    info(`Executive summary: ${path.relative(ROOT, EXEC_PAGE)}`);
  }

  // ── Summary ───────────────────────────────────────────────────────────────

  const totalSec = ((Date.now() - runStart) / 1000).toFixed(0);
  const allOk    = Object.values(results).every(Boolean);

  console.log(`\n${DLINE}`);
  console.log(`  Daily run complete in ${totalSec}s`);
  console.log(DLINE);

  console.log();
  console.log('  Results:');
  console.log(`  ${results.connection     ? '✓' : '✗'}  GHL connection`);
  console.log(`  ${results.fetch          ? '✓' : '✗'}  Live data fetched`);
  console.log(`  ${results.normalize      ? '✓' : '✗'}  GHL clients normalized`);
  console.log(`  ${results.metaNormalize  ? '✓' : '⚠'}  Meta data normalized`);
  console.log(`  ${results.intelligence   ? '✓' : '⚠'}  Client intelligence joined`);
  console.log(`  ${results.briefing       ? '✓' : '✗'}  Briefing generated`);
  console.log(`  ${results.decisions      ? '✓' : '⚠'}  Decision queue built`);
  console.log(`  ${results.problems       ? '✓' : '⚠'}  Problem queue built`);
  console.log(`  ${results.ui             ? '✓' : '✗'}  Live preview pages built`);
  console.log(`  ${results.execSummary    ? '✓' : '✗'}  Executive summary built`);

  if (results.ui || results.execSummary || results.decisions || results.problems) {
    console.log();
    console.log('  Review:');
    if (results.execSummary) console.log(`  →  ${path.relative(ROOT, EXEC_PAGE)}`);
    if (results.problems)    console.log(`  →  ${path.relative(ROOT, PROBLEM_PAGE)}`);
    if (results.decisions)   console.log(`  →  ${path.relative(ROOT, DECISION_PAGE)}`);
    if (results.ui)          console.log(`  →  ${path.relative(ROOT, BRIEFING_PAGE)}`);
    if (results.ui)          console.log(`  →  ${path.relative(ROOT, DASHBOARD_PAGE)}`);
  }

  console.log();
  console.log(`  ${DLINE}`);
  console.log('  ⚠  HUMAN REVIEW REQUIRED');
  console.log(`  ${DLINE}`);
  console.log('  No actions have been taken in GHL, Meta, or any live system.');
  console.log('  All data is read-only. All generated files are local and gitignored.');
  console.log();
  console.log('  Next steps:');
  console.log('  1. Open the executive summary for a clean portfolio view');
  console.log('  2. Open the problem queue — review drafts and approve actions');
  console.log('  3. Open the decision queue — work through urgent + high items');
  console.log('  4. Open the live briefing for full AI-drafted risk analysis');
  console.log('  5. Open the client dashboard for per-client detail');
  console.log('  6. Review and approve all items before acting in GHL');
  console.log('  7. AgencyOS is read-only — act in GHL, not in AgencyOS');
  console.log(`\n${DLINE}\n`);

  // Open pages in browser (macOS only)
  if (results.ui || results.execSummary || results.decisions || results.problems) {
    openPages();
  }

  if (!allOk) process.exit(1);
}

main().catch(err => {
  console.error(`\n  Fatal error: ${err.message}\n`);
  process.exit(1);
});
