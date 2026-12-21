import { Platform } from 'react-native';
import Constants from 'expo-constants';
import { getApp } from '@react-native-firebase/app';
import {
  getAuth,
  getIdToken,
  GoogleAuthProvider,
  signInWithCredential,
  linkWithCredential,
  signInAnonymously,
  signOut,
  updateProfile,
  reload,
} from '@react-native-firebase/auth';
import type { User, UserCredential } from '@react-native-firebase/auth';
import {
  getFunctions,
  httpsCallable,
} from '@react-native-firebase/functions';
import {
  GoogleSignin,
  isSuccessResponse,
  statusCodes,
} from '@react-native-google-signin/google-signin';
import {
  authStore,
  useNotificationStore,
  useSettingsStore,
  withRetry,
} from '@skkuverse/shared';
import { getOrCreateDeviceId } from '@/platform/device-id';
import { ensurePreferencesDoc, getPreferences } from '@/features/notifications/notifications.service';
import { initializeFirestoreNotifications, unregisterDevice } from '@/features/notifications/device/device.service';
import { authFaultFor } from '@/dev/auth-faults/auth-faults.service';
import { isFirstLaunch, track } from '@/platform/analytics';
import { probeAppCheck } from '@/platform/app-check';
import type { AppCheckProbe } from '@/platform/app-check.rules';
import { logHandledError } from '@/platform/crashlytics';
import { createAnonymousSession, probeStopsSignIn } from './anon-session.rules';
import {
  GoogleAuthError,
  appCheckSignInCode,
  classifyAnonFailure,
  classifySignInError,
  sessionReasonMessageKey,
  shouldSignInInsteadOfLink,
  signInErrorMessageKey as signInErrorMessageKeyOn,
  type AnonFailureClass,
  type GoogleSignInErrorCode,
} from './sign-in-errors.rules';
import { NO_PRE_UNREGISTER, startPreUnregister, type PreUnregister } from './pre-unregister.rules';
import type {
  AuthFlowScope,
  DeleteAccountFeedback,
  DeleteAccountResponse,
  OnboardingClassification,
  SessionRequirement,
} from './auth.types';
import { GOOGLE_WEB_CLIENT_ID } from '../../../config/constants';
import { markHandoff } from '@/platform/handoff';

const anonClassesAlreadyLogged = new Set<AnonFailureClass>();

export const anonymousSession = createAnonymousSession({
  hasUser: () => getAuth().currentUser !== null,
  signIn: () => {
    const fault = authFaultFor('signIn');
    if (fault) throw fault;
    return signInAnonymously(getAuth());
  },
  probe: () => probeAppCheck('spaced'),
  classify: classifyAnonFailure,
  onAttempt: (report) => {
    track('anon_signin', {
      trigger: report.trigger,
      result: report.result,
      ac_kind: report.acKind,
      code: report.code,
      attempt: report.attempt,
      ms: report.ms,
      first_launch: isFirstLaunch(),
    });
    if (report.result === 'ok' || anonClassesAlreadyLogged.has(report.result)) return;
    anonClassesAlreadyLogged.add(report.result);
    const error = report.error ?? new Error(`App Check probe ${report.acKind ?? 'failed'}${report.code ? ` ${report.code}` : ''}`);
    logHandledError(`auth/anon-signin/${report.result}`, error);
  },
  timeoutMs: 8_000,
  now: Date.now,
  setTimer: (fn, ms) => setTimeout(fn, ms),
  clearTimer: (handle) => clearTimeout(handle as ReturnType<typeof setTimeout>),
  random: Math.random,
});

const ALLOWED_DOMAIN = '@g.skku.edu';

export function configureGoogleSignIn() {
  GoogleSignin.configure({
    webClientId: GOOGLE_WEB_CLIENT_ID,
    hostedDomain: 'g.skku.edu',
  });
}

export {
  GoogleAuthError,
  signInErrorAppCheck,
  signInErrorClass,
  signInErrorCode,
  signInFunnelDetail,
} from './sign-in-errors.rules';
export type { GoogleSignInErrorCode } from './sign-in-errors.rules';
export type { SessionReason } from './anon-session.rules';

const DEVICE_OS = Platform.OS === 'android' ? 'android' : 'ios';

export function signInErrorMessageKey(code: GoogleSignInErrorCode) {
  return signInErrorMessageKeyOn(code, DEVICE_OS);
}

export async function readApiIdToken(forceRefresh = false): Promise<string | null> {
  const signedInNow = getAuth().currentUser === null && forceRefresh && (await anonymousSession.signInForRequest());
  const user = getAuth().currentUser;
  return user ? getIdToken(user, forceRefresh && !signedInNow) : null;
}

export function requireSession(): SessionRequirement {
  const uid = getAuth().currentUser?.uid;
  if (uid) return { uid };
  const reason = anonymousSession.retryNow();
  return { reason, messageKey: sessionReasonMessageKey(reason, DEVICE_OS) };
}

// linkWithCredential copies only `email` from Google onto the user record, not
// displayName or photoURL; updateProfile + reload persists them for every later onAuthStateChanged.
async function applyProfileUpdate(
  user: User,
  next: { displayName: string | null | undefined; photoURL: string | null | undefined },
): Promise<void> {
  const update: { displayName?: string; photoURL?: string } = {};
  if (!user.displayName && next.displayName) update.displayName = next.displayName;
  if (!user.photoURL && next.photoURL) update.photoURL = next.photoURL;
  if (Object.keys(update).length === 0) return;

  try {
    await updateProfile(user, update);
    await reload(user);
  } catch (err) {
    logHandledError('auth/sync-profile', err);
  }
}

export async function syncProfileFromGoogleSignin(
  user: User,
  googleProfile: { name: string | null | undefined; photo: string | null | undefined },
): Promise<void> {
  if (user.isAnonymous) return;
  await applyProfileUpdate(user, {
    displayName: googleProfile.name,
    photoURL: googleProfile.photo,
  });
}

export async function syncProfileFromProviderData(
  user: User,
  providerId: string = 'google.com',
): Promise<void> {
  if (user.isAnonymous) return;
  const provider = user.providerData.find((p) => p.providerId === providerId);
  if (!provider) return;
  await applyProfileUpdate(user, {
    displayName: provider.displayName,
    photoURL: provider.photoURL,
  });
}

export async function signInWithGoogle(
  opts: { beforeAccountSwitch?: () => Promise<void> } = {},
) {
  const probing = probeAppCheck('immediate');
  let probe: AppCheckProbe | null = null;
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    markHandoff('sign_in');
    const response = await GoogleSignin.signIn();

    if (!isSuccessResponse(response)) {
      throw new GoogleAuthError('CANCELLED');
    }

    const { idToken, user: googleProfile } = response.data;

    if (!idToken) {
      throw new GoogleAuthError('UNKNOWN');
    }

    if (!googleProfile.email.endsWith(ALLOWED_DOMAIN)) {
      await GoogleSignin.revokeAccess().catch(() => GoogleSignin.signOut().catch(() => {}));
      throw new GoogleAuthError('DOMAIN_NOT_ALLOWED');
    }

    const googleCredential = GoogleAuthProvider.credential(idToken);

    probe = await probing;
    if (!probe.ok && probe.kind === 'bounded') probe = await probeAppCheck('immediate');
    if (!probe.ok && probeStopsSignIn(probe.kind)) {
      throw new GoogleAuthError(appCheckSignInCode(probe.kind), {
        kind: probe.kind,
        ...(probe.code !== undefined && { code: probe.code }),
      });
    }
    const fault = authFaultFor('signInWithGoogle');
    if (fault) throw fault;

    const currentUser = getAuth().currentUser;
    let result: UserCredential;

    if (currentUser?.isAnonymous) {
      try {
        result = await linkWithCredential(currentUser, googleCredential);
      } catch (linkErr) {
        if (!shouldSignInInsteadOfLink(linkErr)) throw linkErr;
        await opts.beforeAccountSwitch?.();
        result = await signInWithCredential(getAuth(), googleCredential);
      }
    } else {
      if (currentUser) await opts.beforeAccountSwitch?.();
      result = await signInWithCredential(getAuth(), googleCredential);
    }

    await syncProfileFromGoogleSignin(result.user, {
      name: googleProfile.name,
      photo: googleProfile.photo,
    });

    return result;
  } catch (err) {
    const { code, report, appCheck } = classifySignInError(err, statusCodes, probe);
    if (report) logHandledError('google-auth/signin-unexpected', err);
    throw new GoogleAuthError(code, appCheck);
  }
}

export async function signOutFromGoogle() {
  authStore.getState().setSigningOut(true);
  try {
    try {
      const deviceId = getOrCreateDeviceId();
      await unregisterDevice(deviceId);
    } catch (err) {
      logHandledError('notifications/pre-signout-unregister', err);
    }

    await GoogleSignin.signOut();
    await signOut(getAuth());

    await anonymousSession.ensure('signout');
  } finally {
    authStore.getState().setSigningOut(false);
  }
}

const PRE_UNREGISTER_WAIT_AFTER_SHEET_MS = 4_000;

function startAnonDevicePreUnregister(scope: AuthFlowScope, deviceId: string | null): PreUnregister {
  const { fcmToken, isTokenRegistered, permissionStatus } = useNotificationStore.getState();
  const mayHaveDoc = fcmToken !== null || isTokenRegistered || permissionStatus !== 'notDetermined';
  const signedIn = getAuth().currentUser !== null;
  if (!deviceId || !mayHaveDoc || !signedIn) return NO_PRE_UNREGISTER;
  return startPreUnregister({
    run: (signal, onIssued) =>
      unregisterDevice(deviceId, { signal, onIssued }).catch((err) => {
        logHandledError(`${scope}/pre-unregister-anon-device`, err);
      }),
    timeoutMs: PRE_UNREGISTER_WAIT_AFTER_SHEET_MS,
    onLandTimeout: () =>
      logHandledError(`${scope}/pre-unregister-timeout`, new Error('phase A did not land')),
  });
}

export async function signInWithDeviceMigration(
  scope: AuthFlowScope,
): Promise<User> {
  const deviceId = useNotificationStore.getState().deviceId;
  await anonymousSession.pause();
  let result: UserCredential;
  let preUnregister = NO_PRE_UNREGISTER;
  try {
    preUnregister = startAnonDevicePreUnregister(scope, deviceId);

    result = await signInWithGoogle({ beforeAccountSwitch: preUnregister.landed });
    await preUnregister.issued();
  } finally {
    preUnregister.abort();
    anonymousSession.resume();
  }
  const user = result.user;
  authStore.getState().setAuthenticated({
    uid: user.uid,
    email: user.email,
    displayName: user.displayName,
    photoURL: user.photoURL,
    isAnonymous: user.isAnonymous,
  });

  withRetry(() => ensurePreferencesDoc(user.uid)).catch((err) => {
    logHandledError(`${scope}/ensure-prefs`, err);
  });

  const fcmToken = useNotificationStore.getState().fcmToken;
  if (deviceId && fcmToken) {
    const lang = useSettingsStore.getState().appLanguage;
    try {
      await initializeFirestoreNotifications({
        uid: user.uid,
        deviceId,
        token: fcmToken,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
        appVersion: Constants.expoConfig?.version ?? '0.0.0',
        osLocale: lang === 'ko' ? 'ko' : 'en',
      });
    } catch (err) {
      logHandledError(`${scope}/post-signin-register`, err);
    }
  }

  return user;
}

export async function classifyAndRestoreOnboarding(
  uid: string,
  scope: AuthFlowScope,
): Promise<OnboardingClassification> {
  let prefs;
  try {
    prefs = await getPreferences(uid);
  } catch (err) {
    logHandledError(`${scope}/prefs-read`, err);
    return { kind: 'read-failed' };
  }

  if (prefs?.onboardedAt != null) {
    const restoredDeptIds = prefs?.pickerSelections?.dept ?? [];
    const restoredPrimary = restoredDeptIds[0] || null;
    const restoredInterests = restoredDeptIds.slice(1, 5);
    useSettingsStore.getState().restoreOnboardingFromRemote({
      primaryDeptId: restoredPrimary,
      interestDeptIds: restoredInterests,
    });
    return { kind: 'restored' };
  }

  return { kind: 'new' };
}

const REGION = 'asia-northeast3';

function clearMiniAppOptInsBeforeUidChange() {
  useSettingsStore.getState().clearMiniAppOptIns();
}

export async function deleteAccount(
  feedback?: DeleteAccountFeedback,
): Promise<void> {
  authStore.getState().setSigningOut(true);
  try {
    const fns = getFunctions(getApp(), REGION);
    const callable = httpsCallable<
      { feedback?: DeleteAccountFeedback },
      DeleteAccountResponse
    >(fns, 'deleteAccount');
    await callable({ feedback });

    clearMiniAppOptInsBeforeUidChange();

    // Revoking needs an active Google session, so it runs before signOut.
    try {
      await GoogleSignin.revokeAccess();
    } catch (err) {
      logHandledError('delete-account/revoke-access', err);
    }

    try {
      await GoogleSignin.signOut();
    } catch (err) {
      logHandledError('delete-account/google-signout', err);
    }

    try {
      await signOut(getAuth());
    } catch (err) {
      logHandledError('delete-account/firebase-signout', err);
    }

    await anonymousSession.ensure('delete');

    useSettingsStore.getState().resetUserScopedState();
  } finally {
    authStore.getState().setSigningOut(false);
  }
}
