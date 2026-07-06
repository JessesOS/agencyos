/**
 * build-client-source-of-truth.js
 *
 * Builds the Client Source-of-Truth Review page — a table of every Scale
 * client showing what AgencyOS actually knows about them, where each fact
 * came from, and what's confirmed vs. inferred vs. missing. This is the
 * cleanup cockpit for the data-quality gaps this sprint surfaces.
 *
 * Usage:
 *   node scripts/build-client-source-of-truth.js
 *
 * Input:
 *   data/live/client-intelligence.normalized.json (required)
 *
 * Output:
 *   app/generated/client-source-of-truth-review.html  [gitignored]
 *
 * SAFETY: read-only. Reads a local file only. No API calls, no writeback,
 * no CRM mutation, no campaign changes, no messages sent.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const INTELLIGENCE_PATH = path.join(ROOT, 'data', 'live', 'client-intelligence.normalized.json');
const OUTPUT_PATH       = path.join(ROOT, 'app', 'generated', 'client-source-of-truth-review.html');

function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── Friendly labels for the enum-ish status fields ────────────────────────

const CHANNEL_LABELS = {
  meta_and_google: 'Meta + Google',
  meta_only: 'Meta',
  google_only: 'Google',
  none: 'None',
};

const META_STATUS_LABELS = {
  not_required: 'Not required',
  mapped: 'Mapped',
  no_campaigns_returned: 'No campaigns returned',
  missing_ad_account: 'Missing ad account',
  page_access_only: 'Page access only',
  pending: 'Pending',
};

const GOOGLE_STATUS_LABELS = {
  not_required: 'Not required',
  mapped: 'Mapped',
  missing_customer_id: 'Missing customer ID',
  pending: 'Pending (no live connection)',
};

function statusColour(status, kind) {
  const good = new Set(['not_required', 'mapped']);
  const bad = new Set(['missing_ad_account', 'missing_customer_id']);
  if (good.has(status)) return 'var(--green)';
  if (bad.has(status)) return 'var(--red)';
  return 'var(--yellow)'; // pending, no_campaigns_returned, page_access_only
}

function contactSourceLabel(client) {
  if (client.relationship_contact_available) return 'Confirmed';
  if (client.contact_activity_available === false) return 'Unavailable — proxy only';
  return 'Proxy only';
}

function dataConfidenceColour(conf) {
  if (conf === 'high') return 'var(--green)';
  if (conf === 'medium') return 'var(--yellow)';
  if (conf === 'low') return 'var(--orange)';
  return 'var(--text-muted)';
}

const SOURCE_HEALTH_LABELS = {
  healthy: 'Healthy',
  partial: 'Partial',
  needs_verification: 'Needs verification',
  missing_critical_source: 'Missing critical source',
  proxy_only: 'Proxy only',
};

function sourceHealthColour(health) {
  if (health === 'healthy') return 'var(--green)';
  if (health === 'partial') return 'var(--yellow)';
  if (health === 'proxy_only') return 'var(--yellow)';
  if (health === 'needs_verification') return 'var(--orange)';
  if (health === 'missing_critical_source') return 'var(--red)';
  return 'var(--text-muted)';
}

function mappingConfidenceColour(conf) {
  if (conf === 'high') return 'var(--green)';
  if (conf === 'medium') return 'var(--yellow)';
  if (conf === 'low') return 'var(--orange)';
  return 'var(--text-muted)'; // unverified
}

// ── Table row ──────────────────────────────────────────────────────────────

function buildRow(client) {
  const channelLabel = CHANNEL_LABELS[client.channel_coverage] || client.channel_coverage || '—';
  const metaLabel = META_STATUS_LABELS[client.meta_status] || client.meta_status || '—';
  const googleLabel = GOOGLE_STATUS_LABELS[client.google_status] || client.google_status || '—';
  const missing = (client.missing_data || []).join(', ') || '—';
  const verification = (client.verification_required || []);
  const confidence = client.data_confidence || client.client_confidence || 'unknown';
  const sourceHealthLabel = SOURCE_HEALTH_LABELS[client.source_health] || client.source_health || '—';
  const mappingConfidence = client.mapping_confidence || 'unverified';

  return `
  <tr>
    <td class="tname">
      ${esc(client.client_name)}
      ${client.company && client.company !== client.client_name ? `<div class="sub">${esc(client.company)}</div>` : ''}
    </td>
    <td>${esc(client.service_package || '—')}</td>
    <td class="mono">${esc(client.ghl_opportunity_id || '—')}</td>
    <td>${esc(client.ghl_stage || client.stage || '—')}</td>
    <td>${esc(channelLabel)}</td>
    <td><span style="color:${statusColour(client.meta_status)};font-weight:600;">${esc(metaLabel)}</span></td>
    <td><span style="color:${statusColour(client.google_status)};font-weight:600;">${esc(googleLabel)}</span></td>
    <td>${esc(contactSourceLabel(client))}</td>
    <td><span style="color:${sourceHealthColour(client.source_health)};font-weight:700;font-size:11px;">${esc(sourceHealthLabel)}</span></td>
    <td><span style="color:${dataConfidenceColour(confidence)};font-weight:700;text-transform:uppercase;font-size:10px;">${esc(confidence)}</span></td>
    <td><span style="color:${mappingConfidenceColour(mappingConfidence)};font-weight:700;text-transform:uppercase;font-size:10px;">${esc(mappingConfidence)}</span></td>
    <td class="small">${esc(missing)}</td>
    <td class="small">${
      verification.length > 0
        ? `<ul class="verify-list">${verification.map(v => `<li>${esc(v)}</li>`).join('')}</ul>`
        : '<span style="color:var(--muted);">None</span>'
    }</td>
    <td class="small">${esc(client.recommended_focus || '—')}</td>
  </tr>`;
}

function main() {
  console.log('\n🔍 AgencyOS — Build Client Source-of-Truth Review');

  if (!fs.existsSync(INTELLIGENCE_PATH)) {
    console.error(`❌ Client intelligence file not found: ${path.relative(ROOT, INTELLIGENCE_PATH)}`);
    console.error('   Run: npm run intelligence:build\n');
    process.exit(1);
  }

  const data = JSON.parse(fs.readFileSync(INTELLIGENCE_PATH, 'utf8'));
  const clients = data.clients || [];
  console.log(`✓  Loaded ${clients.length} client(s) from client-intelligence.normalized.json`);

  const needsVerification = clients.filter(c => (c.verification_required || []).length > 0);
  const lowConfidence = clients.filter(c => (c.data_confidence || c.client_confidence) !== 'high');

  console.log(`   ${needsVerification.length} client(s) with at least one open verification item`);
  console.log(`   ${lowConfidence.length} client(s) below high data confidence`);

  const rows = clients.map(buildRow).join('');

  const html = `<!DOCTYPE html>
<html lang="en" data-theme="current">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AgencyOS — Client Source-of-Truth Review</title>
  <link rel="stylesheet" href="../theme/agencyos-theme.css" />
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #0d0f14; --surface: #161a23; --surface-2: #1e2330; --surface-3: #252b3a;
      --border: #2a3047; --accent: #4f7cff; --accent-dim: rgba(79,124,255,0.12);
      --green: #22c55e; --yellow: #f59e0b; --red: #ef4444; --orange: #f97316;
      --text: #e2e8f0; --text-muted: #64748b; --text-dim: #94a3b8; --muted: #64748b;
      --font: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }
    body { background: var(--bg); color: var(--text); font-family: var(--font); font-size: 14px; line-height: 1.5; }
    .wrap { max-width: 1500px; margin: 0 auto; padding: 24px 28px 60px; }
    .agencyos-nav { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 10px; }
    .agencyos-nav a { font-size: 11px; font-weight: 600; color: var(--text-dim); text-decoration: none; padding: 5px 10px; border-radius: 6px; background: var(--surface); border: 1px solid var(--border); }
    .agencyos-nav a:hover { color: var(--text); border-color: var(--accent); }
    .agencyos-nav a.current { color: var(--accent); border-color: var(--accent); background: var(--accent-dim); }
    .agencyos-live-tag { font-size: 11px; font-weight: 700; color: var(--green); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 18px; }
    .header { margin-bottom: 18px; }
    .header h1 { font-size: 22px; font-weight: 800; margin-bottom: 6px; }
    .header p { font-size: 12.5px; color: var(--text-dim); max-width: 780px; }
    .banner { background: rgba(79,124,255,0.08); border: 1px solid rgba(79,124,255,0.25); border-radius: 8px; padding: 10px 16px; margin-bottom: 20px; font-size: 12px; color: var(--text-dim); }
    .banner strong { color: var(--accent); }
    .stat-row { display: flex; gap: 12px; margin-bottom: 20px; flex-wrap: wrap; }
    .stat { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 10px 16px; }
    .stat .val { font-size: 20px; font-weight: 800; }
    .stat .lbl { font-size: 10px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; }
    .table-wrap { overflow-x: auto; background: var(--surface); border: 1px solid var(--border); border-radius: 10px; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; min-width: 1400px; }
    th { text-align: left; padding: 10px 12px; font-size: 10px; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-muted); background: var(--surface-2); border-bottom: 1px solid var(--border); white-space: nowrap; position: sticky; top: 0; }
    td { padding: 10px 12px; border-bottom: 1px solid var(--border); vertical-align: top; color: var(--text-dim); }
    tr:last-child td { border-bottom: none; }
    tr:hover td { background: var(--surface-2); }
    .tname { color: var(--text); font-weight: 700; white-space: nowrap; }
    .sub { font-size: 10.5px; color: var(--text-muted); font-weight: 400; margin-top: 2px; }
    .mono { font-family: 'SF Mono', Menlo, monospace; font-size: 10.5px; }
    .small { font-size: 11px; max-width: 220px; }
    .verify-list { margin: 0; padding-left: 14px; }
    .verify-list li { margin-bottom: 3px; color: var(--yellow); }
    .legend { margin-top: 20px; font-size: 11px; color: var(--text-muted); }
    .legend strong { color: var(--text-dim); }
  </style>
</head>
<body>
  <div class="wrap">
    <nav class="agencyos-nav">
      <a href="../demo.html">Home</a>
      <a href="executive-summary.html">Executive</a>
      <a href="live-client-command-center.html">Clients</a>
      <a href="decision-queue.html">Decisions</a>
      <a href="problem-queue.html">Problems</a>
      <a href="live-briefing.html">Briefing</a>
      <a href="../live-data-status.html">Data Status</a>
      <a href="agent-jobs.html">Jobs</a>
      <a href="client-source-of-truth-review.html" class="current">Source of Truth</a>
    </nav>
    <div class="agencyos-live-tag">⚡ Live local generated from read-only GHL/Meta/Google data.</div>

    <div class="header">
      <h1>Client Source-of-Truth Review</h1>
      <p>Verify client mappings, channel coverage, contact-source confidence, and missing data before trusting downstream Decision Queue, Problem Queue, or Executive Summary output. This is the cleanup cockpit — every row shows what AgencyOS actually knows about a client, what it's guessing, and what still needs a human to check in GHL or Meta/Google Business Manager.</p>
    </div>

    <div class="banner">
      <strong>Read-only.</strong> This page reports on existing normalized data only. It does not fetch anything live, write to GHL/Meta/Google, or send any message. See <a href="../../docs/client-source-of-truth-hardening.md" style="color:var(--accent);">docs/client-source-of-truth-hardening.md</a> for the full model.
    </div>

    <div class="stat-row">
      <div class="stat"><div class="val">${clients.length}</div><div class="lbl">Clients reviewed</div></div>
      <div class="stat"><div class="val" style="color:var(--yellow);">${needsVerification.length}</div><div class="lbl">Need verification</div></div>
      <div class="stat"><div class="val" style="color:var(--orange);">${lowConfidence.length}</div><div class="lbl">Below high confidence</div></div>
    </div>

    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Client</th>
            <th>Package</th>
            <th>GHL Opportunity</th>
            <th>Stage</th>
            <th>Channels</th>
            <th>Meta Status</th>
            <th>Google Status</th>
            <th>Contact Source</th>
            <th>Source Health</th>
            <th>Data Confidence</th>
            <th>Mapping Confidence</th>
            <th>Missing Data</th>
            <th>Verification Needed</th>
            <th>Recommended Fix</th>
          </tr>
        </thead>
        <tbody>${rows || '<tr><td colspan="14" style="text-align:center;color:var(--muted);padding:24px;">No clients loaded.</td></tr>'}</tbody>
      </table>
    </div>

    <div class="legend">
      <strong>Contact Source:</strong> "Confirmed" would mean a verified contact-activity source exists (not yet possible — no such fetch layer exists). "Unavailable — proxy only" means AgencyOS only has <code>opportunity_last_updated</code>, which is not the same as verified contact.<br>
      <strong>Source Health:</strong> at-a-glance trustworthiness of the whole record, most severe first — <code>missing_critical_source</code> (no channel mapping, or a required account ID is missing entirely) → <code>needs_verification</code> (a specific non-contact gap needs a human check) → <code>proxy_only</code> (the only open gap is the contact-activity proxy) → <code>partial</code> (minor optional data missing) → <code>healthy</code>.<br>
      <strong>Data Confidence:</strong> mirrors the GHL normalizer's record confidence (identity + stage + owner + MRR + a date signal = high). Low/medium means some of those are missing — treat downstream risk claims for that client with extra caution.<br>
      <strong>Mapping Confidence:</strong> specifically about the client-to-system mapping, not the client's business health — scored across GHL opportunity confidence, service package, channel coverage, and Meta/Google account mapping (only counting the channels that actually apply to this client). <code>unverified</code> means no local channel-map entry exists at all.
    </div>
  </div>
</body>
</html>
`;

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, html, 'utf8');

  console.log(`✓  Written: ${path.relative(ROOT, OUTPUT_PATH)}`);
  console.log('\n⚠️  This file contains live client data and is gitignored — do not commit or share.\n');
  console.log('✅ Client Source-of-Truth Review build complete.\n');
}

main();
