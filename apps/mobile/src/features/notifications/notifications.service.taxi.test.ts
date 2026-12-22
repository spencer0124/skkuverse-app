import { beforeEach, describe, expect, it, vi } from 'vitest';
import { setTaxiEnabled } from './notifications.service';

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
  serverTimestamp: () => ({ serverTimestamp: true }),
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

describe('setTaxiEnabled', () => {
  it('writes only the taxi switch, as one update', async () => {
    sdk.docs.set(PREFS_PATH, { enabled: true });

    await setTaxiEnabled('u1', false);

    expect(sdk.writes).toStrictEqual([{ op: 'update', path: PREFS_PATH, data: { taxiEnabled: false } }]);
  });

  it('heals a missing preferences document, then writes the switch', async () => {
    await setTaxiEnabled('u1', true);

    expect(sdk.writes.map((w) => w.op)).toStrictEqual(['set', 'update']);
    expect(sdk.writes[1]).toStrictEqual({ op: 'update', path: PREFS_PATH, data: { taxiEnabled: true } });
  });
});
