/**
 * run-agent-job.js
 *
 * Runs a single job from the agentic job registry by job_id.
 *
 * Usage:
 *   node scripts/run-agent-job.js <job_id>
 *   npm run jobs:run -- <job_id>
 *
 * SAFETY MODEL (see docs/agentic-cron-system.md):
 *   - Refuses to run any job with writeback_allowed: true (hard-coded check,
 *     not just a registry convention — flipping the flag in the JSON file
 *     does not bypass this).
 *   - Only ever executes scripts from a fixed allowlist of existing,
 *     already-reviewed AgencyOS scripts (SAFE_COMMANDS below). A job's
 *     `commands` array is cross-checked against this allowlist before
 *     anything runs — an unknown command is refused, not attempted.
 *   - Never opens a browser window, sends a message, posts content, or
 *     mutates any external system. It only ever runs local node scripts
 *     that themselves are GET-only / local-file-only.
 *   - Every run is logged to data/jobs/runs/ (gitignored) with start/end
 *     timestamps, status, and any error output.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const REGISTRY_PATH = path.join(ROOT, 'data', 'jobs', 'agencyos-jobs.example.json');
const RUNS_DIR       = path.join(ROOT, 'data', 'jobs', 'runs');

// Fixed allowlist of scripts a job is permitted to run. Every entry here is
// an existing, already-reviewed, read-only AgencyOS script. A job's
// `commands` array is validated against this list — nothing else can run,
// regardless of what the registry file says.
const SAFE_COMMANDS = new Set([
  'test-ghl-connection.js',
  'fetch-ghl-pipeline.js',
  'normalize-ghl-pipeline.js',
  'fetch-meta-ads.js',
  'normalize-meta-ads.js',
  'normalize-google-ads.js',
  'build-client-intelligence.js',
  'run-client-risk-briefing.js',
  'build-decision-queue.js',
  'build-problem-queue.js',
  'build-live-dashboard.js',
  'build-executive-summary.js',
]);

function loadRegistry() {
  if (!fs.existsSync(REGISTRY_PATH)) {
    console.error(`\n❌ Job registry not found: ${path.relative(ROOT, REGISTRY_PATH)}\n`);
    process.exit(1);
  }
  const raw = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
  return raw.jobs || [];
}

function findJob(jobs, jobId) {
  return jobs.find(j => j.job_id === jobId);
}

function printJobMetadata(job) {
  console.log(`\n  Job:               ${job.job_name} (${job.job_id})`);
  console.log(`  Agent:             ${job.agent}`);
  console.log(`  Cadence:           ${job.cadence}  (schedule: ${job.schedule})`);
  console.log(`  Owner:             ${job.owner}`);
  console.log(`  Risk level:        ${job.risk_level}`);
  console.log(`  Approval required: ${job.approval_required}`);
  console.log(`  Writeback allowed: ${job.writeback_allowed}`);
  console.log(`  Commands:          ${job.commands.length > 0 ? job.commands.join(', ') : '(none — manual/ritual job, see docs)'}`);
}

// Runs one allowlisted script via spawnSync. Mirrors the pattern already
// used in scripts/run-daily-agencyos.js — no shell interpolation, no
// arbitrary commands, just `node scripts/<allowlisted-file>.js`.
function runCommand(name) {
  const scriptPath = path.join(ROOT, 'scripts', name);
  const start = Date.now();

  if (!fs.existsSync(scriptPath)) {
    return { ok: false, durationMs: 0, error: `Script file not found: scripts/${name}` };
  }

  const result = spawnSync('node', [scriptPath], {
    cwd: ROOT,
    env: process.env,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  });

  const durationMs = Date.now() - start;
  const succeeded = result.status === 0 && !result.error;

  return {
    ok: succeeded,
    durationMs,
    stdout: (result.stdout || '').trim(),
    stderr: (result.stderr || '').trim(),
    error: result.error ? result.error.message : null,
  };
}

function writeRunLog(job, runResult) {
  fs.mkdirSync(RUNS_DIR, { recursive: true });
  const safeId = job.job_id.replace(/[^a-z0-9_-]/gi, '_');
  const stamp = runResult.startedAt.replace(/[:.]/g, '-');
  const logPath = path.join(RUNS_DIR, `${safeId}__${stamp}.json`);
  fs.writeFileSync(logPath, JSON.stringify(runResult, null, 2), 'utf8');
  return logPath;
}

function main() {
  const jobId = process.argv[2];

  console.log('\n🤖 AgencyOS — Agent Job Runner');
  console.log('   Read-only. No writeback, no posting, no sending, no external mutation.');

  if (!jobId) {
    console.error('\n❌ Usage: node scripts/run-agent-job.js <job_id>');
    console.error('   Run "npm run jobs:list" to see available job IDs.\n');
    process.exit(1);
  }

  const jobs = loadRegistry();
  const job = findJob(jobs, jobId);

  if (!job) {
    console.error(`\n❌ Unknown job_id: "${jobId}"`);
    console.error('   Run "npm run jobs:list" to see available job IDs.\n');
    process.exit(1);
  }

  printJobMetadata(job);

  // Hard safety gate — independent of whatever the registry file claims.
  if (job.writeback_allowed === true) {
    console.error('\n❌ REFUSED: this job has writeback_allowed: true.');
    console.error('   No job in AgencyOS is permitted to write to an external system yet.');
    console.error('   See docs/agentic-cron-system.md for the prerequisites that must exist first.\n');
    process.exit(1);
  }

  const startedAt = new Date().toISOString();

  if (!job.commands || job.commands.length === 0) {
    console.log('\n   This job has no automated commands — it is a manual ritual or not yet implemented.');
    console.log(`   ${job.failure_policy || ''}`);
    const runResult = {
      job_id: job.job_id,
      startedAt,
      endedAt: new Date().toISOString(),
      status: 'skipped_manual',
      commands_run: [],
      note: 'No commands configured for this job_id — manual or not-yet-implemented.',
    };
    const logPath = writeRunLog(job, runResult);
    console.log(`\n   Run log: ${path.relative(ROOT, logPath)}`);
    console.log('\n✅ Job runner finished (nothing to execute).\n');
    return;
  }

  // Validate every command against the fixed allowlist BEFORE running anything.
  const invalid = job.commands.filter(c => !SAFE_COMMANDS.has(c));
  if (invalid.length > 0) {
    console.error(`\n❌ REFUSED: job references command(s) not in the safe allowlist: ${invalid.join(', ')}`);
    console.error('   Only existing, already-reviewed AgencyOS scripts may be run by a job.\n');
    const runResult = {
      job_id: job.job_id,
      startedAt,
      endedAt: new Date().toISOString(),
      status: 'refused_unsafe_command',
      invalid_commands: invalid,
    };
    writeRunLog(job, runResult);
    process.exit(1);
  }

  console.log(`\n   Running ${job.commands.length} command(s)...`);

  const commandResults = [];
  let allOk = true;

  for (const command of job.commands) {
    console.log(`\n   → node scripts/${command}`);
    const result = runCommand(command);
    commandResults.push({ command, ...result });

    if (result.ok) {
      console.log(`     ✓ done (${result.durationMs}ms)`);
    } else {
      allOk = false;
      console.log(`     ✗ failed (${result.durationMs}ms)`);
      if (result.error) console.log(`       error: ${result.error}`);
      if (result.stderr) result.stderr.split('\n').slice(0, 10).forEach(l => console.log(`       │ ${l}`));
      console.log(`     Failure policy: ${job.failure_policy || '(none specified)'}`);
      break; // stop the sequence on first failure — no partial-credit retries
    }
  }

  const endedAt = new Date().toISOString();
  const status = allOk ? 'success' : 'failed';

  const runResult = {
    job_id: job.job_id,
    job_name: job.job_name,
    startedAt,
    endedAt,
    status,
    commands_run: commandResults.map(r => ({
      command: r.command,
      ok: r.ok,
      durationMs: r.durationMs,
      error: r.error || null,
    })),
  };

  const logPath = writeRunLog(job, runResult);

  console.log(`\n   Status:   ${status}`);
  console.log(`   Run log:  ${path.relative(ROOT, logPath)}`);

  if (allOk) {
    console.log('\n✅ Job complete. Outputs are local files — review before acting on anything.');
    console.log(`   Outputs: ${(job.outputs || []).join(', ') || '(none listed)'}\n`);
  } else {
    console.log(`\n❌ Job failed. ${job.escalation_policy || ''}\n`);
    process.exit(1);
  }
}

main();
