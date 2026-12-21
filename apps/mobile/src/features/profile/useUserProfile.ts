import { useEffect, useState } from 'react';
import { logHandledError } from '@/platform/crashlytics';
import type { UserProfile } from './profile.rules';
import { watchProfile } from './profile.repository';

export type ProfileState =
  | { status: 'loading' }
  | { status: 'ready'; profile: UserProfile | null }
  | { status: 'error' };

const SIGNED_OUT: ProfileState = { status: 'ready', profile: null };

export function useUserProfile(uid: string | null): ProfileState {
  const [state, setState] = useState<{ uid: string | null; value: ProfileState }>({
    uid: null,
    value: SIGNED_OUT,
  });

  useEffect(() => {
    if (!uid) return;
    return watchProfile(
      uid,
      (profile) => setState({ uid, value: { status: 'ready', profile } }),
      (error) => {
        logHandledError('profile/watch', error);
        setState({ uid, value: { status: 'error' } });
      },
    );
  }, [uid]);

  if (!uid) return SIGNED_OUT;
  return state.uid === uid ? state.value : { status: 'loading' };
}
