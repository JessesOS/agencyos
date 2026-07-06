/**
 * run-client-risk-briefing.js
 *
 * Reads normalized client data, sends it to Claude, and writes a
 * client risk briefing to data/live/client-risk-briefing.output.md
 *
 * Usage:
 *   npm run risk-briefing
 *   node scripts/run-client-risk-briefing.js
 *   node scripts/run-client-risk-briefing.js --dry-run   (print prompt only)
 *
 * Prerequisites:
 *   1. Run 'npm run normalize' first (creates active-clients.normalized.json)
 *   2. Set ANTHROPIC_API_KEY in .env
 *
 * READ-ONLY:
 *   This script never writes to GHL, Meta, or any live system.
 *   It reads local files and writes a local Markdown output file.
 *   A human must read and approve all recommendations before acting.
 *
 * Output files:
 *   data/live/client-risk-briefing.output.md   — latest briefing
 *   data/live/client-risk-briefing.previous.md — prior run (for comparison)
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { config as loadEnv } from 'dotenv';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// .env is local-only and never committed — load it before reading any env vars
loadEnv({ path: path.join(ROOT, '.env') });

// ── Config ────────────────────────────────────────────────────────────────────

const DRY_RUN = process.argv.includes('--dry-run');

// Prefer the joined client intelligence file if it exists — it includes Meta campaign data.
// Fall back to GHL-only normalized data if intelligence file hasn't been built yet.
const INTELLIGENCE_PATH = path.join(ROOT, 'data', 'live', 'client-intelligence.normalized.json');
const NORMALIZED_PATH   = path.join(ROOT, 'data', 'live', 'active-clients.normalized.json');
const TASKS_PATH        = path.join(ROOT, 'sample-data', 'tasks.json');
const RISKS_PATH        = path.join(ROOT, 'sample-data', 'client-risks.json');
const OUTPUT_PATH       = path.join(ROOT, 'data', 'live', 'client-risk-briefing.output.md');
const PREVIOUS_PATH     = path.join(ROOT, 'data', 'live', 'client-risk-briefing.previous.md');

const MODEL = process.env.AGENT_MODEL || 'claude-sonnet-4-6';

// ── Load Data ─────────────────────────────────────────────────────────────────

function loadData() {
  // Prefer joined intelligence file (GHL + Meta); fall back to GHL-only
  let normalized;
  let dataSource;
  if (fs.existsSync(INTELLIGENCE_PATH)) {
    normalized = JSON.parse(fs.readFileSync(INTELLIGENCE_PATH, 'utf8'));
    dataSource = 'intelligence';
    // Intelligence file uses 'clients' array — normalise field for downstream use
    // (active-clients uses 'clients' too, but intelligence has richer per-client structure)
    console.log(`✓  Using client intelligence file (GHL + Meta joined)`);
  } else if (fs.existsSync(NORMALIZED_PATH)) {
    normalized = JSON.parse(fs.readFileSync(NORMALIZED_PATH, 'utf8'));
    dataSource = 'ghl-only';
    console.log(`   Client intelligence file not found — using GHL-only normalized data`);
    console.log(`   Run: npm run meta:normalize && npm run intelligence:build`);
  } else {
    console.error('❌ No normalized data found. Run: npm run normalize');
    process.exit(1);
  }

  // Tasks (optional context)
  const tasks = fs.existsSync(TASKS_PATH)
    ? JSON.parse(fs.readFileSync(TASKS_PATH, 'utf8'))
    : null;

  // Prior risk register (optional context)
  const priorRisks = fs.existsSync(RISKS_PATH)
    ? JSON.parse(fs.readFileSync(RISKS_PATH, 'utf8'))
    : null;

  return { normalized, dataSource, tasks, priorRisks };
}

// ── Build Prompt ──────────────────────────────────────────────────────────────

function buildPrompt(normalized, dataSource, tasks, priorRisks) {
  const clients    = normalized.clients || [];
  const meta       = normalized._meta || {};
  const dataMode   = meta.data_mode || meta.meta_data_mode || 'unknown';
  const generatedAt = meta.generated_at || meta.normalized_at || 'unknown';

  // Determine Meta data context for the prompt
  const isIntelligence   = dataSource === 'intelligence';
  const metaMatched      = isIntelligence ? (meta.meta_matched || 0) : 0;
  const metaUnmatched    = isIntelligence ? (meta.meta_unmatched || 0) : 0;
  const metaDataMode     = isIntelligence ? (meta.meta_data_mode || 'unknown') : 'not available';
  const metaNote         = isIntelligence ? meta.meta_data_note : null;

  // Slim down client data for the prompt — only send what the agent needs
  const clientSummaries = clients.map(c => {
    if (isIntelligence) {
      // Intelligence record — includes joined Meta data
      return {
        id:                   c.client_id,
        name:                 c.client_name,
        package:              c.service_package,
        mrr:                  c.mrr,
        stage:                c.stage,
        ghl_stage:            c.ghl_stage,
        owner:                c.owner,
        health_score:         c.health_score,
        days_since_opportunity_update: c.days_since_opportunity_update,
        opportunity_last_updated:      c.opportunity_last_updated,
        contact_activity_available:    c.contact_activity_available ?? false,
        contact_risk_confidence:       c.contact_risk_confidence || 'unverified',
        renewal_risk:         c.renewal_risk,
        client_confidence:    c.client_confidence,
        combined_risk_level:  c.combined_risk_level,
        meta_matched:         c.meta_matched,
        meta_data_mode:       c.meta_data_mode,
        campaign_summary:     c.campaign_summary,
        campaign_risk_flags:  c.campaign_risk_flags?.slice(0, 4) || [],
        delivery_risk_flags:  c.delivery_risk_flags?.slice(0, 4) || [],
        recommended_focus:    c.recommended_focus,
        missing_data:         c.missing_data,
      };
    } else {
      // GHL-only normalized record
      return {
        id:                   c.id,
        name:                 c.name,
        package:              c.package,
        mrr:                  c.mrr,
        stage:                c.stage,
        owner:                c.owner,
        health_score:         c.health_score,
        health_score_basis:   c.health_score_basis,
        sentiment:            c.sentiment,
        main_blocker:         c.main_blocker,
        opportunity_last_updated:      c.opportunity_last_updated,
        days_since_opportunity_update: c.days_since_opportunity_update,
        contact_activity_available:    c.contact_activity_available ?? false,
        contact_risk_confidence:       c.contact_risk_confidence || 'unverified',
        renewal_risk:         c.renewal_risk,
        contract_end_date:    c.contract_end_date,
        meta_cpl:             c.meta_status?.cpl ?? null,
        meta_target_cpl:      c.meta_status?.target_cpl ?? null,
        meta_leads_mtd:       c.meta_status?.leads_mtd ?? null,
        meta_alert:           c.meta_status?.alert ?? null,
        notes:                c.notes,
        last_meeting_summary: c.last_meeting_summary,
        data_confidence:      c._meta?.confidence,
      };
    }
  });

  // Open tasks summary (only critical and high priority)
  const urgentTasks = tasks?.tasks?.filter(t =>
    ['critical', 'high'].includes(t.priority) && t.status !== 'completed'
  ).map(t => ({
    client: t.client_name,
    title: t.title,
    due: t.due,
    owner: t.owner,
    priority: t.priority,
  })) || [];

  const systemPrompt = `You are the Client Risk Agent for RT Digital — an Australian digital marketing agency specialising in GoHighLevel CRM builds and Meta Ads for tradies and home services businesses.

Your role: Analyse normalized client data and produce a clear, actionable client risk briefing for Jesse Allan (CEO). Follow the AgencyOS briefing output standard exactly.

SCOPE (non-negotiable):
- Only assess clients from the Active Clients Pipeline. Do not assess prospects, archived clients, general contacts, or records outside the designated active pipeline. The data fed to you has already been filtered — if a record is present, it has passed the pipeline gate. Never reference or speculate about clients not in the input.

GUARDRAILS (non-negotiable):
- READ-ONLY. You do not send messages, update GHL, pause campaigns, or take any live system action.
- Do not invent data. If a field is null, say so. If confidence is low, disclose it.
- days_since_opportunity_update / opportunity_last_updated reflect when the GHL opportunity RECORD last changed (a proxy), NOT verified client contact — contact_activity_available is false for every client in this dataset. Never write "hasn't been contacted," "no contact in X days," or similar as fact. Say "opportunity record not updated in X days — verify contact activity in GHL" instead.
- Do not assert client sentiment without a direct signal in the notes or tags.
- Maximum 3 Critical flags per briefing. If everything is critical, nothing is.
- All draft messages must be labelled: ⚠️ DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING
- No corporate filler. No hedging. No "it may be advisable to consider." Direct, plain-English, Australian agency tone.
- Every recommended action needs: what (specific), who (named person or role), when (specific date or window).
- Risk signals must use actual numbers vs targets — not adjectives. "CPL $263 vs $60 target — 4.4× over" not "CPL is very high."
- The briefing ends with the Human Approval Required block verbatim.

OUTPUT FORMAT: Markdown. 8 required sections in order. Do not skip any section. Do not add sections not specified.`;

  const metaContext = isIntelligence
    ? `Meta Ads data: ${metaDataMode} mode · ${metaMatched} client(s) matched · ${metaUnmatched} unmatched${metaNote ? ' · NOTE: ' + metaNote : ''}`
    : `Meta Ads data: not available in this dataset — GHL signals only`;

  const userPrompt = `Today is ${new Date().toISOString().split('T')[0]}.
Data source: ${isIntelligence ? 'client-intelligence.normalized.json (GHL + Meta joined)' : 'active-clients.normalized.json (GHL only)'}
Data generated at: ${generatedAt}
${metaContext}

CLIENT DATA (${isIntelligence ? 'intelligence records — includes campaign_summary and risk flags from both GHL and Meta' : 'GHL normalized records'}):
\`\`\`json
${JSON.stringify(clientSummaries, null, 2)}
\`\`\`

URGENT OPEN TASKS (critical + high priority only):
\`\`\`json
${JSON.stringify(urgentTasks, null, 2)}
\`\`\`

${priorRisks ? `PRIOR RISK REGISTER (for comparison — are risks new or ongoing?):
\`\`\`json
${JSON.stringify(priorRisks.risks?.map(r => ({ client: r.client_name, severity: r.severity, days_open: r.days_open, status: r.status })), null, 2)}
\`\`\`` : ''}

Produce a Client Risk Briefing with ALL 8 sections below, in this exact order:

---

## Client Risk Briefing — ${new Date().toISOString().split('T')[0]}

## 1. Executive Summary

One paragraph (max 4 sentences). Overall portfolio health characterisation, total MRR at risk (dollar figure), and the single most urgent action today.

## 2. Critical Client Risks

For each client with health_score < 50 OR renewal_risk = critical. Maximum 3 entries. If none qualify, write "No clients currently at critical risk."

For each critical client:
**[Client Name]** (Health: [score]/100 · MRR: $[amount] · Renews: [date if within 60 days])
- **Risk signals:** [list signals with ACTUAL numbers vs targets — e.g. "CPL $263 vs $60 target — 4.4× over"]
- **Internal action:** [specific action · named owner · specific date or time window]
- **⚠️ DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING**
  > [Full draft message referencing the specific client situation. Reference the actual CPL figure, timeline, or issue. Write in appropriate relationship tone.]

## 3. Watchlist

For each client with health_score 50–74, OR at-risk stage with health above 50, OR pre-launch with a blocker. 1–2 sentences per client covering what to monitor and the escalation trigger.

## 4. Recommended Internal Actions

A Markdown table. Every row needs: what (specific task) · who (named person or role) · when (specific date or window). Critical rows first.

| Priority | Action | Owner | Due |
|---|---|---|---|
| 🔴 Critical | ... | ... | ... |

## 5. Healthy Clients

For each client with health_score ≥ 75 and no at-risk flags. 2–3 sentences: health score, key metric (CPL actual vs target, leads MTD), notable signal (expansion, referral, upsell trigger).

## 6. Draft Client Messages

Collect ALL draft messages from Section 2 here for easy review. Format:

**Client:** [Name] · **Priority:** [level]
⚠️ DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING

> [Full message text]

If no messages needed: "No draft client messages required this briefing."

## 7. Data Gaps and Low Confidence Items

Disclose any records with null fields, inferred values, or medium/low confidence. Explain how each gap affected the analysis. If all records are clean: "All [N] client records are high confidence. No significant data gaps identified."

## 8. Human Approval Required

---
## Human Approval Required

This briefing is read-only output from the AgencyOS Client Risk Agent.

**No messages have been sent.**
**No records have been updated in GHL, Meta, or any live system.**
**No pipeline stages have been changed.**

Before taking any action based on this briefing:
1. Review all recommended actions and confirm you agree with the framing
2. Edit and personally approve any draft messages before sending
3. Assign owners and due dates before delegating

All critical escalations must be actioned by Jesse personally.

*Generated by Client Risk Agent · AgencyOS · Data mode: ${dataMode} · ${new Date().toISOString()}*

---`;


  return { systemPrompt, userPrompt };
}

// ── Run Agent ─────────────────────────────────────────────────────────────────

async function runAgent(systemPrompt, userPrompt) {
  // Dynamic import so the script runs without SDK if --dry-run is used
  const Anthropic = (await import('@anthropic-ai/sdk')).default;
  const client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  console.log(`   Calling Claude (${MODEL})...`);

  const response = await client.messages.create({
    model: MODEL,
    max_tokens: 3500,
    messages: [
      { role: 'user', content: userPrompt },
    ],
    system: systemPrompt,
  });

  return response.content[0].text;
}

// ── Write Output ──────────────────────────────────────────────────────────────

function writeOutput(content) {
  // Rotate: previous → archive, current → previous
  if (fs.existsSync(OUTPUT_PATH)) {
    fs.copyFileSync(OUTPUT_PATH, PREVIOUS_PATH);
  }

  fs.mkdirSync(path.dirname(OUTPUT_PATH), { recursive: true });
  fs.writeFileSync(OUTPUT_PATH, content, 'utf8');
}

// ── Main ──────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`\n🤖 AgencyOS — Client Risk Agent`);
  console.log(`   Model:  ${MODEL}`);
  console.log(`   Output: ${path.relative(ROOT, OUTPUT_PATH)}\n`);

  const { normalized, dataSource, tasks, priorRisks } = loadData();
  const clientCount = normalized.clients?.length || 0;
  console.log(`✓  Loaded ${clientCount} client records (${dataSource})`);
  if (tasks) console.log(`✓  Loaded ${tasks.tasks?.length || 0} open tasks`);
  if (priorRisks) console.log(`✓  Loaded prior risk register (${priorRisks.risks?.length || 0} entries)`);

  const { systemPrompt, userPrompt } = buildPrompt(normalized, dataSource, tasks, priorRisks);

  if (DRY_RUN) {
    console.log('\n── DRY RUN — Prompt only (no API call) ─────────────────────────\n');
    console.log('SYSTEM:\n', systemPrompt);
    console.log('\nUSER:\n', userPrompt.substring(0, 800) + '...[truncated]');
    console.log('\n── End dry run ──────────────────────────────────────────────────\n');
    return;
  }

  if (!process.env.ANTHROPIC_API_KEY) {
    console.error('❌ ANTHROPIC_API_KEY not set.');
    console.error('   Add it to .env file (see .env.example)');
    console.error('   Or run: ANTHROPIC_API_KEY=sk-... npm run risk-briefing');
    console.error('\n   To see the prompt without an API key: npm run risk-briefing -- --dry-run');
    process.exit(1);
  }

  let output;
  try {
    output = await runAgent(systemPrompt, userPrompt);
  } catch (err) {
    console.error('❌ API call failed:', err.message);
    process.exit(1);
  }

  writeOutput(output);

  console.log(`✓  Briefing written to ${path.relative(ROOT, OUTPUT_PATH)}`);
  if (fs.existsSync(PREVIOUS_PATH)) {
    console.log(`✓  Prior briefing archived to ${path.relative(ROOT, PREVIOUS_PATH)}`);
  }

  console.log(`\n⚠️  HUMAN REVIEW REQUIRED`);
  console.log(`   Read the briefing at: ${path.relative(ROOT, OUTPUT_PATH)}`);
  console.log(`   All DRAFT messages require explicit approval before sending.`);
  console.log(`   No actions have been taken in GHL, Meta, or any live system.\n`);
  console.log(`✅ Client risk briefing complete.\n`);
}

main().catch(err => {
  console.error('Fatal error:', err);
  process.exit(1);
});
