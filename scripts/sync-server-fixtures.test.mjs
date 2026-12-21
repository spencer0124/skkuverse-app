import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Buffer } from 'node:buffer';
import { createServer } from 'node:http';
import { mkdtempSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { compare, main, parseEntries } from './sync-server-fixtures.mjs';

const SHA = 'a'.repeat(40);
const SCHEMA = '{\n\t"$schema": "https://json-schema.org/draft/2020-12/schema",\n\t"type": "object"\n}\n';
const ODD_BYTES = Buffer.from([0xef, 0xbb, 0xbf, 0x7b, 0x7d, 0xff, 0x0a]);
const SERVER = {
  [`/${SHA}/fixtures/one.json`]: { _about: 'server note one', data: { n: 1 } },
  [`/${SHA}/fixtures/two.json`]: { _about: 'server note two', data: { n: 2, rows: ['x'] } },
  [`/${SHA}/schemas/one.schema.json`]: SCHEMA,
  [`/${SHA}/schemas/odd.bin`]: ODD_BYTES,
};

async function withServer(fn) {
  const server = createServer((req, res) => {
    const body = SERVER[req.url];
    const asSent = typeof body === 'string' || Buffer.isBuffer(body) ? body : JSON.stringify(body);
    res.writeHead(body ? 200 : 404, { 'content-type': 'application/json' });
    res.end(body ? asSent : '404: Not Found');
  });
  await new Promise((done) => server.listen(0, '127.0.0.1', done));
  try {
    return await fn(`http://127.0.0.1:${server.address().port}`);
  } finally {
    server.close();
  }
}

function tree(locals, entries) {
  const dir = mkdtempSync(join(tmpdir(), 'sync-server-fixtures-'));
  for (const [path, content] of Object.entries(locals)) {
    mkdirSync(dirname(join(dir, path)), { recursive: true });
    const raw = typeof content === 'string' || Buffer.isBuffer(content);
    writeFileSync(join(dir, path), raw ? content : `${JSON.stringify(content, null, 2)}\n`);
  }
  return { dir, entries: parseEntries(entries), lock: { repo: 'skkuverse-server', ref: 'main', sha: SHA } };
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

test('a copy equal to the server passes --check, whatever its own _about says', async () => {
  const t = tree({ 'a.json': { _about: 'my note', data: { n: 1 } } }, [{ local: 'a.json', server: 'fixtures/one.json' }]);
  await withServer(async (base) => {
    assert.deepEqual((await compare({ ...t, base })).map((r) => r.status), ['equal']);
    assert.equal(await quiet(() => main(['--check'], { ...t, base })), 0);
  });
});

test('a differing copy fails --check, and --write adopts the server and cites its commit', async () => {
  const t = tree({ 'b.json': { _about: 'old', data: { n: 2 } } }, [{ local: 'b.json', server: 'fixtures/two.json' }]);
  await withServer(async (base) => {
    assert.equal(await quiet(() => main(['--check'], { ...t, base })), 1);
    assert.equal(await quiet(() => main(['--write'], { ...t, base })), 0);
    const written = JSON.parse(readFileSync(join(t.dir, 'b.json'), 'utf8'));
    assert.deepEqual(written.data, { n: 2, rows: ['x'] });
    assert.match(written._about, new RegExp(`fixtures/two\\.json at ${SHA}\\. Its own note: server note two`));
    assert.equal(await quiet(() => main(['--check'], { ...t, base })), 0);
  });
});

test('a second key of one copy is compared and written from its own server file', async () => {
  const t = tree({ 'c.json': { _about: 'old', data: { n: 1 }, meta: { n: 0 } } }, [
    { local: 'c.json', server: 'fixtures/one.json' },
    { local: 'c.json', server: 'fixtures/two.json', key: 'meta' },
  ]);
  await withServer(async (base) => {
    assert.deepEqual((await compare({ ...t, base })).map((r) => r.status), ['equal', 'differs']);
    await quiet(() => main(['--write'], { ...t, base }));
    const written = JSON.parse(readFileSync(join(t.dir, 'c.json'), 'utf8'));
    assert.deepEqual([written.data, written.meta], [{ n: 1 }, { n: 2, rows: ['x'] }]);
  });
});

test('a server path missing at the pinned commit fails, in both modes', async () => {
  const t = tree({ 'd.json': { data: {} } }, [{ local: 'd.json', server: 'fixtures/gone.json' }]);
  await withServer(async (base) => {
    assert.deepEqual((await compare({ ...t, base })).map((r) => r.status), ['missing']);
    assert.equal(await quiet(() => main(['--check'], { ...t, base })), 1);
    assert.equal(await quiet(() => main(['--write'], { ...t, base })), 1);
  });
});

test('a pin where no listed path exists points at the lock, not the list', async () => {
  const t = tree({ 'a.json': { data: { n: 1 } } }, [{ local: 'a.json', server: 'fixtures/one.json' }]);
  t.lock = { ...t.lock, sha: '0'.repeat(40) };
  const messages = [];
  const { error, log } = console;
  console.error = (m) => messages.push(m);
  console.log = () => {};
  try {
    await withServer(async (base) => assert.equal(await main(['--check'], { ...t, base }), 1));
  } finally {
    Object.assign(console, { error, log });
  }
  assert.match(messages.join('\n'), /check the sha in server-fixtures\.lock\.json/);
});

test('an unreachable server fails with the network cause and compares nothing', async () => {
  const t = tree({ 'a.json': { data: { n: 1 } } }, [{ local: 'a.json', server: 'fixtures/one.json' }]);
  const closed = createServer();
  await new Promise((done) => closed.listen(0, '127.0.0.1', done));
  const { port } = closed.address();
  await new Promise((done) => closed.close(done));
  const messages = [];
  const { error, log } = console;
  console.error = (m) => messages.push(m);
  console.log = () => {};
  try {
    assert.equal(await main(['--check'], { ...t, base: `http://127.0.0.1:${port}` }), 2);
  } finally {
    Object.assign(console, { error, log });
  }
  assert.match(messages.join('\n'), /network: ECONNREFUSED.*No fixture was compared/);
});

test('a connection cut mid-body is a network failure, not a crash', async () => {
  const t = tree({ 'a.json': { data: { n: 1 } } }, [{ local: 'a.json', server: 'fixtures/one.json' }]);
  const cut = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'application/json', 'content-length': '100' });
    res.write('{"data":');
    setTimeout(() => res.destroy(), 10);
  });
  await new Promise((done) => cut.listen(0, '127.0.0.1', done));
  const messages = [];
  const { error, log } = console;
  console.error = (m) => messages.push(m);
  console.log = () => {};
  try {
    assert.equal(await main(['--check'], { ...t, base: `http://127.0.0.1:${cut.address().port}` }), 2);
  } finally {
    Object.assign(console, { error, log });
    cut.close();
  }
  assert.match(messages.join('\n'), /could not read .*fixtures\/one\.json.*No fixture was compared/);
});

test('a body that is not JSON is not reported as a network failure', async () => {
  const t = tree({ 'a.json': { data: { n: 1 } } }, [{ local: 'a.json', server: 'fixtures/one.json' }]);
  const bad = createServer((req, res) => {
    res.writeHead(200, { 'content-type': 'text/plain' });
    res.end('not json');
  });
  await new Promise((done) => bad.listen(0, '127.0.0.1', done));
  try {
    await assert.rejects(quiet(() => main(['--check'], { ...t, base: `http://127.0.0.1:${bad.address().port}` })), SyntaxError);
  } finally {
    bad.close();
  }
});

const WHOLE = { local: 'vendored/one.schema.json', server: 'schemas/one.schema.json', kind: 'file' };

test('a whole-file copy equal to the server byte for byte passes --check', async () => {
  const t = tree({ [WHOLE.local]: SCHEMA }, [WHOLE]);
  await withServer(async (base) => {
    assert.deepEqual((await compare({ ...t, base })).map((r) => r.status), ['equal']);
    assert.equal(await quiet(() => main(['--check'], { ...t, base })), 0);
  });
});

for (const [name, drifted] of [
  ['one changed byte', SCHEMA.replace('object', 'objecT')],
  ['a dropped trailing newline', SCHEMA.trimEnd()],
  ['the same JSON laid out differently', `${JSON.stringify(JSON.parse(SCHEMA), null, 2)}\n`],
  ['CRLF line endings', SCHEMA.replaceAll('\n', '\r\n')],
]) {
  test(`a whole-file copy with ${name} fails --check, and --write refreshes it byte for byte`, async () => {
    const t = tree({ [WHOLE.local]: drifted }, [WHOLE]);
    await withServer(async (base) => {
      assert.equal(await quiet(() => main(['--check'], { ...t, base })), 1);
      assert.equal(await quiet(() => main(['--write'], { ...t, base })), 0);
      assert.equal(readFileSync(join(t.dir, WHOLE.local), 'utf8'), SCHEMA);
      assert.equal(await quiet(() => main(['--check'], { ...t, base })), 0);
    });
  });
}

test('a whole-file copy compares bytes, so a BOM and invalid UTF-8 survive --write', async () => {
  const entry = { local: 'vendored/odd.bin', server: 'schemas/odd.bin', kind: 'file' };
  const t = tree({ [entry.local]: Buffer.from([0x7b, 0x7d, 0x0a]) }, [entry]);
  await withServer(async (base) => {
    assert.equal(await quiet(() => main(['--check'], { ...t, base })), 1);
    assert.equal(await quiet(() => main(['--write'], { ...t, base })), 0);
    assert.ok(readFileSync(join(t.dir, entry.local)).equals(ODD_BYTES));
    assert.equal(await quiet(() => main(['--check'], { ...t, base })), 0);
  });
});

test('a whole-file copy that does not exist yet fails --check, and --write creates it with its folders', async () => {
  const t = tree({}, [WHOLE]);
  await withServer(async (base) => {
    assert.deepEqual((await compare({ ...t, base })).map((r) => r.status), ['differs']);
    assert.equal(await quiet(() => main(['--check'], { ...t, base })), 1);
    assert.equal(await quiet(() => main(['--write'], { ...t, base })), 0);
    assert.equal(readFileSync(join(t.dir, WHOLE.local), 'utf8'), SCHEMA);
  });
});

test('a whole-file server path missing at the pinned commit fails, in both modes', async () => {
  const t = tree({ [WHOLE.local]: SCHEMA }, [{ ...WHOLE, server: 'schemas/gone.schema.json' }]);
  await withServer(async (base) => {
    assert.deepEqual((await compare({ ...t, base })).map((r) => r.status), ['missing']);
    assert.equal(await quiet(() => main(['--check'], { ...t, base })), 1);
    assert.equal(await quiet(() => main(['--write'], { ...t, base })), 1);
  });
});

test('whole-file entries beside data entries leave the data entries as they were', async () => {
  const t = tree({ 'a.json': { _about: 'old', data: { n: 2 } }, [WHOLE.local]: SCHEMA.trimEnd() }, [
    { local: 'a.json', server: 'fixtures/one.json' },
    WHOLE,
  ]);
  await withServer(async (base) => {
    assert.deepEqual((await compare({ ...t, base })).map((r) => r.status), ['differs', 'differs']);
    await quiet(() => main(['--write'], { ...t, base }));
    assert.deepEqual(JSON.parse(readFileSync(join(t.dir, 'a.json'), 'utf8')).data, { n: 1 });
    assert.equal(readFileSync(join(t.dir, WHOLE.local), 'utf8'), SCHEMA);
    assert.equal(await quiet(() => main(['--check'], { ...t, base })), 0);
  });
});

test('an entry list that mixes a whole-file copy with a key, or shares its file, is refused', () => {
  assert.throws(() => parseEntries([{ ...WHOLE, key: 'data' }]), /takes no "key"/);
  assert.throws(() => parseEntries([{ local: 'x.json', server: 'a.json', kind: 'folder' }]), /unknown kind "folder"/);
  assert.throws(() => parseEntries([WHOLE, { local: WHOLE.local, server: 'fixtures/one.json' }]), /no other entry may name it/);
  assert.throws(() => parseEntries([WHOLE, { ...WHOLE, server: 'schemas/two.schema.json' }]), /no other entry may name it/);
  assert.deepEqual(parseEntries([{ local: 'x.json', server: 'a.json' }]), [{ kind: 'key', key: 'data', local: 'x.json', server: 'a.json' }]);
});
