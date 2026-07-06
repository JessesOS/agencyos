/**
 * inspect-ghl-custom-fields.js
 *
 * Read-only inspector for raw GHL pipeline data.
 * Prints field coverage, custom field IDs, sample values, and recommendations.
 * Does not call GHL. Does not write anything.
 *
 * Usage: npm run ghl:inspect-fields
 */

import { readFileSync } from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const RAW_PATH = path.join(ROOT, 'data', 'live', 'ghl-pipeline.raw.live.json');

// Known custom field IDs discovered from inspection.
// Update this map as new fields are identified in GHL.
const KNOWN_FIELD_IDS = {
  '6YP0epRJgFcEFRXNvs3A': 'service_package',
  '7l3QYPJvXdeUvnYfaoL3': 'last_status_notes',
  'GofF5d1KCIkzHsIPYA5Y': 'go_live_date',
  'KRc5ChYFVmA0vG8NNDPS': 'mrr_string',
};

function truncate(val, max = 60) {
  const s = String(val);
  return s.length > max ? s.slice(0, max) + '…' : s;
}

function getFieldValue(field) {
  if (field.fieldValueArray != null)  return field.fieldValueArray;
  if (field.fieldValueString != null) return field.fieldValueString;
  if (field.fieldValueDate != null)   return new Date(field.fieldValueDate).toISOString().slice(0, 10);
  if (field.fieldValueNumber != null) return field.fieldValueNumber;
  if (field.fieldValue != null)       return field.fieldValue;
  return null;
}

function printSection(title) {
  console.log(`\n${'─'.repeat(60)}`);
  console.log(`  ${title}`);
  console.log('─'.repeat(60));
}

function main() {
  let raw;
  try {
    raw = JSON.parse(readFileSync(RAW_PATH, 'utf8'));
  } catch (e) {
    console.error(`\n❌ Could not read raw file: ${path.relative(ROOT, RAW_PATH)}`);
    console.error(`   Run: npm run ghl:fetch`);
    process.exit(1);
  }

  const opps = raw.opportunities || [];
  const fetchedAt = raw._fetched_at || '(unknown)';

  console.log(`\n🔍 AgencyOS — GHL Custom Field Inspector`);
  console.log(`   Source:    ${path.relative(ROOT, RAW_PATH)}`);
  console.log(`   Fetched:   ${fetchedAt}`);
  console.log(`   Records:   ${opps.length}`);

  // ── Duplicate / unique contact analysis ─────────────────────────────────────
  printSection('1. Unique contacts vs opportunities');

  const byContact = {};
  for (const opp of opps) {
    const cid = opp.contactId || opp.name;
    if (!byContact[cid]) byContact[cid] = { name: opp.name, count: 0, ids: [] };
    byContact[cid].count++;
    byContact[cid].ids.push(opp.id);
  }
  const contactEntries = Object.values(byContact);
  console.log(`   Unique contacts:      ${contactEntries.length}`);
  console.log(`   Total opportunities:  ${opps.length}`);
  if (opps.length > contactEntries.length) {
    console.log(`\n   ⚠️  Duplicate contacts detected — ${opps.length - contactEntries.length} extra records`);
    for (const c of contactEntries) {
      if (c.count > 1) {
        console.log(`      "${c.name}" → ${c.count} opportunities`);
      }
    }
    console.log(`\n   The normalizer deduplicates by contactId (keeps most recently updated).`);
  }

  // ── Top-level field coverage ─────────────────────────────────────────────────
  printSection('2. Top-level field coverage');

  const topLevelKeys = new Set();
  for (const opp of opps) Object.keys(opp).forEach(k => topLevelKeys.add(k));

  const USEFUL_TOP_LEVEL = [
    'id', 'name', 'monetaryValue', 'assignedTo', 'status',
    'createdAt', 'updatedAt', 'lastStageChangeAt', 'lastActivityAt',
    'closeDate', 'source', 'contactId',
  ];

  for (const key of USEFUL_TOP_LEVEL) {
    const values = opps.map(o => o[key]).filter(v => v != null && v !== '' && v !== 0);
    const coverage = Math.round((values.length / opps.length) * 100);
    const sample = values[0] != null ? truncate(String(values[0])) : '(empty)';
    const flag = coverage === 0 ? '❌' : coverage < 50 ? '⚠️ ' : '✓ ';
    console.log(`   ${flag} ${key.padEnd(26)} ${String(coverage + '%').padStart(4)}  eg: ${sample}`);
  }

  console.log(`\n   Note: contact sub-object fields (name, email, phone, companyName, tags)`);
  const sampleContact = opps.find(o => o.contact)?.contact;
  if (sampleContact) {
    for (const [k, v] of Object.entries(sampleContact)) {
      if (k !== 'id') console.log(`         contact.${k.padEnd(18)} eg: ${truncate(String(v))}`);
    }
  }

  // ── Custom field analysis ────────────────────────────────────────────────────
  printSection('3. Custom field IDs — all records');

  const fieldMap = {};  // id → { type, knownName, values: [], count }
  for (const opp of opps) {
    for (const field of (opp.customFields || [])) {
      const { id, type } = field;
      if (!fieldMap[id]) {
        fieldMap[id] = {
          id,
          type,
          knownName: KNOWN_FIELD_IDS[id] || '(unknown)',
          values: [],
          count: 0,
        };
      }
      const val = getFieldValue(field);
      fieldMap[id].count++;
      if (val != null && fieldMap[id].values.length < 4) {
        const stringified = Array.isArray(val) ? val.join(', ') : String(val);
        if (!fieldMap[id].values.includes(stringified)) {
          fieldMap[id].values.push(stringified);
        }
      }
    }
  }

  const fieldEntries = Object.values(fieldMap).sort((a, b) => b.count - a.count);

  if (fieldEntries.length === 0) {
    console.log(`   No custom fields found in any record.`);
    console.log(`   If you expect custom fields, ensure they are populated in GHL.`);
  } else {
    const idCol = 24;
    const nameCol = 22;
    console.log(`   ${'Field ID'.padEnd(idCol)} ${'AgencyOS name'.padEnd(nameCol)} ${'Type'.padEnd(8)} Recs  Sample values`);
    console.log(`   ${'─'.repeat(idCol)} ${'─'.repeat(nameCol)} ${'─'.repeat(8)} ${'─'.repeat(4)}  ${'─'.repeat(30)}`);
    for (const f of fieldEntries) {
      const coverage = `${f.count}/${opps.length}`;
      const samples = f.values.map(v => truncate(v, 40)).join(' | ');
      const isKnown = KNOWN_FIELD_IDS[f.id] ? '✓ ' : '? ';
      console.log(`   ${isKnown}${f.id.padEnd(idCol - 2)} ${f.knownName.padEnd(nameCol)} ${f.type.padEnd(8)} ${coverage.padEnd(5)} ${samples}`);
    }
  }

  // ── MRR / monetary value ─────────────────────────────────────────────────────
  printSection('4. Monetary value (MRR proxy)');

  const withValue = opps.filter(o => o.monetaryValue && o.monetaryValue > 0);
  console.log(`   monetaryValue set and > 0: ${withValue.length}/${opps.length} records`);
  for (const o of withValue) {
    console.log(`      ${o.name}: $${o.monetaryValue} AUD`);
  }
  if (withValue.length === 0) {
    console.log(`   ⚠️  No monetary values set. Enter MRR on each opportunity in GHL.`);
  }

  // ── Date fields ──────────────────────────────────────────────────────────────
  printSection('5. Date field coverage');

  const dateKeys = ['createdAt', 'updatedAt', 'lastStageChangeAt', 'lastActivityAt', 'closeDate'];
  for (const key of dateKeys) {
    const vals = opps.map(o => o[key]).filter(Boolean);
    console.log(`   ${key.padEnd(28)} ${vals.length}/${opps.length} set`);
    if (vals[0]) console.log(`      latest: ${vals.sort().reverse()[0]}`);
  }
  if (opps.some(o => !o.lastActivityAt)) {
    console.log(`\n   ⚠️  lastActivityAt is not returned by GHL API.`);
    console.log(`      The normalizer uses updatedAt as the opportunity_last_updated proxy —`);
    console.log(`      NOT verified contact activity. contact_activity_available is false.`);
  }

  // ── Recommendations ──────────────────────────────────────────────────────────
  printSection('6. Recommendations');

  const unknownIds = fieldEntries.filter(f => !KNOWN_FIELD_IDS[f.id]);
  if (unknownIds.length > 0) {
    console.log(`   Unknown custom field IDs — look these up in GHL Settings > Custom Fields:`);
    for (const f of unknownIds) {
      console.log(`      ${f.id}  (${f.type})  sample: ${f.values[0] || '(empty)'}`);
    }
    console.log(`   Then add to KNOWN_FIELD_IDS in this script and in normalize-ghl-pipeline.js.`);
  } else {
    console.log(`   ✓  All discovered custom field IDs are mapped.`);
  }

  console.log(`\n   Fields to populate in GHL for better confidence scores:`);
  const suggestions = [
    ['monetaryValue',  'MRR / deal value',        withValue.length < opps.length],
    ['assignedTo',     'Account manager (user ID)',true],
    ['closeDate',      'Contract end / renewal date', opps.filter(o=>o.closeDate).length < opps.length],
    ['go_live_date',   'Custom field: go-live date', !fieldMap['GofF5d1KCIkzHsIPYA5Y']],
    ['mrr_string',     'Custom field: MRR text',   !fieldMap['KRc5ChYFVmA0vG8NNDPS']],
  ];
  for (const [field, label, missing] of suggestions) {
    if (missing) console.log(`      ⚠️  ${label.padEnd(36)} (field: ${field})`);
  }

  console.log(`\n✅ Inspection complete. No data written.\n`);
}

main();
