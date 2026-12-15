/**
 * A request answered 401 asks the app's token provider for a fresh token once
 * and is sent again with it. When no token can be had, the original 401
 * reaches the caller; a resent request answered 401 again is never sent a third
 * time. Only the transport is a double.
 */
import { describe, expect, it } from 'vitest';
import { AxiosError, create, type AxiosAdapter, type InternalAxiosRequestConfig } from 'axios';
import { attachAuthInterceptor, setAuthTokenProvider } from '../interceptors/auth';

type Sent = { authorization: string | undefined };

/** A server that answers 200 to `Bearer <accepted>` alone, and 401 to anything else. */
function serverAccepting(accepted: string | null) {
  const sent: Sent[] = [];
  const adapter: AxiosAdapter = async (config: InternalAxiosRequestConfig) => {
    const authorization = config.headers.Authorization;
    sent.push({ authorization: typeof authorization === 'string' ? authorization : undefined });
    const response = { data: { ok: true }, status: 200, statusText: 'OK', headers: {}, config };
    if (accepted !== null && authorization === `Bearer ${accepted}`) return response;
    throw new AxiosError('Unauthorized', 'ERR_BAD_REQUEST', config, null, {
      ...response,
      data: { error: { code: 'UNAUTHORIZED', message: 'unauthorized' } },
      status: 401,
      statusText: 'Unauthorized',
    });
  };
  const client = create({ adapter });
  attachAuthInterceptor(client);
  return { client, sent };
}

/** Signed out, as the app's provider is: no token until a forced call signs in, which `signIn` decides. */
function signedOutProvider(signIn: () => string | null) {
  const calls = { forced: 0 };
  let token: string | null = null;
  setAuthTokenProvider(async (forceRefresh) => {
    if (forceRefresh) {
      calls.forced++;
      token = signIn();
    }
    return token;
  });
  return calls;
}

describe('the auth interceptor on a 401', () => {
  it('sends a request answered 401 once more, with the token a forced call returned', async () => {
    // Arrange
    const { client, sent } = serverAccepting('fresh');
    const calls = signedOutProvider(() => 'fresh');

    // Act
    const response = await client.get('/v2/notices/cse/1');

    // Assert
    expect(response.status).toBe(200);
    expect(sent).toEqual([{ authorization: undefined }, { authorization: 'Bearer fresh' }]);
    expect(calls.forced).toBe(1);
  });

  it('hands the caller the original 401 after one request when no token can be had', async () => {
    // Arrange
    const { client, sent } = serverAccepting('fresh');
    const calls = signedOutProvider(() => null);

    // Act
    const error = await client.get('/v2/notices/cse/1').catch((e: unknown) => e);

    // Assert
    expect(error).toBeInstanceOf(AxiosError);
    expect((error as AxiosError).response?.status).toBe(401);
    expect(sent).toHaveLength(1);
    expect(calls.forced).toBe(1);
  });

  it('never sends a request a third time when the resent one is answered 401 too', async () => {
    // Arrange
    const { client, sent } = serverAccepting(null);
    const calls = signedOutProvider(() => 'fresh');

    // Act
    const error = await client.get('/v2/notices/cse/1').catch((e: unknown) => e);

    // Assert
    expect((error as AxiosError).response?.status).toBe(401);
    expect(sent).toEqual([{ authorization: undefined }, { authorization: 'Bearer fresh' }]);
    expect(calls.forced).toBe(1);
  });

  it('shares one forced call among requests answered 401 together', async () => {
    // Arrange
    const { client, sent } = serverAccepting('fresh');
    const calls = signedOutProvider(() => 'fresh');

    // Act
    const responses = await Promise.all([client.get('/v2/notices/cse/1'), client.get('/v2/notices/cse/2')]);

    // Assert
    expect(responses.map((r) => r.status)).toEqual([200, 200]);
    expect(sent).toHaveLength(4);
    expect(calls.forced).toBe(1);
  });
});
