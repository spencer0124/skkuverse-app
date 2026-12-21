import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import type { GameId } from './games.constants';
import { leaderboardKeyPrefix } from './board-query.rules';

export function useInvalidateLeaderboard(gameId: GameId) {
  const queryClient = useQueryClient();
  return useCallback(() => queryClient.invalidateQueries({ queryKey: leaderboardKeyPrefix(gameId) }), [queryClient, gameId]);
}
