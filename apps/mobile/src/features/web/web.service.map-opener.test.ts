import { describe, expect, it, vi } from 'vitest';

const crashlytics = vi.hoisted(() => ({ logHandledError: vi.fn() }));

vi.mock('expo-router', () => ({ router: { push: vi.fn() } }));
vi.mock('@/platform/dev-log', () => ({ devLog: vi.fn() }));
vi.mock('@/platform/crashlytics', () => crashlytics);
// the hand-off wrappers load expo-web-browser, which Node cannot.
vi.mock('@/platform/handoff', () => ({ openExternalUrl: vi.fn() }));
vi.mock('@/platform/ota', () => ({ isPrereleaseBuild: () => false }));

describe('handleSduiAction map arm with no opener registered', () => {
  it('reports the missing opener as a handled error', async () => {
    const { handleSduiAction } = await import('./web.service');

    handleSduiAction({ actionType: 'map', actionValue: '21402', source: 'sdui' });

    expect(crashlytics.logHandledError).toHaveBeenCalledTimes(1);
    expect(crashlytics.logHandledError.mock.calls[0][0]).toBe('web/map-opener-missing');
  });
});
