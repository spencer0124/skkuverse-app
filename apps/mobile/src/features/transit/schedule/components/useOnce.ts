import { useEffect, useEffectEvent, useRef } from 'react';

export function useOnce(key: string | undefined, run: () => void) {
  const ranFor = useRef<string | undefined>(undefined);
  const runOnce = useEffectEvent(run);

  useEffect(() => {
    if (key === undefined || key === ranFor.current) return;
    ranFor.current = key;
    runOnce();
  }, [key]);
}
