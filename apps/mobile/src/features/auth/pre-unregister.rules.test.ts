import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest';
import { startPreUnregister } from './pre-unregister.rules';

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

// Runs the fake clock from timer to timer until the promise settles, so Date.now() reads the time it waited.
async function settle(promise: Promise<void>): Promise<void> {
  let settled = false;
  const done = () => {
    settled = true;
  };
  promise.then(done, done);
  await vi.advanceTimersByTimeAsync(0);
  while (!settled) {
    if (vi.getTimerCount() === 0) throw new Error('never settles: no timer left to run');
    await vi.advanceTimersToNextTimerAsync();
  }
  return promise;
}

function fakeUnregister(primeMs: number, ackMs: number | null) {
  const log: string[] = [];
  const run = async (signal: AbortSignal, onIssued: () => void) => {
    await sleep(primeMs);
    if (signal.aborted) {
      log.push('skipped');
      return;
    }
    log.push('issued');
    onIssued();
    if (ackMs === null) return new Promise<void>(() => {});
    await sleep(ackMs);
    log.push('acked');
  };
  return { run, log };
}

const noTimeout = () => expect.fail('unexpected land timeout');

beforeEach(() => {
  vi.useFakeTimers();
});

afterEach(() => {
  vi.useRealTimers();
});

describe('startPreUnregister', () => {
  test('does not block: returns before the write is issued', () => {
    const { run, log } = fakeUnregister(10, 10);
    startPreUnregister({ run, timeoutMs: 100, onLandTimeout: noTimeout });
    expect(log).toStrictEqual([]);
  });

  describe('landed (before the uid changes)', () => {
    test('a write that landed while the sheet was open settles at once', async () => {
      const { run, log } = fakeUnregister(5, 5);
      const pre = startPreUnregister({ run, timeoutMs: 100, onLandTimeout: noTimeout });
      await vi.advanceTimersByTimeAsync(30);
      const t0 = Date.now();
      await settle(pre.landed());
      expect(Date.now() - t0 < 10).toBeTruthy();
      expect(log).toStrictEqual(['issued', 'acked']);
    });

    test('waits for the ack of a write still in flight', async () => {
      const { run, log } = fakeUnregister(5, 30);
      const pre = startPreUnregister({ run, timeoutMs: 200, onLandTimeout: noTimeout });
      await settle(pre.landed());
      expect(log).toStrictEqual(['issued', 'acked']);
    });

    test('past the bound: reports once and resolves', async () => {
      let timeouts = 0;
      const { run } = fakeUnregister(5, null);
      const pre = startPreUnregister({ run, timeoutMs: 20, onLandTimeout: () => timeouts++ });
      await settle(pre.landed());
      const t0 = Date.now();
      await settle(pre.landed());
      expect(Date.now() - t0 < 10).toBeTruthy();
      expect(timeouts).toBe(1);
    });
  });

  describe('issued (before the re-register, uid unchanged)', () => {
    test('resolves once issued, without waiting for the ack', async () => {
      const { run, log } = fakeUnregister(5, null);
      const pre = startPreUnregister({ run, timeoutMs: 200, onLandTimeout: noTimeout });
      await settle(pre.issued());
      expect(log).toStrictEqual(['issued']);
    });

    test('past the bound while App Check is priming: aborted, never issued, not reported', async () => {
      const { run, log } = fakeUnregister(60, 5);
      const pre = startPreUnregister({ run, timeoutMs: 20, onLandTimeout: noTimeout });
      await settle(pre.issued());
      await vi.advanceTimersByTimeAsync(80);
      expect(log).toStrictEqual(['skipped']);
    });

    test('a run that fails before issuing releases it at once', async () => {
      const pre = startPreUnregister({
        run: async () => {
          throw new Error('app-check');
        },
        timeoutMs: 1_000,
        onLandTimeout: noTimeout,
      });
      const t0 = Date.now();
      await settle(pre.issued());
      expect(Date.now() - t0 < 50).toBeTruthy();
    });
  });

  test('abort before the write is issued skips it', async () => {
    const { run, log } = fakeUnregister(20, 5);
    const pre = startPreUnregister({ run, timeoutMs: 100, onLandTimeout: noTimeout });
    pre.abort();
    await vi.advanceTimersByTimeAsync(40);
    expect(log).toStrictEqual(['skipped']);
  });

  test('a failing write never rejects', async () => {
    const pre = startPreUnregister({
      run: async () => {
        throw new Error('permission-denied');
      },
      timeoutMs: 100,
      onLandTimeout: noTimeout,
    });
    await settle(pre.landed());
    await settle(pre.issued());
  });
});

test('after a landed() timeout, issued() does not wait a second bound', async () => {
  const { run, log } = fakeUnregister(200, 5);
  const pre = startPreUnregister({ run, timeoutMs: 20, onLandTimeout: () => {} });
  await settle(pre.landed());
  const t0 = Date.now();
  await settle(pre.issued());
  expect(Date.now() - t0 < 10).toBeTruthy();
  await vi.advanceTimersByTimeAsync(220);
  expect(log).toStrictEqual(['skipped']);
});
