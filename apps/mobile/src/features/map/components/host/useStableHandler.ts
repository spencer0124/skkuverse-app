import { useCallback } from 'react';
import { useLatest } from './useLatest';

export function useStableHandler<A extends unknown[]>(handler: (...args: A) => void): (...args: A) => void {
  const latest = useLatest(handler);
  return useCallback((...args: A) => latest.current(...args), [latest]);
}
