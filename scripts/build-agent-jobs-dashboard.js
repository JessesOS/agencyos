/**
 * build-agent-jobs-dashboard.js
 *
 * Builds a static, generated dashboard of every job in the registry —
 * an observation surface for the agentic cron layer, not a control panel.
 * Nothing on this page triggers any action; it is read-only reporting.
 *
 * Usage:
 *   node scripts/build-agent-jobs-dashboard.js
 *
 * Input:
 *   data/jobs/agencyos-jobs.example.json
 *   data/jobs/runs/*.json (optional — most recent run per job_id, if present)
 *
 * Output:
 *   app/generated/agent-jobs.html  [gitignored — same as every other generated page]
 *
 * SAFETY: read-only. Reads local files only. No API calls. No writeback.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const REGISTRY_PATH = path.join(ROOT, 'data', 'jobs', 'agencyos-jobs.example.json');
const RUNS_DIR       = path.join(ROOT, 'data', 'jobs', 'runs');
const OUTPUT_PATH    = path.join(ROOT, 'app', 'generated', 'agent-jobs.html');

function esc(str) {
  if (str === null || str === undefined) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Looks up the most recent run log for a job_id, if any exist locally.
// This is purely informational — it never changes what the dashboard says
// about whether a job is safe to run.
function findLatestRun(jobId) {
  if (!fs.existsSync(RUNS_DIR)) return null;
  const prefix = `${jobId.replace(/[^a-z0-9_-]/gi, '_')}__`;
  const files = fs.readdirSync(RUNS_DIR).filter(f => f.startsWith(prefix)).sort();
  if (files.length === 0) return null;
  try {
    return JSON.parse(fs.readFileSync(path.join(RUNS_DIR, files[files.length - 1]), 'utf8'));
  } catch {
    return null;
  }
}

function riskBadgeColour(risk) {
  if (risk === 'high') return 'var(--red)';
  if (risk === 'medium') return 'var(--yellow)';
  return 'var(--green)';
}

function statusBadge(status) {
  if (status === 'success') return { label: 'Success', colour: 'var(--green)' };
  if (status === 'failed') return { label: 'Failed', colour: 'var(--red)' };
  if (status === 'never_run') return { label: 'Never run', colour: 'var(--text-muted)' };
  return { label: status || 'Unknown', colour: 'var(--text-muted)' };
}

function buildJobCard(job) {
  const latestRun = findLatestRun(job.job_id);
  const effectiveStatus = latestRun?.status || job.last_status;
  const effectiveLastRun = latestRun?.startedAt || job.last_run;
  const status = statusBadge(effectiveStatus);
  const hasCommands = job.commands && job.commands.length > 0;

  return `
    <div class="job-card">
      <div class="job-card-top">
        <div>
          <div class="job-name">${esc(job.job_name)}</div>
          <div class="job-id">${esc(job.job_id)}</div>
        </div>
        <span class="status-pill" style="color:${status.colour};border-color:${status.colour};">${esc(status.label)}</span>
      </div>
      <div class="job-meta-grid">
        <div><span class="lbl">Agent</span><br>${esc(job.agent)}</div>
        <div><span class="lbl">Cadence</span><br>${esc(job.cadence)}</div>
        <div><span class="lbl">Owner</span><br>${esc(job.owner)}</div>
        <div><span class="lbl">Risk level</span><br><span style="color:${riskBadgeColour(job.risk_level)};font-weight:700;text-transform:uppercase;">${esc(job.risk_level)}</span></div>
      </div>
      <div class="job-flags">
        <span class="flag flag-ok">Approval required: ${job.approval_required ? 'yes' : 'no'}</span>
        <span class="flag ${job.writeback_allowed ? 'flag-bad' : 'flag-ok'}">Writeback allowed: ${job.writeback_allowed ? 'yes' : 'no'}</span>
      </div>
      <div class="job-section">
        <span class="lbl">Commands</span>
        <div class="mono">${hasCommands ? esc(job.commands.join(' → ')) : '(manual / not yet implemented)'}</div>
      </div>
      <div class="job-section">
        <span class="lbl">Outputs</span>
        <div class="mono">${(job.outputs || []).map(esc).join('<br>') || '(none listed)'}</div>
      </div>
      <div class="job-footer">
        <span>Last run: ${effectiveLastRun ? esc(effectiveLastRun) : 'never'}</span>
        <span>Next manual review: at the next ${esc(job.cadence)} cycle, or on demand</span>
      </div>
    </div>`;
}

function main() {
  console.log('\n🤖 AgencyOS — Build Agent Jobs Dashboard');

  if (!fs.existsSync(REGISTRY_PATH)) {
    console.error(`❌ Job registry not found: ${path.relative(ROOT, REGISTRY_PATH)}\n`);
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
  const jobs = raw.jobs || [];
  console.log(`✓  Loaded ${jobs.length} job(s) from registry`);

  const byCadence = {};
  for (const job of jobs) {
    byCadence[job.cadence] = byCadence[job.cadence] || [];
    byCadence[job.cadence].push(job);
  }

  const sections = Object.keys(byCadence).map(cadence => `
    <div class="section">
      <div class="section-head">
        <div class="section-title">${esc(cadence)}</div>
        <div class="section-sub">${byCadence[cadence].length} job(s)</div>
      </div>
      <div class="job-grid">
        ${byCadence[cadence].map(buildJobCard).join('\n')}
      </div>
    </div>`).join('\n');

  const html = `<!DOCTYPE html>
<html lang="en" data-theme="current">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>AgencyOS — Agent Jobs</title>
  <link rel="stylesheet" href="../theme/agencyos-theme.css" />
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #0d0f14; --surface: #161a23; --surface-2: #1e2330; --surface-3: #252b3a;
      --border: #2a3047; --accent: #4f7cff; --accent-dim: rgba(79,124,255,0.12);
      --green: #22c55e; --yellow: #f59e0b; --red: #ef4444;
      --text: #e2e8f0; --text-muted: #64748b; --text-dim: #94a3b8;
      --font: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }
    body { background: var(--bg); color: var(--text); font-family: var(--font); font-size: 14px; line-height: 1.5; }
    .wrap { max-width: 1180px; margin: 0 auto; padding: 24px 28px 60px; }
    .agencyos-nav { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 10px; }
    .agencyos-nav a { font-size: 11px; font-weight: 600; color: var(--text-dim); text-decoration: none; padding: 5px 10px; border-radius: 6px; background: var(--surface); border: 1px solid var(--border); }
    .agencyos-nav a:hover { color: var(--text); border-color: var(--accent); }
    .agencyos-nav a.current { color: var(--accent); border-color: var(--accent); background: var(--accent-dim); }
    .agencyos-live-tag { font-size: 11px; font-weight: 700; color: var(--green); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 18px; }
    .header { margin-bottom: 20px; }
    .header h1 { font-size: 22px; font-weight: 800; margin-bottom: 6px; }
    .header p { font-size: 12.5px; color: var(--text-dim); max-width: 720px; }
    .observe-banner { background: rgba(79,124,255,0.08); border: 1px solid rgba(79,124,255,0.25); border-radius: 8px; padding: 10px 16px; margin-bottom: 20px; font-size: 12px; color: var(--text-dim); }
    .observe-banner strong { color: var(--accent); }
    .section { margin-bottom: 28px; }
    .section-head { display: flex; align-items: baseline; justify-content: space-between; margin-bottom: 10px; }
    .section-title { font-size: 13px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.04em; color: var(--text-dim); }
    .section-sub { font-size: 11px; color: var(--text-muted); }
    .job-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 12px; }
    .job-card { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 14px 16px; }
    .job-card-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; }
    .job-name { font-size: 13px; font-weight: 700; }
    .job-id { font-family: 'SF Mono', Menlo, monospace; font-size: 10px; color: var(--text-muted); margin-top: 2px; }
    .status-pill { font-size: 9px; font-weight: 700; padding: 2px 8px; border-radius: 10px; border: 1px solid; text-transform: uppercase; white-space: nowrap; }
    .job-meta-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 8px; font-size: 11px; color: var(--text-dim); margin-bottom: 10px; padding-bottom: 10px; border-bottom: 1px solid var(--border); }
    .lbl { font-size: 9px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.04em; }
    .job-flags { display: flex; gap: 6px; margin-bottom: 10px; flex-wrap: wrap; }
    .flag { font-size: 10px; padding: 3px 8px; border-radius: 6px; background: var(--surface-2); border: 1px solid var(--border); }
    .flag-ok { color: var(--green); }
    .flag-bad { color: var(--red); font-weight: 700; }
    .job-section { font-size: 11px; margin-bottom: 8px; }
    .mono { font-family: 'SF Mono', Menlo, monospace; font-size: 10.5px; color: var(--text-dim); margin-top: 3px; }
    .job-footer { display: flex; justify-content: space-between; font-size: 10px; color: var(--text-muted); border-top: 1px solid var(--border); padding-top: 8px; margin-top: 4px; }
    @media (max-width: 900px) { .job-grid { grid-template-columns: 1fr; } .job-meta-grid { grid-template-columns: repeat(2,1fr); } }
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
      <a href="agent-jobs.html" class="current">Jobs</a>
    </nav>
    <div class="agencyos-live-tag">⚡ Live local generated from the job registry (read-only).</div>

    <div class="header">
      <h1>Agent Jobs</h1>
      <p>Every scheduled or on-demand job in the agentic cron registry — what it runs, who owns it, and whether it's allowed to write anywhere (currently: never). This page observes the job layer; it does not control it.</p>
    </div>

    <div class="observe-banner">
      <strong>Observation only.</strong> Nothing on this page is clickable in a way that triggers a job, sends a message, or mutates an external system. To run a job: <code>node scripts/run-agent-job.js &lt;job_id&gt;</code>. To run all daily jobs: <code>npm run jobs:daily</code>.
    </div>

    ${sections}

  </div>
</body>
</html>
`;

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, html, 'utf8');

  console.log(`✓  Written: ${path.relative(ROOT, OUTPUT_PATH)}`);
  console.log('\n⚠️  This file is gitignored — it may reflect locally-run job history.\n');
  console.log('✅ Agent jobs dashboard build complete.\n');
}

main();
