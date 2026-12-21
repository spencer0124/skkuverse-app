import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MODULES = 'apps/mobile/modules';
const SOURCE = /\.(swift|h|m|mm|podspec|kt|java|gradle|json)$/;

function moduleSources(...filter) {
  return execFileSync('git', ['ls-files', '--cached', '--others', '-z', ...filter, '--', MODULES], {
    cwd: root,
    encoding: 'utf8',
  })
    .split('\0')
    .filter((path) => SOURCE.test(path));
}

const committable = moduleSources('--exclude-standard');

test('git ignores no native module source', () => {
  assert.deepEqual(moduleSources('--ignored', '--exclude-standard'), []);
});

test('the EAS archive leaves out no native module source', () => {
  assert.deepEqual(moduleSources('--ignored', '--exclude-from=.easignore'), []);
});

test('every Apple module a config names has its Swift class and a podspec', () => {
  const configs = committable.filter((path) => path.endsWith('/expo-module.config.json'));

  const missing = configs.flatMap((path) => {
    const folder = `${dirname(path)}/`;
    const own = committable.filter((file) => file.startsWith(folder));
    const swift = own.filter((file) => file.endsWith('.swift')).map((file) => readFileSync(join(root, file), 'utf8'));
    const classes = JSON.parse(readFileSync(join(root, path), 'utf8')).apple?.modules ?? [];
    return [
      ...classes.filter((name) => !swift.some((source) => source.includes(`class ${name}: Module`))),
      ...(classes.length > 0 && !own.some((file) => file.endsWith('.podspec')) ? [`${folder}*.podspec`] : []),
    ];
  });

  assert.notEqual(configs.length, 0, `no expo-module.config.json under ${MODULES}`);
  assert.deepEqual(missing, []);
});
