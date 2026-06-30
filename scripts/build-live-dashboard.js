/**
 * build-live-dashboard.js
 *
 * Reads locally generated live data and produces HTML preview pages.
 * Pages are written to app/generated/ which is gitignored.
 *
 * Usage:
 *   npm run build:live-ui
 *   node scripts/build-live-dashboard.js
 *
 * Input files (all gitignored, local only):
 *   data/live/active-clients.normalized.json
 *   data/live/client-risk-briefing.output.md   (optional)
 *
 * Output files (gitignored — contain real client data):
 *   app/generated/live-briefing.html
 *   app/generated/live-client-command-center.html
 *
 * SAFETY:
 *   - Reads local files only — no API calls
 *   - Never includes tokens, keys, or secrets
 *   - Output folder is in .gitignore — never committed
 *   - Pages are clearly marked LIVE LOCAL PREVIEW
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

loadEnv({ path: path.join(ROOT, '.env') });

const INTELLIGENCE_PATH = path.join(ROOT, 'data', 'live', 'client-intelligence.normalized.json');
const NORMALIZED_PATH   = path.join(ROOT, 'data', 'live', 'active-clients.normalized.json');
const BRIEFING_PATH     = path.join(ROOT, 'data', 'live', 'client-risk-briefing.output.md');
const OUT_DIR           = path.join(ROOT, 'app', 'generated');

// ── Shared CSS ────────────────────────────────────────────────────────────────

const BASE_CSS = `
  :root {
    --bg: #0f1117; --surface: #1a1d27; --surface2: #22263a; --surface3: #2a2f48;
    --border: #2d3150; --text: #e2e8f0; --muted: #8892b0;
    --accent: #7c6af7; --green: #34d399; --yellow: #fbbf24;
    --red: #f87171; --blue: #60a5fa; --orange: #fb923c;
  }
  * { box-sizing: border-box; margin: 0; padding: 0; }
  body { background: var(--bg); color: var(--text);
    font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    font-size: 14px; line-height: 1.6; padding: 32px 40px; max-width: 1000px; margin: 0 auto; }
  h1 { font-size: 22px; font-weight: 700; margin-bottom: 4px; }
  h2 { font-size: 16px; font-weight: 700; margin: 24px 0 10px; color: var(--text); }
  h3 { font-size: 13px; font-weight: 700; margin: 16px 0 8px; color: var(--text); }
  p { color: var(--muted); margin-bottom: 8px; }
  code { font-family: 'SF Mono', Menlo, monospace; font-size: 12px; background: var(--surface2);
    padding: 1px 5px; border-radius: 3px; color: var(--green); }
  hr { border: none; border-top: 1px solid var(--border); margin: 20px 0; }
  ul { padding-left: 18px; margin-bottom: 8px; }
  li { color: var(--muted); margin-bottom: 3px; }
  table { width: 100%; border-collapse: collapse; font-size: 12px; margin-bottom: 16px; }
  th { text-align: left; padding: 7px 12px; color: var(--muted); font-size: 10px;
    font-weight: 600; letter-spacing: 0.06em; text-transform: uppercase;
    border-bottom: 1px solid var(--border); }
  td { padding: 7px 12px; border-bottom: 1px solid var(--border); vertical-align: top; }
  tr:last-child td { border-bottom: none; }
  strong { color: var(--text); }

  .live-banner {
    display: flex; align-items: center; gap: 12px; flex-wrap: wrap;
    background: rgba(52,211,153,0.06); border: 1px solid rgba(52,211,153,0.3);
    border-radius: 10px; padding: 12px 16px; margin-bottom: 20px; font-size: 12px;
  }
  .live-badge {
    display: inline-flex; align-items: center; gap: 6px; padding: 3px 10px;
    border-radius: 12px; font-size: 11px; font-weight: 700;
    background: rgba(52,211,153,0.12); color: var(--green);
    border: 1px solid rgba(52,211,153,0.25);
  }
  .dot { width: 6px; height: 6px; border-radius: 50%; background: currentColor; display: inline-block; }
  .meta-item { color: var(--muted); }
  .meta-item strong { color: var(--text); }
  .divider { color: var(--border); }

  .warning-banner {
    display: flex; align-items: flex-start; gap: 12px;
    background: rgba(251,191,36,0.06); border: 1px solid rgba(251,191,36,0.3);
    border-radius: 10px; padding: 14px 16px; margin-bottom: 24px;
  }
  .warning-banner .icon { font-size: 18px; flex-shrink: 0; }
  .warning-banner strong { font-size: 13px; display: block; margin-bottom: 2px; color: var(--yellow); }
  .warning-banner p { font-size: 12px; color: var(--muted); margin: 0; }

  .local-only-notice {
    background: rgba(124,106,247,0.06); border: 1px solid rgba(124,106,247,0.2);
    border-radius: 8px; padding: 10px 14px; font-size: 12px; color: var(--muted);
    margin-bottom: 20px;
  }
  .local-only-notice strong { color: var(--accent); }

  .page-header { margin-bottom: 24px; }
  .page-header p { color: var(--muted); font-size: 13px; margin-top: 4px; }

  .back-link { display: inline-block; margin-bottom: 20px; font-size: 12px;
    color: var(--accent); text-decoration: none; }
  .back-link:hover { text-decoration: underline; }
`;

// ── Minimal Markdown → HTML converter ────────────────────────────────────────
// Handles the output format produced by the Client Risk Agent.

function mdToHtml(md) {
  const lines = md.split('\n');
  const out = [];
  let inList = false;
  let inTable = false;
  let tableRowCount = 0;

  function closeList() { if (inList) { out.push('</ul>'); inList = false; } }
  function closeTable() { if (inTable) { out.push('</tbody></table>'); inTable = false; tableRowCount = 0; } }

  for (const rawLine of lines) {
    const line = rawLine;

    // Headings
    if (line.startsWith('### ')) {
      closeList(); closeTable();
      out.push(`<h3>${esc(line.slice(4))}</h3>`);
      continue;
    }
    if (line.startsWith('## ')) {
      closeList(); closeTable();
      out.push(`<h2>${esc(line.slice(3))}</h2>`);
      continue;
    }
    if (line.startsWith('# ')) {
      closeList(); closeTable();
      out.push(`<h1>${esc(line.slice(2))}</h1>`);
      continue;
    }

    // HR
    if (line.trim() === '---') {
      closeList(); closeTable();
      out.push('<hr>');
      continue;
    }

    // Table row
    if (line.trim().startsWith('|') && line.trim().endsWith('|')) {
      closeList();
      const cells = line.trim().slice(1, -1).split('|').map(c => c.trim());
      // Separator row (---|---)
      if (cells.every(c => /^[-:]+$/.test(c))) {
        if (!inTable) continue; // shouldn't happen, skip
        out.push('<tbody>');
        tableRowCount = 0;
        continue;
      }
      if (!inTable) {
        out.push('<table><thead><tr>');
        cells.forEach(c => out.push(`<th>${inline(c)}</th>`));
        out.push('</tr></thead>');
        inTable = true;
        tableRowCount = 0;
      } else {
        tableRowCount++;
        out.push('<tr>');
        cells.forEach(c => out.push(`<td>${inline(c)}</td>`));
        out.push('</tr>');
      }
      continue;
    }

    // List item
    if (line.match(/^[-*] /)) {
      closeTable();
      if (!inList) { out.push('<ul>'); inList = true; }
      out.push(`<li>${inline(line.slice(2))}</li>`);
      continue;
    }
    if (line.match(/^\d+\. /)) {
      closeTable();
      if (!inList) { out.push('<ol>'); inList = true; }
      out.push(`<li>${inline(line.replace(/^\d+\. /, ''))}</li>`);
      continue;
    }

    // Blank line
    if (line.trim() === '') {
      closeList(); closeTable();
      out.push('');
      continue;
    }

    // DRAFT warning line — highlight it
    if (line.includes('⚠️ DRAFT') || line.includes('REQUIRES HUMAN APPROVAL')) {
      closeList(); closeTable();
      out.push(`<p style="color:var(--yellow);font-weight:600;background:rgba(251,191,36,0.06);border:1px solid rgba(251,191,36,0.2);border-radius:6px;padding:8px 12px;margin:8px 0;">${inline(line)}</p>`);
      continue;
    }

    // Regular paragraph line
    closeTable();
    out.push(`<p>${inline(line)}</p>`);
  }

  closeList();
  closeTable();
  return out.join('\n');
}

function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

function inline(s) {
  return esc(s)
    .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
    .replace(/`(.+?)`/g, '<code>$1</code>')
    .replace(/\*(.+?)\*/g, '<em>$1</em>');
}

// ── Health score colour ───────────────────────────────────────────────────────

function scoreColour(score) {
  if (score === null || score === undefined) return 'var(--muted)';
  if (score >= 75) return 'var(--green)';
  if (score >= 50) return 'var(--yellow)';
  return 'var(--red)';
}

function confidenceBadge(level) {
  const colours = { high: 'var(--green)', medium: 'var(--yellow)', low: 'var(--red)' };
  const c = colours[level] || 'var(--muted)';
  return `<span style="font-size:10px;font-weight:700;color:${c};text-transform:uppercase;letter-spacing:0.05em;">${level || 'unknown'}</span>`;
}

// ── Generate live-briefing.html ───────────────────────────────────────────────

function buildBriefingPage(normalized, briefingMd, generatedAt) {
  const meta = normalized._meta || {};
  const dataMode = meta.data_mode || 'unknown';
  const recordCount = meta.record_count || 0;
  const normalizedAt = meta.normalized_at ? new Date(meta.normalized_at).toLocaleString('en-AU') : 'unknown';

  const hasBriefing = !!briefingMd;
  const briefingHtml = hasBriefing ? mdToHtml(briefingMd) : `<p style="color:var(--muted);">No briefing file found at <code>data/live/client-risk-briefing.output.md</code>. Run <code>npm run briefing</code> to generate one.</p>`;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Live Briefing — AgencyOS</title>
  <style>${BASE_CSS}
    .briefing-body { background: var(--surface); border: 1px solid var(--border);
      border-radius: 10px; padding: 24px 28px; }
    .briefing-body h2 { border-bottom: 1px solid var(--border); padding-bottom: 8px; margin-bottom: 16px; }
  </style>
</head>
<body>

  <a class="back-link" href="../briefings.html">← Back to Briefings (demo)</a>

  <div class="page-header">
    <h1>Live Client Risk Briefing</h1>
    <p>Generated from live GHL Active Clients Pipeline data. Local only — not committed to git.</p>
  </div>

  <!-- Live banner -->
  <div class="live-banner">
    <span class="live-badge"><span class="dot"></span> LIVE LOCAL PREVIEW</span>
    <span class="divider">·</span>
    <span class="meta-item"><strong>Data mode:</strong> ${esc(dataMode)}</span>
    <span class="divider">·</span>
    <span class="meta-item"><strong>Clients in scope:</strong> ${recordCount}</span>
    <span class="divider">·</span>
    <span class="meta-item"><strong>Normalized at:</strong> ${esc(normalizedAt)}</span>
    <span class="divider">·</span>
    <span class="meta-item"><strong>Page built:</strong> ${esc(generatedAt)}</span>
    <span class="divider">·</span>
    <span style="font-size:11px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:0.05em;">🔒 Read-Only</span>
  </div>

  <!-- Local only notice -->
  <div class="local-only-notice">
    <strong>Local preview only.</strong> This file is in <code>app/generated/</code> which is listed in <code>.gitignore</code>.
    It contains real client data and must not be committed, shared, or hosted publicly.
    Regenerate at any time with <code>npm run build:live-ui</code>.
  </div>

  <!-- Human approval banner -->
  <div class="warning-banner">
    <div class="icon">⚠️</div>
    <div>
      <strong>Human approval required before any action</strong>
      <p>All draft messages, recommended actions, and escalation calls in this briefing require explicit human review before acting. This system never sends messages, updates GHL, or modifies any live system. Read, decide, then act manually in GHL.</p>
    </div>
  </div>

  <!-- Active pipeline notice -->
  <div style="background:rgba(96,165,250,0.05);border:1px solid rgba(96,165,250,0.2);border-radius:8px;padding:10px 14px;font-size:12px;color:var(--muted);margin-bottom:24px;">
    <strong style="color:var(--blue);">Active Clients Pipeline only.</strong>
    This briefing assesses only clients from the designated Active Clients Pipeline in GHL.
    Leads, prospects, archived clients, churned records, and test data are excluded upstream.
  </div>

  <!-- Briefing content -->
  <div class="briefing-body">
    ${briefingHtml}
  </div>

  <div style="margin-top:24px;font-size:11px;color:var(--muted);">
    Generated by <code>npm run build:live-ui</code> at ${esc(generatedAt)} · Source: <code>data/live/client-risk-briefing.output.md</code>
  </div>

</body>
</html>`;
}

// ── Combined risk level colour ─────────────────────────────────────────────────

function riskColour(level) {
  const map = { critical: 'var(--red)', at_risk: 'var(--orange)', watch: 'var(--yellow)', healthy: 'var(--green)' };
  return map[level] || 'var(--muted)';
}

// ── Generate live-client-command-center.html ──────────────────────────────────
// intelligenceMap: optional Map<client_id → intelligence record>

function buildClientDashboard(normalized, generatedAt, intelligenceMap) {
  const meta = normalized._meta || {};
  const clients = normalized.clients || [];
  const dataMode = meta.data_mode || 'unknown';
  const normalizedAt = meta.normalized_at ? new Date(meta.normalized_at).toLocaleString('en-AU') : 'unknown';
  const excludedCount = meta.excluded_count || 0;
  const quarantineCount = meta.quarantine_count || 0;

  const atRisk = clients.filter(c => c.health_score !== null && c.health_score < 50).length;
  const healthy = clients.filter(c => c.health_score !== null && c.health_score >= 75).length;
  const totalMrr = clients.reduce((sum, c) => sum + (c.mrr || 0), 0);

  const hasIntelligence = intelligenceMap && intelligenceMap.size > 0;

  const clientCards = clients.map(c => {
    const score = c.health_score;
    const intel = intelligenceMap?.get(c.id);
    const combinedRisk = intel?.combined_risk_level;
    const borderColour = combinedRisk ? riskColour(combinedRisk) : scoreColour(score);
    const scoreDisplay = score !== null ? score : '—';
    const missing = (c._meta?.missing_fields || []);
    const gaps = missing.length > 0
      ? `<div style="margin-top:8px;font-size:11px;color:var(--yellow);">⚠ Data gaps: ${missing.map(f => `<code>${esc(f)}</code>`).join(', ')}</div>`
      : '';

    const stageLabel = c.ghl_stage ? `${esc(c.ghl_stage)}` : esc(c.stage || '—');
    const packageLabel = c.package ? esc(c.package) : '<span style="color:var(--muted);">package unknown</span>';
    const ownerLabel = c.owner_id
      ? `<span title="GHL user ID: ${esc(c.owner_id)}" style="cursor:help;">${esc(c.owner || c.owner_id)}</span>`
      : '<span style="color:var(--muted);">unassigned</span>';
    const companyLine = c.company ? `<div style="font-size:11px;color:var(--muted);margin-top:1px;">${esc(c.company)}</div>` : '';

    // Meta / campaign section — from intelligence record if available, else legacy meta_status
    let metaSection = '';
    if (intel) {
      if (intel.meta_matched && intel.campaign_summary) {
        const s = intel.campaign_summary;
        const modeNote = intel.meta_data_mode !== 'live'
          ? `<span style="font-size:10px;color:var(--muted);"> (${esc(intel.meta_data_mode)} data)</span>`
          : '';
        const topFlag = intel.campaign_risk_flags?.[0];
        const flagHtml = topFlag
          ? `<div style="font-size:11px;color:${topFlag.severity === 'critical' ? 'var(--red)' : topFlag.severity === 'high' ? 'var(--orange)' : 'var(--yellow)'};margin-top:3px;">⚑ ${esc(topFlag.code.replace(/_/g,' '))}: ${esc(topFlag.detail)}</div>`
          : '';
        metaSection = `
        <div style="margin-top:8px;padding:8px 10px;background:rgba(96,165,250,0.05);border:1px solid rgba(96,165,250,0.15);border-radius:6px;font-size:12px;">
          <div style="margin-bottom:4px;">
            <span style="color:var(--blue);font-weight:700;font-size:10px;text-transform:uppercase;letter-spacing:0.05em;">Meta Ads</span>${modeNote}
            <span style="float:right;font-size:10px;font-weight:700;color:${riskColour(s.overall_performance)};text-transform:uppercase;">${s.overall_performance}</span>
          </div>
          <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:6px;">
            <div><span style="color:var(--muted);">Spend</span><br><strong>$${(s.total_spend_mtd || 0).toLocaleString()}</strong></div>
            <div><span style="color:var(--muted);">Leads</span><br><strong>${s.total_leads_mtd ?? '—'}</strong></div>
            <div><span style="color:var(--muted);">CPL</span><br><strong>${s.avg_cpl !== null ? '$' + s.avg_cpl : '—'}</strong></div>
            <div><span style="color:var(--muted);">Campaigns</span><br><strong>${s.campaign_count}</strong></div>
          </div>
          ${flagHtml}
        </div>`;
      } else {
        const reason = intel.meta_data_available ? 'No matching campaign found — update meta-client-map.json' : 'Meta normalize not run';
        metaSection = `<div style="margin-top:8px;font-size:11px;color:var(--muted);">Meta Ads: not matched — ${esc(reason)}</div>`;
      }
      // Combined risk badge
      if (combinedRisk) {
        metaSection += `<div style="margin-top:6px;font-size:11px;">
          <span style="color:var(--muted);">Combined risk: </span>
          <span style="font-weight:700;color:${riskColour(combinedRisk)};text-transform:uppercase;">${combinedRisk}</span>
        </div>`;
      }
    } else {
      // Legacy fallback (no intelligence file)
      const metaStatus = c.meta_status?.campaign_active
        ? `<span style="color:var(--green);font-size:11px;">Ads active · CPL ${c.meta_status.cpl !== null ? '$' + c.meta_status.cpl : 'n/a'} / target ${c.meta_status.target_cpl !== null ? '$' + c.meta_status.target_cpl : 'n/a'}</span>`
        : `<span style="color:var(--muted);font-size:11px;">No Meta data</span>`;
      const alert = c.meta_status?.alert
        ? `<div style="color:var(--red);font-size:11px;margin-top:4px;">🔴 ${esc(c.meta_status.alert)}</div>` : '';
      metaSection = `<div style="margin-top:8px;">${metaStatus}${alert}</div>`;
    }

    return `
    <div style="background:var(--surface);border:1px solid var(--border);border-left:3px solid ${borderColour};
      border-radius:10px;padding:16px 20px;margin-bottom:12px;">
      <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;margin-bottom:10px;">
        <div>
          <div style="font-size:15px;font-weight:700;">${esc(c.name || '—')}</div>
          ${companyLine}
          <div style="font-size:12px;color:var(--muted);margin-top:3px;">
            ${stageLabel} · ${packageLabel} · ${ownerLabel}
          </div>
        </div>
        <div style="text-align:right;flex-shrink:0;">
          <div style="font-size:22px;font-weight:700;color:${scoreColour(score)};">${scoreDisplay}</div>
          <div style="font-size:10px;color:var(--muted);">health score</div>
        </div>
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(180px,1fr));gap:8px;font-size:12px;margin-bottom:8px;">
        <div><span style="color:var(--muted);">MRR</span> <strong>${c.mrr ? '$' + c.mrr.toLocaleString() + ' AUD' : '—'}</strong></div>
        <div><span style="color:var(--muted);">Last contact</span> <strong>${esc(c.last_contact?.slice(0,10) || '—')}</strong>${c.days_since_contact !== null ? `<span style="color:var(--muted);"> (${c.days_since_contact}d ago)</span>` : ''}</div>
        <div><span style="color:var(--muted);">Go-live date</span> <strong>${esc(c.launch_date || '—')}</strong></div>
        <div><span style="color:var(--muted);">Confidence</span> ${confidenceBadge(c._meta?.confidence)}</div>
        <div><span style="color:var(--muted);">Renewal risk</span> <strong style="color:${c.renewal_risk === 'critical' ? 'var(--red)' : c.renewal_risk === 'high' ? 'var(--orange)' : 'var(--muted)'};">${esc(c.renewal_risk || 'none')}</strong></div>
        <div><span style="color:var(--muted);">Contract end</span> <strong>${esc(c.contract_end_date || '—')}</strong></div>
      </div>
      ${c.last_status_notes ? `<div style="font-size:12px;color:var(--muted);margin-bottom:6px;font-style:italic;">💬 ${esc(c.last_status_notes)}</div>` : ''}
      ${c.main_blocker ? `<div style="font-size:12px;color:var(--orange);margin-bottom:6px;">🚧 Blocker: ${esc(c.main_blocker)}</div>` : ''}
      ${metaSection}
      ${gaps}
    </div>`;
  }).join('');

  const noClients = clients.length === 0
    ? `<div style="color:var(--muted);padding:32px;text-align:center;">
        No clients found in <code>active-clients.normalized.json</code>.<br>
        Run <code>npm run ghl:fetch &amp;&amp; npm run normalize</code> first.
       </div>` : '';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Live Clients — AgencyOS</title>
  <style>${BASE_CSS}</style>
</head>
<body>

  <a class="back-link" href="../client-command-center.html">← Back to Client Command Center (demo)</a>

  <div class="page-header">
    <h1>Live Client Command Center</h1>
    <p>Live normalized data from the GHL Active Clients Pipeline. Local only — not committed to git.</p>
  </div>

  <!-- Live banner -->
  <div class="live-banner">
    <span class="live-badge"><span class="dot"></span> LIVE LOCAL PREVIEW</span>
    <span class="divider">·</span>
    <span class="meta-item"><strong>Data mode:</strong> ${esc(dataMode)}</span>
    <span class="divider">·</span>
    <span class="meta-item"><strong>Clients:</strong> ${clients.length}</span>
    <span class="divider">·</span>
    <span class="meta-item"><strong>Total MRR:</strong> $${totalMrr.toLocaleString()}</span>
    <span class="divider">·</span>
    <span class="meta-item"><strong>Normalized at:</strong> ${esc(normalizedAt)}</span>
    <span class="divider">·</span>
    <span class="meta-item"><strong>Page built:</strong> ${esc(generatedAt)}</span>
    <span class="divider">·</span>
    <span style="font-size:11px;font-weight:700;color:var(--accent);text-transform:uppercase;letter-spacing:0.05em;">🔒 Read-Only</span>
  </div>

  <!-- Local only notice -->
  <div class="local-only-notice">
    <strong>Local preview only.</strong> This file is in <code>app/generated/</code> which is listed in <code>.gitignore</code>.
    It contains real client data and must not be committed, shared, or hosted publicly.
    Regenerate at any time with <code>npm run build:live-ui</code>.
  </div>

  <!-- Active pipeline notice -->
  <div style="background:rgba(96,165,250,0.05);border:1px solid rgba(96,165,250,0.2);border-radius:8px;padding:10px 14px;font-size:12px;color:var(--muted);margin-bottom:24px;">
    <strong style="color:var(--blue);">Active Clients Pipeline only.</strong>
    These records passed the GHL_ACTIVE_PIPELINE_ID filter. Leads, prospects, churned records, and test data were excluded before normalization.
    ${excludedCount > 0 ? `<strong style="color:var(--yellow);"> ${excludedCount} record(s) excluded.</strong>` : ''}
    ${quarantineCount > 0 ? `<strong style="color:var(--orange);"> ${quarantineCount} in quarantine — check excluded-records.json.</strong>` : ''}
  </div>

  <!-- Stats row -->
  <div style="display:grid;grid-template-columns:repeat(4,1fr);gap:10px;margin-bottom:24px;">
    <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:14px 16px;">
      <div style="font-size:22px;font-weight:700;color:var(--accent);">${clients.length}</div>
      <div style="font-size:11px;color:var(--muted);">Active Clients</div>
    </div>
    <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:14px 16px;">
      <div style="font-size:22px;font-weight:700;color:var(--red);">${atRisk}</div>
      <div style="font-size:11px;color:var(--muted);">At Risk (&lt;50)</div>
    </div>
    <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:14px 16px;">
      <div style="font-size:22px;font-weight:700;color:var(--green);">${healthy}</div>
      <div style="font-size:11px;color:var(--muted);">Healthy (≥75)</div>
    </div>
    <div style="background:var(--surface);border:1px solid var(--border);border-radius:10px;padding:14px 16px;">
      <div style="font-size:22px;font-weight:700;color:var(--text);">$${totalMrr.toLocaleString()}</div>
      <div style="font-size:11px;color:var(--muted);">Total MRR</div>
    </div>
  </div>

  <!-- Client cards -->
  ${noClients}
  ${clientCards}

  <div style="margin-top:24px;font-size:11px;color:var(--muted);">
    Generated by <code>npm run build:live-ui</code> at ${esc(generatedAt)} · Source: <code>data/live/active-clients.normalized.json</code>
  </div>

</body>
</html>`;
}

// ── Main ──────────────────────────────────────────────────────────────────────

function main() {
  console.log('\n🔨 AgencyOS — Build Live Dashboard');
  console.log('   Reads local normalized data and generates gitignored HTML previews.\n');

  // Check normalized data exists
  if (!fs.existsSync(NORMALIZED_PATH)) {
    console.error(`❌ Normalized data not found: ${path.relative(ROOT, NORMALIZED_PATH)}`);
    console.error('   Run: npm run ghl:fetch && npm run normalize');
    console.error('   (Ensure DATA_MODE=live in .env)\n');
    process.exit(1);
  }

  const normalized = JSON.parse(fs.readFileSync(NORMALIZED_PATH, 'utf8'));
  const dataMode = normalized._meta?.data_mode || 'unknown';
  console.log(`✓  Loaded normalized data  (${normalized.clients?.length || 0} clients, mode: ${dataMode})`);

  // Load client intelligence (optional — used to enrich dashboard with Meta data)
  let intelligenceMap = null;
  if (fs.existsSync(INTELLIGENCE_PATH)) {
    const intel = JSON.parse(fs.readFileSync(INTELLIGENCE_PATH, 'utf8'));
    intelligenceMap = new Map((intel.clients || []).map(c => [c.client_id, c]));
    const matched = intel._meta?.meta_matched || 0;
    const metaMode = intel._meta?.meta_data_mode || 'unknown';
    console.log(`✓  Loaded client intelligence  (${intel.clients?.length || 0} records, Meta mode: ${metaMode}, ${matched} matched)`);
  } else {
    console.log(`   No intelligence file found — dashboard will show GHL data only`);
    console.log(`   Run: npm run meta:normalize && npm run intelligence:build`);
  }

  // Load briefing if available
  let briefingMd = null;
  if (fs.existsSync(BRIEFING_PATH)) {
    briefingMd = fs.readFileSync(BRIEFING_PATH, 'utf8');
    console.log(`✓  Loaded briefing output`);
  } else {
    console.warn(`⚠️  No briefing found at ${path.relative(ROOT, BRIEFING_PATH)}`);
    console.warn('   Run npm run briefing to generate one. Briefing page will show placeholder.\n');
  }

  const generatedAt = new Date().toLocaleString('en-AU');

  // Create output directory
  fs.mkdirSync(OUT_DIR, { recursive: true });

  // Write briefing page
  const briefingOut = path.join(OUT_DIR, 'live-briefing.html');
  fs.writeFileSync(briefingOut, buildBriefingPage(normalized, briefingMd, generatedAt), 'utf8');
  console.log(`✓  Written: ${path.relative(ROOT, briefingOut)}`);

  // Write client dashboard (with intelligence enrichment if available)
  const dashboardOut = path.join(OUT_DIR, 'live-client-command-center.html');
  fs.writeFileSync(dashboardOut, buildClientDashboard(normalized, generatedAt, intelligenceMap), 'utf8');
  console.log(`✓  Written: ${path.relative(ROOT, dashboardOut)}`);

  console.log('\n⚠️  These files contain live client data and are listed in .gitignore.');
  console.log('   Do not commit, share, or host them publicly.\n');
  console.log('   Open in browser:');
  console.log(`   open ${path.relative(ROOT, briefingOut)}`);
  console.log(`   open ${path.relative(ROOT, dashboardOut)}`);
  console.log('\n✅ Live dashboard build complete.\n');
}

main();
