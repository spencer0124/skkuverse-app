import type { AxiosError, AxiosInstance } from 'axios';
import axiosRetry, { exponentialDelay, isNetworkError } from 'axios-retry';

const RETRYABLE_STATUSES = new Set([502, 503, 504]);
const IDEMPOTENT_METHODS = new Set(['get', 'head', 'options', 'put', 'delete']);
const RETRY_BASE_DELAY_MS = 500;

export function isTimeout(error: AxiosError): boolean {
  return !error.response && (error.code === 'ECONNABORTED' || error.code === 'ETIMEDOUT');
}

export function shouldRetryRequest(error: AxiosError): boolean {
  if (isNetworkError(error)) return true;

  const method = error.config?.method?.toLowerCase();
  if (method === undefined || !IDEMPOTENT_METHODS.has(method)) return false;

  if (isTimeout(error)) return true;
  const status = error.response?.status;
  return status !== undefined && RETRYABLE_STATUSES.has(status);
}

export function retryDelayMs(retryCount: number, error: AxiosError): number {
  return exponentialDelay(retryCount, error, RETRY_BASE_DELAY_MS);
}

export function attachRetryInterceptor(client: AxiosInstance): void {
  axiosRetry(client, {
    retries: 1,
    retryCondition: shouldRetryRequest,
    retryDelay: retryDelayMs,
    shouldResetTimeout: true,
  });
}
