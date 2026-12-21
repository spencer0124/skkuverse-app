import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NAMES } from './check-bundle-secrets.mjs';

const mobile = resolve(dirname(fileURLToPath(import.meta.url)), '../apps/mobile');
const { resolver } = createRequire(import.meta.url)(join(mobile, 'metro.config.js'));
const blockList = [resolver.blockList].flat();
const blocked = (file) => blockList.some((pattern) => pattern.test(file));

test('Metro blocks every .env name the bundle check plants', () => {
  assert.deepEqual(NAMES.filter((name) => !blocked(join(mobile, name))), []);
});

test('Metro still resolves a source file whose name only contains env', () => {
  for (const file of ['expo-env.d.ts', 'src/platform/env.ts']) {
    assert.equal(blocked(join(mobile, file)), false, file);
  }
});
