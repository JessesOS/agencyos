/**
 * open-content.js
 *
 * Opens the Content Production OS pages: the Content Command Centre and its
 * three core docs (architecture, production workflow, weekly planning ritual).
 *
 * Usage:
 *   npm run open:content
 *
 * READ-ONLY: opens local files in their default application. No API calls,
 * no writeback, no network requests.
 */

import path from 'path';
import { fileURLToPath } from 'url';
import { openPages } from './lib/open-pages.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

const PAGES = [
  { file: 'app/content-command-center.html',            label: 'Content Command Centre' },
  { file: 'docs/content-production-os.md',               label: 'Content Production OS (doc)' },
  { file: 'workflows/content-production-workflow.md',    label: 'Content Production Workflow' },
  { file: 'workflows/weekly-content-planning.md',        label: 'Weekly Content Planning' },
];

openPages(ROOT, PAGES, {
  title: 'AgencyOS — Open Content Production OS',
  intro: 'Content Command Centre, then the architecture and workflow docs.',
});
