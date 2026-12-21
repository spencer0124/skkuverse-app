import { useEffect, useEffectEvent, useRef, type Dispatch, type RefObject } from 'react';
import { AdUnitIds } from '@/platform/ads';
import type { GameAction } from '@/platform/analytics.types';
import { canRevive, type SessionEvent, type SessionState } from '../host.rules';
import type { GameShellHandle } from './GameShell';
import { useRewardedRevive } from './useRewardedRevive';

const REVIVE_WATCHDOG_MS = 3000;

interface UseReviveOfferInputs {
  hasRevive: boolean;
  session: SessionState;
  sessionRef: RefObject<SessionState>;
  dispatch: Dispatch<SessionEvent>;
  shell: RefObject<GameShellHandle | null>;
  logGame(action: GameAction, detail?: string): void;
}

export function useReviveOffer({ hasRevive, session, sessionRef, dispatch, shell, logGame }: UseReviveOfferInputs) {
  const ad = useRewardedRevive(AdUnitIds.gameRevive, hasRevive);

  const withdrawOfferIfAdNotReady = useEffectEvent(() => {
    if (ad.status === 'ready') return;
    dispatch({ type: 'offerUnavailable' });
    logGame('offer_unavailable', ad.status);
  });
  const reloadFailedAd = useEffectEvent(() => {
    if (ad.status === 'failed') ad.reload();
  });
  useEffect(() => {
    if (session.offer === 'open') withdrawOfferIfAdNotReady();
  }, [session.offer]);
  useEffect(() => {
    if (session.phase === 'crashed') reloadFailedAd();
  }, [session.phase]);

  const watchdog = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (watchdog.current) clearTimeout(watchdog.current);
  }, []);

  const onRevive = async () => {
    dispatch({ type: 'reviveStarted' });
    logGame('revive_tap');
    const runId = sessionRef.current.run?.id;
    if (!(await ad.show())) {
      dispatch({ type: 'reviveFailed' });
      logGame('revive_fail', 'ad');
      return;
    }
    if (sessionRef.current.run?.id !== runId) return;
    shell.current?.send({ type: 'revive' });
    logGame('revive_ok');
    if (watchdog.current) clearTimeout(watchdog.current);
    watchdog.current = setTimeout(() => {
      watchdog.current = null;
      if (sessionRef.current.phase === 'crashed') {
        dispatch({ type: 'reviveFailed' });
        logGame('revive_fail', 'watchdog');
      }
    }, REVIVE_WATCHDOG_MS);
  };

  const onExpire = () => {
    dispatch({ type: 'offerExpired' });
    logGame('offer_expired');
  };

  return { enabled: canRevive(session, ad.status === 'ready'), onRevive, onExpire };
}
