import { useCallback, useEffect, useEffectEvent, useRef, useState } from 'react';
import { useIsFocused } from 'expo-router/react-navigation';
import { useRouter } from 'expo-router';
import { isSettled, isStuckOnStep, type SessionState } from '../host.rules';

const SETTLE_VIEW_MS = 1800;

export interface Detour {
  state: 'none' | 'away' | 'back';
  step: 'signIn' | 'setup' | null;
  runId: string | null;
}

const NO_DETOUR: Detour = { state: 'none', step: null, runId: null };

export function useDetour(input: { runOnScreen(): string | null; canDecide: boolean; onBackFromNickname(): void }) {
  const { runOnScreen, canDecide, onBackFromNickname } = input;
  const router = useRouter();
  const isFocused = useIsFocused();
  const [detour, setDetour] = useState<Detour>(NO_DETOUR);
  const [awaitingNickname, setAwaitingNickname] = useState(false);
  const leftRef = useRef(false);

  const pickNickname = useCallback(() => {
    setAwaitingNickname(true);
    setDetour({ state: 'away', step: 'setup', runId: runOnScreen() });
    leftRef.current = false;
    router.push({ pathname: '/profile-setup', params: { nickname: '1' } } as never);
  }, [router, runOnScreen]);

  const backFromSignIn = useCallback(() => setDetour({ state: 'back', step: 'signIn', runId: runOnScreen() }), [runOnScreen]);

  useEffect(() => {
    if (!awaitingNickname) return;
    if (!isFocused) {
      leftRef.current = true;
      return;
    }
    if (!leftRef.current || !canDecide) return;
    setAwaitingNickname(false);
    setDetour((prev) => ({ state: 'back', step: 'setup', runId: prev.runId }));
    onBackFromNickname();
  }, [awaitingNickname, isFocused, canDecide, onBackFromNickname]);

  const resetDetour = useCallback(() => setDetour(NO_DETOUR), []);

  return { detour, pickNickname, backFromSignIn, resetDetour };
}

export function useAdvanceAfterDetour(input: {
  detour: Detour;
  resetDetour(): void;
  session: SessionState;
  needsFor(s: SessionState): 'signIn' | 'setup' | null;
  focused: boolean;
  advance(): void;
}) {
  const { detour, resetDetour, session, needsFor, focused, advance } = input;
  const advanceLater = useEffectEvent(advance);
  useEffect(() => {
    if (detour.state !== 'back' || !focused) return;
    if (detour.runId !== session.run?.id) {
      resetDetour();
      return;
    }
    const settled = isSettled(session);
    if (!settled && !isStuckOnStep(session, detour.step, needsFor(session))) return;
    const id = setTimeout(
      () => {
        resetDetour();
        advanceLater();
      },
      settled ? SETTLE_VIEW_MS : 0,
    );
    return () => clearTimeout(id);
  }, [detour, focused, session, needsFor, resetDetour]);
}
