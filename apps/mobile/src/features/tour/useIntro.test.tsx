import { beforeEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error -- react-dom ships no types in this repo, and the probe needs only renderToStaticMarkup
import { renderToStaticMarkup as renderUntyped } from 'react-dom/server';
import type { ReactNode } from 'react';
import { useSettingsStore } from '@skkuverse/shared';
import { signInWithDeviceMigration } from '@/features/auth/auth.service';
import { useIntro } from './useIntro';

const renderToStaticMarkup: (element: ReactNode) => string = renderUntyped;

vi.mock('react-native', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  BackHandler: { addEventListener: () => ({ remove: () => {} }) },
  ScrollView: () => null,
  useWindowDimensions: () => ({ width: 390, height: 844 }),
}));
vi.mock('@/features/auth/auth.service', () => ({
  classifyAndRestoreOnboarding: vi.fn(async () => ({ kind: 'new' })),
  signInWithDeviceMigration: vi.fn(),
  signInErrorCode: () => 'CANCELLED',
  signInErrorMessageKey: () => null,
  signInFunnelDetail: () => 'cancelled',
}));
vi.mock('@/features/profile/profile.service', () => ({ requestProfileSetupIfMissing: vi.fn() }));
vi.mock('@/platform/analytics', () => ({ logIntroStep: vi.fn(), logScreenView: vi.fn() }));

type Intro = ReturnType<typeof useIntro>;

function introWith(onExit: () => void): Intro {
  let intro: Intro | null = null;
  function Probe() {
    intro = useIntro(onExit);
    return null;
  }
  renderToStaticMarkup(<Probe />);
  if (!intro) throw new Error('the probe did not render');
  return intro;
}

beforeEach(() => {
  useSettingsStore.setState({ seen: {} });
  vi.mocked(signInWithDeviceMigration).mockReset();
});

describe('the tour exit', () => {
  it('marks the tour seen and leaves when the user skips', () => {
    const onExit = vi.fn();

    introWith(onExit).handleSkip();

    expect(useSettingsStore.getState().seen.intro).toBe(true);
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('marks the tour seen and leaves after a sign-in', async () => {
    vi.mocked(signInWithDeviceMigration).mockResolvedValue({ uid: 'u1' } as Awaited<ReturnType<typeof signInWithDeviceMigration>>);
    const onExit = vi.fn();

    await introWith(onExit).handleSignIn();

    expect(useSettingsStore.getState().seen.intro).toBe(true);
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  it('stays on the tour, unseen, when the sign-in fails', async () => {
    vi.mocked(signInWithDeviceMigration).mockRejectedValue(new Error('cancelled'));
    const onExit = vi.fn();

    await introWith(onExit).handleSignIn();

    expect(useSettingsStore.getState().seen.intro).toBeUndefined();
    expect(onExit).not.toHaveBeenCalled();
  });
});
