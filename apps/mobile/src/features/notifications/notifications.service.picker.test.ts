import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setPickerSelectionRemote } from './notifications.service';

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
    if (!sdk.docs.has(ref.path)) throw Object.assign(new Error('no document'), { code: 'firestore/not-found' });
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

beforeEach(() => {
  sdk.docs.clear();
  sdk.writes.length = 0;
});

describe('setPickerSelectionRemote', () => {
  it('writes the tab selection into the existing preferences', async () => {
    sdk.docs.set(PREFS_PATH, { enabled: true });

    await setPickerSelectionRemote('u1', 'dept', ['cse', 'ee']);

    expect(sdk.writes).toStrictEqual([{ op: 'update', path: PREFS_PATH, data: { 'pickerSelections.dept': ['cse', 'ee'] } }]);
  });

  it('heals a missing document with this selection as an onboarded account, then writes it', async () => {
    await setPickerSelectionRemote('u1', 'dept', ['cse', 'ee']);

    expect(sdk.writes).toStrictEqual([
      {
        op: 'set',
        path: PREFS_PATH,
        data: {
          enabled: false,
          categoryEnabled: { essential: true, services: false, notices: false },
          noticeTabEnabled: {},
          pickerSelections: { dept: ['cse', 'ee'] },
          subscribedTopics: [],
          derivedAt: null,
          onboardedAt: SERVER_TIME,
        },
      },
      { op: 'update', path: PREFS_PATH, data: { 'pickerSelections.dept': ['cse', 'ee'] } },
    ]);
  });
});
