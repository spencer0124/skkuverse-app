import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import { describe, it } from 'node:test';

const { PROD_API_URL } = createRequire(import.meta.url)('../config/constants.js');

const DEVELOPER_MACHINE_HOSTS = ['localhost', '127.0.0.1', '10.0.2.2', 'http://'];

describe('PROD_API_URL, the host every shipping build talks to', () => {
  it('is an https URL', () => assert.equal(new URL(PROD_API_URL).protocol, 'https:'));

  for (const marker of DEVELOPER_MACHINE_HOSTS) {
    it(`does not contain ${marker}`, () => assert.ok(!PROD_API_URL.toLowerCase().includes(marker), PROD_API_URL));
  }
});
