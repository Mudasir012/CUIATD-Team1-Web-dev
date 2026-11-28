/**
 * Builds the competition submission archive.
 *
 *   node scripts/package-submission.mjs <TeamID>
 *
 * Produces submission/<TeamID>_WebSecurity.zip containing:
 *   vulnerable_app/  fixed_app/  pentest_tool/  evidence/  README.md
 *
 * Each app folder keeps the Backend/ + Frontend/ layout, so the run commands in
 * README section 5 apply from inside it. Dependencies, .git and generated
 * SQLite files are excluded; run `npm install` in each app after extracting.
 */
import fs from 'node:fs/promises';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const teamId = (process.argv[2] || 'TeamID').replace(/[^\w.-]/g, '');
const outRoot = path.join(root, 'submission');
const stage = path.join(outRoot, `${teamId}_WebSecurity`);
const zipPath = path.join(outRoot, `${teamId}_WebSecurity.zip`);

const SKIP_DIRS = new Set(['node_modules', '.git', 'submission']);
const SKIP_FILE = /\.(db|db-wal|db-shm|log)$/i;

function filter(src) {
  const name = path.basename(src);
  if (SKIP_DIRS.has(name)) return false;
  if (name === '.gitkeep') return false;
  if (SKIP_FILE.test(name) && !name.endsWith('regression-fixed.log')) return false;
  return true;
}

const COPIES = [
  ['Backend/portal', 'vulnerable_app/Backend/portal'],
  ['Frontend/portal', 'vulnerable_app/Frontend/portal'],
  ['Backend/fixed-app', 'fixed_app/Backend/fixed-app'],
  ['Frontend/portal', 'fixed_app/Frontend/portal'],
  ['Backend/pentest-tool', 'pentest_tool/Backend/pentest-tool'],
  ['Frontend/pentest-tool', 'pentest_tool/Frontend/pentest-tool'],
  ['evidence', 'evidence'],
];

async function main() {
  await fs.rm(stage, { recursive: true, force: true });
  await fs.rm(zipPath, { force: true });
  await fs.mkdir(stage, { recursive: true });

  for (const [from, to] of COPIES) {
    const source = path.join(root, from);
    const target = path.join(stage, to);
    await fs.mkdir(path.dirname(target), { recursive: true });
    await fs.cp(source, target, { recursive: true, filter });
    console.log(`added ${to}`);
  }

  await fs.copyFile(path.join(root, 'README.md'), path.join(stage, 'README.md'));
  console.log('added README.md');

  // Keep the evidence note that explains the captured runs.
  const evidenceReadme = path.join(stage, 'evidence', 'README.md');
  await fs.writeFile(
    evidenceReadme,
    [
      '# Evidence',
      '',
      '- `before/` — scanner export from `Backend/portal` (all five VULNERABLE).',
      '- `after/` — scanner export from `Backend/fixed-app` (all five NOT VULNERABLE)',
      '  plus `regression-fixed.log`, the legitimate-use checks.',
      '- `reports/` — copies of the JSON/CSV exports.',
      '- `vulnerabilities.md` — one record per vulnerability with input, root cause,',
      '  fix and after-fix regression check.',
      '',
      'Reproduce with the commands in the root README section 9.',
      '',
    ].join('\n'),
    'utf8'
  );

  // bsdtar writes standard '/'-separated ZIP entries; Compress-Archive and
  // .NET's ZipFile both stored Windows backslashes here, which breaks on
  // non-Windows unzip tools.
  const children = ['vulnerable_app', 'fixed_app', 'pentest_tool', 'evidence', 'README.md'];
  execFileSync('tar', ['-a', '-c', '-f', zipPath, '-C', stage, ...children], {
    stdio: 'inherit',
  });

  const stat = await fs.stat(zipPath);
  console.log(`\nCreated ${path.relative(root, zipPath)} (${(stat.size / 1024 / 1024).toFixed(2)} MB)`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
