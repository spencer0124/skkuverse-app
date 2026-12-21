#!/usr/bin/env node
import { Buffer } from 'node:buffer';
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { fetchServerText, NetworkError } from '../sync-server-fixtures.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..');
const COPY = 'scripts/conventions/lint_conventions.py';
const LOCK = 'scripts/conventions/lint_conventions.lock.json';
const WRITE = 'node scripts/conventions/sync-linter.mjs --write';

const readJson = (dir, file) => JSON.parse(readFileSync(join(dir, file), 'utf8'));

export function loadConfig(dir = root) {
  const { owner } = readJson(dir, 'repo-links.json');
  const lock = readJson(dir, LOCK);
  const base = process.env.SERVER_FIXTURES_BASE ?? `https://raw.githubusercontent.com/${owner}/${lock.repo}`;
  return { dir, lock, base };
}

export async function main(argv, config = loadConfig()) {
  const mode = argv[0];
  if (mode !== '--check' && mode !== '--write') {
    console.error('usage: node scripts/conventions/sync-linter.mjs --check | --write');
    return 2;
  }
  const { dir, lock, base } = config;
  const source = `${lock.repo} ${lock.path} at ${lock.sha}`;
  let server;
  try {
    server = await fetchServerText(`${base}/${lock.sha}/${lock.path}`);
  } catch (err) {
    if (!(err instanceof NetworkError)) throw err;
    console.error(`sync-linter: ${err.message}. The copy was not compared.`);
    return 2;
  }
  if (server === null) {
    console.error(`${source} does not exist. Fix ${LOCK}.`);
    return 1;
  }
  if (Buffer.from(server).equals(readFileSync(join(dir, COPY)))) {
    console.log(`equal   ${COPY} <- ${source}`);
    return 0;
  }
  if (mode === '--write') {
    writeFileSync(join(dir, COPY), server);
    console.log(`wrote   ${COPY} <- ${source}`);
    return 0;
  }
  console.error(
    `${COPY} differs from ${source}. It is a byte-identical copy: change the linter in ${lock.repo}, set that commit in ${LOCK}, then run \`${WRITE}\`.`,
  );
  return 1;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
