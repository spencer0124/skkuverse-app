import { useState } from 'react';
import { addClockSample, lowestLatencyOffsetOf } from '../server-clock.rules';

export function useServerClockOffset(serverNowMs: number | undefined, receivedAtMs: number): number {
  const [seen, setSeen] = useState<{ receivedAtMs: number; samples: readonly number[] }>({
    receivedAtMs: 0,
    samples: [],
  });
  if (serverNowMs !== undefined && receivedAtMs !== seen.receivedAtMs) {
    setSeen({ receivedAtMs, samples: addClockSample(seen.samples, serverNowMs - receivedAtMs) });
  }
  return lowestLatencyOffsetOf(seen.samples);
}
