import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FEATURES, parse, resolveSpecifier, runtimeSpecifiers, ts } from './imports.mjs';
import { isUncheckedSource, repoFiles, repoRoot } from './ratchet.mjs';

const ENTRY = 'apps/mobile/index.ts';
const CRASHLYTICS_INIT = './src/platform/crashlytics-init';
const HANDLER = 'registerBackgroundMessageHandler';
const HEADLESS_UNSAFE = ['expo-web-browser'];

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

const calleeName = (call) =>
  ts.isIdentifier(call.expression)
    ? call.expression.text
    : ts.isPropertyAccessExpression(call.expression)
      ? call.expression.name.text
      : null;

export function handlerViolations(sources) {
  const violations = [];
  let registered = false;
  for (const [path, source] of [...sources].sort(([a], [b]) => a.localeCompare(b))) {
    const file = parse(path, source);
    const visit = (node) => {
      if (ts.isCallExpression(node) && calleeName(node) === HANDLER) {
        const atModuleScope = ts.isExpressionStatement(node.parent) && ts.isSourceFile(node.parent.parent);
        const line = file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
        if (path === ENTRY && atModuleScope) registered = true;
        else violations.push(`${path}:${line} calls ${HANDLER}; only ${ENTRY} does, at module scope`);
      }
      ts.forEachChild(node, visit);
    };
    visit(file);
  }
  if (!registered) violations.push(`${ENTRY} never calls ${HANDLER} at module scope; Android drops quit-state messages`);
  return violations;
}

export function entryGraphViolations(sources) {
  const exists = (path) => sources.has(path);
  const seen = new Set([ENTRY]);
  const queue = [ENTRY];
  const violations = [];
  while (queue.length > 0) {
    const path = queue.shift();
    if (path.endsWith('.tsx')) violations.push(`${path} is a React file the headless task loads`);
    if (path.startsWith(FEATURES)) violations.push(`${path} is a feature module the headless task loads`);
    for (const specifier of runtimeSpecifiers(path, sources.get(path))) {
      if (HEADLESS_UNSAFE.some((name) => specifier === name || specifier.startsWith(`${name}/`))) {
        violations.push(`${path} imports ${specifier}, which the headless task must not load`);
      }
      const next = resolveSpecifier(specifier, path, exists);
      if (next && !seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return violations.sort();
}

test('handlerViolations allows one registration, in the entry at module scope', () => {
  const entry = (body) => [ENTRY, `import { ${HANDLER} } from './src/platform/notifications';\n${body}`];

  assert.deepEqual(handlerViolations(new Map([entry(`${HANDLER}(handle);\n`)])), []);
  assert.deepEqual(handlerViolations(new Map([entry(`export function boot() {\n  ${HANDLER}(handle);\n}\n`)])), [
    `${ENTRY}:3 calls ${HANDLER}; only ${ENTRY} does, at module scope`,
    `${ENTRY} never calls ${HANDLER} at module scope; Android drops quit-state messages`,
  ]);
  assert.deepEqual(
    handlerViolations(new Map([entry(`${HANDLER}(handle);\n`), ['apps/mobile/src/features/x/x.service.ts', `n.${HANDLER}(h);\n`]])),
    [`apps/mobile/src/features/x/x.service.ts:1 calls ${HANDLER}; only ${ENTRY} does, at module scope`],
  );
});

test('entryGraphViolations follows the entry imports, not the router, and refuses what a headless task must not load', () => {
  const sources = new Map([
    [ENTRY, "import './src/platform/a';\nimport 'expo-router/entry';\n"],
    ['apps/mobile/src/platform/a.ts', "import { b } from '@/platform/b';\nimport type { C } from '@/features/c/C';\n"],
    ['apps/mobile/src/platform/b.ts', "import { open } from 'expo-web-browser';\nimport { d } from '@/features/d/d.service';\n"],
    ['apps/mobile/src/features/d/d.service.ts', "import { E } from './E';\n"],
    ['apps/mobile/src/features/d/E.tsx', 'export const E = 1;\n'],
    ['apps/mobile/src/features/c/C.tsx', 'export type C = 1;\n'],
  ]);

  assert.deepEqual(entryGraphViolations(sources), [
    'apps/mobile/src/features/d/E.tsx is a React file the headless task loads',
    'apps/mobile/src/features/d/E.tsx is a feature module the headless task loads',
    'apps/mobile/src/features/d/d.service.ts is a feature module the headless task loads',
    'apps/mobile/src/platform/b.ts imports expo-web-browser, which the headless task must not load',
  ]);
});

test('the entry, which Android also runs as the headless message task, registers the handler and loads only what that task needs', () => {
  const sources = new Map(
    repoFiles()
      .filter((path) => (path === ENTRY || path.startsWith('apps/mobile/src/') || path.startsWith('apps/mobile/app/')) && !isUncheckedSource(path))
      .map((path) => [path, readFileSync(join(repoRoot, path), 'utf8')]),
  );

  const violations = [...handlerViolations(sources), ...entryGraphViolations(sources)];

  assert.deepEqual(violations, [], violations.join('\n'));
});
