import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { useSettingsStore } from '../settings';

const stored = vi.hoisted(() => ({ value: null as string | null }));

vi.mock('react-native-mmkv', () => ({
  createMMKV: () => ({
    getString: () => stored.value,
    set: () => {},
    remove: () => {},
  }),
}));

const initialState = {
  preferredCampus: 'hssc' as const,
  appLanguage: 'ko' as const,
  lastTab: 'notices' as const,
  onboardingCompleted: false,
  primaryDeptId: null,
  interestDeptIds: [],
  seen: {},
  miniAppOptIns: [],
  pendingMiniAppOptIns: [],
};

describe('useSettingsStore.restoreOnboardingFromRemote', () => {
  beforeEach(() => {
    useSettingsStore.setState(initialState);
  });

  it('fresh restore: sets primaryDept/interest + onboardingCompleted=true', () => {
    useSettingsStore.getState().restoreOnboardingFromRemote({
      primaryDeptId: 'cs',
      interestDeptIds: ['ee', 'me'],
    });
    const s = useSettingsStore.getState();
    expect(s.onboardingCompleted).toBe(true);
    expect(s.primaryDeptId).toBe('cs');
    expect(s.interestDeptIds).toEqual(['ee', 'me']);
  });

  it('dual-write race-free: same data twice → final state identical', () => {
    const data = { primaryDeptId: 'cs', interestDeptIds: ['ee'] };
    useSettingsStore.getState().restoreOnboardingFromRemote(data);
    useSettingsStore.getState().restoreOnboardingFromRemote(data);
    const s = useSettingsStore.getState();
    expect(s.onboardingCompleted).toBe(true);
    expect(s.primaryDeptId).toBe('cs');
    expect(s.interestDeptIds).toEqual(['ee']);
  });

  it('account-switch: always-overwrite replaces previous values', () => {
    useSettingsStore.getState().restoreOnboardingFromRemote({
      primaryDeptId: 'cs',
      interestDeptIds: ['ee'],
    });
    useSettingsStore.getState().restoreOnboardingFromRemote({
      primaryDeptId: 'mech',
      interestDeptIds: ['me', 'ie'],
    });
    const s = useSettingsStore.getState();
    expect(s.primaryDeptId).toBe('mech');
    expect(s.interestDeptIds).toEqual(['me', 'ie']);
  });

  it('does not touch preferredCampus / appLanguage / lastTab', () => {
    useSettingsStore.getState().setPreferredCampus('nsc');
    useSettingsStore.getState().setAppLanguage('en');
    useSettingsStore.getState().setLastTab('home');

    useSettingsStore.getState().restoreOnboardingFromRemote({
      primaryDeptId: 'cs',
      interestDeptIds: [],
    });

    const s = useSettingsStore.getState();
    expect(s.preferredCampus).toBe('nsc');
    expect(s.appLanguage).toBe('en');
    expect(s.lastTab).toBe('home');
    expect(s.onboardingCompleted).toBe(true);
    expect(s.primaryDeptId).toBe('cs');
  });
});

describe('useSettingsStore.markSeen', () => {
  beforeEach(() => {
    useSettingsStore.setState(initialState);
  });

  it('starts with nothing seen', () => {
    expect(useSettingsStore.getState().seen).toEqual({});
  });

  describe('with a seen map an older build stored', () => {
    afterEach(() => {
      stored.value = null;
    });

    it('loads the keys this build no longer reads and adds a key without dropping them', async () => {
      stored.value = JSON.stringify({ state: { seen: { eskaraWhatsNew: true } }, version: 5 });
      await useSettingsStore.persist.rehydrate();
      expect(useSettingsStore.getState().seen).toEqual({ eskaraWhatsNew: true });

      useSettingsStore.getState().markSeen('intro');
      expect(useSettingsStore.getState().seen).toEqual({ eskaraWhatsNew: true, intro: true });
    });
  });

  it('does not unlock the notices gate', () => {
    useSettingsStore.getState().markSeen('intro');
    expect(useSettingsStore.getState().onboardingCompleted).toBe(false);
  });

  it('survives resetUserScopedState — it is device UI state, not user data', () => {
    useSettingsStore.getState().markSeen('intro');
    useSettingsStore.getState().resetUserScopedState();
    const s = useSettingsStore.getState();
    expect(s.seen.intro).toBe(true);
    expect(s.onboardingCompleted).toBe(false);
  });
});

describe('useSettingsStore migrate v4 → v5', () => {
  const migrate = (persisted: Record<string, unknown>) =>
    useSettingsStore.persist.getOptions().migrate!(persisted, 4) as unknown as Record<string, unknown>;

  it('keeps a seen intro', () => {
    const s = migrate({ lastTab: 'campus', introSeen: true });
    expect(s.seen).toEqual({ intro: true });
    expect(s).not.toHaveProperty('introSeen');
    expect(s.lastTab).toBe('campus');
  });

  it('keeps an unseen intro unseen', () => {
    expect(migrate({ introSeen: false }).seen).toEqual({});
  });

  it('tours an install that predates introSeen', () => {
    expect(migrate({ lastTab: 'home' }).seen).toEqual({});
  });
});

describe('useSettingsStore.miniAppOptIns — this device opted into a mini app\'s push', () => {
  beforeEach(() => {
    useSettingsStore.setState(initialState);
  });

  it('starts empty', () => {
    expect(useSettingsStore.getState().miniAppOptIns).toEqual([]);
  });

  it('adds an id once, however often it is set', () => {
    useSettingsStore.getState().setMiniAppOptIn('eskara-2026', true);
    useSettingsStore.getState().setMiniAppOptIn('eskara-2026', true);
    expect(useSettingsStore.getState().miniAppOptIns).toEqual(['eskara-2026']);
  });

  it('removes only the id turned off', () => {
    useSettingsStore.getState().setMiniAppOptIn('eskara-2026', true);
    useSettingsStore.getState().setMiniAppOptIn('inja', true);
    useSettingsStore.getState().setMiniAppOptIn('eskara-2026', false);
    expect(useSettingsStore.getState().miniAppOptIns).toEqual(['inja']);
  });

  it('survives resetUserScopedState — it follows the device across a sign-out', () => {
    useSettingsStore.getState().setMiniAppOptIn('eskara-2026', true);
    useSettingsStore.getState().resetUserScopedState();
    expect(useSettingsStore.getState().miniAppOptIns).toEqual(['eskara-2026']);
  });

  it('clearMiniAppOptIns empties it — account deletion forgets the choice', () => {
    useSettingsStore.getState().setMiniAppOptIn('eskara-2026', true);
    useSettingsStore.getState().clearMiniAppOptIns();
    expect(useSettingsStore.getState().miniAppOptIns).toEqual([]);
  });
});

describe('useSettingsStore.pendingMiniAppOptIns', () => {
  beforeEach(() => {
    useSettingsStore.setState(initialState);
  });

  it('marks and clears one id', () => {
    useSettingsStore.getState().setMiniAppOptInPending('eskara-2026', true);
    useSettingsStore.getState().setMiniAppOptInPending('eskara-2026', true);
    expect(useSettingsStore.getState().pendingMiniAppOptIns).toEqual(['eskara-2026']);
    useSettingsStore.getState().setMiniAppOptInPending('eskara-2026', false);
    expect(useSettingsStore.getState().pendingMiniAppOptIns).toEqual([]);
  });

  it('account deletion clears pending opt-ins too', () => {
    useSettingsStore.getState().setMiniAppOptIn('eskara-2026', true);
    useSettingsStore.getState().setMiniAppOptInPending('eskara-2026', true);
    useSettingsStore.getState().clearMiniAppOptIns();
    expect(useSettingsStore.getState().pendingMiniAppOptIns).toEqual([]);
  });
});

describe('useSettingsStore.subwayChoices — the line and directions picked per station', () => {
  beforeEach(() => {
    useSettingsStore.setState({ ...initialState, subwayChoices: {} });
  });

  it('records the line without dropping the directions or other stations', () => {
    useSettingsStore.getState().setSubwayDirection('jeongja', 'K2', 'down');
    useSettingsStore.getState().setSubwayLine('gangnam', '2');

    useSettingsStore.getState().setSubwayLine('jeongja', 'D1');

    expect(useSettingsStore.getState().subwayChoices).toEqual({
      jeongja: { line: 'D1', direction: { K2: 'down' } },
      gangnam: { line: '2' },
    });
  });

  it("records one line's direction without touching another line's", () => {
    useSettingsStore.getState().setSubwayDirection('jeongja', 'D1', 'up');
    useSettingsStore.getState().setSubwayLine('jeongja', 'K2');

    useSettingsStore.getState().setSubwayDirection('jeongja', 'K2', 'down');

    expect(useSettingsStore.getState().subwayChoices.jeongja).toEqual({
      line: 'K2',
      direction: { D1: 'up', K2: 'down' },
    });
  });

  it('survives resetUserScopedState — it is device UI state, not user data', () => {
    useSettingsStore.getState().setSubwayLine('jeongja', 'K2');

    useSettingsStore.getState().resetUserScopedState();

    expect(useSettingsStore.getState().subwayChoices).toEqual({ jeongja: { line: 'K2' } });
  });

  it('a stored v5 payload without the field hydrates to no choices, without a migration', () => {
    const options = useSettingsStore.persist.getOptions();
    const persisted = { lastTab: 'transit', transitGroupStates: { 'group:x': 'expanded' } };

    const merged = options.merge!(persisted, useSettingsStore.getInitialState());

    expect(options.version).toBe(5);
    expect(merged.subwayChoices).toEqual({});
    expect(merged.lastTab).toBe('transit');
  });
});
