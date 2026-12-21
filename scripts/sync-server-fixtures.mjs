#!/usr/bin/env node
import { Buffer } from 'node:buffer';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isDeepStrictEqual } from 'node:util';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const WRITE = 'node scripts/sync-server-fixtures.mjs --write';

const readJson = (dir, file) => JSON.parse(readFileSync(join(dir, file), 'utf8'));

export function parseEntries(list) {
  const entries = list.map((e) => {
    if (e.kind === 'file' && 'key' in e) throw new Error(`${e.local}: a "file" entry copies the whole file, so it takes no "key"`);
    if (e.kind !== undefined && e.kind !== 'key' && e.kind !== 'file') throw new Error(`${e.local}: unknown kind "${e.kind}"`);
    return e.kind === 'file' ? e : { kind: 'key', key: 'data', ...e };
  });
  for (const { kind, local } of entries) {
    if (kind === 'file' && entries.filter((e) => e.local === local).length > 1) {
      throw new Error(`${local}: a "file" entry owns the whole file, so no other entry may name it`);
    }
  }
  return entries;
}

export function loadConfig(dir = root) {
  const { owner } = readJson(dir, 'repo-links.json');
  const lock = readJson(dir, 'server-fixtures.lock.json');
  const entries = parseEntries(readJson(dir, 'apps/mobile/server-fixtures.json'));
  const base = process.env.SERVER_FIXTURES_BASE ?? `https://raw.githubusercontent.com/${owner}/${lock.repo}`;
  return { dir, owner, lock, entries, base };
}

export class NetworkError extends Error {}

export async function fetchServerBytes(url) {
  let res;
  try {
    res = await fetch(url);
  } catch (err) {
    const cause = err.cause?.code ?? err.cause?.message ?? err.message;
    throw new NetworkError(`could not reach ${url} (network: ${cause})`);
  }
  if (res.status === 404) return null;
  if (!res.ok) throw new NetworkError(`${url} answered HTTP ${res.status}`);
  try {
    return Buffer.from(await res.arrayBuffer());
  } catch (err) {
    const cause = err.cause?.code ?? err.cause?.message ?? err.message;
    throw new NetworkError(`could not read ${url} (network: ${cause})`);
  }
}

export async function fetchServerText(url) {
  const bytes = await fetchServerBytes(url);
  return bytes === null ? null : new TextDecoder().decode(bytes);
}

export async function compare(config) {
  const bodies = await Promise.all(config.entries.map((e) => fetchServerBytes(`${config.base}/${config.lock.sha}/${e.server}`)));
  return config.entries.map((entry, i) => {
    const body = bodies[i];
    if (body === null) return { entry, status: 'missing' };
    if (entry.kind === 'file') {
      const path = join(config.dir, entry.local);
      return { entry, body, status: existsSync(path) && readFileSync(path).equals(body) ? 'equal' : 'differs' };
    }
    const server = JSON.parse(new TextDecoder().decode(body));
    const local = readJson(config.dir, entry.local);
    return { entry, server, status: isDeepStrictEqual(local[entry.key], server.data) ? 'equal' : 'differs' };
  });
}

export function write(config, results) {
  const written = [];
  for (const { entry, body, status } of results) {
    if (entry.kind !== 'file' || status !== 'differs') continue;
    mkdirSync(dirname(join(config.dir, entry.local)), { recursive: true });
    writeFileSync(join(config.dir, entry.local), body);
    written.push(entry.local);
  }
  const byLocal = Map.groupBy(results.filter((r) => r.entry.kind !== 'file'), (r) => r.entry.local);
  for (const [local, rs] of byLocal) {
    if (!rs.some((r) => r.status === 'differs')) continue;
    const file = readJson(config.dir, local);
    const notes = rs.map(
      (r) => `${r.entry.key} from skkuverse-server ${r.entry.server} at ${config.lock.sha}${r.server?._about ? `. Its own note: ${r.server._about}` : ''}`,
    );
    const next = { _about: `Copied by \`${WRITE}\`: ${notes.join(' | ')}` };
    for (const [k, v] of Object.entries(file)) if (!k.startsWith('_')) next[k] = v;
    for (const r of rs) if (r.server) next[r.entry.key] = r.server.data;
    writeFileSync(join(config.dir, local), `${JSON.stringify(next, null, 2)}\n`);
    written.push(local);
  }
  return written;
}

export async function main(argv, config = loadConfig()) {
  const mode = argv[0];
  if (mode !== '--check' && mode !== '--write') {
    console.error('usage: node scripts/sync-server-fixtures.mjs --check | --write');
    return 2;
  }
  let results;
  try {
    results = await compare(config);
  } catch (err) {
    if (!(err instanceof NetworkError)) throw err;
    console.error(`sync-server-fixtures: ${err.message}. No fixture was compared.`);
    return 2;
  }
  for (const r of results) console.log(`${r.status.padEnd(7)} ${r.entry.local} (${r.entry.kind === 'file' ? 'file' : r.entry.key}) <- ${r.entry.server}`);
  const missing = results.filter((r) => r.status === 'missing');
  if (missing.length > 0) {
    const fix =
      missing.length === results.length
        ? 'No listed path exists there, so check the sha in server-fixtures.lock.json first.'
        : 'Fix apps/mobile/server-fixtures.json.';
    console.error(`\n${missing.length} server path(s) do not exist at skkuverse-server ${config.lock.sha}. ${fix}`);
    return 1;
  }
  if (mode === '--write') {
    const written = write(config, results);
    console.log(`\nwrote ${written.length} file(s) from skkuverse-server ${config.lock.sha}`);
    return 0;
  }
  const differs = results.filter((r) => r.status === 'differs');
  if (differs.length > 0) {
    console.error(`\n${differs.length} fixture(s) differ from skkuverse-server ${config.lock.sha}. Adopt the server's shape with \`${WRITE}\`, then fix what fails.`);
    return 1;
  }
  return 0;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
