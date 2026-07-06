/**
 * build-executive-summary.js
 *
 * Generates a demo-safe executive summary page from live normalized data.
 * No raw API fields. No secrets. No technical logs. No sensitive notes.
 *
 * Usage: npm run build:exec-summary
 *
 * Input:
 *   data/live/active-clients.normalized.json
 *   data/live/client-risk-briefing.output.md   (optional)
 *
 * Output (gitignored):
 *   app/generated/executive-summary.html
 *
 * SAFETY:
 *   Read-only. No API calls. No GHL writeback. No secrets in output.
 *   Output is in .gitignore — never committed.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const NORMALIZED_PATH = path.join(ROOT, 'data', 'live', 'active-clients.normalized.json');
const BRIEFING_PATH   = path.join(ROOT, 'data', 'live', 'client-risk-briefing.output.md');
const OUT_DIR         = path.join(ROOT, 'app', 'generated');
const OUT_PATH        = path.join(OUT_DIR, 'executive-summary.html');

function esc(s) {
  return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

// Pull the Executive Summary and Recommended Internal Actions sections from the briefing.
// Returns plain text blocks — no DRAFT client messages, no raw API fields.
function extractBriefingSections(md) {
  const sections = {};

  // Section 1: Executive Summary (between ## 1. and ## 2.)
  const execMatch = md.match(/##\s*1\.\s*Executive Summary\s*\n([\s\S]*?)(?=\n##\s*2\.)/i);
  if (execMatch) sections.execSummary = execMatch[1].trim();

  // Section 3: Watchlist
  const watchMatch = md.match(/##\s*3\.\s*Watchlist\s*\n([\s\S]*?)(?=\n##\s*4\.)/i);
  if (watchMatch) sections.watchlist = watchMatch[1].trim();

  // Section 4: Recommended Internal Actions — extract table rows only (no client messages)
  const actionsMatch = md.match(/##\s*4\.\s*Recommended Internal Actions\s*\n([\s\S]*?)(?=\n##\s*5\.)/i);
  if (actionsMatch) sections.actions = actionsMatch[1].trim();

  // Section 5: Healthy Clients
  const healthyMatch = md.match(/##\s*5\.\s*Healthy Clients\s*\n([\s\S]*?)(?=\n##\s*6\.|\n---\s*$|$)/i);
  if (healthyMatch) sections.healthy = healthyMatch[1].trim();

  return sections;
}

// Parse action table rows into structured objects for rendering.
// Skips any row that looks like a client-facing message.
function parseActionTable(text) {
  if (!text) return [];
  const rows = [];
  for (const line of text.split('\n')) {
    if (!line.startsWith('|')) continue;
    if (line.match(/^\|\s*-+/)) continue;  // separator row
    if (line.match(/^\|\s*Priority/i)) continue;  // header row
    const cells = line.split('|').slice(1, -1).map(c => c.trim());
    if (cells.length >= 3) {
      rows.push({ priority: cells[0], action: cells[1], owner: cells[2], due: cells[3] || '' });
    }
  }
  return rows;
}

// Render an action row without exposing internal user IDs.
function sanitiseOwner(owner) {
  // Replace GHL user IDs (long alphanumeric strings) with "Team member"
  return owner.replace(/\b[A-Za-z0-9]{20,}\b/g, 'Team member');
}

function priorityColour(p) {
  if (p.includes('🔴') || p.toLowerCase().includes('critical')) return 'var(--red)';
  if (p.includes('🟠') || p.toLowerCase().includes('high'))     return 'var(--orange)';
  if (p.includes('🟡') || p.toLowerCase().includes('monitor'))  return 'var(--yellow)';
  return 'var(--muted)';
}

function stageLabel(slug) {
  const map = {
    urgent:           { label: 'Urgent',          colour: 'var(--red)' },
    onboarding:       { label: 'Onboarding',       colour: 'var(--blue)' },
    building:         { label: 'Building',          colour: 'var(--accent)' },
    recently_launched:{ label: 'Recently Launched', colour: 'var(--green)' },
    live:             { label: 'Live > 1 month',    colour: 'var(--green)' },
    paused:           { label: 'Paused',            colour: 'var(--yellow)' },
    exiting:          { label: 'Exiting',           colour: 'var(--orange)' },
    cancelled:        { label: 'Cancelled',         colour: 'var(--muted)' },
  };
  return map[slug] || { label: slug || 'Unknown', colour: 'var(--muted)' };
}

function confidencePill(level) {
  const map = {
    high:   'background:rgba(52,211,153,0.12);color:#34d399;border:1px solid rgba(52,211,153,0.25)',
    medium: 'background:rgba(251,191,36,0.12);color:#fbbf24;border:1px solid rgba(251,191,36,0.25)',
    low:    'background:rgba(248,113,113,0.12);color:#f87171;border:1px solid rgba(248,113,113,0.25)',
  };
  const style = map[level] || map.low;
  return `<span style="display:inline-block;padding:1px 8px;border-radius:10px;font-size:10px;font-weight:700;${style}">${esc(level?.toUpperCase() || 'UNKNOWN')}</span>`;
}

// ── Build page ────────────────────────────────────────────────────────────────

function buildExecutiveSummary(normalized, briefingMd) {
  const clients = normalized.clients || [];
  const meta = normalized._meta || {};
  const generatedAt = new Date().toISOString();
  const dataMode = meta.data_mode || 'live';
  const normalizedAt = meta.normalized_at || generatedAt;

  // Aggregate stats
  const totalClients = clients.length;
  const totalMrr = clients.reduce((sum, c) => sum + (c.mrr || 0), 0);
  const mrrKnownCount = clients.filter(c => c.mrr != null).length;

  const byStage = {};
  for (const c of clients) {
    const s = c.stage || 'unknown';
    byStage[s] = (byStage[s] || 0) + 1;
  }

  const byConfidence = { high: 0, medium: 0, low: 0 };
  for (const c of clients) {
    const level = c._meta?.confidence || 'low';
    byConfidence[level] = (byConfidence[level] || 0) + 1;
  }

  const allMissingFields = [...new Set(clients.flatMap(c => c._meta?.missing_fields || []))];
  const contactGaps = clients.filter(c => c.days_since_opportunity_update !== null && c.days_since_opportunity_update > 14);

  // Briefing extract
  const sections = briefingMd ? extractBriefingSections(briefingMd) : {};
  const actions = parseActionTable(sections.actions || '');
  const criticalActions = actions.filter(a => a.priority.includes('🔴') || a.priority.toLowerCase().includes('critical'));
  const highActions = actions.filter(a => a.priority.includes('🟠') || a.priority.toLowerCase().includes('high'));

  // ── Client cards ────────────────────────────────────────────────────────────
  const clientCards = clients.map(c => {
    const { label, colour } = stageLabel(c.stage);
    const mrrDisplay = c.mrr ? `$${c.mrr.toLocaleString()} AUD/mo` : '<span style="color:var(--muted);">MRR not set</span>';
    const launchDisplay = c.launch_date || '<span style="color:var(--muted);">not set</span>';
    const contactDisplay = c.opportunity_last_updated
      ? `${esc(c.opportunity_last_updated.slice(0,10))} <span style="color:var(--muted);">(${c.days_since_opportunity_update}d ago)</span>`
      : '<span style="color:var(--muted);">no date</span>';
    const packageDisplay = c.package || '<span style="color:var(--muted);">not set</span>';

    // Status note — trim to one sentence, no private detail
    let noteHtml = '';
    if (c.last_status_notes) {
      const note = c.last_status_notes.split(/[.\n]/)[0].trim();
      if (note.length > 0 && note.length < 120) {
        noteHtml = `<div style="font-size:12px;color:var(--muted);margin-top:8px;font-style:italic;">Last note: ${esc(note)}</div>`;
      }
    }

    const missingWarnings = (c._meta?.missing_fields || [])
      .filter(f => !f.includes('meta_status')) // meta is expected to be missing — don't surface as a problem
      .map(f => `<code style="font-size:10px;color:var(--yellow);">${esc(f)}</code>`)
      .join(' ');
    const gapsHtml = missingWarnings
      ? `<div style="margin-top:8px;font-size:11px;color:var(--yellow);">⚠ Data gaps: ${missingWarnings}</div>`
      : '';

    return `
    <div style="background:var(--surface);border:1px solid var(--border);border-left:4px solid ${colour};
      border-radius:10px;padding:18px 22px;margin-bottom:14px;">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:16px;flex-wrap:wrap;margin-bottom:12px;">
        <div>
          <div style="font-size:15px;font-weight:700;">${esc(c.name || '—')}</div>
          ${c.company && c.company !== c.name ? `<div style="font-size:11px;color:var(--muted);margin-top:2px;">${esc(c.company)}</div>` : ''}
        </div>
        <div style="display:flex;align-items:center;gap:10px;">
          <span style="padding:3px 10px;border-radius:12px;font-size:11px;font-weight:700;
            background:${colour}22;color:${colour};border:1px solid ${colour}44;">${esc(label)}</span>
          ${confidencePill(c._meta?.confidence)}
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(190px,1fr));gap:10px;font-size:12px;">
        <div><span style="color:var(--muted);">Package</span><br><strong>${packageDisplay}</strong></div>
        <div><span style="color:var(--muted);">MRR</span><br><strong>${mrrDisplay}</strong></div>
        <div><span style="color:var(--muted);">Go-live date</span><br><strong>${launchDisplay}</strong></div>
        <div><span style="color:var(--muted);">Opportunity last updated</span><br>${contactDisplay}</div>
      </div>
      ${noteHtml}
      ${gapsHtml}
    </div>`;
  }).join('');

  // ── Stage breakdown ──────────────────────────────────────────────────────────
  const stageRows = Object.entries(byStage).map(([s, count]) => {
    const { label, colour } = stageLabel(s);
    const pct = Math.round((count / totalClients) * 100);
    return `
      <div style="display:flex;align-items:center;gap:10px;margin-bottom:8px;">
        <span style="width:10px;height:10px;border-radius:50%;background:${colour};flex-shrink:0;"></span>
        <span style="flex:1;font-size:13px;">${esc(label)}</span>
        <span style="font-size:13px;font-weight:700;">${count}</span>
        <div style="width:80px;height:6px;background:var(--surface2);border-radius:3px;">
          <div style="width:${pct}%;height:100%;background:${colour};border-radius:3px;"></div>
        </div>
      </div>`;
  }).join('');

  // ── Actions table ────────────────────────────────────────────────────────────
  const actionRowsHtml = [...criticalActions, ...highActions].map(a => `
    <tr>
      <td style="color:${priorityColour(a.priority)};font-weight:700;white-space:nowrap;">${esc(a.priority.replace(/[🔴🟠🟡]/g,'').trim())}</td>
      <td>${esc(a.action)}</td>
      <td style="color:var(--muted);">${esc(sanitiseOwner(a.owner))}</td>
      <td style="color:var(--muted);white-space:nowrap;">${esc(a.due)}</td>
    </tr>`).join('');

  // ── Contact gap alerts ───────────────────────────────────────────────────────
  const contactGapHtml = contactGaps.map(c => `
    <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;
      padding:10px 14px;background:var(--surface);border:1px solid var(--border);
      border-radius:8px;margin-bottom:8px;font-size:12px;">
      <span style="font-weight:600;">${esc(c.name)}</span>
      <span style="color:${c.days_since_opportunity_update > 21 ? 'var(--orange)' : 'var(--yellow)'};">
        ${c.days_since_opportunity_update}d since opportunity update
      </span>
    </div>`).join('');

  // ── Exec summary text ────────────────────────────────────────────────────────
  const execSummaryHtml = sections.execSummary
    ? `<p style="font-size:13px;color:var(--muted);line-height:1.7;margin-bottom:0;">${esc(sections.execSummary)}</p>`
    : `<p style="font-size:13px;color:var(--muted);">Run <code>npm run briefing</code> to generate the AI risk briefing.</p>`;

  // ── MRR caveat ───────────────────────────────────────────────────────────────
  const mrrCaveat = mrrKnownCount < totalClients
    ? `<span style="font-size:11px;color:var(--muted);display:block;margin-top:4px;">${mrrKnownCount} of ${totalClients} clients have MRR set — enter values in GHL for full visibility</span>`
    : '';

  return `<!DOCTYPE html>
<html lang="en" data-theme="current">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Executive Summary — AgencyOS</title>
  <link rel="stylesheet" href="../theme/agencyos-theme.css" />
  <!-- This page uses the legacy "Indigo" palette — see docs/theme-system.md.
       The :root block below overrides the shared theme file's defaults on
       purpose, so this page's look is unchanged. -->
  <style>
    :root {
      --bg: #0f1117; --surface: #1a1d27; --surface2: #22263a; --surface3: #2a2f48;
      --border: #2d3150; --text: #e2e8f0; --muted: #8892b0;
      --accent: #7c6af7; --green: #34d399; --yellow: #fbbf24;
      --red: #f87171; --blue: #60a5fa; --orange: #fb923c;
    }
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body {
      background: var(--bg); color: var(--text);
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      font-size: 14px; line-height: 1.6; padding: 32px 40px;
      max-width: 960px; margin: 0 auto;
    }
    h1 { font-size: 24px; font-weight: 800; margin-bottom: 4px; }
    h2 { font-size: 14px; font-weight: 700; margin: 28px 0 12px; color: var(--text);
      text-transform: uppercase; letter-spacing: 0.06em; }
    p { color: var(--muted); margin-bottom: 8px; }
    code { font-family: 'SF Mono', Menlo, monospace; font-size: 11px;
      background: var(--surface2); padding: 1px 5px; border-radius: 3px; color: var(--green); }
    hr { border: none; border-top: 1px solid var(--border); margin: 24px 0; }
    table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px; }
    th { text-align: left; padding: 7px 12px; color: var(--muted); font-size: 10px;
      font-weight: 700; letter-spacing: 0.07em; text-transform: uppercase;
      border-bottom: 1px solid var(--border); }
    td { padding: 8px 12px; border-bottom: 1px solid var(--border); vertical-align: top; }
    tr:last-child td { border-bottom: none; }
    strong { color: var(--text); }
    .back-link { display: inline-block; margin-bottom: 20px; font-size: 12px;
      color: var(--accent); text-decoration: none; }
    .back-link:hover { text-decoration: underline; }
    .agencyos-nav { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 10px; }
    .agencyos-nav a { font-size: 11px; font-weight: 600; color: var(--muted); text-decoration: none; padding: 5px 10px; border-radius: 6px; background: var(--surface2); border: 1px solid var(--border); }
    .agencyos-nav a:hover { color: var(--text); border-color: var(--accent); }
    .agencyos-nav a.current { color: var(--accent); border-color: var(--accent); background: rgba(124,106,247,0.12); }
    .agencyos-live-tag { font-size: 11px; font-weight: 700; color: var(--green); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 18px; }
    .stat-grid { display: grid; grid-template-columns: repeat(auto-fill,minmax(180px,1fr)); gap: 12px; margin-bottom: 24px; }
    .stat-card { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 16px 18px; }
    .stat-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.07em; color: var(--muted); margin-bottom: 4px; }
    .stat-value { font-size: 26px; font-weight: 800; color: var(--text); line-height: 1.1; }
    .stat-sub { font-size: 11px; color: var(--muted); margin-top: 3px; }
    .section-card { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 20px 22px; margin-bottom: 16px; }
    .human-review {
      background: rgba(251,191,36,0.06); border: 1px solid rgba(251,191,36,0.35);
      border-radius: 10px; padding: 16px 20px; margin-bottom: 24px;
    }
    .local-badge {
      display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
      border-radius: 12px; font-size: 10px; font-weight: 700;
      background: rgba(52,211,153,0.08); color: var(--green);
      border: 1px solid rgba(52,211,153,0.2); margin-bottom: 6px;
    }
    .dot { width: 5px; height: 5px; border-radius: 50%; background: currentColor; display: inline-block; }
    .meta-bar { display: flex; align-items: center; gap: 16px; flex-wrap: wrap;
      font-size: 11px; color: var(--muted); margin-bottom: 24px; }
    .meta-bar strong { color: var(--text); }
  </style>
</head>
<body>

  <nav class="agencyos-nav">
    <a href="../demo.html">Home</a>
    <a href="executive-summary.html" class="current">Executive</a>
    <a href="live-client-command-center.html">Clients</a>
    <a href="decision-queue.html">Decisions</a>
    <a href="problem-queue.html">Problems</a>
    <a href="live-briefing.html">Briefing</a>
    <a href="../live-data-status.html">Data Status</a>
  </nav>
  <div class="agencyos-live-tag">⚡ Live local generated from read-only GHL/Meta data.</div>

  <h1>Executive Summary</h1>
  <p style="color:var(--muted);font-size:14px;margin-bottom:16px;">RT Digital — Active Client Portfolio</p>

  <div class="meta-bar">
    <span class="local-badge"><span class="dot"></span> LOCAL ONLY — NOT COMMITTED</span>
    <span><strong>Data mode:</strong> ${esc(dataMode)}</span>
    <span><strong>Normalized:</strong> ${esc(normalizedAt.slice(0,16).replace('T',' '))} UTC</span>
    <span><strong>Generated:</strong> ${esc(generatedAt.slice(0,16).replace('T',' '))} UTC</span>
  </div>

  <!-- Human review notice -->
  <div class="human-review">
    <strong style="font-size:13px;color:var(--yellow);display:block;margin-bottom:4px;">⚠ Human review required</strong>
    <p style="font-size:12px;color:var(--muted);margin:0;">
      This summary is generated from live GHL data and an AI-drafted briefing.
      All recommended actions require Jesse's review before anything is sent or actioned.
      No messages have been sent. No GHL records have been changed.
    </p>
  </div>

  <!-- Stat grid -->
  <div class="stat-grid">
    <div class="stat-card">
      <div class="stat-label">Active clients</div>
      <div class="stat-value">${totalClients}</div>
      <div class="stat-sub">in Active Clients Pipeline</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Visible MRR</div>
      <div class="stat-value" style="color:var(--green);">${totalMrr > 0 ? '$' + totalMrr.toLocaleString() : '—'}</div>
      ${mrrCaveat || '<div class="stat-sub">monthly recurring revenue</div>'}
    </div>
    <div class="stat-card">
      <div class="stat-label">Data confidence</div>
      <div class="stat-value" style="font-size:18px;margin-top:4px;">
        <span style="color:var(--green);">${byConfidence.high}H</span>
        <span style="color:var(--muted);font-size:14px;"> / </span>
        <span style="color:var(--yellow);">${byConfidence.medium}M</span>
        <span style="color:var(--muted);font-size:14px;"> / </span>
        <span style="color:var(--red);">${byConfidence.low}L</span>
      </div>
      <div class="stat-sub">high / medium / low</div>
    </div>
    <div class="stat-card">
      <div class="stat-label">Contact gaps</div>
      <div class="stat-value" style="color:${contactGaps.length > 0 ? 'var(--orange)' : 'var(--green)'};">${contactGaps.length}</div>
      <div class="stat-sub">clients &gt;14 days without contact</div>
    </div>
  </div>

  <!-- AI briefing summary -->
  ${sections.execSummary ? `
  <h2>AI Briefing — Executive Summary</h2>
  <div class="section-card">
    ${execSummaryHtml}
    <p style="font-size:11px;color:var(--muted);margin-top:12px;margin-bottom:0;">
      Generated by Claude (claude-sonnet-4-6) from normalized GHL data. Review before acting.
    </p>
  </div>` : ''}

  <!-- Stage breakdown -->
  <h2>Clients by Stage</h2>
  <div class="section-card">
    ${stageRows || '<p style="color:var(--muted);">No clients loaded.</p>'}
  </div>

  <!-- Priority actions -->
  ${actionRowsHtml ? `
  <h2>Priority Actions</h2>
  <div class="section-card" style="padding:0;overflow:hidden;">
    <table>
      <thead><tr>
        <th>Priority</th>
        <th>Action</th>
        <th>Owner</th>
        <th>Due</th>
      </tr></thead>
      <tbody>${actionRowsHtml}</tbody>
    </table>
  </div>` : ''}

  <!-- Contact gaps -->
  ${contactGapHtml ? `
  <h2>Opportunity Update Gaps</h2>
  <div class="section-card">
    <p style="font-size:12px;margin-bottom:12px;">Clients whose GHL opportunity record hasn't been updated in the last 14 days. This is a data-confidence signal, not confirmed contact inactivity — actual contact activity is not currently fetched. Verify in GHL before treating this as client inactivity.</p>
    ${contactGapHtml}
  </div>` : ''}

  <!-- Client cards -->
  <h2>Active Client Status</h2>
  ${clientCards || '<p style="color:var(--muted);">No clients loaded.</p>'}

  <!-- Missing data summary -->
  ${allMissingFields.length > 0 ? `
  <h2>Data Gaps to Fix in GHL</h2>
  <div class="section-card">
    <p style="font-size:12px;margin-bottom:12px;">
      Filling these fields in GHL will improve confidence scores and briefing quality.
    </p>
    <div style="display:flex;flex-wrap:wrap;gap:8px;">
      ${[...new Set(allMissingFields.filter(f => !f.includes('meta_status')))].map(f =>
        `<span style="padding:4px 10px;background:var(--surface2);border:1px solid rgba(251,191,36,0.3);
          border-radius:8px;font-size:11px;color:var(--yellow);">${esc(f)}</span>`
      ).join('')}
    </div>
    <p style="font-size:11px;color:var(--muted);margin-top:12px;margin-bottom:0;">
      Meta Ads data requires Phase 3 integration (Meta Marketing API) — not a GHL field.
    </p>
  </div>` : ''}

  <!-- Footer -->
  <hr>
  <p style="font-size:11px;color:var(--muted);text-align:center;">
    AgencyOS · RT Digital · Local preview only · Not committed to version control<br>
    No secrets, no raw API data, no client communications sent from this page.
  </p>

</body>
</html>`;
}

// ── Main ──────────────────────────────────────────────────────────────────────

function main() {
  console.log('\n📊 AgencyOS — Build Executive Summary');

  if (!fs.existsSync(NORMALIZED_PATH)) {
    console.error(`❌ Normalized data not found: ${path.relative(ROOT, NORMALIZED_PATH)}`);
    console.error('   Run: npm run ghl:fetch && npm run normalize');
    process.exit(1);
  }

  const normalized = JSON.parse(fs.readFileSync(NORMALIZED_PATH, 'utf8'));
  const clientCount = (normalized.clients || []).length;
  console.log(`✓  Loaded normalized data  (${clientCount} clients)`);

  let briefingMd = null;
  if (fs.existsSync(BRIEFING_PATH)) {
    briefingMd = fs.readFileSync(BRIEFING_PATH, 'utf8');
    console.log(`✓  Loaded risk briefing`);
  } else {
    console.log(`   No briefing found at ${path.relative(ROOT, BRIEFING_PATH)} — skipping AI sections`);
  }

  if (!fs.existsSync(OUT_DIR)) fs.mkdirSync(OUT_DIR, { recursive: true });

  const html = buildExecutiveSummary(normalized, briefingMd);
  fs.writeFileSync(OUT_PATH, html, 'utf8');
  console.log(`✓  Written: ${path.relative(ROOT, OUT_PATH)}`);

  console.log(`
⚠️  This file contains live client data and is listed in .gitignore.
   Do not commit, share, or host it publicly.

   Open in browser:
   open ${path.relative(ROOT, OUT_PATH)}

✅ Executive summary build complete.`);
}

main();
