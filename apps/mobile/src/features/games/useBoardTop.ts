import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '@skkuverse/shared';
import type { GameId } from './games.constants';
import { leaderboardKeyPrefix, orderOf, STALE_MS, type BoardReadOptions } from './board-query.rules';
import { topEntries } from './games.repository';

export function useBoardTop(gameId: GameId, limit: number, options: BoardReadOptions = {}) {
  const signedIn = useAuthStore((s) => s.uid !== null);
  return useQuery({
    queryKey: [...leaderboardKeyPrefix(gameId), 'top', limit],
    enabled: signedIn,
    queryFn: () => topEntries(gameId, orderOf(gameId), limit),
    staleTime: STALE_MS,
    refetchOnMount: options.refetchOnMount ?? true,
  });
}
