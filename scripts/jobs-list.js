/**
 * jobs-list.js
 *
 * Lists every job in the registry with its key metadata — a quick
 * read-only reference for what job IDs exist and what they do.
 *
 * Usage:
 *   node scripts/jobs-list.js
 *   npm run jobs:list
 */

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const REGISTRY_PATH = path.join(ROOT, 'data', 'jobs', 'agencyos-jobs.example.json');

function main() {
  if (!fs.existsSync(REGISTRY_PATH)) {
    console.error(`\n❌ Job registry not found: ${path.relative(ROOT, REGISTRY_PATH)}\n`);
    process.exit(1);
  }

  const raw = JSON.parse(fs.readFileSync(REGISTRY_PATH, 'utf8'));
  const jobs = raw.jobs || [];

  console.log('\n🤖 AgencyOS — Job Registry');
  console.log(`   ${jobs.length} job(s) defined in ${path.relative(ROOT, REGISTRY_PATH)}\n`);

  const byCadence = {};
  for (const job of jobs) {
    byCadence[job.cadence] = byCadence[job.cadence] || [];
    byCadence[job.cadence].push(job);
  }

  for (const cadence of Object.keys(byCadence)) {
    console.log(`── ${cadence.toUpperCase()} ${'─'.repeat(Math.max(1, 40 - cadence.length))}`);
    for (const job of byCadence[cadence]) {
      const hasCommands = job.commands && job.commands.length > 0;
      const statusIcon = job.last_status === 'success' ? '✓' : job.last_status === 'failed' ? '✗' : '·';
      console.log(`  ${statusIcon} ${job.job_id}`);
      console.log(`      name:   ${job.job_name}`);
      console.log(`      agent:  ${job.agent}`);
      console.log(`      risk:   ${job.risk_level}   approval_required: ${job.approval_required}   writeback_allowed: ${job.writeback_allowed}`);
      console.log(`      run:    ${hasCommands ? job.commands.join(', ') : '(manual / not yet implemented)'}`);
      console.log(`      last:   ${job.last_status}${job.last_run ? ' @ ' + job.last_run : ''}`);
    }
    console.log('');
  }

  console.log('Run a job:  node scripts/run-agent-job.js <job_id>');
  console.log('            npm run jobs:run -- <job_id>');
  console.log('Run all daily jobs: npm run jobs:daily\n');
}

main();
