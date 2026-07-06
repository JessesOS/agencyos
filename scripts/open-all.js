/**
 * open-all.js
 *
 * Opens all main AgencyOS pages (foyer, generated pages, static reference,
 * and the two key docs) in a fixed order, foyer first.
 *
 * Usage:
 *   npm run open:all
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
  { file: 'app/demo.html',                                   label: 'AgencyOS Home (foyer)' },
  { file: 'app/generated/executive-summary.html',             label: 'Executive Summary' },
  { file: 'app/generated/problem-queue.html',                 label: 'Problem Queue' },
  { file: 'app/generated/decision-queue.html',                label: 'Decision Queue' },
  { file: 'app/generated/live-client-command-center.html',    label: 'Live Client Command Centre' },
  { file: 'app/generated/live-briefing.html',                 label: 'Risk Briefing' },
  { file: 'app/live-data-status.html',                        label: 'Live Data Status' },
  { file: 'docs/agencyos-audit-brief.md',                     label: 'Audit Brief' },
  { file: 'docs/rich-demo-narrative.md',                      label: 'Rich Demo Narrative' },
];

openPages(ROOT, PAGES, {
  title: 'AgencyOS — Open All',
  intro: 'Foyer first, then generated pages, static reference, and docs.',
});
