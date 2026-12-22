import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SOURCE_DIRS = ['apps/mobile/src', 'apps/mobile/app', 'packages'];

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    if (entry.name === 'node_modules' || entry.name.startsWith('.')) return [];
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(path);
    if (/\.test\.m?ts$/.test(entry.name)) return [];
    return /\.(tsx?|mts)$/.test(entry.name) ? [path] : [];
  });
}

function stripComments(source) {
  return source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:'"`])\/\/.*$/gm, '$1');
}

const sources = new Map(
  SOURCE_DIRS.flatMap((dir) => sourceFiles(join(root, dir))).map((path) => [relative(root, path), stripComments(readFileSync(path, 'utf8'))]),
);

function filesMatching(pattern) {
  return [...sources].filter(([, source]) => pattern.test(source)).map(([path]) => path).sort();
}

const gates = [...readFileSync(join(root, 'apps/mobile/src/platform/ota.rules.ts'), 'utf8')
  .match(/PRERELEASE_GATES = \[([^\]]*)\]/)[1]
  .matchAll(/'([A-Za-z]+)'/g)].map((m) => m[1]);

test('the gate list is read from ota.rules.ts', () => {
  assert.ok(gates.length > 0);
});

test('every listed gate has at least one isGateOpen site', () => {
  for (const gate of gates) {
    assert.notDeepEqual(filesMatching(new RegExp(`isGateOpen\\('${gate}'\\)`)), [], gate);
  }
});

test('a product feature reads a named gate; only developer tooling reads isPrereleaseBuild directly', () => {
  assert.deepEqual(filesMatching(/\bisPrereleaseBuild\(\)/), [
    'apps/mobile/src/features/settings/SettingsScreen.tsx',
    'apps/mobile/src/platform/messaging.ts',
    'apps/mobile/src/platform/ota.ts',
  ]);
});
