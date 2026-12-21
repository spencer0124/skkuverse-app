#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

const SINGLETONS = [
  'react',
  'react-native',
  '@tanstack/react-query',
  '@tanstack/query-core',
  'zustand',
  'expo',
  'expo-modules-core',
  'expo-router',
  'react-native-reanimated',
  'react-native-worklets',
  'react-native-gesture-handler',
  'react-native-safe-area-context',
  'react-native-screens',
  '@gorhom/bottom-sheet',
  'react-native-mmkv',
  'react-native-nitro-modules',
  '@hot-updater/react-native',
  '@react-native-firebase/*',
];

const RUNTIME_FIELDS = ['dependencies', 'peerDependencies', 'optionalDependencies'];

const matches = (entry, name) =>
  entry.endsWith('/*') ? name.startsWith(entry.slice(0, -1)) : name === entry;
const isSingleton = (name) => SINGLETONS.some((entry) => matches(entry, name));
const rel = (p) => path.relative(ROOT, p) || '.';

function readJson(p) {
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function readDir(dir) {
  try {
    return fs.readdirSync(dir, { withFileTypes: true });
  } catch (err) {
    if (err.code === 'ENOENT' || err.code === 'ENOTDIR') return [];
    throw err;
  }
}

function versionOf(dir) {
  try {
    return readJson(path.join(dir, 'package.json')).version ?? '?';
  } catch {
    return '?';
  }
}

function loadWorkspaces() {
  const rootManifest = readJson(path.join(ROOT, 'package.json'));
  const patterns = Array.isArray(rootManifest.workspaces)
    ? rootManifest.workspaces
    : rootManifest.workspaces?.packages ?? [];
  const workspaces = [{ dir: ROOT, label: 'root', manifest: rootManifest, member: false }];
  for (const pattern of patterns) {
    const parent = /^([^*]+)\/\*$/.exec(pattern)?.[1];
    if (!parent) throw new Error(`unsupported workspaces pattern "${pattern}"`);
    for (const entry of readDir(path.join(ROOT, parent))) {
      const dir = path.join(ROOT, parent, entry.name);
      if (!entry.isDirectory() || !fs.existsSync(path.join(dir, 'package.json'))) continue;
      workspaces.push({ dir, label: rel(dir), manifest: readJson(path.join(dir, 'package.json')), member: true });
    }
  }
  return workspaces;
}

function collectDeclarations(workspaces) {
  const declarations = new Map();
  for (const ws of workspaces) {
    for (const field of [...RUNTIME_FIELDS, 'devDependencies']) {
      for (const [name, range] of Object.entries(ws.manifest[field] ?? {})) {
        if (!isSingleton(name)) continue;
        if (!declarations.has(name)) declarations.set(name, []);
        declarations.get(name).push({ ws, field, range });
      }
    }
  }
  return declarations;
}

const isPhysicalDirectory = (entry) => entry.isDirectory() && !entry.isSymbolicLink();

function collectCopies(workspaces) {
  const copies = new Map();
  const visit = (dir, name) => {
    if (isSingleton(name) && fs.existsSync(path.join(dir, 'package.json'))) {
      if (!copies.has(name)) copies.set(name, []);
      copies.get(name).push(dir);
    }
    walk(path.join(dir, 'node_modules'));
  };
  const walk = (nodeModules) => {
    for (const entry of readDir(nodeModules)) {
      if (entry.name.startsWith('.') || !isPhysicalDirectory(entry)) continue;
      const dir = path.join(nodeModules, entry.name);
      if (!entry.name.startsWith('@')) {
        visit(dir, entry.name);
        continue;
      }
      for (const scoped of readDir(dir)) {
        if (isPhysicalDirectory(scoped)) visit(path.join(dir, scoped.name), `${entry.name}/${scoped.name}`);
      }
    }
  };
  for (const ws of workspaces) walk(path.join(ws.dir, 'node_modules'));
  return copies;
}

function nearestInstalledCopy(dir, name) {
  for (let d = dir; ; d = path.dirname(d)) {
    const candidate = path.join(d, 'node_modules', name);
    if (fs.existsSync(path.join(candidate, 'package.json'))) return fs.realpathSync(candidate);
    if (path.dirname(d) === d) return null;
  }
}

function devOnlyOwner(dir, name, workspaces) {
  return workspaces.find(
    (ws) =>
      ws.member &&
      dir === path.join(ws.dir, 'node_modules', name) &&
      ws.manifest.devDependencies?.[name] !== undefined &&
      RUNTIME_FIELDS.every((field) => ws.manifest[field]?.[name] === undefined),
  );
}

function installedRuntimeDeclarations(declared, name) {
  return declared
    .filter((d) => RUNTIME_FIELDS.includes(d.field))
    .map((d) => ({ ...d, real: nearestInstalledCopy(d.ws.dir, name) }))
    .filter((d) => d.real);
}

function checkPackage(name, copyDirs, declared, workspaces) {
  const copies = copyDirs.map((dir) => ({
    dir,
    version: versionOf(dir),
    owner: devOnlyOwner(dir, name, workspaces),
  }));
  const counted = copies.filter((copy) => !copy.owner);
  const resolutions = installedRuntimeDeclarations(declared, name);
  const resolved = new Set(resolutions.map((d) => d.real));
  const problems = [];
  if (counted.length > 1) problems.push(`${counted.length} copies installed`);
  if (resolved.size > 1) problems.push(`workspaces resolve ${resolved.size} different copies`);
  return { name, copies, declared, resolutions, problems };
}

function printFailure({ name, copies, declared, resolutions, problems }) {
  console.error(`\n✗ ${name}: ${problems.join('; ')}`);
  console.error('  copies:');
  const versionWidth = Math.max(...copies.map((copy) => copy.version.length));
  for (const copy of copies) {
    const note = copy.owner ? `  (allowed: ${copy.owner.label} declares it only in devDependencies)` : '';
    console.error(`    ${copy.version.padEnd(versionWidth)}  ${rel(copy.dir)}${note}`);
  }
  console.error('  declared by:');
  if (declared.length === 0) console.error('    no workspace (only other packages depend on it)');
  const labelWidth = Math.max(0, ...declared.map((d) => d.ws.label.length));
  const fieldWidth = Math.max(0, ...declared.map((d) => d.field.length));
  for (const d of declared) {
    const real = resolutions.find((r) => r.ws === d.ws && r.field === d.field)?.real;
    const target = real ? `  -> ${versionOf(real)} ${rel(real)}` : '';
    console.error(`    ${d.ws.label.padEnd(labelWidth)}  ${d.field.padEnd(fieldWidth)}  ${d.range}${target}`);
  }
  console.error(
    `  fix: align the version ranges so yarn hoists one copy (a range inside another package needs a ` +
      `\`resolutions\` entry in the root package.json); \`yarn why ${name}\` shows what pulls in each copy.`,
  );
}

if (!fs.existsSync(path.join(ROOT, 'node_modules'))) {
  console.error('check-singletons: node_modules is missing. Run `yarn install --frozen-lockfile` first.');
  process.exit(2);
}

const workspaces = loadWorkspaces();
const declarations = collectDeclarations(workspaces);
const copies = collectCopies(workspaces);
const names = [...new Set([...copies.keys(), ...declarations.keys()])].sort();
const failures = names
  .map((name) => checkPackage(name, copies.get(name) ?? [], declarations.get(name) ?? [], workspaces))
  .filter((result) => result.problems.length > 0);
const stale = SINGLETONS.filter((entry) => ![...copies.keys()].some((name) => matches(entry, name)));

if (failures.length === 0 && stale.length === 0) {
  console.log(`✓ ${names.length} singleton packages checked, one copy each`);
  process.exit(0);
}
for (const failure of failures) printFailure(failure);
if (stale.length > 0) {
  console.error(`\n✗ SINGLETONS in scripts/check-singletons.mjs lists packages nothing installs: ${stale.join(', ')}`);
  console.error('  fix: correct the name, or remove the entry if the app no longer uses the package.');
}
if (failures.length > 0) {
  console.error(`\ncheck-singletons: ${failures.length} of ${names.length} singleton packages have more than one copy.`);
}
process.exit(1);
