/**
 * build-problem-queue.js
 *
 * Sprint 15: First problem-to-action loop — Stale Client Contact Recovery.
 *
 * IMPORTANT (data-model correction, 2026-07-01): detection is based on
 * days_since_opportunity_update (opportunity.updatedAt), NOT verified
 * contact/activity data — GHL does not return real contact activity in the
 * current fetch. This is a proxy signal, not proof a client hasn't been
 * contacted. See docs/client-intelligence-join.md.
 *
 * Detects clients in live or recently-launched stages whose GHL opportunity
 * record has not been updated in 14+ days. For each, it:
 *   - builds an evidence record from GHL + Meta intelligence
 *   - proposes a recovery action
 *   - drafts an internal task for the account owner
 *   - drafts a client check-in message
 *   - queues both drafts for human approval
 *
 * Writes:
 *   data/live/problem-queue.output.json   — structured JSON (gitignored)
 *   app/generated/problem-queue.html      — human review page (gitignored)
 *
 * DRAFT-ONLY GUARANTEE:
 *   No messages are sent. No GHL tasks are created. No records are modified.
 *   All drafts require explicit human approval before any action is taken.
 *   This script is entirely read-only. Every output is advisory.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// ── Input paths ───────────────────────────────────────────────────────────────

const INTELLIGENCE_PATH = path.join(ROOT, 'data', 'live', 'client-intelligence.normalized.json');
const NORMALIZED_PATH   = path.join(ROOT, 'data', 'live', 'active-clients.normalized.json');
const BRIEFING_PATH     = path.join(ROOT, 'data', 'live', 'client-risk-briefing.output.md');

// ── Output paths ──────────────────────────────────────────────────────────────

const QUEUE_JSON_PATH = path.join(ROOT, 'data', 'live', 'problem-queue.output.json');
const QUEUE_HTML_PATH = path.join(ROOT, 'app', 'generated', 'problem-queue.html');

// ── Supported problem types ───────────────────────────────────────────────────

const PROBLEM_TYPES = {
  stale_contact_14_days: {
    label: 'Opportunity record not updated in 14+ days',
    description: 'Client in live or recently-launched stage whose GHL opportunity record has not been updated in 14+ days. Proxy signal only — verify actual contact activity in GHL before treating this as client inactivity.',
  },
};

// ── Helpers ───────────────────────────────────────────────────────────────────

function readJson(filePath) {
  try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); } catch { return null; }
}

function readText(filePath) {
  try { return fs.readFileSync(filePath, 'utf8'); } catch { return null; }
}

// Returns the first name from a full name string, stripping company suffixes.
function firstName(fullName) {
  if (!fullName) return 'there';
  const name = fullName.split(' ')[0];
  // Don't use a company abbreviation as a first name
  if (name.length <= 2 || name === name.toUpperCase()) return fullName;
  return name;
}

// Formats a date string as a readable "X days ago" label.
function daysAgoLabel(date, days) {
  if (!date) return `${days} days (exact date unknown)`;
  try {
    const d = new Date(date);
    return `${date} (${days} days ago)`;
  } catch {
    return `${days} days`;
  }
}

// Adds working days to today (skips weekends).
function addWorkingDays(n) {
  const d = new Date();
  let added = 0;
  while (added < n) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay();
    if (day !== 0 && day !== 6) added++;
  }
  return d.toISOString().slice(0, 10);
}

// Formats a service package name into a natural description.
function packageContext(pkg) {
  if (!pkg) return null;
  const p = pkg.toLowerCase();
  if (p.includes('respond')) return 'AI chat and response setup';
  if (p.includes('scale'))   return 'ads and lead generation campaign';
  if (p.includes('lead gen') || p.includes('leadgen')) return 'lead generation campaign';
  if (p.includes('tai'))     return 'AI automation integration';
  return pkg;
}

// ── Draft generators ──────────────────────────────────────────────────────────

function draftInternalTask(client, daysSince) {
  const urgency = daysSince >= 30 ? 'today' : 'within 48 hours';
  const due     = addWorkingDays(daysSince >= 30 ? 1 : 2);
  const pkg     = packageContext(client.service_package);
  const company = client.company || client.client_name;

  const lines = [
    `Opportunity record has not been updated in ${daysSince} days. Verify contact activity in GHL before treating this as client inactivity — actual contact activity is not currently fetched.`,
    `Stage: ${client.ghl_stage || client.stage}`,
  ];
  if (client.mrr) lines.push(`MRR: $${client.mrr.toLocaleString()}`);
  if (pkg)        lines.push(`Service: ${client.service_package}`);
  if (client.go_live_date) lines.push(`Go-live: ${client.go_live_date}`);

  return {
    title:       `Check on ${company} — opportunity not updated in ${daysSince} days`,
    description: lines.join('\n'),
    due_date:    due,
    assigned_to: 'Account owner',
    action:      `Verify recent contact activity for ${company} in GHL, then reach out ${urgency} if a check-in is actually warranted. Confirm delivery is on track and check if anything is needed from the client's side.`,
    note:        '⚠ DRAFT — not created in GHL. Requires human approval before any action is taken.',
  };
}

function draftClientMessage(client, daysSince) {
  const name    = firstName(client.client_name || client.company);
  const company = client.company;
  const pkg     = packageContext(client.service_package);
  const stage   = client.stage;

  // Build a stage-relevant line
  let contextLine = '';
  if (stage === 'live' || stage === 'recently_launched') {
    if (pkg) {
      contextLine = `Just wanted to touch base and see how the ${pkg} is going for you.`;
    } else {
      contextLine = 'Just wanted to touch base and see how things are going on your end.';
    }
  }

  // Build a CTA relevant to their stage
  let cta = 'If there\'s anything you need from us, or anything you\'d like to talk through, feel free to reply here or give me a call.';

  const message = [
    `Hi ${name},`,
    '',
    contextLine || 'Just wanted to touch base and see how things are going.',
    '',
    cta,
    '',
    'Cheers,',
    'Jesse',
    'RT Digital',
  ].join('\n');

  return {
    to:      company || client.client_name,
    subject: `Checking in — ${company || client.client_name}`,
    body:    message,
    channel: 'GHL conversation or email — confirm preferred channel before sending',
    note:    '⚠ DRAFT — not sent. Edit before use. Requires human approval before sending.',
  };
}

// ── Problem detector ──────────────────────────────────────────────────────────

const ACTIVE_STAGES = new Set(['live', 'recently_launched']);
const INACTIVE_STAGES = new Set(['exiting', 'churned', 'cancelled', 'paused']);
const STALE_DAYS = 14;

function detectProblems(clients, dataSource) {
  const problems = [];
  const now = new Date();
  const dateTag = now.toISOString().slice(0, 10).replace(/-/g, '');

  let idx = 0;

  for (const client of clients) {
    const stage      = client.stage || '';
    const ghlStage   = client.ghl_stage || '';
    const conf       = client.client_confidence || 'low';
    const daysSince  = client.days_since_opportunity_update;
    const name       = client.client_name || client.company || 'Unknown';

    // Skip inactive stages
    if (INACTIVE_STAGES.has(stage)) continue;

    // Detect stale contact for live/recently_launched clients
    const isTargetStage = ACTIVE_STAGES.has(stage);
    if (!isTargetStage) continue;
    if (daysSince === null || daysSince === undefined) continue;
    if (daysSince < STALE_DAYS) continue;

    // Skip low-confidence records — flag them differently
    const isLowConf = conf === 'low';

    idx++;
    const problemId = `prob_${dateTag}_${String(idx).padStart(3, '0')}`;

    // Priority based on days elapsed
    let priority = 'medium';
    if (daysSince >= 30) priority = 'high';
    if (daysSince >= 45) priority = 'urgent';

    // Build evidence
    const evidence = [
      `Opportunity last updated: ${daysAgoLabel(client.opportunity_last_updated, daysSince)}`,
      `Verify contact activity in GHL before treating this as client inactivity — actual contact activity is not currently fetched.`,
      `Stage: ${ghlStage || stage}`,
      `Data confidence: ${conf}`,
    ];
    if (client.mrr)             evidence.push(`MRR: $${client.mrr.toLocaleString()}`);
    if (client.service_package) evidence.push(`Service package: ${client.service_package}`);
    if (client.go_live_date)    evidence.push(`Go-live date: ${client.go_live_date}`);
    if (client.owner)           evidence.push(`Account owner ID: ${client.owner}`);
    if (client.renewal_risk && client.renewal_risk !== 'none') {
      evidence.push(`Renewal risk: ${client.renewal_risk}`);
    }
    if (client.combined_risk_level && client.combined_risk_level !== 'healthy') {
      evidence.push(`Combined risk level: ${client.combined_risk_level}`);
    }
    if (isLowConf) {
      evidence.push('⚠ Low data confidence — some fields missing from GHL');
    }

    const whyItMatters = daysSince >= 30
      ? `${name} is a LIVE client whose opportunity record has not been updated in ${daysSince} days. Actual contact activity is not currently fetched — verify in GHL before assuming silence. If contact has genuinely lapsed, churn risk is real and a proactive check-in is overdue.`
      : `${name} is live and the opportunity record has not been updated in ${daysSince} days — above the 14-day threshold. This is a data-confidence signal, not confirmed inactivity. Verify contact activity in GHL; a brief check-in may still be worthwhile.`;

    const proposedAction = `Contact ${name} to confirm delivery is on track, check satisfaction, and invite any questions. Send a personal message — not a broadcast.`;

    const draftTask    = draftInternalTask(client, daysSince);
    const draftMessage = draftClientMessage(client, daysSince);

    // Source files used for this problem
    const sourceFiles = [dataSource === 'client-intelligence'
      ? 'data/live/client-intelligence.normalized.json'
      : 'data/live/active-clients.normalized.json'];

    problems.push({
      problem_id:              problemId,
      problem_type:            'stale_contact_14_days',
      client_id:               client.client_id || client.id,
      client_name:             name,
      company:                 client.company,
      priority,
      evidence,
      why_it_matters:          whyItMatters,
      proposed_recovery_action: proposedAction,
      draft_internal_task:     draftTask,
      draft_client_message:    draftMessage,
      recommended_owner:       'Account owner',
      approval_status:         'pending_review',
      allowed_actions:         ['approve_task_draft', 'approve_message_draft', 'reject', 'snooze', 'escalate'],
      human_approval_required: true,
      created_at:              now.toISOString(),
      source_files:            sourceFiles,
      _context: {
        stage,
        ghl_stage:       ghlStage,
        days_since_opportunity_update: daysSince,
        opportunity_last_updated:      client.opportunity_last_updated,
        contact_activity_available:    client.contact_activity_available ?? false,
        contact_risk_confidence:       client.contact_risk_confidence || 'unverified',
        mrr:             client.mrr,
        service_package: client.service_package,
        confidence:      conf,
        combined_risk:   client.combined_risk_level,
      },
    });
  }

  return problems;
}

// ── HTML helpers ──────────────────────────────────────────────────────────────

function esc(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function priorityStyle(p) {
  switch (p) {
    case 'urgent': return { border: '#ef4444', bg: 'rgba(239,68,68,0.08)', badge: '#ef4444' };
    case 'high':   return { border: '#f97316', bg: 'rgba(249,115,22,0.08)', badge: '#f97316' };
    case 'medium': return { border: '#f59e0b', bg: 'rgba(245,158,11,0.08)', badge: '#f59e0b' };
    default:       return { border: '#64748b', bg: 'rgba(100,116,139,0.06)', badge: '#64748b' };
  }
}

function problemCard(p) {
  const s    = priorityStyle(p.priority);
  const task = p.draft_internal_task;
  const msg  = p.draft_client_message;

  const evidenceHtml = p.evidence.map(e => `<li>${esc(e)}</li>`).join('');

  const taskHtml = `
    <div class="draft-block task-block">
      <div class="draft-label">⚠ DRAFT INTERNAL TASK — not created in GHL</div>
      <div class="draft-field"><strong>Title:</strong> ${esc(task.title)}</div>
      <div class="draft-field"><strong>Action:</strong> ${esc(task.action)}</div>
      <div class="draft-field"><strong>Due:</strong> ${esc(task.due_date)}</div>
      <div class="draft-field"><strong>Assign to:</strong> ${esc(task.assigned_to)}</div>
    </div>`;

  const msgBody = esc(msg.body).replace(/\n/g, '<br>');
  const msgHtml = `
    <div class="draft-block message-block">
      <div class="draft-label">⚠ DRAFT CLIENT MESSAGE — not sent</div>
      <div class="draft-field"><strong>To:</strong> ${esc(msg.to)}</div>
      <div class="draft-field"><strong>Subject:</strong> ${esc(msg.subject)}</div>
      <div class="draft-field"><strong>Channel:</strong> ${esc(msg.channel)}</div>
      <div class="draft-body">${msgBody}</div>
    </div>`;

  const actionsHtml = p.allowed_actions.map(a => {
    const labels = {
      approve_task_draft:    { label: 'Approve task draft', cls: 'action-approve' },
      approve_message_draft: { label: 'Approve message draft', cls: 'action-approve' },
      reject:                { label: 'Reject', cls: 'action-reject' },
      snooze:                { label: 'Snooze 7 days', cls: 'action-snooze' },
      escalate:              { label: 'Escalate to Jesse', cls: 'action-escalate' },
    };
    const l = labels[a] || { label: a, cls: '' };
    return `<span class="action-btn ${l.cls}">${l.label}</span>`;
  }).join('');

  return `
  <div class="problem-card" style="border-left-color:${s.border};background:${s.bg};">
    <div class="card-header">
      <div class="card-meta">
        <span class="priority-badge" style="background:${s.badge};">${esc(p.priority.toUpperCase())}</span>
        <span class="problem-type">${esc(PROBLEM_TYPES[p.problem_type]?.label || p.problem_type)}</span>
        <span class="client-badge">${esc(p.client_name)}</span>
        ${p.company && p.company !== p.client_name ? `<span class="company-badge">${esc(p.company)}</span>` : ''}
      </div>
      <span class="problem-id">${esc(p.problem_id)}</span>
    </div>

    <div class="why-matters">${esc(p.why_it_matters)}</div>

    <div class="evidence-section">
      <div class="section-label">Evidence</div>
      <ul class="evidence-list">${evidenceHtml}</ul>
    </div>

    <div class="proposed-action">
      <strong>Proposed action:</strong> ${esc(p.proposed_recovery_action)}
    </div>

    ${taskHtml}
    ${msgHtml}

    <div class="card-footer">
      <div class="actions-row">
        <span class="actions-label">Actions (read-only — execute manually in GHL):</span>
        ${actionsHtml}
      </div>
      <div class="approval-notice">
        ⚠ Human approval required before any action is taken. Nothing has been sent or created.
      </div>
    </div>
  </div>`;
}

// ── HTML page builder ─────────────────────────────────────────────────────────

function buildHtml(problems, dataSource, runMeta) {
  const generatedAt = new Date().toLocaleString('en-AU', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
  });

  const urgentN  = problems.filter(p => p.priority === 'urgent').length;
  const highN    = problems.filter(p => p.priority === 'high').length;
  const medN     = problems.filter(p => p.priority === 'medium').length;
  const totalN   = problems.length;

  const cards = totalN
    ? problems.map(problemCard).join('')
    : `<div class="empty-state">No problems detected. All live clients' opportunity records have been updated within ${STALE_DAYS} days.</div>`;

  return `<!DOCTYPE html>
<html lang="en" data-theme="current">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Problem Queue — AgencyOS</title>
  <link rel="stylesheet" href="../theme/agencyos-theme.css" />
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #0d0f14; --surface: #161a23; --surface-2: #1e2330; --surface-3: #252b3a;
      --border: #2a3047; --accent: #4f7cff; --accent-dim: rgba(79,124,255,0.12);
      --green: #22c55e; --yellow: #f59e0b; --red: #ef4444; --orange: #f97316;
      --purple: #a855f7; --teal: #14b8a6;
      --text: #e2e8f0; --text-muted: #64748b; --text-dim: #94a3b8;
      --font: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      --mono: 'SF Mono', Menlo, 'Courier New', monospace;
    }
    body { background: var(--bg); color: var(--text); font-family: var(--font); font-size: 14px; line-height: 1.5; min-height: 100vh; }

    /* ── Header ── */
    .header { max-width: 920px; margin: 0 auto; padding: 40px 28px 24px; }
    .nav-back { font-size: 12px; color: var(--text-muted); text-decoration: none; display: inline-block; margin-bottom: 20px; }
    .nav-back:hover { color: var(--text); }
    .agencyos-nav { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 10px; }
    .agencyos-nav a { font-size: 11px; font-weight: 600; color: var(--text-dim); text-decoration: none; padding: 5px 10px; border-radius: 6px; background: var(--surface); border: 1px solid var(--border); }
    .agencyos-nav a:hover { color: var(--text); border-color: var(--accent); }
    .agencyos-nav a.current { color: var(--accent); border-color: var(--accent); background: var(--accent-dim); }
    .agencyos-live-tag { font-size: 11px; font-weight: 700; color: var(--green); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 18px; }
    .header-row { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; margin-bottom: 20px; }
    .title { font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
    .subtitle { font-size: 13px; color: var(--text-dim); margin-top: 5px; max-width: 520px; line-height: 1.55; }
    .generated-at { font-size: 11px; color: var(--text-muted); white-space: nowrap; padding-top: 6px; }
    .sprint-badge { display: inline-block; font-size: 10px; font-weight: 700; background: rgba(239,68,68,0.12); color: var(--red); border: 1px solid rgba(239,68,68,0.25); border-radius: 20px; padding: 2px 10px; letter-spacing: 0.5px; text-transform: uppercase; margin-top: 6px; }

    /* ── Stats ── */
    .stats { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 18px; }
    .stat { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 12px 18px; text-align: center; min-width: 72px; }
    .stat-val { font-size: 22px; font-weight: 800; color: var(--text); }
    .stat-lbl { font-size: 10px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px; }
    .stat.urgent .stat-val { color: var(--red); }
    .stat.high   .stat-val { color: var(--orange); }
    .stat.medium .stat-val { color: var(--yellow); }
    .stat.total  .stat-val { color: var(--accent); }

    /* ── Data bar ── */
    .data-bar { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 10px 16px; font-size: 12px; color: var(--text-dim); margin-bottom: 20px; display: flex; flex-wrap: wrap; gap: 14px; }
    .data-bar strong { color: var(--text-dim); font-weight: 600; }

    /* ── Alert banner ── */
    .alert-banner { background: rgba(245,158,11,0.06); border: 1px solid rgba(245,158,11,0.22); border-radius: 10px; padding: 12px 16px; font-size: 12px; color: var(--text-dim); margin-bottom: 28px; display: flex; gap: 10px; align-items: flex-start; line-height: 1.6; }
    .alert-icon { font-size: 16px; flex-shrink: 0; }
    .alert-banner strong { color: var(--yellow); }

    /* ── Main ── */
    .main { max-width: 920px; margin: 0 auto; padding: 0 28px 60px; }

    /* ── Problem card ── */
    .problem-card {
      border-left: 4px solid;
      border-radius: 12px;
      padding: 22px 24px;
      margin-bottom: 16px;
      border-top: 1px solid rgba(255,255,255,0.05);
      border-right: 1px solid rgba(255,255,255,0.05);
      border-bottom: 1px solid rgba(255,255,255,0.05);
    }
    .card-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 12px; gap: 12px; }
    .card-meta { display: flex; flex-wrap: wrap; gap: 7px; align-items: center; }
    .priority-badge { font-size: 10px; font-weight: 800; padding: 3px 10px; border-radius: 20px; color: white; letter-spacing: 0.5px; }
    .problem-type { font-size: 12px; color: var(--text-dim); }
    .client-badge { font-size: 12px; font-weight: 700; background: var(--accent-dim); color: var(--accent); padding: 2px 10px; border-radius: 10px; }
    .company-badge { font-size: 11px; color: var(--text-muted); }
    .problem-id { font-size: 10px; color: var(--text-muted); font-family: var(--mono); white-space: nowrap; flex-shrink: 0; }

    .why-matters { font-size: 13px; color: var(--text); line-height: 1.6; margin-bottom: 14px; }

    .evidence-section { margin-bottom: 14px; }
    .section-label { font-size: 10px; font-weight: 700; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 6px; }
    .evidence-list { list-style: none; padding: 0; }
    .evidence-list li { font-size: 12px; color: var(--text-dim); padding: 2px 0 2px 16px; position: relative; }
    .evidence-list li::before { content: '—'; position: absolute; left: 0; color: var(--text-muted); }

    .proposed-action { font-size: 13px; margin-bottom: 16px; color: var(--text); }

    /* ── Draft blocks ── */
    .draft-block { border-radius: 8px; padding: 14px 16px; margin-bottom: 12px; }
    .task-block { background: rgba(20, 184, 166, 0.06); border: 1px solid rgba(20,184,166,0.2); }
    .message-block { background: rgba(79,124,255,0.06); border: 1px solid rgba(79,124,255,0.2); }
    .draft-label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; margin-bottom: 10px; }
    .task-block .draft-label   { color: var(--teal); }
    .message-block .draft-label { color: var(--accent); }
    .draft-field { font-size: 12px; color: var(--text-dim); margin-bottom: 4px; }
    .draft-field strong { color: var(--text-dim); }
    .draft-body { font-size: 13px; color: var(--text); margin-top: 10px; padding-top: 10px; border-top: 1px solid rgba(255,255,255,0.06); line-height: 1.7; white-space: pre-wrap; font-family: var(--font); }

    /* ── Card footer ── */
    .card-footer { border-top: 1px solid rgba(255,255,255,0.05); padding-top: 14px; margin-top: 4px; }
    .actions-row { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; margin-bottom: 10px; }
    .actions-label { font-size: 11px; color: var(--text-muted); margin-right: 4px; }
    .action-btn { font-size: 11px; font-weight: 600; padding: 4px 12px; border-radius: 20px; cursor: default; border: 1px solid; }
    .action-approve  { background: rgba(34,197,94,0.08);  color: var(--green);  border-color: rgba(34,197,94,0.3); }
    .action-reject   { background: rgba(239,68,68,0.08);  color: var(--red);    border-color: rgba(239,68,68,0.3); }
    .action-snooze   { background: rgba(100,116,139,0.08); color: var(--text-muted); border-color: rgba(100,116,139,0.3); }
    .action-escalate { background: rgba(245,158,11,0.08); color: var(--yellow); border-color: rgba(245,158,11,0.3); }
    .approval-notice { font-size: 11px; color: var(--text-muted); font-style: italic; }

    /* ── Empty state ── */
    .empty-state { text-align: center; padding: 60px 28px; color: var(--text-muted); background: var(--surface); border-radius: 12px; border: 1px solid var(--border); }

    /* ── Disclaimer ── */
    .disclaimer-wrap { max-width: 920px; margin: 0 auto; padding: 0 28px 48px; }
    .disclaimer { background: rgba(239,68,68,0.05); border: 1px solid rgba(239,68,68,0.18); border-radius: 8px; padding: 14px 18px; font-size: 12px; color: var(--text-dim); line-height: 1.6; }
    .disclaimer strong { color: var(--red); }
  </style>
</head>
<body>
  <div class="header">
    <nav class="agencyos-nav">
      <a href="../demo.html">Home</a>
      <a href="executive-summary.html">Executive</a>
      <a href="live-client-command-center.html">Clients</a>
      <a href="decision-queue.html">Decisions</a>
      <a href="problem-queue.html" class="current">Problems</a>
      <a href="live-briefing.html">Briefing</a>
      <a href="../live-data-status.html">Data Status</a>
    </nav>
    <div class="agencyos-live-tag">⚡ Live local generated from read-only GHL/Meta data.</div>
    <div class="header-row">
      <div>
        <div class="title">Problem Queue</div>
        <div class="subtitle">Human-approved recovery actions for bounded client problems. Review each item before taking any action in GHL.</div>
        <div class="sprint-badge">Sprint 15 · Stale Contact Recovery</div>
      </div>
      <div class="generated-at">Generated ${esc(generatedAt)}</div>
    </div>

    <div class="stats">
      <div class="stat total"><div class="stat-val">${totalN}</div><div class="stat-lbl">Problems</div></div>
      <div class="stat urgent"><div class="stat-val">${urgentN}</div><div class="stat-lbl">Urgent</div></div>
      <div class="stat high"><div class="stat-val">${highN}</div><div class="stat-lbl">High</div></div>
      <div class="stat medium"><div class="stat-val">${medN}</div><div class="stat-lbl">Medium</div></div>
    </div>

    <div class="data-bar">
      <span><strong>Problem type:</strong> stale_contact_14_days</span>
      <span><strong>Detection threshold:</strong> 14 days</span>
      <span><strong>Target stages:</strong> Live, Recently Launched</span>
      <span><strong>Data source:</strong> ${esc(dataSource)}</span>
      <span><strong>Clients scanned:</strong> ${esc(String(runMeta?.client_count ?? 0))}</span>
    </div>

    <div class="alert-banner">
      <span class="alert-icon">⚠</span>
      <div>
        <strong>Draft-only mode.</strong> Nothing in this queue has been sent, created, or modified.
        All drafts require your review and explicit approval before any action is taken.
        The action buttons below are visual labels only — AgencyOS does not write to GHL.
        Execute approved actions manually in GHL.
      </div>
    </div>
  </div>

  <div class="main">
    ${cards}
  </div>

  <div class="disclaimer-wrap">
    <div class="disclaimer">
      <strong>READ-ONLY SYSTEM.</strong> AgencyOS has not sent any messages, created any tasks, or modified any records.
      Every draft in this queue was generated from your GHL and Meta data. All items require human judgement
      and explicit approval before action. This system will never act on your behalf without your go-ahead.
    </div>
  </div>
</body>
</html>`;
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n  build-problem-queue.js');
  console.log('  ' + '─'.repeat(50));

  // Load intelligence (preferred) or GHL-only fallback
  let data       = readJson(INTELLIGENCE_PATH);
  let dataSource = 'client-intelligence';

  if (!data || !data.clients) {
    console.log('  ⚠  client-intelligence.normalized.json not found — falling back to GHL data');
    data       = readJson(NORMALIZED_PATH);
    dataSource = 'ghl-only';

    if (!data || !data.clients) {
      console.error('  ✗  No client data found. Run npm run normalize or npm run intelligence:build first.');
      process.exit(1);
    }

    // Map GHL normalized format to intelligence format
    data.clients = data.clients.map(c => ({
      client_id:          c.id,
      client_name:        c.name,
      company:            c.company,
      ghl_stage:          c.ghl_stage,
      stage:              c.stage,
      owner:              c.owner,
      service_package:    c.service_package,
      go_live_date:       c.go_live_date,
      mrr:                c.mrr,
      client_confidence:  c._meta?.confidence || 'low',
      days_since_opportunity_update: c.days_since_opportunity_update,
      opportunity_last_updated:      c.opportunity_last_updated,
      contact_activity_available:    c.contact_activity_available ?? false,
      contact_risk_confidence:       c.contact_risk_confidence || 'unverified',
      renewal_risk:       c.renewal_risk,
      delivery_risk_flags:  [],
      campaign_risk_flags:  [],
      combined_risk_level:  'healthy',
      missing_data:         [],
    }));
  }

  const clients = data.clients || [];
  const meta    = data._meta  || {};

  console.log(`  ✓  ${clients.length} client(s) loaded from ${dataSource}`);

  // Load briefing for context
  const briefingText = readText(BRIEFING_PATH);
  if (briefingText) {
    console.log(`  ✓  Briefing context loaded (${(briefingText.length / 1024).toFixed(1)} KB)`);
  }

  // Detect problems
  const problems = detectProblems(clients, dataSource);

  const urgentN = problems.filter(p => p.priority === 'urgent').length;
  const highN   = problems.filter(p => p.priority === 'high').length;
  const medN    = problems.filter(p => p.priority === 'medium').length;

  console.log(`  ✓  ${problems.length} problem(s) detected (type: stale_contact_14_days)`);
  if (problems.length > 0) {
    console.log(`     urgent=${urgentN}  high=${highN}  medium=${medN}`);
    problems.forEach(p => {
      console.log(`     → [${p.priority.toUpperCase()}] ${p.client_name} — ${p._context.days_since_opportunity_update} days since opportunity update (${p._context.ghl_stage || p._context.stage})`);
    });
  } else {
    console.log('     All live/recently-launched clients have an opportunity record updated within 14 days.');
  }

  // Write JSON output
  const output = {
    _meta: {
      schema_version:          '1.0',
      generated_at:            new Date().toISOString(),
      generated_by:            'scripts/build-problem-queue.js',
      data_source:             dataSource,
      client_count:            clients.length,
      problem_count:           problems.length,
      problem_types_scanned:   Object.keys(PROBLEM_TYPES),
      detection_threshold_days: STALE_DAYS,
      target_stages:           [...ACTIVE_STAGES],
      priority_summary:        { urgent: urgentN, high: highN, medium: medN },
      all_human_approval_required: true,
      draft_only:              true,
      writeback:               false,
    },
    problems,
  };

  fs.writeFileSync(QUEUE_JSON_PATH, JSON.stringify(output, null, 2), 'utf8');
  console.log(`  ✓  JSON → data/live/problem-queue.output.json`);

  // Write HTML output
  const htmlDir = path.dirname(QUEUE_HTML_PATH);
  if (!fs.existsSync(htmlDir)) fs.mkdirSync(htmlDir, { recursive: true });
  fs.writeFileSync(QUEUE_HTML_PATH, buildHtml(problems, dataSource, { ...meta, client_count: clients.length }), 'utf8');
  console.log(`  ✓  HTML → app/generated/problem-queue.html`);
  console.log();
}

main().catch(err => {
  console.error(`\n  Fatal: ${err.message}\n`);
  process.exit(1);
});
