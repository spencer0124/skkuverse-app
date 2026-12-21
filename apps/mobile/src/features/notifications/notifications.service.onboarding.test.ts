import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useSettingsStore } from '@skkuverse/shared';
import { finalizeOnboardingAccepted, seedOnboardingDeclined, seedOnboardingIntent } from './notifications.service';

const SERVER_TIME = { serverTimestamp: true };
const PREFS_PATH = 'users/u1/preferences/main';

const sdk = vi.hoisted(() => ({
  docs: new Map<string, Record<string, unknown>>(),
  writes: [] as { op: 'set' | 'update'; path: string; data: Record<string, unknown> }[],
}));

vi.mock('@react-native-firebase/auth', () => ({ getAuth: () => ({ currentUser: null }) }));
vi.mock('@react-native-firebase/firestore', () => ({
  getFirestore: () => ({}),
  doc: (_db: unknown, ...path: string[]) => ({ path: path.join('/') }),
  getDoc: async (ref: { path: string }) => ({
    exists: () => sdk.docs.has(ref.path),
    data: () => sdk.docs.get(ref.path),
  }),
  setDoc: async (ref: { path: string }, data: Record<string, unknown>) => {
    sdk.docs.set(ref.path, data);
    sdk.writes.push({ op: 'set', path: ref.path, data });
  },
  updateDoc: async (ref: { path: string }, data: Record<string, unknown>) => {
    sdk.writes.push({ op: 'update', path: ref.path, data });
  },
  serverTimestamp: () => SERVER_TIME,
  onSnapshot: vi.fn(),
  arrayUnion: vi.fn(),
  arrayRemove: vi.fn(),
}));
vi.mock('@/platform/app-check', () => ({ primeAppCheck: async () => undefined }));
vi.mock('@/platform/analytics', () => ({ track: vi.fn() }));
vi.mock('@/platform/crashlytics', () => ({ logHandledError: vi.fn(), logBreadcrumb: vi.fn() }));

const picker = { dept: ['cse', 'ee'], library: ['hssc-central'] };

function existingPrefs(overrides: Record<string, unknown> = {}): Record<string, unknown> {
  return {
    enabled: false,
    categoryEnabled: { essential: true, services: false, notices: false },
    noticeTabEnabled: {},
    pickerSelections: {},
    subscribedTopics: [],
    derivedAt: null,
    onboardedAt: null,
    ...overrides,
  };
}

beforeEach(() => {
  sdk.docs.clear();
  sdk.writes.length = 0;
  useSettingsStore.setState({ miniAppOptIns: [] });
});

describe('the wizard intent seed', () => {
  it('creates a new account with notices on and onboarding still open', async () => {
    await seedOnboardingIntent('u1', picker);

    expect(sdk.writes).toStrictEqual([
      {
        op: 'set',
        path: PREFS_PATH,
        data: {
          enabled: true,
          categoryEnabled: { essential: true, services: false, notices: true },
          noticeTabEnabled: {},
          pickerSelections: picker,
          subscribedTopics: [],
          derivedAt: null,
          onboardedAt: null,
        },
      },
    ]);
  });

  it('turns notices on in an existing document and leaves onboardedAt alone', async () => {
    sdk.docs.set(PREFS_PATH, existingPrefs());

    await seedOnboardingIntent('u1', picker);

    expect(sdk.writes).toStrictEqual([
      {
        op: 'update',
        path: PREFS_PATH,
        data: {
          enabled: true,
          'categoryEnabled.notices': true,
          noticeTabEnabled: {},
          'pickerSelections.dept': ['cse', 'ee'],
          'pickerSelections.library': ['hssc-central'],
        },
      },
    ]);
  });
});

describe('the decline seed', () => {
  it('creates a new account with notices off and onboarding finished in one write', async () => {
    await seedOnboardingDeclined('u1', picker);

    expect(sdk.writes).toStrictEqual([
      {
        op: 'set',
        path: PREFS_PATH,
        data: {
          enabled: false,
          categoryEnabled: { essential: true, services: false, notices: false },
          noticeTabEnabled: {},
          pickerSelections: picker,
          subscribedTopics: [],
          derivedAt: null,
          onboardedAt: SERVER_TIME,
        },
      },
    ]);
  });

  it('keeps the master switch on for a mini app the user opted into', async () => {
    useSettingsStore.setState({ miniAppOptIns: ['eskara-2026'] });

    await seedOnboardingDeclined('u1', picker);

    expect(sdk.writes[0]?.data).toMatchObject({ enabled: true, categoryEnabled: { notices: false } });
  });

  it('finishes onboarding in an existing document that has not finished it', async () => {
    sdk.docs.set(PREFS_PATH, existingPrefs());

    await seedOnboardingDeclined('u1', picker);

    expect(sdk.writes).toStrictEqual([
      {
        op: 'update',
        path: PREFS_PATH,
        data: {
          enabled: false,
          'categoryEnabled.notices': false,
          noticeTabEnabled: {},
          'pickerSelections.dept': ['cse', 'ee'],
          'pickerSelections.library': ['hssc-central'],
          onboardedAt: SERVER_TIME,
        },
      },
    ]);
  });

  it('keeps the first onboardedAt of an account that already finished', async () => {
    sdk.docs.set(PREFS_PATH, existingPrefs({ onboardedAt: 'earlier' }));

    await seedOnboardingDeclined('u1', picker);

    expect(sdk.writes[0]?.data).not.toHaveProperty('onboardedAt');
  });
});

describe('finalizeOnboardingAccepted', () => {
  it('creates a missing document with notices on and onboarding finished', async () => {
    await finalizeOnboardingAccepted('u1', picker);

    expect(sdk.writes).toStrictEqual([
      {
        op: 'set',
        path: PREFS_PATH,
        data: {
          enabled: true,
          categoryEnabled: { essential: true, services: false, notices: true },
          noticeTabEnabled: {},
          pickerSelections: picker,
          subscribedTopics: [],
          derivedAt: null,
          onboardedAt: SERVER_TIME,
        },
      },
    ]);
  });

  it('only stamps onboardedAt on the document the intent seed wrote', async () => {
    sdk.docs.set(PREFS_PATH, existingPrefs({ enabled: true }));

    await finalizeOnboardingAccepted('u1', picker);

    expect(sdk.writes).toStrictEqual([{ op: 'update', path: PREFS_PATH, data: { onboardedAt: SERVER_TIME } }]);
  });

  it('writes nothing for an account that already finished onboarding', async () => {
    sdk.docs.set(PREFS_PATH, existingPrefs({ onboardedAt: 'earlier' }));

    await finalizeOnboardingAccepted('u1', picker);

    expect(sdk.writes).toStrictEqual([]);
  });
});
