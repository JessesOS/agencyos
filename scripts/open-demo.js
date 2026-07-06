/**
 * open-demo.js
 *
 * Opens the AgencyOS demo flow in a fixed order, foyer first.
 *
 * Usage:
 *   npm run open:demo
 *
 * READ-ONLY: opens local HTML files in the default browser. No API calls,
 * no writeback, no network requests.
 */

import path from 'path';
import { fileURLToPath } from 'url';
import { openPages } from './lib/open-pages.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');

// Order matters — the foyer always opens first, Problem Queue is a default
// stop (the action layer), Executive Summary stays near the front.
const PAGES = [
  { file: 'app/demo.html',                                   label: 'AgencyOS Home (foyer)' },
  { file: 'app/generated/executive-summary.html',             label: 'Executive Summary' },
  { file: 'app/generated/problem-queue.html',                 label: 'Problem Queue' },
  { file: 'app/generated/decision-queue.html',                label: 'Decision Queue' },
  { file: 'app/generated/live-client-command-center.html',    label: 'Live Client Command Centre' },
  { file: 'app/generated/live-briefing.html',                 label: 'Risk Briefing' },
];

openPages(ROOT, PAGES, {
  title: 'AgencyOS — Open Demo Flow',
  intro: 'Foyer first, then the generated pages in demo order.',
});
