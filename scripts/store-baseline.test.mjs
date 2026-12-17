// store-baseline.mjs as the CI step runs it: each case builds a throwaway git
// repository holding one file per first-launch path, cuts a "store build"
// there, changes it the way later work would, and runs the script as the CLI.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, mkdirSync, mkdtempSync, readFileSync, rmSync, unlinkSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const script = resolve(dirname(fileURLToPath(import.meta.url)), 'store-baseline.mjs');

// The fixture repositories must not pick up the developer's git config (hooks, signing, templates).
const env = { ...process.env, GIT_CONFIG_GLOBAL: '/dev/null', GIT_CONFIG_NOSYSTEM: '1' };

const INIT_GATE = 'apps/mobile/src/bootstrap/InitGate.tsx';
const USE_APP_INIT = 'apps/mobile/src/bootstrap/useAppInit.ts';
const AUTH_RULES = 'apps/mobile/src/features/auth/anon-session.rules.ts';
const AUTH_TEST = 'apps/mobile/src/features/auth/anon-session.rules.test.ts';
const USE_OTA_UPDATE = 'apps/mobile/src/bootstrap/useOTAUpdate.ts';

const FIRST_LAUNCH_FILES = [
  INIT_GATE,
  USE_APP_INIT,
  USE_OTA_UPDATE,
  'apps/mobile/src/bootstrap/ota-decision.rules.ts',
  AUTH_RULES,
  AUTH_TEST,
  'apps/mobile/src/platform/app-check.ts',
  'apps/mobile/src/platform/ota.rules.ts',
];

function git(root, ...args) {
  return execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@example.com', ...args], {
    cwd: root,
    env,
    encoding: 'utf8',
  }).trim();
}

function write(root, path, text) {
  mkdirSync(dirname(join(root, path)), { recursive: true });
  writeFileSync(join(root, path), text);
}

function commit(root, message, files) {
  for (const [path, text] of Object.entries(files)) write(root, path, text);
  git(root, 'add', '-A');
  git(root, 'commit', '-q', '-m', message);
  return git(root, 'rev-parse', 'HEAD');
}

const appConfig = (version) => `export default {\n  name: 'app',\n  runtimeVersion: '1',\n  version: "${version}",\n};\n`;

/** A repository whose first commit is a store build at 1.0.0, with no record yet. */
function repo(t) {
  const root = mkdtempSync(join(tmpdir(), 'store-baseline-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  git(root, 'init', '-q', '-b', 'main');
  mkdirSync(join(root, 'scripts'));
  copyFileSync(script, join(root, 'scripts/store-baseline.mjs'));
  const files = Object.fromEntries(FIRST_LAUNCH_FILES.map((path) => [path, 'v1\n']));
  const cut = commit(root, 'store build', { ...files, 'apps/mobile/app.config.ts': appConfig('1.0.0') });
  return { root, cut };
}

function run(root, args = []) {
  const result = spawnSync('node', ['scripts/store-baseline.mjs', ...args], { cwd: root, env, encoding: 'utf8' });
  return { status: result.status, out: result.stdout + result.stderr };
}

const record = (root) => JSON.parse(readFileSync(join(root, 'store-baseline.json'), 'utf8'));
const warnings = (out) => out.split('\n').filter((line) => line.startsWith('::warning'));

test('--set records the commit with the version its app.config.ts names, and nothing has changed since', (t) => {
  const { root, cut } = repo(t);

  const set = run(root, ['--set']);
  const checked = run(root);

  assert.equal(set.status, 0, set.out);
  assert.deepEqual(record(root), { version: '1.0.0', commit: cut });
  assert.equal(checked.status, 0, checked.out);
  assert.deepEqual(warnings(checked.out), []);
});

test('--set names an earlier store cut by any revision, with that cut version', (t) => {
  const { root, cut } = repo(t);
  commit(root, 'bump', { 'apps/mobile/app.config.ts': appConfig('1.1.0') });

  const set = run(root, ['--set', 'HEAD~1']);

  assert.equal(set.status, 0, set.out);
  assert.deepEqual(record(root), { version: '1.0.0', commit: cut });
});

test('each shipped first-launch file changed since the store build gets one warning with its commit count', (t) => {
  const { root } = repo(t);
  run(root, ['--set']);
  commit(root, 'record', {});
  commit(root, 'one', { [INIT_GATE]: 'v2\n', 'apps/mobile/src/features/home/home.rules.ts': 'v2\n' });
  commit(root, 'two', { [INIT_GATE]: 'v3\n', [AUTH_RULES]: 'v2\n', [AUTH_TEST]: 'v2\n' });

  const { status, out } = run(root);

  assert.equal(status, 0, out);
  const found = warnings(out);
  assert.equal(found.length, 2, out);
  assert.match(found.find((w) => w.includes(`file=${INIT_GATE},`)) ?? '', /::2 commits since the 1\.0\.0 store build \([0-9a-f]{8}\) change this file\./);
  assert.match(found.find((w) => w.includes(`file=${AUTH_RULES},`)) ?? '', /::1 commit since the 1\.0\.0 store build \([0-9a-f]{8}\) changes this file\./);
  assert.match(found[0], /only with a store build, never with an OTA\.$/);
});

test('a store build cut on another branch flags only what HEAD added since the two lines met', (t) => {
  const { root } = repo(t);
  git(root, 'switch', '-q', '-c', 'release');
  commit(root, 'release-only fix', { [INIT_GATE]: 'release\n' });
  run(root, ['--set']);
  const recorded = readFileSync(join(root, 'store-baseline.json'), 'utf8');
  git(root, 'switch', '-q', 'main');
  commit(root, 'later work', { [USE_APP_INIT]: 'v2\n', 'store-baseline.json': recorded });

  const { status, out } = run(root);

  assert.equal(status, 0, out);
  assert.deepEqual(
    warnings(out).map((w) => w.match(/file=([^,]+),/)?.[1]),
    [USE_APP_INIT],
  );
});

test('a missing record fails and says how to write one', (t) => {
  const { root } = repo(t);

  const { status, out } = run(root);

  assert.equal(status, 1);
  assert.match(out, /^::error file=store-baseline\.json::store-baseline\.json is missing\..*--set <commit>/m);
});

test('a record that is not JSON, or has a short sha, fails', (t) => {
  const { root, cut } = repo(t);

  write(root, 'store-baseline.json', '{ not json');
  const broken = run(root);
  write(root, 'store-baseline.json', JSON.stringify({ version: '1.0.0', commit: cut.slice(0, 8) }));
  const short = run(root);

  assert.equal(broken.status, 1);
  assert.match(broken.out, /^::error file=store-baseline\.json::store-baseline\.json is not JSON/m);
  assert.equal(short.status, 1);
  assert.match(short.out, /needs `commit`, a full 40-character sha/);
});

test('a record naming a commit this repository lacks fails', (t) => {
  const { root } = repo(t);
  write(root, 'store-baseline.json', JSON.stringify({ version: '1.0.0', commit: 'a'.repeat(40) }));

  const { status, out } = run(root);

  assert.equal(status, 1);
  assert.match(out, /names a{40}, which this checkout does not have/);
});

test('a listed path that matches no file fails and names it, so a rename cannot drop it silently', (t) => {
  const { root } = repo(t);
  run(root, ['--set']);
  unlinkSync(join(root, USE_OTA_UPDATE));
  commit(root, 'rename the update hook', { 'apps/mobile/src/bootstrap/useUpdate.ts': 'v1\n' });

  const { status, out } = run(root);

  assert.equal(status, 1);
  assert.match(out, new RegExp(`^::error file=scripts/store-baseline\\.mjs::${USE_OTA_UPDATE} in FIRST_LAUNCH_PATHS matches no file\\.`, 'm'));
});

test('an unknown argument is a usage error', (t) => {
  const { root } = repo(t);

  const { status, out } = run(root, ['--check']);

  assert.equal(status, 2);
  assert.match(out, /usage: node scripts\/store-baseline\.mjs \[--set <commit>\]/);
});
