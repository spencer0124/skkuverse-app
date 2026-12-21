import { describe, expect, test, vi } from 'vitest';
import { HotUpdater } from '@hot-updater/react-native';
import { createUpdateStager, isGateOpen, isPrereleaseBuild, type StageableUpdate } from './ota';
import { PRERELEASE_GATES } from './ota.rules';

vi.mock('@hot-updater/react-native', () => ({ HotUpdater: {} }));

function fakeUpdate(
  transitionKind: StageableUpdate['transitionKind'],
  { result = true, error }: { result?: boolean; error?: Error } = {},
) {
  const calls = { updateBundle: 0 };
  const update: StageableUpdate = {
    transitionKind,
    updateBundle: async () => {
      calls.updateBundle++;
      if (error) throw error;
      return result;
    },
  };
  return { update, calls };
}

describe('stageUpdate', () => {
  test('ADOPT_RELEASE alone: records the selection, no reload', async () => {
    const stage = createUpdateStager();
    const { update, calls } = fakeUpdate('ADOPT_RELEASE');
    expect(await stage(update)).toBe(false);
    expect(calls.updateBundle, 'the adoption must still be recorded').toBe(1);
  });

  test('INSTALL: reload as before', async () => {
    const stage = createUpdateStager();
    const { update, calls } = fakeUpdate('INSTALL');
    expect(await stage(update)).toBe(true);
    expect(calls.updateBundle).toBe(1);
  });

  test('USE_BUILTIN and USE_EMBEDDED switch the next launch: reload', async () => {
    for (const kind of ['USE_BUILTIN', 'USE_EMBEDDED'] as const) {
      const stage = createUpdateStager();
      expect(await stage(fakeUpdate(kind).update), kind).toBe(true);
    }
  });

  test('no transitionKind: treated as a real update', async () => {
    const stage = createUpdateStager();
    expect(await stage(fakeUpdate(undefined).update)).toBe(true);
  });

  test('ADOPT_RELEASE after a real update staged in this runtime: reload', async () => {
    const stage = createUpdateStager();
    expect(await stage(fakeUpdate('INSTALL').update)).toBe(true);
    expect(await stage(fakeUpdate('ADOPT_RELEASE').update)).toBe(true);
  });

  test('updateBundle() false: nothing staged, a later adoption stays no-reload', async () => {
    const stage = createUpdateStager();
    expect(await stage(fakeUpdate('INSTALL', { result: false }).update)).toBe(false);
    expect(await stage(fakeUpdate('ADOPT_RELEASE').update)).toBe(false);
  });

  test('updateBundle() rejects: the error reaches the caller, nothing staged', async () => {
    const stage = createUpdateStager();
    const boom = new Error('download failed');
    await expect(stage(fakeUpdate('INSTALL', { error: boom }).update)).rejects.toBe(boom);
    expect(await stage(fakeUpdate('ADOPT_RELEASE').update)).toBe(false);
  });

  test('each stager tracks its own runtime', async () => {
    const first = createUpdateStager();
    await first(fakeUpdate('INSTALL').update);
    const second = createUpdateStager();
    expect(await second(fakeUpdate('ADOPT_RELEASE').update)).toBe(false);
  });
});

describe('stageUpdate.hasStaged', () => {
  test('nothing staged yet, or only an adoption: no bundle is owed', async () => {
    const stage = createUpdateStager();
    const before = stage.hasStaged();
    await stage(fakeUpdate('ADOPT_RELEASE').update);
    expect([before, stage.hasStaged()]).toEqual([false, false]);
  });

  test('a real update staged in this runtime stays owed through later adoptions', async () => {
    const stage = createUpdateStager();
    await stage(fakeUpdate('INSTALL').update);
    await stage(fakeUpdate('ADOPT_RELEASE').update);
    expect(stage.hasStaged()).toBe(true);
  });

  test('a download that fails or answers false stages nothing', async () => {
    const stage = createUpdateStager();
    await stage(fakeUpdate('INSTALL', { result: false }).update);
    await stage(fakeUpdate('INSTALL', { error: new Error('download failed') }).update).catch(() => {});
    expect(stage.hasStaged()).toBe(false);
  });
});

describe('isPrereleaseBuild in a release build', () => {
  const onChannel = (channel: string) => Object.assign(HotUpdater, { getChannel: () => channel });

  test('the beta channel is a prerelease build', () => {
    onChannel('beta');
    const prerelease = isPrereleaseBuild();
    expect(prerelease).toBe(true);
  });

  test('the production channel, and any channel it does not expect, are not', () => {
    for (const channel of ['production', 'staging', '']) {
      onChannel(channel);
      const prerelease = isPrereleaseBuild();
      expect(prerelease, channel).toBe(false);
    }
  });
});

describe('isGateOpen in a release build', () => {
  const onChannel = (channel: string) => Object.assign(HotUpdater, { getChannel: () => channel });

  test('every gate is open on the beta channel and closed in production, as isPrereleaseBuild is', () => {
    for (const [channel, expected] of [
      ['beta', true],
      ['production', false],
    ] as const) {
      onChannel(channel);
      const open = PRERELEASE_GATES.map((gate) => isGateOpen(gate));
      expect(open, channel).toStrictEqual(PRERELEASE_GATES.map(() => expected));
    }
  });
});
