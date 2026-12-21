import { test } from 'node:test';
import assert from 'node:assert/strict';
import { compareAllowlist, pathOf } from './ratchet.mjs';

const basePaths = new Set(['a.ts', 'b.ts', 'c.ts']);

function run(overrides) {
  return compareAllowlist({
    rule: 'demo',
    violations: ['a.ts', 'b.ts'],
    allowlist: ['a.ts', 'b.ts'],
    baseList: ['a.ts', 'b.ts'],
    basePaths,
    ...overrides,
  });
}

test('an unchanged list passes', () => {
  const { errors } = run({});

  assert.deepEqual(errors, []);
});

test('a fix that shrinks the list in the same change passes', () => {
  const { errors, regenerated } = run({ violations: ['a.ts'], allowlist: ['a.ts'] });

  assert.deepEqual(errors, []);
  assert.deepEqual(regenerated, ['a.ts']);
});

test('a new violation fails and names the key', () => {
  const { errors } = run({ violations: ['a.ts', 'b.ts', 'c.ts'] });

  assert.deepEqual(errors, ['demo: c.ts']);
});

test('a fixed file left on the list fails', () => {
  const { errors, regenerated } = run({ violations: ['a.ts'] });

  assert.equal(errors.length, 1);
  assert.match(errors[0], /b\.ts is listed but no longer violates/);
  assert.deepEqual(regenerated, ['a.ts']);
});

test('an entry the base list did not hold fails', () => {
  const { errors } = run({ violations: ['a.ts', 'b.ts', 'c.ts'], allowlist: ['a.ts', 'b.ts', 'c.ts'] });

  assert.equal(errors.length, 1);
  assert.match(errors[0], /c\.ts was added to the allowlist/);
});

test('seeding a list the base does not have passes', () => {
  const { errors } = run({ baseList: null });

  assert.deepEqual(errors, []);
});

test('an entry for a file the change adds fails, even when seeding', () => {
  const { errors } = run({ violations: ['a.ts', 'new.ts'], allowlist: ['a.ts', 'new.ts'], baseList: null });

  assert.equal(errors.length, 1);
  assert.match(errors[0], /new\.ts names a file this change adds/);
});

test('a key is matched by the path before its first space', () => {
  const path = pathOf('apps/mobile/src/x.ts -> hooks');

  assert.equal(path, 'apps/mobile/src/x.ts');
});
