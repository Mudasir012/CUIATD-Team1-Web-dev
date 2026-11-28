/**
 * Evidence capture helper.
 *
 * Runs the scanner suite for one phase and writes that phase's results to
 * evidence/, using the scanner's own result objects. No results are fabricated.
 *
 * Files are scoped to the captured phase so a BEFORE_FIX report never contains
 * AFTER_FIX rows (and vice versa). The scanner's in-memory store keeps every
 * run so the UI can still show the side-by-side comparison.
 *
 * Usage (target on :5000, scanner on :5001):
 *   node evidence/capture.mjs BEFORE_FIX evidence/before
 *   node evidence/capture.mjs AFTER_FIX  evidence/after
 */
import fs from 'node:fs/promises';
import path from 'node:path';

const SCANNER = 'http://127.0.0.1:5001';
const TARGET = 'http://127.0.0.1:5000';

const phase = (process.argv[2] || '').toUpperCase();
const outputDir = process.argv[3];

if (!['BEFORE_FIX', 'AFTER_FIX'].includes(phase) || !outputDir) {
  console.error('Usage: node evidence/capture.mjs <BEFORE_FIX|AFTER_FIX> <output-dir>');
  process.exit(1);
}

const COLUMNS = [
  'testId',
  'name',
  'target',
  'method',
  'status',
  'expected',
  'observed',
  'evidence',
  'timestamp',
  'phase',
];

const csvCell = (value) => `"${String(value ?? '').replace(/"/g, '""').replace(/\r?\n/g, ' ')}"`;

function buildJson(rows) {
  return JSON.stringify(
    {
      tool: 'SECURESCAN',
      target: TARGET,
      phase,
      generatedAt: new Date().toISOString(),
      total: rows.length,
      summary: {
        vulnerable: rows.filter((r) => r.status === 'VULNERABLE').length,
        notVulnerable: rows.filter((r) => r.status === 'NOT VULNERABLE').length,
        inconclusive: rows.filter((r) => r.status === 'INCONCLUSIVE').length,
        error: rows.filter((r) => r.status === 'ERROR').length,
      },
      results: rows,
    },
    null,
    2
  );
}

function buildCsv(rows) {
  const header = COLUMNS.join(',');
  const body = rows.map((r) => COLUMNS.map((key) => csvCell(r[key])).join(','));
  return [header, ...body].join('\r\n');
}

async function run() {
  const health = await fetch(`${SCANNER}/api/health`).then((r) => r.json());
  if (!health.targetReachable) {
    throw new Error('Target on http://127.0.0.1:5000 is not reachable. Start the portal first.');
  }

  const response = await fetch(`${SCANNER}/api/tests/run-all`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ phase }),
  });
  if (!response.ok) {
    throw new Error(`Scanner run failed: HTTP ${response.status}`);
  }

  const { results: allResults } = await response.json();
  const results = allResults.filter((r) => r.phase === phase);

  await fs.mkdir(outputDir, { recursive: true });

  const suffix = phase.toLowerCase();
  await fs.writeFile(path.join(outputDir, `scan-${suffix}.json`), buildJson(results), 'utf8');
  await fs.writeFile(path.join(outputDir, `scan-${suffix}.csv`), buildCsv(results), 'utf8');

  const lines = [
    `SECURESCAN evidence - ${phase}`,
    `Captured: ${new Date().toISOString()}`,
    `Target:   ${TARGET}`,
    '',
    ...results.map((r) =>
      [
        `${r.testId} - ${r.name}`,
        `  Status:   ${r.status}`,
        `  Request:  ${r.method} ${r.target}`,
        `  Expected: ${r.expected}`,
        `  Observed: ${r.observed}`,
        '',
      ].join('\n')
    ),
    'Summary:',
    ...['VULNERABLE', 'NOT VULNERABLE', 'INCONCLUSIVE', 'ERROR'].map(
      (s) => `  ${s}: ${results.filter((r) => r.status === s).length}`
    ),
    '',
  ];

  await fs.writeFile(path.join(outputDir, `scan-${suffix}.txt`), lines.join('\n'), 'utf8');

  for (const r of results) {
    console.log(`${r.testId}: ${r.status} - ${r.observed}`);
  }
  console.log(`\nWrote scan-${suffix}.{json,csv,txt} to ${outputDir}`);
}

run().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
