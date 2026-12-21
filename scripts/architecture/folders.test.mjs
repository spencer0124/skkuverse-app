import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { basename, dirname, join } from 'node:path';
import { isUncheckedSource, ratchetAllowlist, repoFiles, repoRoot } from './ratchet.mjs';
import vocabulary from './vocabulary.cjs';

const { BANNED_FOLDERS, COMPONENT_PURE_ROLES, HOOK_FILE, ROLES, SINGLETON_ROLES, roleFile } = vocabulary;

const MOBILE = 'apps/mobile/src/';
const SHARED = 'packages/shared/src/';
export const TOP_LEVEL = ['features', 'components', 'platform', 'bootstrap', 'dev'];
export const SHARED_FOLDERS = ['api', 'i18n', 'tokens', 'schema', 'utils', 'time', 'store'];
const SHARED_ENTRY = `packages/shared/${JSON.parse(readFileSync(join(repoRoot, 'packages/shared/package.json'), 'utf8')).main}`;
const SINGLETON_ROLE_FILE = roleFile(SINGLETON_ROLES);
const COMPONENT_PURE_FILE = roleFile(COMPONENT_PURE_ROLES);

export function folderRoleViolations(paths) {
  const seen = new Map();
  const out = [];
  for (const path of [...paths].sort()) {
    if (!path.startsWith(`${MOBILE}features/`)) continue;
    const dir = dirname(path);
    if (basename(dir) === 'components' || dir.includes('/components/')) {
      if (!path.endsWith('.tsx') && !HOOK_FILE.test(basename(path)) && !COMPONENT_PURE_FILE.test(path)) out.push(path);
      continue;
    }
    const role = SINGLETON_ROLE_FILE.exec(path)?.[1];
    if (!role) continue;
    const key = `${dir} ${role}`;
    if (seen.has(key)) out.push(path);
    else seen.set(key, path);
  }
  return out;
}

export function folderNameViolations(paths) {
  return paths
    .filter((path) => path.startsWith(`${MOBILE}features/`))
    .filter((path) => dirname(path).split('/').some((part) => BANNED_FOLDERS.includes(part)))
    .sort();
}

const ROLE_FILE = roleFile(ROLES);

export function featureDepthViolations(paths) {
  return paths
    .filter((path) => path.startsWith(`${MOBILE}features/`))
    .filter((path) => {
      const file = basename(path);
      return file.endsWith('.tsx') || HOOK_FILE.test(file) || ROLE_FILE.test(file);
    })
    .filter((path) => {
      const folders = path.slice(`${MOBILE}features/`.length).split('/').slice(1, -1);
      const end = folders.indexOf('components');
      return (end === -1 ? folders : folders.slice(0, end)).length >= 2;
    })
    .sort();
}

export function topLevelViolations(paths) {
  return paths
    .filter((path) => path.startsWith(MOBILE))
    .filter((path) => {
      const rest = path.slice(MOBILE.length).split('/');
      return rest.length === 1 || !TOP_LEVEL.includes(rest[0]);
    })
    .sort();
}

export function sharedDomainViolations(paths) {
  return paths
    .filter((path) => path.startsWith(SHARED) && path !== SHARED_ENTRY)
    .filter((path) => {
      const rest = path.slice(SHARED.length).split('/');
      return rest.length === 1 || !SHARED_FOLDERS.includes(rest[0]);
    })
    .sort();
}

test('a second repository in one folder is a violation; components, private hooks and topic rules are not', () => {
  const paths = [
    'apps/mobile/src/features/home/home.repository.ts',
    'apps/mobile/src/features/home/banner.repository.ts',
    'apps/mobile/src/features/home/home.rules.ts',
    'apps/mobile/src/features/home/hall.rules.ts',
    'apps/mobile/src/features/home/components/A.tsx',
    'apps/mobile/src/features/home/components/B.tsx',
    'apps/mobile/src/features/home/components/useBannerPage.ts',
    'apps/mobile/src/features/home/components/banner.rules.ts',
    'apps/mobile/src/features/home/components/banner.constants.ts',
    'apps/mobile/src/features/home/components/banner.client.ts',
    'apps/mobile/src/features/home/components/banner.schema.ts',
    'apps/mobile/src/features/home/components/helper.ts',
    'apps/mobile/src/features/home/schedule/schedule.repository.ts',
  ];

  const violations = folderRoleViolations(paths);

  assert.deepEqual(violations, [
    'apps/mobile/src/features/home/components/banner.client.ts',
    'apps/mobile/src/features/home/components/banner.schema.ts',
    'apps/mobile/src/features/home/components/helper.ts',
    'apps/mobile/src/features/home/home.repository.ts',
  ]);
});

test('a hooks/ folder inside a feature is a violation; a sub-feature folder is not', () => {
  const paths = ['apps/mobile/src/features/home/hooks/useX.ts', 'apps/mobile/src/features/bus/schedule/useSchedule.ts'];

  const violations = folderNameViolations(paths);

  assert.deepEqual(violations, ['apps/mobile/src/features/home/hooks/useX.ts']);
});

test('only the five top-level folders are allowed under apps/mobile/src', () => {
  const paths = [
    'apps/mobile/src/features/home/useHome.ts',
    'apps/mobile/src/platform/storage.ts',
    'apps/mobile/src/services/analytics.ts',
    'apps/mobile/src/loose.ts',
  ];

  const violations = topLevelViolations(paths);

  assert.deepEqual(violations, ['apps/mobile/src/loose.ts', 'apps/mobile/src/services/analytics.ts']);
});

test('a file in a shared domain folder or another root file is a violation; one in a shared folder and the package entry are not', () => {
  const paths = [
    'packages/shared/src/home/schema.ts',
    'packages/shared/src/schema/tolerant.ts',
    'packages/shared/src/index.ts',
    'packages/shared/src/loose.ts',
  ];

  const violations = sharedDomainViolations(paths);

  assert.deepEqual(violations, ['packages/shared/src/home/schema.ts', 'packages/shared/src/loose.ts']);
});

test('a sub-sub-feature holding a role file, hook or .tsx is a violation; components/ and a sub-feature are not', () => {
  const paths = [
    'apps/mobile/src/features/games/host/stage/PauseCard.tsx',
    'apps/mobile/src/features/games/host/stage/stage.rules.ts',
    'apps/mobile/src/features/games/host/stage/useStage.ts',
    'apps/mobile/src/features/games/host/stage/notes.ts',
    'apps/mobile/src/features/games/host/stage/image.png',
    'apps/mobile/src/features/games/host/GameScreen.tsx',
    'apps/mobile/src/features/games/host/components/Card.tsx',
    'apps/mobile/src/features/games/host/components/deep/Row.tsx',
    'apps/mobile/src/features/games/components/deep/deeper/Row.tsx',
    'apps/mobile/src/components/previews/deep/Preview.tsx',
  ];

  const violations = featureDepthViolations(paths);

  assert.deepEqual(violations, [
    'apps/mobile/src/features/games/host/stage/PauseCard.tsx',
    'apps/mobile/src/features/games/host/stage/stage.rules.ts',
    'apps/mobile/src/features/games/host/stage/useStage.ts',
  ]);
});

test('every folder follows the folder shape, or is allowlisted', () => {
  const files = repoFiles().filter((path) => !isUncheckedSource(path) && !path.includes('/__tests__/'));

  const errors = [
    ...ratchetAllowlist('folder-roles', folderRoleViolations(files)),
    ...ratchetAllowlist('folder-names', folderNameViolations(files)),
    ...ratchetAllowlist('feature-depth', featureDepthViolations(files)),
    ...ratchetAllowlist('top-level', topLevelViolations(files)),
    ...ratchetAllowlist('shared-domains', sharedDomainViolations(files)),
  ];

  assert.deepEqual(errors, [], errors.join('\n'));
});
