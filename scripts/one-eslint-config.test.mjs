import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');

const FLAT_CONFIG = /(^|\/)eslint\.config\.(js|mjs|cjs|ts|mts|cts)$/;

const configs = execFileSync('git', ['ls-files', '--cached', '--others', '--exclude-standard', '-z'], {
  cwd: root,
  encoding: 'utf8',
})
  .split('\0')
  .filter((path) => FLAT_CONFIG.test(path) && existsSync(join(root, path)));

test('no ESLint config exists outside the repository root', () => {
  const nested = configs.filter((path) => path.includes('/'));
  assert.deepEqual(
    nested,
    [],
    `ESLint config outside the root: ${nested.join(', ')}. Put the rule in the root eslint.config.js instead.`,
  );
});

test('the root has exactly one ESLint config', () => {
  assert.deepEqual(
    configs.filter((path) => !path.includes('/')),
    ['eslint.config.js'],
  );
});
