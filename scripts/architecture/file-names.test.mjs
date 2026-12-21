import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { isUncheckedSource, ratchetAllowlist, repoFiles, repoRoot } from './ratchet.mjs';
import vocabulary from './vocabulary.cjs';

const { PURE_ROLES, ROLES, SINGLETON_ROLES } = vocabulary;
const SCOPE = 'apps/mobile/src/';
const KEBAB = '[a-z0-9]+(?:-[a-z0-9]+)*';
const ROLE_FILE = new RegExp(`^${KEBAB}\\.(${ROLES.join('|')})\\.ts$`);
const PLATFORM_FILE = new RegExp(`^${KEBAB}(?:\\.(${PURE_ROLES.join('|')}))?\\.ts$`);
const COMPONENT = /^[A-Z][A-Za-z0-9]*$/;
const HOOK = /^use[A-Z][A-Za-z0-9]*$/;

function exportsName(source, name) {
  const declared = new RegExp(`export\\s+(?:default\\s+)?(?:async\\s+)?(?:function|const|class|let)\\s+${name}\\b`);
  const listed = new RegExp(`export\\s*\\{[^}]*\\b${name}\\b[^}]*\\}`);
  return declared.test(source) || listed.test(source);
}

export function fileNameViolation(path, source) {
  const file = basename(path);
  if (file.endsWith('.tsx') || /^use[A-Z]/.test(file)) {
    const stem = file.replace(/\.(tsx|ts)$/, '');
    if (!COMPONENT.test(stem) && !HOOK.test(stem)) {
      return 'a React file is named PascalCase or useCamelCase after its main export';
    }
    if (!exportsName(source, stem)) return `a React file exports a binding named after it (${stem})`;
    return null;
  }
  if (path.startsWith(`${SCOPE}platform/`)) {
    return PLATFORM_FILE.test(file)
      ? null
      : `a platform file is a wrapper named by its resource, or a pure companion: <resource>[.${PURE_ROLES.join('|')}].ts`;
  }
  if (ROLE_FILE.test(file)) {
    const [base, role] = file.split('.');
    const folder = basename(dirname(path));
    if (path.startsWith(`${SCOPE}features/`) && SINGLETON_ROLES.includes(role) && base !== folder) {
      return `a ${role} file is named after its folder: ${folder}.${role}.ts`;
    }
    return null;
  }
  return `expected kebab-case <base>.<role>.ts with a role from: ${ROLES.join(', ')}`;
}

test('fileNameViolation accepts the vocabulary and rejects the rest', () => {
  const cases = [
    ['apps/mobile/src/features/home/home.client.ts', '', false],
    ['apps/mobile/src/features/home/home.helpers.ts', '', true],
    ['apps/mobile/src/features/home/home.mapper.ts', '', true],
    ['apps/mobile/src/features/map/chips.rules.ts', '', false],
    ['apps/mobile/src/features/map/chips.client.ts', '', true],
    ['apps/mobile/src/features/bus/schedule/schedule.client.ts', '', false],
    ['apps/mobile/src/features/home/components/useBannerPage.ts', 'export function useBannerPage() {}', false],
    ['apps/mobile/src/features/home/components/banner-page.rules.ts', '', false],
    ['apps/mobile/src/features/home/components/bannerPage.constants.ts', '', true],
    ['apps/mobile/src/features/home/index.ts', '', true],
    ['apps/mobile/src/features/home/useHome.ts', 'export function useHome() {}', false],
    ['apps/mobile/src/features/home/useHome.ts', 'export function useOther() {}', true],
    ['apps/mobile/src/features/home/HomeScreen.tsx', 'export function HomeScreen() {}', false],
    ['apps/mobile/src/features/home/homeScreen.tsx', 'export function homeScreen() {}', true],
    ['apps/mobile/src/platform/os-badge.ts', '', false],
    ['apps/mobile/src/platform/osBadge.ts', '', true],
    ['apps/mobile/src/platform/analytics.rules.ts', '', false],
    ['apps/mobile/src/platform/analytics.client.ts', '', true],
  ];

  const results = cases.map(([path, source]) => fileNameViolation(path, source) !== null);

  assert.deepEqual(results, cases.map(([, , violates]) => violates));
});

test('an unknown suffix names the allowed roles', () => {
  const reason = fileNameViolation('apps/mobile/src/features/home/home.helpers.ts', '');

  assert.match(reason, /role from: service, client, repository/);
});

test('a data role under platform/ names the two allowed shapes', () => {
  const reason = fileNameViolation('apps/mobile/src/platform/analytics.client.ts', '');

  assert.match(reason, /wrapper named by its resource, or a pure companion/);
});

test('every file under apps/mobile/src is named from the file-name vocabulary, or is allowlisted', () => {
  const files = repoFiles().filter((path) => path.startsWith(SCOPE) && !isUncheckedSource(path));

  const reasons = new Map(
    files
      .map((path) => [path, fileNameViolation(path, readFileSync(join(repoRoot, path), 'utf8'))])
      .filter(([, reason]) => reason !== null),
  );
  const violations = [...reasons.keys()].sort();
  const errors = ratchetAllowlist('file-names', violations, (path) => reasons.get(path));

  assert.deepEqual(errors, [], errors.join('\n'));
});
