/**
 * build-decision-queue.js
 *
 * Reads client-intelligence.normalized.json (preferred) or falls back to
 * active-clients.normalized.json. Derives a structured decision queue from
 * client risk signals across delivery health, campaign performance, and
 * data quality gaps.
 *
 * Writes:
 *   data/live/decision-queue.output.json   — structured JSON (gitignored)
 *   app/generated/decision-queue.html      — self-contained HTML viewer (gitignored)
 *
 * READ-ONLY GUARANTEE:
 *   No API calls. No GHL/Meta writeback. All outputs are local and gitignored.
 *   Every item in the decision queue requires human review before any action.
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

const QUEUE_JSON_PATH = path.join(ROOT, 'data', 'live', 'decision-queue.output.json');
const QUEUE_HTML_PATH = path.join(ROOT, 'app', 'generated', 'decision-queue.html');

// ── Helpers ───────────────────────────────────────────────────────────────────

function readJson(filePath) {
  try { return JSON.parse(fs.readFileSync(filePath, 'utf8')); } catch { return null; }
}

function readText(filePath) {
  try { return fs.readFileSync(filePath, 'utf8'); } catch { return null; }
}

const PRIORITY_ORDER = { urgent: 0, high: 1, medium: 2, low: 3 };

// ── Decision item factory ─────────────────────────────────────────────────────

function makeDecision(overrides) {
  return {
    decision_id: null,
    client_name: null,
    decision_type: null,
    priority: 'medium',
    why_it_matters: null,
    evidence: [],
    recommended_decision: null,
    recommended_owner: 'Jesse Allan',
    suggested_next_action: null,
    human_approval_required: true,
    source: 'client-intelligence',
    created_at: new Date().toISOString(),
    ...overrides,
  };
}

// ── Decision detection logic ──────────────────────────────────────────────────

function detectDecisions(clients) {
  const decisions = [];

  for (const client of clients) {
    const name      = client.client_name || client.company || 'Unknown client';
    const stage     = client.stage || '';
    const mrr       = client.mrr || 0;
    const mrrLabel  = mrr ? `$${mrr.toLocaleString()} MRR` : 'MRR unknown';
    const daysSince = client.days_since_opportunity_update;
    const risk      = client.combined_risk_level;
    const conf      = client.client_confidence || 'low';

    // 1. Critical combined risk — immediate escalation
    if (risk === 'critical') {
      decisions.push(makeDecision({
        client_name: name,
        decision_type: 'urgent_client_risk',
        priority: 'urgent',
        why_it_matters: `${name} has a CRITICAL combined risk level — immediate intervention required before this account deteriorates further.`,
        evidence: [
          ...client.delivery_risk_flags.map(f => f.detail),
          ...client.campaign_risk_flags.map(f => f.detail),
        ].filter(Boolean),
        recommended_decision: 'Escalate to Jesse immediately. Block time today to contact this client.',
        recommended_owner: 'Jesse Allan',
        suggested_next_action: `Open GHL for ${name}, review all recent notes and activity, then call or message the client directly today.`,
        human_approval_required: true,
        source: 'combined-risk',
      }));
    }

    // 2. At-risk combined level — delivery + campaign issues together
    if (risk === 'at_risk') {
      decisions.push(makeDecision({
        client_name: name,
        decision_type: 'combined_delivery_campaign_risk',
        priority: 'high',
        why_it_matters: `${name} is AT RISK across both delivery health and campaign performance. Left unchecked this will compound.`,
        evidence: [
          ...client.delivery_risk_flags.slice(0, 3).map(f => f.detail),
          ...client.campaign_risk_flags.slice(0, 3).map(f => f.detail),
        ].filter(Boolean),
        recommended_decision: 'Review GHL delivery health and Meta campaign performance for this client today.',
        recommended_owner: 'Jesse Allan',
        suggested_next_action: `Pull the Meta Ads Manager report for ${name} alongside their GHL pipeline stage. Identify whether the issue is delivery, campaign, or both — then escalate or act.`,
        human_approval_required: true,
        source: 'combined-risk',
      }));
    }

    // 3. Live client — opportunity record not updated in 21+ days
    if (stage === 'live' && daysSince !== null && daysSince >= 21) {
      decisions.push(makeDecision({
        client_name: name,
        decision_type: 'opportunity_not_updated_live_client',
        priority: daysSince >= 30 ? 'high' : 'medium',
        why_it_matters: `${name} is a LIVE client whose opportunity record has not been updated in ${daysSince} days. Verify contact activity in GHL before treating this as client inactivity — actual contact activity is not currently fetched. If genuinely quiet, live clients without regular check-ins churn silently.`,
        evidence: [
          `Opportunity last updated: ${client.opportunity_last_updated || 'unknown'}`,
          `Stage: ${stage}`,
          mrrLabel,
        ],
        recommended_decision: daysSince >= 30
          ? 'Verify contact activity in GHL, then send a personal check-in message or call within 24 hours if warranted.'
          : 'Verify contact activity in GHL, then schedule a check-in within the next 3 business days if warranted.',
        recommended_owner: 'Account owner',
        suggested_next_action: `Check GHL for recent contact activity on ${name}. If it's genuinely gone quiet, draft a short check-in — reference what's been delivered recently and invite them to share any feedback or questions.`,
        human_approval_required: true,
        source: 'delivery-risk-flags',
      }));
    }

    // 4. Building or onboarding — opportunity record not updated in 14+ days
    if ((stage === 'building' || stage === 'onboarding') && daysSince !== null && daysSince >= 14) {
      decisions.push(makeDecision({
        client_name: name,
        decision_type: 'opportunity_not_updated_active_build',
        priority: daysSince >= 21 ? 'high' : 'medium',
        why_it_matters: `${name} is in the ${stage} stage and the opportunity record hasn't been updated in ${daysSince} days. Verify contact activity in GHL before treating this as client inactivity — actual contact activity is not currently fetched. If genuinely quiet, active builds stall when communication gaps open.`,
        evidence: [
          `Opportunity last updated: ${client.opportunity_last_updated || 'unknown'}`,
          `Stage: ${stage}`,
          `Days since opportunity update: ${daysSince}`,
        ],
        recommended_decision: 'Verify contact activity in GHL, then reach out with a progress update or asset request within 48 hours if warranted.',
        recommended_owner: 'Account owner',
        suggested_next_action: `Check GHL for recent contact activity on ${name}. If it's genuinely stalled, send a brief message: what's done, what's next, and anything you need from them to keep moving.`,
        human_approval_required: true,
        source: 'delivery-risk-flags',
      }));
    }

    // 5. Missing MRR for active client
    if (!mrr && stage !== 'exiting' && stage !== 'churned') {
      decisions.push(makeDecision({
        client_name: name,
        decision_type: 'missing_mrr',
        priority: conf === 'high' ? 'high' : 'medium',
        why_it_matters: `MRR not set in GHL for ${name}. Without it, AgencyOS cannot calculate revenue at risk, weight priority decisions by client value, or flag renewal risk correctly.`,
        evidence: [
          `Stage: ${stage}`,
          `Data confidence: ${conf}`,
          'MRR custom field is empty in GHL',
        ],
        recommended_decision: `Update the MRR custom field for ${name} in GHL.`,
        recommended_owner: 'Jesse Allan',
        suggested_next_action: `Open GHL → ${name}'s opportunity → set the MRR field to their current retainer value. This unblocks revenue-weighted risk scoring.`,
        human_approval_required: false,
        source: 'data-quality',
      }));
    }

    // 6. Missing service package for active client
    if (!client.service_package && stage !== 'exiting' && stage !== 'churned') {
      decisions.push(makeDecision({
        client_name: name,
        decision_type: 'missing_service_package',
        priority: 'medium',
        why_it_matters: `Service package not set in GHL for ${name}. Without it, AgencyOS can't determine what this client is contracted for or flag scope creep.`,
        evidence: [
          `Stage: ${stage}`,
          'Service package custom field is empty in GHL',
        ],
        recommended_decision: `Set the service package for ${name} in GHL.`,
        recommended_owner: 'Jesse Allan',
        suggested_next_action: `Open GHL opportunity for ${name} and set the service package field. Correct values: Lead Gen Pro, TAI - Scale, TAI - Respond, or similar.`,
        human_approval_required: false,
        source: 'data-quality',
      }));
    }

    // 7. Missing go-live date for onboarding or building
    if (!client.go_live_date && (stage === 'onboarding' || stage === 'building')) {
      decisions.push(makeDecision({
        client_name: name,
        decision_type: 'missing_go_live_date',
        priority: 'medium',
        why_it_matters: `No go-live date set for ${name} in ${stage}. Without a target date, there's no way to flag overdue builds or hold the team accountable to a deadline.`,
        evidence: [
          `Stage: ${stage}`,
          'Go-live date custom field is empty in GHL',
        ],
        recommended_decision: `Agree and set a go-live date for ${name} in GHL.`,
        recommended_owner: 'Jesse Allan',
        suggested_next_action: `Discuss a realistic go-live date with the team or client, then update the custom field in GHL. This enables automated overdue detection.`,
        human_approval_required: false,
        source: 'data-quality',
      }));
    }

    // 8. Missing Meta mapping — only for clients where Meta is an actual channel
    const isHighValue = mrr >= 1000 || conf === 'high';
    const metaStatusFlag = client.meta_status_flag;
    if (client.meta_required && !client.meta_matched && metaStatusFlag && (stage === 'live' || isHighValue)) {
      if (metaStatusFlag === 'meta_page_access_only') {
        decisions.push(makeDecision({
          client_name: name,
          decision_type: 'meta_page_access_only',
          priority: 'low',
          why_it_matters: `${name} has Meta page access but no confirmed ad account. Campaign performance intelligence is unavailable until an ad account is identified.`,
          evidence: [
            `Stage: ${stage}`,
            mrrLabel,
            'meta_page_access: true, meta_ad_account_id: none',
          ],
          recommended_decision: `Confirm whether ${name} has a Meta ad account, or mark the client Meta-inactive.`,
          recommended_owner: 'Jesse Allan',
          suggested_next_action: `Check Meta Business Manager for an ad account under ${name}'s page. If found, add the act_ ID to data/meta-client-map.json. If none exists, update mapping_status to "not_applicable".`,
          human_approval_required: false,
          source: 'data-quality',
        }));
      } else if (metaStatusFlag === 'meta_account_no_campaigns') {
        decisions.push(makeDecision({
          client_name: name,
          decision_type: 'meta_account_no_campaigns',
          priority: 'low',
          why_it_matters: `${name}'s Meta ad account is mapped, but no campaigns were returned for it. Either the account has no active campaigns, or it isn't being fetched correctly.`,
          evidence: [
            `Stage: ${stage}`,
            mrrLabel,
            `meta_account_id: ${client.meta_account_id}`,
          ],
          recommended_decision: `Verify ${name}'s Meta ad account is active and included in META_AD_ACCOUNT_IDS.`,
          recommended_owner: 'Jesse Allan',
          suggested_next_action: `Check Meta Business Manager for active campaigns under ${client.meta_account_id}. Confirm the account ID is in META_AD_ACCOUNT_IDS in .env, then re-run npm run meta:fetch && npm run meta:normalize && npm run intelligence:build.`,
          human_approval_required: false,
          source: 'data-quality',
        }));
      } else {
        decisions.push(makeDecision({
          client_name: name,
          decision_type: 'missing_meta_mapping',
          priority: 'medium',
          why_it_matters: `${name} runs Meta but has no ad account mapped. Campaign performance intelligence is unavailable — CPL problems, paused campaigns, and zero-spend won't be detected for this client.`,
          evidence: [
            `Stage: ${stage}`,
            mrrLabel,
            'channels includes "meta", meta_ad_account_id: none',
          ],
          recommended_decision: `Add ${name}'s Meta ad account ID to data/meta-client-map.json.`,
          recommended_owner: 'Jesse Allan',
          suggested_next_action: `Find the Meta ad account ID for ${name} in Meta Business Manager (format: act_XXXXXXXXXX). Add to data/meta-client-map.json, then run npm run intelligence:build.`,
          human_approval_required: false,
          source: 'data-quality',
        }));
      }
    }

    // 8b. Missing Google Ads customer ID — Sprint 17 readiness layer.
    // Unlike Meta, this is the ONLY Google decision item: it fires only when
    // the client actually runs Google (google_required) and the join key
    // itself is absent. It never fires just because no live Google campaign
    // data was matched — there is no live Google connection yet, so an
    // unmatched campaign is expected, not a problem to flag.
    if (client.google_required && !client.google_ads_customer_id) {
      decisions.push(makeDecision({
        client_name: name,
        decision_type: 'missing_google_customer_id',
        priority: 'low',
        why_it_matters: `${name} runs Google Ads but has no Google Ads customer ID on file. This is a readiness gap, not an urgent issue — AgencyOS has no live Google Ads connection yet (Sprint 17), so this only affects future reporting once that connection exists.`,
        evidence: [
          `Stage: ${stage}`,
          mrrLabel,
          'channels includes "google", google_ads_customer_id: none',
        ],
        recommended_decision: `Add ${name}'s Google Ads customer ID to data/meta-client-map.local.json when convenient.`,
        recommended_owner: 'Jesse Allan',
        suggested_next_action: `Find the Google Ads customer ID for ${name} (format: XXX-XXX-XXXX). Add to data/meta-client-map.local.json. No live fetch exists yet — this is for future readiness only.`,
        human_approval_required: false,
        source: 'data-quality',
      }));
    }

    // 8c. Source-of-truth verification items — client-channel mapping and
    // relationship-contact-source gaps that don't already have a dedicated
    // rule above (missing Meta/Google account IDs are covered by 8/8b — skip
    // those here to avoid duplicate items for the same underlying gap).
    // These are explicitly DATA-QUALITY items, not client-risk items: the
    // uncertainty is in what AgencyOS knows, not in the client relationship.
    // See docs/client-source-of-truth-hardening.md.
    const alreadyCovered = /Meta ad account|Google Ads customer ID/i;
    for (const item of (client.verification_required || [])) {
      if (alreadyCovered.test(item)) continue;
      decisions.push(makeDecision({
        client_name: name,
        decision_type: 'source_of_truth_verification',
        priority: 'low',
        why_it_matters: `${name} has a data-quality gap, not a confirmed client-risk signal: ${item}. Downstream Decision Queue / Problem Queue items for this client should be read with this uncertainty in mind until verified.`,
        evidence: [item, `Stage: ${stage}`, `Data confidence: ${conf}`],
        recommended_decision: item,
        recommended_owner: 'Jesse Allan',
        suggested_next_action: `Review ${name} on the Client Source-of-Truth Review page (app/generated/client-source-of-truth-review.html) and resolve: ${item}`,
        human_approval_required: false,
        source: 'data-quality',
      }));
    }

    // 9. High-value client with medium or low confidence
    if (mrr >= 1500 && conf !== 'high') {
      decisions.push(makeDecision({
        client_name: name,
        decision_type: 'high_value_low_confidence',
        priority: 'high',
        why_it_matters: `${name} is a high-value client (${mrrLabel}) but has ${conf} data confidence. Missing fields reduce risk detection accuracy for an account that represents significant revenue.`,
        evidence: [
          mrrLabel,
          `Data confidence: ${conf}`,
          `Missing data: ${(client.missing_data || []).join(', ') || 'none listed'}`,
        ],
        recommended_decision: `Prioritise filling GHL data gaps for ${name} — they're too high-value to have incomplete records.`,
        recommended_owner: 'Jesse Allan',
        suggested_next_action: `Open GHL for ${name} and fill: ${(client.missing_data || []).join(', ')}. Aim to reach high confidence status.`,
        human_approval_required: false,
        source: 'data-quality',
      }));
    }
  }

  // 10. Portfolio-wide: zero Meta mappings configured — only counts clients
  // where Meta is an actual channel. Google-only / no-channel clients never
  // contribute to this check.
  const metaRequiredClients = clients.filter(c => c.meta_required);
  const unmatchedAll = metaRequiredClients.length > 0 && metaRequiredClients.every(c => !c.meta_matched);
  if (unmatchedAll) {
    decisions.push(makeDecision({
      client_name: null,
      decision_type: 'no_meta_mappings_configured',
      priority: 'medium',
      why_it_matters: `0 of ${metaRequiredClients.length} Meta-channel clients have a matched Meta ad account. Campaign risk intelligence is unavailable for clients that actually run Meta. You're flying blind on ad performance for them.`,
      evidence: [
        'data/meta-client-map.json contains only placeholder/incomplete entries for Meta-channel clients',
        `${metaRequiredClients.length} Meta-channel clients all have meta_matched: false`,
        'No campaign CPL, spend, or frequency data is feeding into risk scores for these clients',
      ],
      recommended_decision: 'Update data/meta-client-map.json with real Meta ad account IDs for Meta-channel clients.',
      recommended_owner: 'Jesse Allan',
      suggested_next_action: 'Open Meta Business Manager → Ad Accounts. Copy each account ID (format: act_XXXXXXXXXX). Add each entry to data/meta-client-map.json. Re-run: npm run intelligence:build.',
      human_approval_required: false,
      source: 'data-quality',
    }));
  }

  // Sort by priority order, then alphabetically by client name
  decisions.sort((a, b) => {
    const pa = PRIORITY_ORDER[a.priority] ?? 99;
    const pb = PRIORITY_ORDER[b.priority] ?? 99;
    if (pa !== pb) return pa - pb;
    return (a.client_name || 'zzz').localeCompare(b.client_name || 'zzz');
  });

  // Assign sequential IDs
  const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, '');
  decisions.forEach((d, i) => {
    d.decision_id = `dec_${dateTag}_${String(i + 1).padStart(3, '0')}`;
  });

  return decisions;
}

// ── HTML helpers ──────────────────────────────────────────────────────────────

function esc(str) {
  return String(str ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}

function priorityStyle(priority) {
  switch (priority) {
    case 'urgent': return { border: '#ef4444', bg: 'rgba(239,68,68,0.08)', badge: '#ef4444' };
    case 'high':   return { border: '#f97316', bg: 'rgba(249,115,22,0.08)', badge: '#f97316' };
    case 'medium': return { border: '#f59e0b', bg: 'rgba(245,158,11,0.08)', badge: '#f59e0b' };
    default:       return { border: '#64748b', bg: 'rgba(100,116,139,0.08)', badge: '#64748b' };
  }
}

function decisionCard(d) {
  const s = priorityStyle(d.priority);
  const evidenceHtml = d.evidence.length
    ? `<ul class="evidence-list">${d.evidence.map(e => `<li>${esc(e)}</li>`).join('')}</ul>`
    : '';
  const approvalBadge = d.human_approval_required
    ? `<span class="approval-badge">⚠ Human approval required</span>`
    : `<span class="approval-badge data-fix">✓ Data-quality fix — no approval needed</span>`;

  return `
  <div class="decision-card" style="border-left-color:${s.border};background:${s.bg};">
    <div class="decision-header">
      <div class="decision-meta">
        <span class="priority-badge" style="background:${s.badge};">${esc(d.priority.toUpperCase())}</span>
        <span class="decision-type">${esc(d.decision_type.replace(/_/g,' '))}</span>
        ${d.client_name
          ? `<span class="client-tag">${esc(d.client_name)}</span>`
          : `<span class="client-tag portfolio">Portfolio-wide</span>`}
      </div>
      <span class="decision-id">${esc(d.decision_id)}</span>
    </div>
    <div class="why-matters">${esc(d.why_it_matters)}</div>
    ${evidenceHtml}
    <div class="recommendation"><strong>Decision:</strong> ${esc(d.recommended_decision)}</div>
    <div class="next-action"><strong>Next action:</strong> ${esc(d.suggested_next_action)}</div>
    <div class="decision-footer">
      <span class="owner-tag">Owner: ${esc(d.recommended_owner)}</span>
      ${approvalBadge}
      <span class="source-tag">${esc(d.source)}</span>
    </div>
  </div>`;
}

// ── HTML page builder ─────────────────────────────────────────────────────────

function buildHtml(decisions, dataSource, meta) {
  const generatedAt = new Date().toLocaleString('en-AU', {
    weekday: 'short', day: 'numeric', month: 'short', year: 'numeric',
    hour: '2-digit', minute: '2-digit', timeZoneName: 'short',
  });

  const urgentCount  = decisions.filter(d => d.priority === 'urgent').length;
  const highCount    = decisions.filter(d => d.priority === 'high').length;
  const medCount     = decisions.filter(d => d.priority === 'medium').length;
  const lowCount     = decisions.filter(d => d.priority === 'low').length;
  const approvalReq  = decisions.filter(d => d.human_approval_required).length;
  const riskSummary  = Object.entries(meta?.risk_summary || {}).map(([k,v]) => `${k}=${v}`).join('  ') || 'n/a';

  const cards = decisions.length
    ? decisions.map(decisionCard).join('')
    : `<div class="empty-state">No decisions generated — all clients look healthy and data quality is good.</div>`;

  return `<!DOCTYPE html>
<html lang="en" data-theme="current">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Decision Queue — AgencyOS</title>
  <link rel="stylesheet" href="../theme/agencyos-theme.css" />
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
    :root {
      --bg: #0d0f14; --surface: #161a23; --surface-2: #1e2330; --surface-3: #252b3a;
      --border: #2a3047; --accent: #4f7cff; --accent-dim: rgba(79,124,255,0.12);
      --green: #22c55e; --yellow: #f59e0b; --red: #ef4444; --orange: #f97316;
      --purple: #a855f7;
      --text: #e2e8f0; --text-muted: #64748b; --text-dim: #94a3b8;
      --font: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
    }
    body { background: var(--bg); color: var(--text); font-family: var(--font); font-size: 14px; line-height: 1.5; min-height: 100vh; }
    .header { max-width: 900px; margin: 0 auto; padding: 40px 28px 24px; }
    .header-row { display: flex; align-items: flex-start; justify-content: space-between; margin-bottom: 20px; gap: 16px; }
    .title { font-size: 26px; font-weight: 800; letter-spacing: -0.5px; }
    .subtitle { font-size: 13px; color: var(--text-dim); margin-top: 5px; max-width: 480px; line-height: 1.55; }
    .generated-at { font-size: 11px; color: var(--text-muted); white-space: nowrap; padding-top: 6px; }
    .stats { display: flex; gap: 10px; flex-wrap: wrap; margin-bottom: 20px; }
    .stat { background: var(--surface); border: 1px solid var(--border); border-radius: 10px; padding: 12px 18px; text-align: center; min-width: 72px; }
    .stat-val { font-size: 22px; font-weight: 800; color: var(--text); }
    .stat-lbl { font-size: 10px; color: var(--text-muted); text-transform: uppercase; letter-spacing: 0.5px; margin-top: 2px; }
    .stat.urgent .stat-val { color: var(--red); }
    .stat.high   .stat-val { color: var(--orange); }
    .stat.medium .stat-val { color: var(--yellow); }
    .stat.needs-approval .stat-val { color: var(--accent); }
    .data-bar { background: var(--surface); border: 1px solid var(--border); border-radius: 8px; padding: 10px 16px; font-size: 12px; color: var(--text-dim); margin-bottom: 28px; display: flex; flex-wrap: wrap; gap: 12px; }
    .data-bar strong { color: var(--text-dim); font-weight: 600; }
    .main { max-width: 900px; margin: 0 auto; padding: 0 28px 60px; }
    .decision-card {
      border-left: 4px solid;
      border-radius: 10px;
      padding: 18px 20px;
      margin-bottom: 12px;
      border-top: 1px solid rgba(255,255,255,0.05);
      border-right: 1px solid rgba(255,255,255,0.05);
      border-bottom: 1px solid rgba(255,255,255,0.05);
    }
    .decision-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 10px; gap: 12px; }
    .decision-meta { display: flex; flex-wrap: wrap; gap: 6px; align-items: center; }
    .priority-badge { font-size: 10px; font-weight: 800; padding: 2px 9px; border-radius: 20px; color: white; letter-spacing: 0.5px; }
    .decision-type { font-size: 12px; color: var(--text-dim); text-transform: capitalize; }
    .client-tag { font-size: 11px; font-weight: 600; background: var(--accent-dim); color: var(--accent); padding: 2px 9px; border-radius: 10px; }
    .client-tag.portfolio { background: rgba(168,85,247,0.12); color: var(--purple); }
    .decision-id { font-size: 10px; color: var(--text-muted); font-family: 'SF Mono', Menlo, monospace; white-space: nowrap; flex-shrink: 0; }
    .why-matters { font-size: 13px; color: var(--text); margin-bottom: 10px; line-height: 1.55; }
    .evidence-list { list-style: none; margin: 0 0 10px; padding: 0; }
    .evidence-list li { font-size: 12px; color: var(--text-dim); padding: 2px 0 2px 16px; position: relative; }
    .evidence-list li::before { content: '—'; position: absolute; left: 0; color: var(--text-muted); }
    .recommendation { font-size: 13px; margin-bottom: 6px; }
    .next-action { font-size: 12px; color: var(--text-dim); margin-bottom: 12px; }
    .decision-footer { display: flex; gap: 10px; flex-wrap: wrap; align-items: center; border-top: 1px solid rgba(255,255,255,0.05); padding-top: 10px; }
    .owner-tag { font-size: 11px; color: var(--text-dim); }
    .approval-badge { font-size: 10px; font-weight: 600; background: rgba(245,158,11,0.10); color: var(--yellow); padding: 2px 9px; border-radius: 10px; border: 1px solid rgba(245,158,11,0.25); }
    .approval-badge.data-fix { background: rgba(34,197,94,0.08); color: var(--green); border-color: rgba(34,197,94,0.2); }
    .source-tag { font-size: 10px; color: var(--text-muted); margin-left: auto; font-family: 'SF Mono', Menlo, monospace; }
    .empty-state { text-align: center; padding: 60px 28px; color: var(--text-muted); }
    .disclaimer-wrap { max-width: 900px; margin: 0 auto; padding: 0 28px 48px; }
    .disclaimer { background: rgba(245,158,11,0.05); border: 1px solid rgba(245,158,11,0.18); border-radius: 8px; padding: 14px 18px; font-size: 12px; color: var(--text-dim); line-height: 1.6; }
    .disclaimer strong { color: var(--yellow); }
    .nav-back { font-size: 12px; color: var(--text-muted); text-decoration: none; display: inline-block; margin-bottom: 20px; }
    .nav-back:hover { color: var(--text); }
    .agencyos-nav { display: flex; flex-wrap: wrap; gap: 4px; margin-bottom: 10px; }
    .agencyos-nav a { font-size: 11px; font-weight: 600; color: var(--text-dim); text-decoration: none; padding: 5px 10px; border-radius: 6px; background: var(--surface); border: 1px solid var(--border); }
    .agencyos-nav a:hover { color: var(--text); border-color: var(--accent); }
    .agencyos-nav a.current { color: var(--accent); border-color: var(--accent); background: var(--accent-dim); }
    .agencyos-live-tag { font-size: 11px; font-weight: 700; color: var(--green); text-transform: uppercase; letter-spacing: 0.05em; margin-bottom: 18px; }
  </style>
</head>
<body>
  <div class="header">
    <nav class="agencyos-nav">
      <a href="../demo.html">Home</a>
      <a href="executive-summary.html">Executive</a>
      <a href="live-client-command-center.html">Clients</a>
      <a href="decision-queue.html" class="current">Decisions</a>
      <a href="problem-queue.html">Problems</a>
      <a href="live-briefing.html">Briefing</a>
      <a href="../live-data-status.html">Data Status</a>
    </nav>
    <div class="agencyos-live-tag">⚡ Live local generated from read-only GHL/Meta data.</div>
    <div class="header-row">
      <div>
        <div class="title">Decision Queue</div>
        <div class="subtitle">Daily decisions derived from client intelligence — review each item before acting in GHL or Meta.</div>
      </div>
      <div class="generated-at">Generated ${esc(generatedAt)}</div>
    </div>

    <div class="stats">
      <div class="stat urgent">
        <div class="stat-val">${urgentCount}</div>
        <div class="stat-lbl">Urgent</div>
      </div>
      <div class="stat high">
        <div class="stat-val">${highCount}</div>
        <div class="stat-lbl">High</div>
      </div>
      <div class="stat medium">
        <div class="stat-val">${medCount}</div>
        <div class="stat-lbl">Medium</div>
      </div>
      <div class="stat">
        <div class="stat-val">${lowCount}</div>
        <div class="stat-lbl">Low</div>
      </div>
      <div class="stat needs-approval">
        <div class="stat-val">${approvalReq}</div>
        <div class="stat-lbl">Needs Approval</div>
      </div>
      <div class="stat">
        <div class="stat-val">${decisions.length}</div>
        <div class="stat-lbl">Total Items</div>
      </div>
    </div>

    <div class="data-bar">
      <span><strong>Source:</strong> ${esc(dataSource)}</span>
      <span><strong>Clients:</strong> ${esc(String(meta?.client_count ?? clients?.length ?? 0))}</span>
      <span><strong>Meta matched:</strong> ${esc(String(meta?.meta_matched ?? 0))} of ${esc(String(meta?.meta_required ?? 0))} Meta-channel clients</span>
      <span><strong>Risk summary:</strong> ${esc(riskSummary)}</span>
    </div>
  </div>

  <div class="main">
    ${cards}
  </div>

  <div class="disclaimer-wrap">
    <div class="disclaimer">
      <strong>⚠ Human review required.</strong> Every item in this queue is AI-derived from GHL and Meta Ads data.
      These are recommendations, not instructions. Do not act on any item without reviewing the underlying GHL record.
      No changes have been made to GHL, Meta, or any live system. AgencyOS is read-only.
      All decisions require your judgement before action.
    </div>
  </div>
</body>
</html>`;
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log('\n  build-decision-queue.js');
  console.log('  ' + '─'.repeat(50));

  // Load intelligence file (preferred) or fall back to GHL-only normalized data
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

    // Map GHL normalized format to match intelligence format expectations
    data.clients = data.clients.map(c => ({
      client_id:          c.id,
      client_name:        c.name,
      company:            c.company,
      stage:              c.stage,
      owner:              c.owner,
      service_package:    c.service_package,
      go_live_date:       c.go_live_date,
      mrr:                c.mrr,
      client_confidence:  c._meta?.confidence || 'low',
      health_score:       c.health_score,
      days_since_opportunity_update: c.days_since_opportunity_update,
      opportunity_last_updated:      c.opportunity_last_updated,
      contact_activity_available:    c.contact_activity_available ?? false,
      contact_risk_confidence:       c.contact_risk_confidence || 'unverified',
      renewal_risk:       c.renewal_risk,
      meta_matched:       false,
      delivery_risk_flags:  [],
      campaign_risk_flags:  [],
      combined_risk_level:  c.health_score !== null
        ? (c.health_score < 40 ? 'at_risk' : c.health_score < 60 ? 'watch' : 'healthy')
        : 'healthy',
      missing_data: [],
    }));
  }

  const clients = data.clients || [];
  const meta    = data._meta  || {};

  console.log(`  ✓  ${clients.length} client(s) loaded from ${dataSource}`);

  // Load briefing for context (referenced in output, not parsed)
  const briefingText = readText(BRIEFING_PATH);
  if (briefingText) {
    console.log(`  ✓  Briefing loaded (${(briefingText.length / 1024).toFixed(1)} KB)`);
  } else {
    console.log('  ⚠  No briefing found — decision queue continues without briefing context');
  }

  // Generate decisions
  const decisions = detectDecisions(clients);

  const urgentN = decisions.filter(d => d.priority === 'urgent').length;
  const highN   = decisions.filter(d => d.priority === 'high').length;
  const medN    = decisions.filter(d => d.priority === 'medium').length;
  const lowN    = decisions.filter(d => d.priority === 'low').length;

  console.log(`  ✓  ${decisions.length} decision item(s) generated`);
  console.log(`     urgent=${urgentN}  high=${highN}  medium=${medN}  low=${lowN}`);

  // Write JSON
  const output = {
    _meta: {
      schema_version:          '1.0',
      generated_at:            new Date().toISOString(),
      generated_by:            'scripts/build-decision-queue.js',
      data_source:             dataSource,
      client_count:            clients.length,
      decision_count:          decisions.length,
      priority_summary:        { urgent: urgentN, high: highN, medium: medN, low: lowN },
      human_approval_required: decisions.filter(d => d.human_approval_required).length,
    },
    decisions,
  };

  fs.writeFileSync(QUEUE_JSON_PATH, JSON.stringify(output, null, 2), 'utf8');
  console.log(`  ✓  JSON → data/live/decision-queue.output.json`);

  // Write HTML
  const htmlDir = path.dirname(QUEUE_HTML_PATH);
  if (!fs.existsSync(htmlDir)) fs.mkdirSync(htmlDir, { recursive: true });
  fs.writeFileSync(QUEUE_HTML_PATH, buildHtml(decisions, dataSource, meta), 'utf8');
  console.log(`  ✓  HTML → app/generated/decision-queue.html`);

  // Print top 5 to terminal
  if (decisions.length > 0) {
    console.log();
    console.log('  Top decisions:');
    decisions.slice(0, 5).forEach((d, i) => {
      const label = d.client_name || 'Portfolio';
      console.log(`  ${i + 1}. [${d.priority.toUpperCase()}] ${label} — ${d.decision_type.replace(/_/g, ' ')}`);
    });
  }

  console.log();
}

main().catch(err => {
  console.error(`\n  Fatal: ${err.message}\n`);
  process.exit(1);
});
