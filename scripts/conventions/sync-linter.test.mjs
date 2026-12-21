import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { mkdirSync, mkdtempSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { main } from './sync-linter.mjs';

const SHA = 'b'.repeat(40);
const PATH = 'exported/lint_conventions.py';
const SERVER_LINTER = 'print("server")\n';
const COPY = 'scripts/conventions/lint_conventions.py';

async function withServer(fn) {
  const server = createServer((req, res) => {
    const found = req.url === `/${SHA}/${PATH}`;
    res.writeHead(found ? 200 : 404);
    res.end(found ? SERVER_LINTER : '404: Not Found');
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  try {
    return await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.close();
  }
}

function tree(copy, lock = { repo: 'skkuverse-server', path: PATH, sha: SHA }) {
  const dir = mkdtempSync(join(tmpdir(), 'sync-linter-'));
  mkdirSync(join(dir, 'scripts/conventions'), { recursive: true });
  writeFileSync(join(dir, COPY), copy);
  return { dir, lock };
}

const quiet = async (fn) => {
  const { log, error } = console;
  console.log = console.error = () => {};
  try {
    return await fn();
  } finally {
    Object.assign(console, { log, error });
  }
};

test('a copy byte-identical to the pinned server file passes --check', async () => {
  const t = tree(SERVER_LINTER);
  await withServer(async (base) => {
    assert.equal(await quiet(() => main(['--check'], { ...t, base })), 0);
  });
});

test('an edited copy fails --check, and --write restores the pinned server file', async () => {
  const t = tree('print("edited here")\n');
  await withServer(async (base) => {
    assert.equal(await quiet(() => main(['--check'], { ...t, base })), 1);
    assert.equal(await quiet(() => main(['--write'], { ...t, base })), 0);
    assert.equal(readFileSync(join(t.dir, COPY), 'utf8'), SERVER_LINTER);
    assert.equal(await quiet(() => main(['--check'], { ...t, base })), 0);
  });
});

test('a pin that names no server file fails, and --write leaves the copy alone', async () => {
  const t = tree('print("mine")\n', { repo: 'skkuverse-server', path: 'nowhere.py', sha: SHA });
  await withServer(async (base) => {
    assert.equal(await quiet(() => main(['--write'], { ...t, base })), 1);
    assert.equal(readFileSync(join(t.dir, COPY), 'utf8'), 'print("mine")\n');
  });
});

test('an unreachable server is reported apart from a difference', async () => {
  const t = tree(SERVER_LINTER);
  assert.equal(await quiet(() => main(['--check'], { ...t, base: 'http://127.0.0.1:9' })), 2);
});
