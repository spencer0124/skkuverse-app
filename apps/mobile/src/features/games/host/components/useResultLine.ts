import { useEffect, useMemo, useState } from 'react';
import { useT } from '@skkuverse/shared';
import type { ProfileState } from '@/features/profile/useUserProfile';
import type { GameId } from '../../games.constants';
import { FIRST_PARTY_GAMES, isRanked } from '../../registry.rules';
import { useRankOf } from '../../useRankOf';
import type { SessionState } from '../host.rules';
import { toPredictedScore, toResultLine, toResultNote, type PlacedEntry } from './result-line.rules';

const PROMOTE_DELAY_MS = 450;

interface UseResultLineInputs {
  gameId: GameId;
  session: SessionState;
  panelVisible: boolean;
  myBest: PlacedEntry | null;
  uid: string | null;
  email: string | null;
  profile: ProfileState;
}

function useFollowWhile<T>(value: T, following: boolean): T | null {
  const [held, setHeld] = useState<T | null>(null);
  if (following && held !== value) setHeld(value);
  return held;
}

export function useResultLine({ gameId, session, panelVisible, myBest, uid, email, profile }: UseResultLineInputs) {
  const { t, tpl } = useT();
  const game = FIRST_PARTY_GAMES[gameId];
  const { order } = game.score;
  const ranked = isRanked(game);
  const { over, submission } = session;
  const crashUnsettled = session.phase === 'crashed' && submission.status === 'idle';
  const before = useFollowWhile(myBest, crashUnsettled);
  const predictedRank = useRankOf(gameId, toPredictedScore({ over, submission, before, myBest, order, ranked })).data ?? null;

  const [promoted, setPromoted] = useState(false);
  if (!panelVisible && promoted) setPromoted(false);
  useEffect(() => {
    if (!panelVisible) return;
    const id = setTimeout(() => setPromoted(true), PROMOTE_DELAY_MS);
    return () => clearTimeout(id);
  }, [panelVisible, over]);

  const player = profile.status === 'ready' ? profile.profile : null;
  return useMemo(() => {
    const inputs = { over, submission, before, myBest, order, ranked, promoted, predictedRank, uid, profile: player, email };
    return { me: toResultLine(inputs), note: toResultNote(inputs, t, tpl) };
  }, [over, submission, before, myBest, order, ranked, promoted, predictedRank, uid, player, email, t, tpl]);
}
