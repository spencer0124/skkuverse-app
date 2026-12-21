import type { GameId } from './games.constants';
import { FIRST_PARTY_GAMES } from './registry.rules';

export const STALE_MS = 30_000;

export const orderOf = (gameId: GameId) => FIRST_PARTY_GAMES[gameId].score.order;

export const leaderboardKeyPrefix = (gameId: GameId) => ['leaderboard', gameId] as const;

export interface BoardReadOptions {
  refetchOnMount?: boolean;
}
