import { beforeEach, describe, expect, it } from 'vitest';
import { authStore } from '../auth';

const USER = {
  uid: 'user-a',
  email: null,
  displayName: null,
  photoURL: null,
  isAnonymous: false,
};

describe('authStore', () => {
  beforeEach(() => {
    authStore.setState({ lastKnownUid: null });
    authStore.getState().setUnauthenticated();
  });

  it('keeps the last known uid through a sign-out', () => {
    authStore.getState().setAuthenticated(USER);
    authStore.setState({ lastKnownUid: USER.uid });

    authStore.getState().setUnauthenticated();

    expect(authStore.getState().uid).toBeNull();
    expect(authStore.getState().lastKnownUid).toBe(USER.uid);
  });
});
