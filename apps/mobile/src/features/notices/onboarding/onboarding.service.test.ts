import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettingsStore, type Campus } from '@skkuverse/shared';
import {
  finalizeOnboardingAccepted,
  seedOnboardingPreferences,
} from '@/features/notifications/notifications.service';
import { commitOnboarding } from './onboarding.service';

vi.mock('@skkuverse/shared', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@skkuverse/shared')>()),
  withRetry: <T>(fn: () => Promise<T>) => fn(),
}));
vi.mock('@/features/notifications/notifications.service', () => ({
  finalizeOnboardingAccepted: vi.fn(),
  seedOnboardingPreferences: vi.fn(),
}));

const pickerSelections = { dept: ['cse', 'ee'] };
const choices: { campus: Campus; primaryDeptId: string; interestDeptIds: string[] } = {
  campus: 'hssc',
  primaryDeptId: 'cse',
  interestDeptIds: ['ee'],
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(finalizeOnboardingAccepted).mockResolvedValue(undefined);
  vi.mocked(seedOnboardingPreferences).mockResolvedValue(undefined);
  useSettingsStore.setState({
    onboardingCompleted: false,
    preferredCampus: 'nsc',
    primaryDeptId: null,
    interestDeptIds: [],
  });
});

describe('commitOnboarding', () => {
  it('finalizes the accepted preferences, then marks onboarding done with the choices', async () => {
    await commitOnboarding({ uid: 'u1', decision: 'finalize', pickerSelections, ...choices });

    expect(finalizeOnboardingAccepted).toHaveBeenCalledWith('u1', pickerSelections);
    expect(seedOnboardingPreferences).not.toHaveBeenCalled();
    expect(useSettingsStore.getState()).toMatchObject({
      onboardingCompleted: true,
      preferredCampus: 'hssc',
      primaryDeptId: 'cse',
      interestDeptIds: ['ee'],
    });
  });

  it('seeds a declined account with notifications off and finalized in one write', async () => {
    await commitOnboarding({ uid: 'u1', decision: 'seed-declined', pickerSelections, ...choices });

    expect(seedOnboardingPreferences).toHaveBeenCalledWith('u1', pickerSelections, {
      enabled: false,
      finalize: true,
    });
    expect(finalizeOnboardingAccepted).not.toHaveBeenCalled();
    expect(useSettingsStore.getState().onboardingCompleted).toBe(true);
  });

  it.each(['finalize', 'seed-declined'] as const)(
    'leaves onboarding open when the %s write fails',
    async (decision) => {
      vi.mocked(finalizeOnboardingAccepted).mockRejectedValue(new Error('write failed'));
      vi.mocked(seedOnboardingPreferences).mockRejectedValue(new Error('write failed'));

      await expect(
        commitOnboarding({ uid: 'u1', decision, pickerSelections, ...choices }),
      ).rejects.toThrow('write failed');

      expect(useSettingsStore.getState()).toMatchObject({
        onboardingCompleted: false,
        preferredCampus: 'nsc',
        primaryDeptId: null,
      });
    },
  );
});
