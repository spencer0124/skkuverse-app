import { describe, expect, it } from 'vitest';
import { heldFrameStep, holdsFrame } from './sheet-frame.rules';

describe('holdsFrame: a sheet frames only once the visible map is known', () => {
  it.each([
    ['sheet', false, true],
    ['sheet', true, false],
    ['chip', false, false],
    ['locate', false, false],
    ['launch', false, false],
    [null, false, false],
  ] as const)('holds a %s request when the visible map is ready: %s, %s', (request, ready, held) => {
    expect(holdsFrame(request, ready)).toBe(held);
  });
});

describe('heldFrameStep: what becomes of a held sheet frame', () => {
  const HELD = { tab: 'transit', top: 4 } as const;

  it('runs it once the visible map is ready under the same sheet', () => {
    expect(heldFrameStep(HELD, { tab: 'transit', top: 4, visibleMapReady: true })).toBe('run');
  });

  it('keeps it while the visible map is still unknown', () => {
    expect(heldFrameStep(HELD, { tab: 'transit', top: 4, visibleMapReady: false })).toBe('keep');
  });

  it.each([
    ['a pop or a push replaced the sheet that asked', { tab: 'transit', top: 5 }],
    ['the sheet that asked was popped to the root', { tab: 'transit', top: null }],
    ['the user switched tabs', { tab: 'map', top: 4 }],
  ] as const)('drops it when %s', (_name, now) => {
    expect(heldFrameStep(HELD, { ...now, visibleMapReady: true })).toBe('drop');
    expect(heldFrameStep(HELD, { ...now, visibleMapReady: false })).toBe('drop');
  });
});
