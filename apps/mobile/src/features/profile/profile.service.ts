import { createPendingSlot } from '@skkuverse/shared';
import { logHandledError } from '@/platform/crashlytics';
import type { UserProfile } from './profile.rules';
import { getProfile, getProfileFromServer, saveProfile } from './profile.repository';

export const pendingProfileSetup = createPendingSlot<true>({ name: 'pendingProfileSetup' });

export function requestProfileSetupIfMissing(uid: string): void {
  getProfile(uid)
    .then((profile) => {
      if (!profile) pendingProfileSetup.set(true);
    })
    .catch((err) => logHandledError('profile/check-after-signin', err));
}

export function fillProfileIfMissing(uid: string, answers: Pick<UserProfile, 'campus'>): void {
  getProfileFromServer(uid)
    .then((profile) => (profile ? undefined : saveProfile(uid, answers)))
    .catch((err) => logHandledError('profile/fill-from-onboarding', err));
}
