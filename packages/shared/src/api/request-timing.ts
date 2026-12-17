import { isAxiosError, isCancel, type AxiosRequestConfig, type AxiosResponse } from 'axios';
import { isTimeout } from './interceptors/retry';
import { routeTemplate } from './route-template';

export type RequestOutcome = '2xx' | '3xx' | '4xx' | '5xx' | 'timeout' | 'network' | 'cancelled';

export interface RequestTiming {
  route: string;
  startedAt: number;
  ms: number;
  outcome: RequestOutcome;
  retryCount: number;
}

type RequestObserver = (timing: RequestTiming) => void;

let observer: RequestObserver | null = null;

/** WHY: the app decides what a timing is worth and where it goes, so this package imports no analytics. */
export function setRequestObserver(next: RequestObserver): void {
  observer = next;
}

/** WHY: around the whole call, so the time is the caller's wait: the token, each attempt and the delay between. */
export async function timed(path: string, send: () => Promise<AxiosResponse>): Promise<AxiosResponse> {
  const startedAt = Date.now();
  let outcome: RequestOutcome = 'network';
  let config: AxiosRequestConfig | undefined;
  try {
    const response = await send();
    outcome = statusClass(response.status);
    config = response.config;
    return response;
  } catch (error) {
    outcome = failureOutcome(error);
    if (isAxiosError(error)) config = error.config;
    throw error;
  } finally {
    const retryCount = config?.['axios-retry']?.retryCount ?? 0;
    observer?.({ route: routeTemplate(path), startedAt, ms: Date.now() - startedAt, outcome, retryCount });
  }
}

function statusClass(status: number): RequestOutcome {
  if (status >= 500) return '5xx';
  if (status >= 400) return '4xx';
  return status >= 300 ? '3xx' : '2xx';
}

function failureOutcome(error: unknown): RequestOutcome {
  if (isCancel(error)) return 'cancelled';
  if (!isAxiosError(error)) return 'network';
  if (error.response) return statusClass(error.response.status);
  return isTimeout(error) ? 'timeout' : 'network';
}
