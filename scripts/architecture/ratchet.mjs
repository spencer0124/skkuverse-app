import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

export const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const ALLOWLISTS = 'scripts/architecture/allowlists';

export function isUncheckedSource(path) {
  return (
    !/\.(ts|tsx)$/.test(path) ||
    /\.test\.(ts|tsx|mts)$/.test(path) ||
    path.endsWith('.d.ts') ||
    path.includes('/__fixtures__/')
  );
}

export function pathOf(key) {
  return key.split(' ')[0];
}

export function compareAllowlist({ rule, violations, allowlist, baseList, basePaths, explain = () => null }) {
  const errors = [];
  const listed = new Set(allowlist);
  const violating = new Set(violations);
  const regenerated = [...violating].filter((key) => listed.has(key)).sort();

  for (const key of [...violating].sort()) {
    if (!listed.has(key)) {
      const reason = explain(key);
      errors.push(reason ? `${rule}: ${key}: ${reason}` : `${rule}: ${key}`);
    }
  }
  for (const key of [...listed].sort()) {
    if (!violating.has(key)) {
      errors.push(`${rule}: ${key} is listed but no longer violates. Remove it from the allowlist.`);
    }
  }
  if (baseList !== null) {
    const before = new Set(baseList);
    for (const key of [...listed].sort()) {
      if (!before.has(key)) {
        errors.push(`${rule}: ${key} was added to the allowlist. A list only shrinks; fix the code instead.`);
      }
    }
  }
  for (const key of [...listed].sort()) {
    if (!basePaths.has(pathOf(key))) {
      errors.push(`${rule}: ${key} names a file this change adds. A new file follows the architecture rules and is never listed.`);
    }
  }
  return { errors, regenerated };
}

function git(args) {
  return execFileSync('git', args, {
    cwd: repoRoot,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
    maxBuffer: 64 * 1024 * 1024,
  });
}

function base() {
  return process.env.ARCH_BASE || 'HEAD';
}

let basePathsCache = null;

export function basePaths() {
  if (!basePathsCache) {
    basePathsCache = new Set(git(['ls-tree', '-r', '--name-only', '-z', base()]).split('\0').filter(Boolean));
  }
  return basePathsCache;
}

export function repoFiles() {
  return git(['ls-files', '--cached', '--others', '--exclude-standard', '-z'])
    .split('\0')
    .filter((path) => path && existsSync(join(repoRoot, path)));
}

function listPath(rule) {
  return `${ALLOWLISTS}/${rule}.json`;
}

function readList(rule) {
  const path = join(repoRoot, listPath(rule));
  return existsSync(path) ? JSON.parse(readFileSync(path, 'utf8')) : [];
}

function readBaseList(rule) {
  try {
    return JSON.parse(git(['show', `${base()}:${listPath(rule)}`]));
  } catch {
    return null;
  }
}

export function ratchetAllowlist(rule, violations, explain) {
  const missing = !existsSync(join(repoRoot, listPath(rule)));
  const allowlist = readList(rule);
  const baseList = readBaseList(rule);
  const { errors, regenerated } = compareAllowlist({
    rule,
    violations,
    allowlist,
    baseList,
    basePaths: basePaths(),
    explain,
  });
  if (process.env.ARCH_WRITE === '1') {
    const written =
      baseList === null ? [...new Set(violations)].filter((key) => basePaths().has(pathOf(key))).sort() : regenerated;
    writeFileSync(join(repoRoot, listPath(rule)), `${JSON.stringify(written, null, 2)}\n`);
  }
  if (missing && process.env.ARCH_WRITE !== '1') {
    errors.push(`${rule}: ${listPath(rule)} is missing. Commit it, as [] when nothing violates, so the list can only shrink.`);
  }
  if (errors.length > 0) {
    errors.push(
      `Regenerated ${listPath(rule)} (write it with ARCH_WRITE=1 when the change only shrinks it):\n` +
        JSON.stringify(regenerated, null, 2),
    );
  }
  return errors;
}
