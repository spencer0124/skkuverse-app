import {
  arrayRemove,
  arrayUnion,
  doc,
  getDoc,
  getFirestore,
  onSnapshot,
  serverTimestamp,
  setDoc,
  updateDoc,
} from '@react-native-firebase/firestore';
import { getAuth } from '@react-native-firebase/auth';
import {
  authStore,
  useSettingsStore,
  withRetry,
  type PreferencesDocument,
  type UserDocument,
} from '@skkuverse/shared';
import type { SessionRequirement } from '@/features/auth/auth.types';
import { writeWithSelfHeal } from './prefs-self-heal.rules';
import {
  createKeyedSingleFlight,
  enabledAfterOnboardingDecline,
  miniAppSubscriptionMutation,
} from './miniapp-push.rules';
import { primeAppCheck } from '@/platform/app-check';
import { track } from '@/platform/analytics';
import type { EventMap } from '@/platform/analytics.types';
import { logBreadcrumb, logHandledError } from '@/platform/crashlytics';
import { isMissingPrefsDocError } from './prefs-write-errors.rules';

const USERS = 'users';
const PREFERENCES = 'preferences';
const PREFERENCES_DOC_ID = 'main';

interface PrefsRestore {
  pickerSelections: Record<string, string[]>;
  onboarded: boolean;
}

const ALL_NOTICE_TABS_ON: PreferencesDocument['noticeTabEnabled'] = {};

let sessionGate: () => SessionRequirement = () => {
  const uid = authStore.getState().uid;
  return uid ? { uid } : { reason: 'connecting', messageKey: 'auth.sessionConnecting' };
};

export function registerSessionGate(gate: () => SessionRequirement): void {
  sessionGate = gate;
}

export function requireNotificationSession(): SessionRequirement {
  return sessionGate();
}

function prefsRef(uid: string) {
  return doc(getFirestore(), USERS, uid, PREFERENCES, PREFERENCES_DOC_ID);
}

export async function getUserDoc(uid: string): Promise<UserDocument | null> {
  const snap = await getDoc(doc(getFirestore(), USERS, uid));
  if (!snap.exists()) return null;
  return snap.data() as UserDocument;
}

export async function getPreferences(
  uid: string,
): Promise<PreferencesDocument | null> {
  const snap = await getDoc(prefsRef(uid));
  if (!snap.exists()) return null;
  return snap.data() as PreferencesDocument;
}

export async function updateUserLocale(
  uid: string,
  locale: 'ko' | 'en',
): Promise<void> {
  await primeAppCheck();
  await setDoc(doc(getFirestore(), USERS, uid), { locale } satisfies UserDocument, { merge: true });
}

export function syncUserLocale(locale: UserDocument['locale']): void {
  const uid = getAuth().currentUser?.uid;
  if (!uid) return;
  void updateUserLocale(uid, locale).catch((err) => {
    logHandledError('notifications/locale-sync', err);
  });
}

async function updatePrefsWithSelfHeal(
  uid: string,
  mutation: Record<string, unknown>,
  restore?: PrefsRestore,
): Promise<void> {
  await primeAppCheck();
  await writeWithSelfHeal({
    write: () => updateDoc(prefsRef(uid), mutation),
    ensure: () => ensurePreferencesDoc(uid, restore),
    isRecoverable: isMissingPrefsDocError,
    onEnsureError: (err) => logHandledError('notifications/self-heal-seed', err),
  });
}

export async function setMasterEnabled(
  uid: string,
  enabled: boolean,
): Promise<void> {
  await updatePrefsWithSelfHeal(uid, { enabled });
}

export async function setCategoryEnabled(
  uid: string,
  key: 'essential' | 'services' | 'notices',
  on: boolean,
): Promise<void> {
  await updatePrefsWithSelfHeal(uid, { [`categoryEnabled.${key}`]: on });
}

export async function setNoticeTabEnabled(
  uid: string,
  tabKey: string,
  on: boolean,
): Promise<void> {
  await updatePrefsWithSelfHeal(uid, { [`noticeTabEnabled.${tabKey}`]: on });
}

export async function setPickerSelectionRemote(uid: string, tabKey: string, ids: string[]): Promise<void> {
  await updatePrefsWithSelfHeal(
    uid,
    { [`pickerSelections.${tabKey}`]: ids },
    { pickerSelections: { [tabKey]: ids }, onboarded: true },
  );
}

export async function setMiniAppSubscribed(
  uid: string,
  miniAppId: string,
  on: boolean,
): Promise<void> {
  await primeAppCheck();
  const mutation = miniAppSubscriptionMutation(miniAppId, on, { arrayUnion, arrayRemove });

  await updatePrefsWithSelfHeal(uid, mutation);
}

const ONBOARDING_SEEDS = {
  intent: { noticesEnabled: true, finalize: false },
  declined: { noticesEnabled: false, finalize: true },
  accepted: { noticesEnabled: true, finalize: true },
} as const;

async function writeOnboardingPreferences(
  uid: string,
  pickerSelections: Record<string, string[]>,
  seedKind: keyof typeof ONBOARDING_SEEDS,
): Promise<void> {
  const { noticesEnabled, finalize } = ONBOARDING_SEEDS[seedKind];
  await primeAppCheck();

  const existing = await getPreferences(uid);

  const masterEnabled =
    noticesEnabled ||
    enabledAfterOnboardingDecline({
      miniAppSelections: existing?.miniAppSelections,
      optIns: useSettingsStore.getState().miniAppOptIns,
    });

  if (!existing) {
    const seed: PreferencesDocument = {
      enabled: masterEnabled,
      categoryEnabled: { essential: true, services: false, notices: noticesEnabled },
      noticeTabEnabled: ALL_NOTICE_TABS_ON,
      pickerSelections,
      subscribedTopics: [],
      derivedAt: null,
      onboardedAt: finalize
        ? (serverTimestamp() as unknown)
        : null,
    };
    await setDoc(prefsRef(uid), seed);
    return;
  }

  const updates: Record<string, unknown> = {
    enabled: masterEnabled,
    'categoryEnabled.notices': noticesEnabled,
    noticeTabEnabled: ALL_NOTICE_TABS_ON,
  };
  for (const [tabKey, ids] of Object.entries(pickerSelections)) {
    updates[`pickerSelections.${tabKey}`] = ids;
  }
  if (finalize && existing.onboardedAt == null) {
    updates.onboardedAt = serverTimestamp();
  }
  await updateDoc(prefsRef(uid), updates);
}

export function seedOnboardingIntent(uid: string, pickerSelections: Record<string, string[]>): Promise<void> {
  return writeOnboardingPreferences(uid, pickerSelections, 'intent');
}

export function seedOnboardingDeclined(uid: string, pickerSelections: Record<string, string[]>): Promise<void> {
  return writeOnboardingPreferences(uid, pickerSelections, 'declined');
}

export async function finalizeOnboardingAccepted(
  uid: string,
  pickerSelections: Record<string, string[]>,
): Promise<void> {
  const existing = await getPreferences(uid);
  if (existing?.onboardedAt != null) return;
  if (!existing) {
    await writeOnboardingPreferences(uid, pickerSelections, 'accepted');
    return;
  }
  await primeAppCheck();
  await updateDoc(prefsRef(uid), {
    onboardedAt: serverTimestamp(),
  });
}

/** the listener ends on its first error; `onError` replaces the default log. */
export function onPreferencesChanged(
  uid: string,
  callback: (prefs: PreferencesDocument | null) => void,
  onError: (err: unknown) => void = (err) => logHandledError('notifications/onSnapshot', err),
): () => void {
  return onSnapshot(
    prefsRef(uid),
    (snap) => {
      if (!snap.exists()) {
        callback(null);
        return;
      }
      callback(snap.data() as PreferencesDocument);
    },
    onError,
  );
}

const DEFAULT_PREFS: PreferencesDocument = {
  enabled: false,
  categoryEnabled: { essential: true, services: false, notices: false },
  noticeTabEnabled: ALL_NOTICE_TABS_ON,
  pickerSelections: {},
  subscribedTopics: [],
  derivedAt: null,
  onboardedAt: null,
};

const singleSeedPerUid = createKeyedSingleFlight<PreferencesDocument>();

export function ensurePreferencesDoc(
  uid: string,
  restore?: PrefsRestore,
): Promise<PreferencesDocument> {
  return singleSeedPerUid(uid, () => seedPreferencesIfMissing(uid, restore));
}

function seedForRestore({ pickerSelections, onboarded }: PrefsRestore): PreferencesDocument {
  return {
    ...DEFAULT_PREFS,
    pickerSelections,
    onboardedAt: onboarded ? (serverTimestamp() as unknown) : null,
  };
}

async function seedPreferencesIfMissing(
  uid: string,
  restore?: PrefsRestore,
): Promise<PreferencesDocument> {
  const existing = await getPreferences(uid);
  if (existing) return existing;

  const seed = restore ? seedForRestore(restore) : { ...DEFAULT_PREFS };
  await primeAppCheck();
  await setDoc(prefsRef(uid), seed);
  return seed;
}

export function retryForCurrentUid(write: (uid: string) => Promise<void>): Promise<void> {
  return withRetry(() => {
    const currentUid = getAuth().currentUser?.uid;
    if (!currentUid) {
      throw new Error('no authenticated user');
    }
    return write(currentUid);
  });
}

export function logPushSub(params: EventMap['push_sub']): void {
  track('push_sub', params);
  const line = `[push_sub] ${params.miniapp_id} ${params.op} ${params.source} ${params.result}${
    params.error ? ` ${params.error}` : ''
  }`;
  if (__DEV__) {
    console.log(line);
    return;
  }
  logBreadcrumb(line);
}

export function errorCode(err: unknown): string {
  const code = (err as { code?: unknown })?.code;
  if (typeof code === 'string' && code) return code.slice(0, 60);
  const message = err instanceof Error ? err.message : String(err);
  return message.slice(0, 60);
}
