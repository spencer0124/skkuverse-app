import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, ts } from './imports.mjs';
import { repoRoot } from './ratchet.mjs';

const ENTRY = 'apps/mobile/index.ts';
const CRASHLYTICS_INIT = './src/platform/crashlytics-init';

export function firstImportViolation(source) {
  const first = parse(ENTRY, source).statements.find((node) => ts.isImportDeclaration(node));
  const specifier = first && ts.isStringLiteral(first.moduleSpecifier) ? first.moduleSpecifier.text : null;
  if (specifier === CRASHLYTICS_INIT && !first.importClause) return null;
  return `${ENTRY} must start with import '${CRASHLYTICS_INIT}', so crash keys are set before any other module loads`;
}

test('firstImportViolation wants the crash keys module as the bare first import', () => {
  assert.equal(firstImportViolation(`import '${CRASHLYTICS_INIT}';\nimport 'expo-router/entry';\n`), null);
  assert.match(firstImportViolation(`import 'expo-router/entry';\nimport '${CRASHLYTICS_INIT}';\n`), /must start with/);
  assert.match(firstImportViolation(`import { a } from '${CRASHLYTICS_INIT}';\n`), /must start with/);
  assert.match(firstImportViolation('run();\n'), /must start with/);
});

test('the app entry sets the crash keys before it loads anything else', () => {
  assert.equal(firstImportViolation(readFileSync(join(repoRoot, ENTRY), 'utf8')), null);
});
