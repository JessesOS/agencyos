/**
 * open-pages.js
 *
 * Shared helper for opening a list of local files in the default
 * application (browser for .html, default Markdown viewer for .md) in a
 * fixed order. Mac-friendly via the `open` command; falls back for other
 * platforms.
 *
 * READ-ONLY: opens local files only. No API calls, no writeback, no
 * network requests.
 */

import fs from 'fs';
import path from 'path';
import { exec } from 'child_process';

const OPEN_CMD = process.platform === 'darwin' ? 'open'
  : process.platform === 'win32' ? 'start ""'
  : 'xdg-open';

function openFile(absPath) {
  return new Promise((resolve) => {
    exec(`${OPEN_CMD} "${absPath}"`, (err) => resolve(err || null));
  });
}

export async function openPages(root, pages, { title, intro } = {}) {
  console.log(`\n🖥️  ${title || 'AgencyOS — Open Pages'}`);
  if (intro) console.log(`   ${intro}\n`);

  for (const page of pages) {
    const absPath = path.join(root, page.file);
    if (!fs.existsSync(absPath)) {
      console.log(`⚠️  Skipped (not found): ${page.label} — ${page.file}`);
      if (page.file.startsWith('app/generated/')) {
        console.log('   Run npm run daily to generate it.');
      }
      continue;
    }
    const err = await openFile(absPath);
    if (err) {
      console.log(`⚠️  Could not open: ${page.label} — ${err.message}`);
    } else {
      console.log(`✓  Opened: ${page.label}`);
    }
    // Small delay so browsers/apps that respect call order open tabs in sequence.
    await new Promise((r) => setTimeout(r, 350));
  }

  console.log('\n✅ Done.\n');
}
