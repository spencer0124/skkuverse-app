import type { AppCheckFailureKind, AppCheckProbe } from '@/platform/app-check.rules';

export type GoogleSignInErrorCode =
  | 'DOMAIN_NOT_ALLOWED'
  | 'CANCELLED'
  | 'IN_PROGRESS'
  | 'PLAY_SERVICES_UNAVAILABLE'
  | 'NETWORK'
  | 'TOO_MANY_REQUESTS'
  | 'ACCOUNT_UNAVAILABLE'
  | 'APP_CHECK'
  | 'APP_CHECK_THROTTLED'
  | 'DEVICE_UNSUPPORTED'
  | 'UNKNOWN';

export interface SignInAppCheck {
  kind: AppCheckFailureKind | 'bounded';
  code?: string;
}

export class GoogleAuthError extends Error {
  code: GoogleSignInErrorCode;
  appCheck?: SignInAppCheck;

  constructor(code: GoogleSignInErrorCode, appCheck?: SignInAppCheck) {
    super(code);
    this.code = code;
    this.name = 'GoogleAuthError';
    if (appCheck) this.appCheck = appCheck;
  }
}

export type AuthFailureClass = 'network' | 'app_check' | 'quota' | 'user_cancel' | 'fatal' | 'transient';

export type AnonFailureClass = Exclude<AuthFailureClass, 'user_cancel'>;

export interface AnonFailure {
  cls: AnonFailureClass;
  acKind?: AppCheckFailureKind | 'bounded';
  code?: string;
}

// Android's SIGN_IN_CURRENTLY_IN_PROGRESS arrives raw, not as IN_PROGRESS.
const GOOGLE_IN_PROGRESS_CODES = new Set(['12502']);

export type NativeStatusCodes = {
  SIGN_IN_CANCELLED: string;
  IN_PROGRESS: string;
  PLAY_SERVICES_NOT_AVAILABLE: string;
};

const ANDROID_NETWORK_ERROR_STATUS = '7';
const IOS_NSURLERROR_NETWORK_CODES = ['-1001', '-1003', '-1004', '-1005', '-1009', '-1020'];
const GOOGLE_NETWORK_CODES = new Set([ANDROID_NETWORK_ERROR_STATUS, ...IOS_NSURLERROR_NETWORK_CODES]);

const FIREBASE_NETWORK_CODE = 'auth/network-request-failed';
const FIREBASE_QUOTA_CODES = new Set(['auth/too-many-requests', 'auth/quota-exceeded']);
// The code documented for a refused token, and the text iOS puts in
// `auth/internal-error` (17999) instead.
const APP_CHECK_INVALID_CODE = 'auth/firebase-app-check-token-is-invalid';
const APP_CHECK_INVALID_TEXT = /App Check token is invalid/i;

const FIREBASE_CODES: Record<string, { code: GoogleSignInErrorCode; report: boolean }> = {
  'auth/too-many-requests': { code: 'TOO_MANY_REQUESTS', report: true },
  'auth/quota-exceeded': { code: 'TOO_MANY_REQUESTS', report: true },
  'auth/user-disabled': { code: 'ACCOUNT_UNAVAILABLE', report: true },
  'auth/account-exists-with-different-credential': { code: 'ACCOUNT_UNAVAILABLE', report: true },
};

function codeOf(err: unknown): string | null {
  if (typeof err !== 'object' || err === null || !('code' in err)) return null;
  const code = (err as { code: unknown }).code;
  return code == null ? null : String(code);
}

function messageOf(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (typeof err === 'object' && err !== null && 'message' in err) return String((err as { message: unknown }).message);
  return '';
}

function isAppCheckRefusal(code: string, err: unknown): boolean {
  return code === APP_CHECK_INVALID_CODE || APP_CHECK_INVALID_TEXT.test(messageOf(err));
}

function probeClass(kind: AppCheckFailureKind | 'bounded'): AnonFailureClass {
  return kind === 'network' || kind === 'bounded' ? 'network' : 'app_check';
}

function appCheckOf(probe: Exclude<AppCheckProbe, { ok: true }>): SignInAppCheck {
  return { kind: probe.kind, ...(probe.code !== undefined && { code: probe.code }) };
}

export function appCheckSignInCode(kind: AppCheckFailureKind | 'bounded'): GoogleSignInErrorCode {
  switch (kind) {
    case 'network':
    case 'bounded':
      return 'NETWORK';
    case 'throttled':
      return 'APP_CHECK_THROTTLED';
    case 'unsupported':
      return 'DEVICE_UNSUPPORTED';
    case 'backoff':
    case 'rejected':
    case 'other':
      return 'APP_CHECK';
  }
}

export interface SignInClassification {
  code: GoogleSignInErrorCode;
  report: boolean;
  appCheck?: SignInAppCheck;
}

export function classifySignInError(
  err: unknown,
  statusCodes: NativeStatusCodes,
  probe?: AppCheckProbe | null,
): SignInClassification {
  if (err instanceof GoogleAuthError) {
    return { code: err.code, report: err.code === 'UNKNOWN', ...(err.appCheck && { appCheck: err.appCheck }) };
  }
  const code = codeOf(err);
  if (code === null) return { code: 'UNKNOWN', report: true };
  if (code === statusCodes.SIGN_IN_CANCELLED) return { code: 'CANCELLED', report: false };
  if (code === statusCodes.IN_PROGRESS || GOOGLE_IN_PROGRESS_CODES.has(code)) {
    return { code: 'IN_PROGRESS', report: false };
  }
  if (code === statusCodes.PLAY_SERVICES_NOT_AVAILABLE) {
    return { code: 'PLAY_SERVICES_UNAVAILABLE', report: false };
  }
  if (GOOGLE_NETWORK_CODES.has(code) || code === FIREBASE_NETWORK_CODE) return { code: 'NETWORK', report: false };
  if (isAppCheckRefusal(code, err)) {
    return { code: 'APP_CHECK', report: true, ...(probe && !probe.ok && { appCheck: appCheckOf(probe) }) };
  }
  if (probe && !probe.ok) {
    const signInCode = appCheckSignInCode(probe.kind);
    return { code: signInCode, report: signInCode !== 'NETWORK', appCheck: appCheckOf(probe) };
  }
  return FIREBASE_CODES[code] ?? { code: 'UNKNOWN', report: true };
}

export function classifyAnonFailure(error: unknown, probe: AppCheckProbe | null): AnonFailure {
  if (probe && !probe.ok) {
    return { cls: probeClass(probe.kind), acKind: probe.kind, ...(probe.code !== undefined && { code: probe.code }) };
  }
  const code = codeOf(error);
  if (code === null) return { cls: 'transient' };
  if (code === FIREBASE_NETWORK_CODE) return { cls: 'network', code };
  if (isAppCheckRefusal(code, error)) return { cls: 'app_check', code };
  if (FIREBASE_QUOTA_CODES.has(code)) return { cls: 'quota', code };
  if (code === 'auth/operation-not-allowed') return { cls: 'fatal', code };
  return { cls: 'transient', code };
}

export function signInErrorClass(code: GoogleSignInErrorCode): AuthFailureClass {
  switch (code) {
    case 'NETWORK':
      return 'network';
    case 'APP_CHECK':
    case 'APP_CHECK_THROTTLED':
    case 'DEVICE_UNSUPPORTED':
      return 'app_check';
    case 'TOO_MANY_REQUESTS':
      return 'quota';
    case 'CANCELLED':
    case 'IN_PROGRESS':
      return 'user_cancel';
    case 'DOMAIN_NOT_ALLOWED':
    case 'ACCOUNT_UNAVAILABLE':
    case 'PLAY_SERVICES_UNAVAILABLE':
      return 'fatal';
    case 'UNKNOWN':
      return 'transient';
  }
}

const RETURNING_STUDENT_CODES = ['auth/credential-already-in-use', 'auth/email-already-in-use'];
const DEAD_ANONYMOUS_USER_CODES = [
  'auth/user-not-found',
  'auth/user-disabled',
  'auth/user-token-expired',
  'auth/invalid-user-token',
];
const SIGN_IN_INSTEAD_OF_LINK = new Set([...RETURNING_STUDENT_CODES, ...DEAD_ANONYMOUS_USER_CODES]);

export function shouldSignInInsteadOfLink(err: unknown): boolean {
  const code = codeOf(err);
  return code !== null && SIGN_IN_INSTEAD_OF_LINK.has(code);
}

export type SignInErrorMessageKey =
  | 'auth.domainNotAllowed'
  | 'auth.playServicesError'
  | 'auth.networkError'
  | 'auth.tooManyRequests'
  | 'auth.accountUnavailable'
  | 'auth.appCheckError'
  | 'auth.appCheckThrottled'
  | 'auth.deviceUnsupportedAndroid'
  | 'auth.deviceUnsupportedIos'
  | 'auth.unknownError';

export function signInErrorMessageKey(code: GoogleSignInErrorCode, os: 'ios' | 'android'): SignInErrorMessageKey | null {
  switch (code) {
    case 'CANCELLED':
    case 'IN_PROGRESS':
      return null;
    case 'DOMAIN_NOT_ALLOWED':
      return 'auth.domainNotAllowed';
    case 'PLAY_SERVICES_UNAVAILABLE':
      return 'auth.playServicesError';
    case 'NETWORK':
      return 'auth.networkError';
    case 'TOO_MANY_REQUESTS':
      return 'auth.tooManyRequests';
    case 'ACCOUNT_UNAVAILABLE':
      return 'auth.accountUnavailable';
    case 'APP_CHECK':
      return 'auth.appCheckError';
    case 'APP_CHECK_THROTTLED':
      return 'auth.appCheckThrottled';
    case 'DEVICE_UNSUPPORTED':
      return os === 'android' ? 'auth.deviceUnsupportedAndroid' : 'auth.deviceUnsupportedIos';
    case 'UNKNOWN':
      return 'auth.unknownError';
  }
}

const FUNNEL_NAME_BY_CODE: Partial<Record<GoogleSignInErrorCode, 'domain_not_allowed' | 'cancelled' | 'play_services'>> = {
  DOMAIN_NOT_ALLOWED: 'domain_not_allowed',
  CANCELLED: 'cancelled',
  PLAY_SERVICES_UNAVAILABLE: 'play_services',
};

export type SignInFunnelDetail = GoogleSignInErrorCode | NonNullable<(typeof FUNNEL_NAME_BY_CODE)[GoogleSignInErrorCode]>;

export function signInFunnelDetail(code: GoogleSignInErrorCode): SignInFunnelDetail {
  return FUNNEL_NAME_BY_CODE[code] ?? code;
}

export function signInErrorCode(err: unknown): GoogleSignInErrorCode {
  return err instanceof GoogleAuthError ? err.code : 'UNKNOWN';
}

export function signInErrorAppCheck(err: unknown): SignInAppCheck | undefined {
  return err instanceof GoogleAuthError ? err.appCheck : undefined;
}

export type SessionReasonMessageKey =
  | 'auth.sessionConnecting'
  | 'auth.sessionUnavailableAndroid'
  | 'auth.sessionUnavailableIos';

export function sessionReasonMessageKey(reason: 'connecting' | 'unavailable', os: 'ios' | 'android'): SessionReasonMessageKey {
  if (reason === 'connecting') return 'auth.sessionConnecting';
  return os === 'android' ? 'auth.sessionUnavailableAndroid' : 'auth.sessionUnavailableIos';
}
