import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

// A check outside this repository imports these files with Node type stripping and no node_modules.
const STANDALONE = [
  {
    path: 'apps/mobile/src/features/notifications/prefs-defaults.constants.ts',
    exports: ['ALL_NOTICE_TABS_ON', 'DEFAULT_PREFS'],
  },
  {
    path: 'apps/mobile/src/features/profile/profile.rules.ts',
    exports: ['NICKNAME_PATTERN'],
  },
  {
    path: 'apps/mobile/src/features/games/score-order.constants.ts',
    exports: ['SCORE_ORDER_BY_GAME_ID'],
  },
  {
    path: 'apps/mobile/src/bootstrap/notifications/notification-channels.rules.ts',
    exports: ['CATEGORY_CHANNELS', 'NotificationChannelId'],
  },
];

function loadStandalone(path) {
  const scratch = mkdtempSync(join(tmpdir(), 'standalone-module-'));
  try {
    const copy = join(scratch, basename(path));
    copyFileSync(join(root, path), copy);
    const script = `const mod = await import(${JSON.stringify(pathToFileURL(copy).href)}); console.log(JSON.stringify(Object.keys(mod)));`;
    const result = spawnSync(
      process.execPath,
      ['--experimental-strip-types', '--no-warnings', '--input-type=module', '-e', script],
      { cwd: scratch, encoding: 'utf8' },
    );
    return { status: result.status, stdout: result.stdout, stderr: result.stderr };
  } finally {
    rmSync(scratch, { recursive: true, force: true });
  }
}

for (const { path, exports } of STANDALONE) {
  test(`${path} loads alone, with no sibling file and no node_modules`, () => {
    const { status, stdout, stderr } = loadStandalone(path);
    assert.equal(status, 0, `${path} did not load by itself:\n${stderr}`);
    const names = JSON.parse(stdout);
    for (const name of exports) assert.ok(names.includes(name), `${path} no longer exports ${name}`);
  });
}
