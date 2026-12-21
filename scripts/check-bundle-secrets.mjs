#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MOBILE = path.join(ROOT, 'apps/mobile');

// In development Expo's virtual env module reads the project root through
// `require.context(projectRoot, false, /^\.\/\.env/)` (@expo/metro-config's
// transform worker). Only the standard names go through the dotenv parser that
// drops non-public keys; any other `.env*` name Metro watches would be bundled
// verbatim, secrets included.
// The standard names, plus names outside the dotenv parser's list whose last
// extension Metro watches (`watcher.additionalExts`: env, local, development).
export const NAMES = [
  '.env',
  '.env.local',
  '.env.development',
  '.env.development.local',
  '.env.production',
  '.env.production.local',
  '.env.ota.local',
  '.env.leakcheck.local',
  '.env.leakcheck.development',
  '.env.leakcheck.env',
];
const KEY = 'SKKUVERSE_BUNDLE_LEAK_CANARY';

function main() {
  const nonce = crypto.randomBytes(8).toString('hex');
  const canaries = [];
  for (const [i, name] of NAMES.entries()) {
    const file = path.join(MOBILE, name);
    const value = `canary${nonce}n${i}`;
    try {
      fs.writeFileSync(file, `${KEY}=${value}\n`, { flag: 'wx' });
      canaries.push({ name, file, value });
    } catch (error) {
      if (error.code !== 'EEXIST') throw error;
      console.log(`skip ${name}: already exists, left untouched`);
    }
  }

  function removeCanaries() {
    for (const { file } of canaries) fs.rmSync(file, { force: true });
  }
  process.on('exit', removeCanaries);
  for (const signal of ['SIGINT', 'SIGTERM']) {
    process.on(signal, () => process.exit(130));
  }

  function bundleFiles(dir) {
    return fs
      .readdirSync(dir, { recursive: true, withFileTypes: true })
      .filter((entry) => entry.isFile() && /\.(js|hbc|map)$/.test(entry.name))
      .map((entry) => path.join(entry.parentPath, entry.name));
  }

  let leaked = false;
  for (const mode of ['development', 'production']) {
    const out = fs.mkdtempSync(path.join(os.tmpdir(), 'bundle-secrets-'));
    try {
      const args = ['expo', 'export', '--platform', 'ios', '--clear', '--output-dir', out];
      if (mode === 'development') args.push('--dev');
      const result = spawnSync('npx', args, {
        cwd: MOBILE,
        env: { ...process.env, CI: '1' },
        encoding: 'utf8',
      });
      if (result.status !== 0) {
        console.error(`${mode}: expo export exited ${result.status}`);
        console.error(`${result.stdout}\n${result.stderr}`.trim().split('\n').slice(-20).join('\n'));
        process.exit(2);
      }
      const files = bundleFiles(out);
      if (files.length === 0) {
        console.error(`${mode}: expo export wrote no bundle to ${out}`);
        process.exit(2);
      }
      const text = files.map((file) => fs.readFileSync(file, 'latin1')).join('\n');
      const hits = canaries.filter(({ value }) => text.includes(value)).map(({ name }) => name);
      const keyHits = text.split(KEY).length - 1;
      if (hits.length > 0 || keyHits > 0) {
        leaked = true;
        console.error(
          `${mode}: .env contents reached the bundle. Values from: ${hits.join(', ') || 'none'}; key name ${keyHits} time(s).`,
        );
      } else {
        console.log(`${mode}: ${canaries.length} canary .env files, 0 in ${files.length} bundle file(s)`);
      }
    } finally {
      fs.rmSync(out, { recursive: true, force: true });
    }
  }

  if (leaked) {
    console.error(
      'A .env file was bundled. Keep the .env rule in apps/mobile/metro.config.js resolver.blockList.',
    );
    process.exit(1);
  }
}

if (process.argv[1] === fileURLToPath(import.meta.url)) main();
