import { beforeEach, expect, test, vi } from 'vitest';
import { getProfile } from './profile.repository';
import { pendingProfileSetup, requestProfileSetupIfMissing } from './profile.service';

vi.mock('./profile.repository', () => ({ getProfile: vi.fn(), getProfileFromServer: vi.fn(), saveProfile: vi.fn() }));
vi.mock('@/platform/crashlytics', () => ({ logHandledError: vi.fn() }));

beforeEach(() => {
  pendingProfileSetup.consume();
});

test('a user with no profile leaves one setup request, taken once', async () => {
  vi.mocked(getProfile).mockResolvedValue(null);
  const listener = vi.fn();
  const unsubscribe = pendingProfileSetup.subscribe(listener);

  requestProfileSetupIfMissing('u1');
  await vi.waitFor(() => expect(listener).toHaveBeenCalledTimes(1));
  unsubscribe();

  expect(pendingProfileSetup.consume()).toBeTruthy();
  expect(pendingProfileSetup.consume()).toBeFalsy();
});

test('a user who has a profile leaves no setup request', async () => {
  vi.mocked(getProfile).mockResolvedValue({ campus: 'hssc', nickname: null });

  requestProfileSetupIfMissing('u1');
  await vi.waitFor(() => expect(getProfile).toHaveBeenCalledWith('u1'));
  await Promise.resolve();

  expect(pendingProfileSetup.consume()).toBeFalsy();
});

test('a request that nobody listens to waits for the next consumer', async () => {
  vi.mocked(getProfile).mockResolvedValue(null);

  requestProfileSetupIfMissing('u1');
  await vi.waitFor(() => expect(pendingProfileSetup.consume()).toBeTruthy());
});
