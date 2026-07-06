/**
 * run-agentic-daily.js
 *
 * Runs every job in the registry whose cadence is "daily", in registry
 * order, via run-agent-job.js for each one.
 *
 * This is deliberately a thin sequencer, not a second implementation of the
 * daily pipeline. The underlying logic (fetch GHL, normalize, build
 * intelligence, build exec summary, etc.) already lives in
 * scripts/run-daily-agencyos.js and the individual build/normalize scripts.
 * This script reuses the exact same scripts through the job registry's
 * `commands` field — there is one source of truth for what each step does.
 *
 * Usage:
 *   node scripts/run-agentic-daily.js
 *   npm run jobs:daily
 *
 * Difference from `npm run daily` (run-daily-agencyos.js):
 *   - npm run daily is the original, hand-sequenced pipeline script.
 *   - npm run jobs:daily is registry-driven: it runs whatever the job
 *     registry currently lists as cadence "daily", in the order the
 *     registry defines. Adding/removing/reordering a daily job means
 *     editing data/jobs/agencyos-jobs.example.json, not this file.
 *   - Both ultimately call the same underlying scripts and produce the
 *     same outputs.
 *
 * SAFETY: see docs/agentic-cron-system.md. Every job this runs is subject
 * to the same writeback_allowed / safe-command-allowlist checks enforced
 * by run-agent-job.js. This script does not open browser windows, send
 * messages, post content, or mutate any external system.
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { spawnSync } from 'child_process';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const REGISTRY_PATH  = path.join(ROOT, 'data', 'jobs', 'agencyos-jobs.example.json');
const RUNNER_PATH    = path.join(ROOT, 'scripts', 'run-agent-job.js');
const DASHBOARD_PATH = path.join(ROOT, 'scripts', 'build-agent-jobs-dashboard.js');

function loadDailyJobs() {
  if (!fs.existsSync(REGISTRY_PATH)) {
    console.error(`\n❌ Job registry not found: ${path.relative(ROOT, REGISTRY_PATH)}\n`);
    process.exit(1);
  }
  const raw = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
  return (raw.jobs || []).filter(j => j.cadence === 'daily');
}

function main() {
  console.log('\n🤖 AgencyOS — Agentic Daily Run');
  console.log('   Registry-driven sequencer — runs every cadence:"daily" job in order.');
  console.log('   Read-only. No writeback, no posting, no sending, no external mutation.\n');

  const dailyJobs = loadDailyJobs();

  if (dailyJobs.length === 0) {
    console.log('   No jobs with cadence "daily" found in the registry. Nothing to do.\n');
    return;
  }

  console.log(`   ${dailyJobs.length} daily job(s): ${dailyJobs.map(j => j.job_id).join(' → ')}\n`);

  let allOk = true;

  for (let i = 0; i < dailyJobs.length; i++) {
    const job = dailyJobs[i];
    console.log(`\n${'═'.repeat(54)}`);
    console.log(`  Job ${i + 1}/${dailyJobs.length}: ${job.job_name} (${job.job_id})`);
    console.log('═'.repeat(54));

    const result = spawnSync('node', [RUNNER_PATH, job.job_id], {
      cwd: ROOT,
      env: process.env,
      stdio: 'inherit', // let run-agent-job.js's own output print directly
    });

    if (result.status !== 0) {
      allOk = false;
      console.log(`\n⚠️  Job "${job.job_id}" did not complete successfully. Stopping the daily sequence here.`);
      console.log(`   Fix the issue, then re-run: node scripts/run-agent-job.js ${job.job_id}`);
      console.log('   Or re-run the full sequence once resolved: npm run jobs:daily\n');
      break;
    }
  }

  if (allOk) {
    console.log('\n   Refreshing the jobs dashboard...');
    spawnSync('node', [DASHBOARD_PATH], { cwd: ROOT, env: process.env, stdio: 'inherit' });
  }

  console.log(`\n${'═'.repeat(54)}`);
  if (allOk) {
    console.log('  ✅ Agentic daily run complete — all daily jobs succeeded.');
    console.log('  Every output is a local file or generated page. Review before acting on anything.');
    console.log('  Jobs dashboard: app/generated/agent-jobs.html');
  } else {
    console.log('  ❌ Agentic daily run stopped early — see the failed job above.');
  }
  console.log('═'.repeat(54) + '\n');

  if (!allOk) process.exit(1);
}

main();
