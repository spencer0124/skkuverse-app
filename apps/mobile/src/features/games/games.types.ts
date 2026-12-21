import type { GameRect, GameStats } from '@skkuverse/miniapp/protocol';
import type { TranslationKey } from '@skkuverse/shared';
import type { GameOver, SessionState } from './host/host.rules';
import type { ScoreOrder } from './leaderboard.rules';

export type Translate = (key: TranslationKey, ...args: (string | number)[]) => string;

export interface StageProps {
  phase: SessionState['phase'];
  hi: number;
  showControls: boolean;
  stageRect: GameRect | null;
}

export interface ScoreSpec {
  order: ScoreOrder;
  format(score: number): string;
  unitKey: TranslationKey | null;
}

export interface LeaderboardSpec {
  maxEntry: number;
}

export interface ResultDetail {
  labelKey: TranslationKey;
  value: string;
}

export interface FirstPartyGame {
  titleKey: TranslationKey;
  headline(over: GameOver): TranslationKey;
  score: ScoreSpec;
  leaderboard: LeaderboardSpec | null;
  details?(stats: GameStats, tpl: Translate): ResultDetail[];
  hasRevive: boolean;
  shouldPauseOnBack: boolean;
  needsKeyboard: boolean;
  sound: boolean;
  background: string;
  scrim: string;
  homeEmoji: string;
}

export interface GameRegistryEntry {
  id: string;
  entryUrl: string | null;
  enabled: boolean;
  minHostProtocol: number | null;
}

export type GameExposure = { kind: 'hosted'; entryUrl: string } | { kind: 'hidden' } | { kind: 'unknown' };

export type GamePage = { kind: 'hosted'; entryUrl: string; origin: string };
