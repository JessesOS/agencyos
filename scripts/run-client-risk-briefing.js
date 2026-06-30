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
const NORMALIZED_PATH = path.join(ROOT, 'data', 'live', 'active-clients.normalized.json');
const TASKS_PATH      = path.join(ROOT, 'sample-data', 'tasks.json');
const RISKS_PATH      = path.join(ROOT, 'sample-data', 'client-risks.json');
const OUTPUT_PATH     = path.join(ROOT, 'data', 'live', 'client-risk-briefing.output.md');
const PREVIOUS_PATH   = path.join(ROOT, 'data', 'live', 'client-risk-briefing.previous.md');

const MODEL = process.env.AGENT_MODEL || 'claude-sonnet-4-6';

// ── Load Data ─────────────────────────────────────────────────────────────────

function loadData() {
  // Normalized clients (required)
  if (!fs.existsSync(NORMALIZED_PATH)) {
    console.error('❌ Normalized data not found. Run: npm run normalize');
    process.exit(1);
  }
  const normalized = JSON.parse(fs.readFileSync(NORMALIZED_PATH, 'utf8'));

  // Tasks (optional context)
  const tasks = fs.existsSync(TASKS_PATH)
    ? JSON.parse(fs.readFileSync(TASKS_PATH, 'utf8'))
    : null;

  // Prior risk register (optional context)
  const priorRisks = fs.existsSync(RISKS_PATH)
    ? JSON.parse(fs.readFileSync(RISKS_PATH, 'utf8'))
    : null;

  return { normalized, tasks, priorRisks };
}

// ── Build Prompt ──────────────────────────────────────────────────────────────

function buildPrompt(normalized, tasks, priorRisks) {
  const clients = normalized.clients || [];
  const dataMode = normalized._meta?.data_mode || 'unknown';
  const normalizedAt = normalized._meta?.normalized_at || 'unknown';

  // Slim down client data for the prompt — only send what the agent needs
  const clientSummaries = clients.map(c => ({
    id: c.id,
    name: c.name,
    package: c.package,
    mrr: c.mrr,
    stage: c.stage,
    owner: c.owner,
    health_score: c.health_score,
    health_score_basis: c.health_score_basis,
    sentiment: c.sentiment,
    main_blocker: c.main_blocker,
    last_contact: c.last_contact,
    days_since_contact: c.days_since_contact,
    renewal_risk: c.renewal_risk,
    contract_end_date: c.contract_end_date,
    meta_cpl: c.meta_status?.cpl ?? null,
    meta_target_cpl: c.meta_status?.target_cpl ?? null,
    meta_leads_mtd: c.meta_status?.leads_mtd ?? null,
    meta_alert: c.meta_status?.alert ?? null,
    ghl_open_conversations: c.ghl_status?.open_conversations ?? null,
    ghl_last_login_days: c.ghl_status?.last_ghl_login_days_ago ?? null,
    notes: c.notes,
    last_meeting_summary: c.last_meeting_summary,
    data_confidence: c._meta?.confidence,
  }));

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

Your role: Analyse normalized client data and produce a clear, actionable client risk briefing for Jesse Allan (CEO).

Your constraints:
- You are READ-ONLY. You do not send messages, update GHL, pause campaigns, or take any action.
- You do not invent data. If a field is null or confidence is low, say so explicitly.
- All drafted messages must be clearly marked as DRAFT — REQUIRES HUMAN APPROVAL BEFORE SENDING.
- You do not make confident assertions about client sentiment without a clear data signal.
- Limit critical flags to a maximum of 3. More than 3 critical flags = noise, not signal.
- Write direct, plain-English Australian agency language. No corporate fluff.

Output format: Markdown. Follow the structure exactly as specified in the user message.`;

  const userPrompt = `Today is ${new Date().toISOString().split('T')[0]}.
Data mode: ${dataMode}
Data normalized at: ${normalizedAt}

Here is the normalized client data:
\`\`\`json
${JSON.stringify(clientSummaries, null, 2)}
\`\`\`

Urgent open tasks:
\`\`\`json
${JSON.stringify(urgentTasks, null, 2)}
\`\`\`

${priorRisks ? `Prior risk register (for comparison):
\`\`\`json
${JSON.stringify(priorRisks.risks?.map(r => ({ client: r.client_name, severity: r.severity, days_open: r.days_open, status: r.status })), null, 2)}
\`\`\`` : ''}

Produce a Client Risk Briefing with the following sections:

## Client Risk Briefing — [Today's Date]

### Summary
One paragraph. What's the overall portfolio health? How many at risk vs healthy?

### 🔴 At-Risk Clients
For each client with health_score below 50 OR renewal_risk = critical/high:
- **[Client Name]** (Health: [score]/100 · MRR: $[amount])
  - Risk signals: [specific signals with numbers from the data]
  - Internal action: [specific action, owner, and timing]
  - DRAFT client message: [draft message — mark clearly as DRAFT — REQUIRES APPROVAL]

### 🟡 Watch Clients
For each client with health_score 50–74:
- **[Client Name]**: [one sentence on what to monitor and why]

### 🟢 Healthy Clients
Brief confirmation of healthy accounts. Note any expansion opportunities.

### Systemic Patterns
Are there recurring issues across multiple clients? (e.g. "CPL is elevated on non-trades clients" or "creative fatigue in month 3 across two accounts")

### Recommended Actions Table
| Priority | Action | Owner | Due |
|---|---|---|---|
| 🔴 Critical | [action] | [owner] | [date] |
...

### Data Quality Notes
Note any fields that were null or low confidence, and how that affected the analysis.

---
*Generated by Client Risk Agent · AgencyOS · Data mode: ${dataMode}*
*All draft messages require human review before sending. No actions have been taken.*`;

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
    max_tokens: 2048,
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

  const { normalized, tasks, priorRisks } = loadData();
  const clientCount = normalized.clients?.length || 0;
  console.log(`✓  Loaded ${clientCount} normalized client records`);
  if (tasks) console.log(`✓  Loaded ${tasks.tasks?.length || 0} open tasks`);
  if (priorRisks) console.log(`✓  Loaded prior risk register (${priorRisks.risks?.length || 0} entries)`);

  const { systemPrompt, userPrompt } = buildPrompt(normalized, tasks, priorRisks);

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
