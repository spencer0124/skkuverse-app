import type { ScoreOrder } from './leaderboard.rules';

// CONTRACT: a check outside this repository loads this file with Node type stripping and no node_modules, so every import here is type-only.
export const SCORE_ORDER_BY_GAME_ID = {
  'wave-run': 'desc',
  'subway-typing': 'asc',
  'apple-game': 'desc',
  'suika-game': 'desc',
  'building-stack': 'desc',
  'bigger-building': 'desc',
} as const satisfies Record<string, ScoreOrder>;
