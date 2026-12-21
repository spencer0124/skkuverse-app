import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { FEATURES, MOBILE_SRC, isTypeOnly, parse, resolveSpecifier, ts } from './imports.mjs';
import { isUncheckedSource, repoFiles, repoRoot } from './ratchet.mjs';

const SHELL_SERVICE = `${MOBILE_SRC}bootstrap/shell.service.ts`;
const ROUTES = 'apps/mobile/app/';

const isInsideFunction = (node) => {
  for (let at = node.parent; at; at = at.parent) if (ts.isFunctionLike(at)) return true;
  return false;
};

function shellBinding(node) {
  const clause = ts.isImportDeclaration(node) ? node.importClause?.namedBindings : node.exportClause;
  if (clause && (ts.isNamespaceImport(clause) || ts.isNamespaceExport(clause))) return { local: null, whole: true };
  if (!clause || !(ts.isNamedImports(clause) || ts.isNamedExports(clause))) return { local: null, whole: !clause };
  const element = clause.elements.find((e) => !e.isTypeOnly && (e.propertyName ?? e.name).text === 'SHELL');
  return { local: element ? element.name.text : null, whole: false };
}

export function shellReadViolations(sources) {
  const exists = (path) => sources.has(path);
  const violations = [];
  for (const [path, source] of [...sources].sort(([a], [b]) => a.localeCompare(b))) {
    const file = parse(path, source);
    const lineOf = (node) => file.getLineAndCharacterOfPosition(node.getStart(file)).line + 1;
    for (const node of file.statements) {
      if (!(ts.isImportDeclaration(node) || ts.isExportDeclaration(node)) || isTypeOnly(node)) continue;
      if (!node.moduleSpecifier || !ts.isStringLiteral(node.moduleSpecifier)) continue;
      if (resolveSpecifier(node.moduleSpecifier.text, path, exists) !== SHELL_SERVICE) continue;
      if (path.startsWith(FEATURES)) {
        violations.push(`${path}:${lineOf(node)} imports the shell; a feature takes shell differences as data`);
        continue;
      }
      const { local, whole } = shellBinding(node);
      if (!local && !whole) continue;
      if (!path.startsWith(ROUTES) || ts.isExportDeclaration(node) || whole) {
        violations.push(`${path}:${lineOf(node)} reads SHELL; only a route file under ${ROUTES} may`);
        continue;
      }
      const visit = (n) => {
        if (ts.isIdentifier(n) && n.text === local && !ts.isImportSpecifier(n.parent) && isInsideFunction(n)) {
          violations.push(`${path}:${lineOf(n)} reads SHELL inside a function; branch on it at module scope`);
        }
        ts.forEachChild(n, visit);
      };
      ts.forEachChild(file, visit);
    }
  }
  return violations;
}

test('shellReadViolations lets a route branch on SHELL at module scope, and refuses every other read', () => {
  const service = [SHELL_SERVICE, "export const SHELL = 'shared-map';\nexport const IS_NATIVE_TABS_ACTIVE = false;\n"];
  const sources = new Map([
    service,
    ['apps/mobile/app/search.tsx', "import { SHELL } from '@/bootstrap/shell.service';\nexport default SHELL === 'shared-map' ? A : B;\n"],
    ['apps/mobile/app/late.tsx', "import { SHELL as shell } from '@/bootstrap/shell.service';\nexport default function Late() {\n  return shell === 'shared-map' ? A : B;\n}\n"],
    ['apps/mobile/src/bootstrap/useTabs.ts', "import { IS_NATIVE_TABS_ACTIVE } from './shell.service';\nexport const on = IS_NATIVE_TABS_ACTIVE;\n"],
    ['apps/mobile/src/bootstrap/Shell.tsx', "import { SHELL } from './shell.service';\nexport const s = SHELL;\n"],
    ['apps/mobile/src/bootstrap/whole.ts', "import * as shell from './shell.service';\nexport const s = shell;\n"],
    ['apps/mobile/src/bootstrap/again.ts', "export { SHELL } from './shell.service';\n"],
    ['apps/mobile/src/features/map/map.service.ts', "import { IS_NATIVE_TABS_ACTIVE } from '@/bootstrap/shell.service';\nexport const m = IS_NATIVE_TABS_ACTIVE;\n"],
    ['apps/mobile/src/features/map/map.types.ts', "import type { Shell } from '@/bootstrap/shell.service';\nexport type M = Shell;\n"],
  ]);

  assert.deepEqual(shellReadViolations(sources), [
    'apps/mobile/app/late.tsx:3 reads SHELL inside a function; branch on it at module scope',
    `apps/mobile/src/bootstrap/again.ts:1 reads SHELL; only a route file under ${ROUTES} may`,
    `apps/mobile/src/bootstrap/Shell.tsx:1 reads SHELL; only a route file under ${ROUTES} may`,
    `apps/mobile/src/bootstrap/whole.ts:1 reads SHELL; only a route file under ${ROUTES} may`,
    'apps/mobile/src/features/map/map.service.ts:1 imports the shell; a feature takes shell differences as data',
  ]);
});

test('only route files read SHELL, each at module scope, and no feature imports the shell', () => {
  const sources = new Map(
    repoFiles()
      .filter((path) => (path.startsWith(MOBILE_SRC) || path.startsWith(ROUTES)) && !isUncheckedSource(path))
      .map((path) => [path, readFileSync(join(repoRoot, path), 'utf8')]),
  );

  const violations = shellReadViolations(sources);

  assert.deepEqual(violations, [], violations.join('\n'));
});
