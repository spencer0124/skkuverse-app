#!/usr/bin/env node
import { createRequire } from 'node:module';
import { dirname, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const require = createRequire(import.meta.url);
const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const RULE = 'sds/require-disable-reason';

export function guardConfig(rootConfig) {
  return [
    ...rootConfig.map((block) => (block.rules ? { ...block, rules: {} } : block)),
    { linterOptions: { reportUnusedDisableDirectives: 'off' }, rules: { [RULE]: 'error' } },
  ];
}

export function guardEslint({ cache = false } = {}) {
  const { ESLint } = require('eslint');
  // ESLint's Node API does not apply eslint-suppressions.json in ESLint 9, so recording the meta rule cannot silence this pass.
  return new ESLint({
    cwd: repoRoot,
    overrideConfigFile: true,
    overrideConfig: guardConfig(require(resolve(repoRoot, 'eslint.config.js'))),
    allowInlineConfig: false,
    warnIgnored: false,
    cache,
    cacheLocation: resolve(repoRoot, '.expo/cache/eslint-disable-guard/'),
  });
}

async function main(paths) {
  const eslint = guardEslint({ cache: true });
  const results = await eslint.lintFiles(paths.length > 0 ? paths : ['.']);
  const problems = results.reduce((n, result) => n + result.errorCount + result.warningCount, 0);
  if (problems === 0) {
    console.log(`disable guard: ok, no comment switches off ${RULE}`);
    return 0;
  }
  const formatter = await eslint.loadFormatter('stylish');
  console.error(await formatter.format(results));
  console.error(`disable guard: these comments break ${RULE}, checked here with inline config off so no comment can hide it.`);
  return 1;
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  process.exitCode = await main(process.argv.slice(2));
}
