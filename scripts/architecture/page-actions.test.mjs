import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse, resolveSpecifier, ts } from './imports.mjs';
import { isUncheckedSource, repoFiles, repoRoot } from './ratchet.mjs';

const WEB_SERVICE = 'apps/mobile/src/features/web/web.service.ts';

const ORIGIN_GATED_HANDLERS = [
  'apps/mobile/src/features/web/browser/useWebBrowser.ts',
  'apps/mobile/src/features/web/shell/components/useMiniAppBridge.ts',
];

export function importersOf(name, target, sources) {
  const exists = (path) => sources.has(path);
  const importers = new Set();
  for (const [path, source] of sources) {
    for (const node of parse(path, source).statements) {
      const isImport = ts.isImportDeclaration(node) || ts.isExportDeclaration(node);
      if (!isImport || !node.moduleSpecifier || !ts.isStringLiteral(node.moduleSpecifier)) continue;
      if (resolveSpecifier(node.moduleSpecifier.text, path, exists) !== target) continue;
      const bindings = ts.isImportDeclaration(node) ? node.importClause?.namedBindings : node.exportClause;
      const named = bindings && (ts.isNamedImports(bindings) || ts.isNamedExports(bindings));
      if (!named || bindings.elements.some((e) => (e.propertyName ?? e.name).text === name)) importers.add(path);
    }
  }
  return [...importers].sort();
}

test('importersOf finds a named, renamed, namespace or re-exported import of the name, and skips other names', () => {
  const target = 'apps/mobile/src/features/web/web.service.ts';
  const sources = new Map([
    [target, 'export function performWebAction() {}\nexport function other() {}\n'],
    ['apps/mobile/src/features/web/a.ts', "import { performWebAction } from './web.service';\n"],
    ['apps/mobile/src/features/web/b/b.ts', "import { performWebAction as run } from '../web.service';\n"],
    ['apps/mobile/src/features/home/c.ts', "import * as web from '@/features/web/web.service';\n"],
    ['apps/mobile/src/features/home/d.ts', "export { performWebAction } from '@/features/web/web.service';\n"],
    ['apps/mobile/src/features/home/e.ts', "import { other } from '@/features/web/web.service';\n"],
  ]);

  assert.deepEqual(importersOf('performWebAction', target, sources), [
    'apps/mobile/src/features/home/c.ts',
    'apps/mobile/src/features/home/d.ts',
    'apps/mobile/src/features/web/a.ts',
    'apps/mobile/src/features/web/b/b.ts',
  ]);
});

test("performWebAction runs a page's action on the server actions' path, so only a handler that checked the page's origin grant imports it", () => {
  const sources = new Map(
    repoFiles()
      .filter((path) => (path.startsWith('apps/mobile/src/') || path.startsWith('apps/mobile/app/')) && !isUncheckedSource(path))
      .map((path) => [path, readFileSync(join(repoRoot, path), 'utf8')]),
  );

  assert.deepEqual(importersOf('performWebAction', WEB_SERVICE, sources), ORIGIN_GATED_HANDLERS);
});
