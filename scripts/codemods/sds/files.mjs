import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { join, relative, resolve, sep } from 'node:path';

import { repoRoot } from './tokens.mjs';

export const SCAN_DIRS = ['apps/mobile/app', 'apps/mobile/src', 'packages/sds/src'];

export const NOT_SCANNED = [
  /\.generated\.ts$/,
  /hssc\/map-svg\.constants\.ts$/,
  /readability\.injected\.ts$/,
  /\.test\.(m?ts|tsx)$/,
  /\.typetest\.tsx?$/,
  /__tests__\//,
];

const toPosix = (p) => p.split(sep).join('/');

function walk(dir, out) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const p = join(dir, entry.name);
    if (entry.isDirectory()) walk(p, out);
    else if (/\.(tsx?|mts)$/.test(entry.name)) out.push(p);
  }
  return out;
}

export function scanFiles(root = repoRoot) {
  return SCAN_DIRS.flatMap((d) => walk(resolve(root, d), []))
    .map((p) => toPosix(relative(root, p)))
    .filter((f) => !NOT_SCANNED.some((re) => re.test(f)))
    .sort();
}

export function excludeList(root = repoRoot) {
  return JSON.parse(readFileSync(resolve(root, 'scripts/codemods/sds/exclude.json'), 'utf8')).files;
}

export function dirtyFiles(root = repoRoot) {
  const out = spawnSync('git', ['status', '--porcelain', '--untracked-files=all', '--', ...SCAN_DIRS], { cwd: root, encoding: 'utf8' });
  if (out.status !== 0) throw new Error(`git status failed: ${out.stderr}`);
  return out.stdout
    .split('\n')
    .filter(Boolean)
    .map((line) => line.slice(3).replace(/^.* -> /, ''));
}

export function writableFiles({ candidates, allowDirty = false, root = repoRoot } = {}) {
  const pool = candidates ?? scanFiles(root);
  const excluded = new Map(excludeList(root).map((e) => [e.path, e.reason]));
  const dirty = allowDirty ? new Set() : new Set(dirtyFiles(root));
  const files = [];
  const skipped = [];
  for (const f of pool) {
    if (excluded.has(f)) skipped.push({ path: f, reason: `exclude.json: ${excluded.get(f)}` });
    else if (dirty.has(f)) skipped.push({ path: f, reason: 'uncommitted changes (pass --allow-dirty for your own)' });
    else files.push(f);
  }
  return { files, skipped };
}
