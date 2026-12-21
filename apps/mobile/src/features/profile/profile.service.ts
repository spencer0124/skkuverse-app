import { logHandledError } from '@/platform/crashlytics';
import type { UserProfile } from './profile.rules';
import { getProfile, getProfileFromServer, saveProfile } from './profile.repository';

let pending = false;
const listeners = new Set<() => void>();

export const pendingProfileSetup = {
  set(): void {
    pending = true;
    listeners.forEach((cb) => cb());
  },
  consume(): boolean {
    const p = pending;
    pending = false;
    return p;
  },
  subscribe(cb: () => void): () => void {
    listeners.add(cb);
    return () => {
      listeners.delete(cb);
    };
  },
};

export function requestProfileSetupIfMissing(uid: string): void {
  getProfile(uid)
    .then((profile) => {
      if (!profile) pendingProfileSetup.set();
    })
    .catch((err) => logHandledError('profile/check-after-signin', err));
}

export function fillProfileIfMissing(uid: string, answers: Pick<UserProfile, 'campus'>): void {
  getProfileFromServer(uid)
    .then((profile) => (profile ? undefined : saveProfile(uid, answers)))
    .catch((err) => logHandledError('profile/fill-from-onboarding', err));
}
