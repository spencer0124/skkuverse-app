import type { TranslationKey } from '@skkuverse/shared';
import type { FirstPartyGame, ResultDetail } from './games.types';
import { SCORE_ORDER_BY_GAME_ID } from './score-order.constants';

const SUIKA_FRUIT_NAME_KEY_BY_TIER: readonly TranslationKey[] = [
  'game.suikaGame.fruit.ginkgo',
  'game.suikaGame.fruit.strawberry',
  'game.suikaGame.fruit.grape',
  'game.suikaGame.fruit.chestnut',
  'game.suikaGame.fruit.persimmon',
  'game.suikaGame.fruit.apple',
  'game.suikaGame.fruit.pear',
  'game.suikaGame.fruit.peach',
  'game.suikaGame.fruit.pineapple',
  'game.suikaGame.fruit.melon',
  'game.suikaGame.fruit.watermelon',
];

const BUILDING_STACK_CAMPUS_KEY_BY_INDEX: readonly TranslationKey[] = ['campus.hssc', 'campus.nsc'];

const BIGGER_BUILDING_CAMPUS_KEY_BY_INDEX: readonly TranslationKey[] = ['campus.hssc', 'campus.nsc', 'game.biggerBuilding.campusBoth'];

function formatTime(ms: number): string {
  const centis = Math.floor(Math.max(0, ms) / 10);
  const minutes = Math.floor(centis / 6000);
  const seconds = Math.floor((centis % 6000) / 100);
  const rest = centis % 100;
  return `${minutes}:${String(seconds).padStart(2, '0')}.${String(rest).padStart(2, '0')}`;
}

const CONFIG = {
  'wave-run': {
    titleKey: 'game.waveRun.title',
    homeEmoji: '\u{1F3C4}',
    headline: ({ hit }) =>
      hit === 'wave' ? 'game.waveRun.hit.wave' : hit === 'bus' ? 'game.waveRun.hit.bus' : 'game.waveRun.hit.ripple',
    score: { order: SCORE_ORDER_BY_GAME_ID['wave-run'], format: (n) => n.toLocaleString(), unitKey: 'game.pointUnit' },
    leaderboard: { maxEntry: 99999 },
    hasRevive: true,
    shouldPauseOnBack: true,
    needsKeyboard: false,
    sound: true,
    background: '#073E32',
    scrim: 'rgba(4,32,26,0.5)',
  },
  'subway-typing': {
    titleKey: 'game.subwayTyping.title',
    homeEmoji: '\u{1F687}',
    headline: () => 'game.subwayTyping.arrived',
    score: { order: SCORE_ORDER_BY_GAME_ID['subway-typing'], format: formatTime, unitKey: null },
    leaderboard: { maxEntry: 3_600_000 },
    details: (stats, tpl) => {
      const rows: ResultDetail[] = [];
      if (stats.kpm !== undefined) rows.push({ labelKey: 'game.subwayTyping.kpm', value: tpl('game.subwayTyping.kpmValue', stats.kpm) });
      if (stats.accuracy !== undefined) rows.push({ labelKey: 'game.subwayTyping.accuracy', value: `${stats.accuracy}%` });
      if (stats.typos !== undefined) rows.push({ labelKey: 'game.subwayTyping.typos', value: tpl('game.subwayTyping.typosValue', stats.typos) });
      return rows;
    },
    hasRevive: false,
    shouldPauseOnBack: false,
    needsKeyboard: true,
    sound: true,
    background: '#FFFFFF',
    scrim: 'rgba(0,0,0,0.4)',
  },
  'apple-game': {
    titleKey: 'game.appleGame.title',
    homeEmoji: '\u{1F34E}',
    headline: ({ hit }) =>
      hit === 'clear' ? 'game.appleGame.hit.clear' : hit === 'stuck' ? 'game.appleGame.hit.stuck' : 'game.appleGame.hit.time',
    score: { order: SCORE_ORDER_BY_GAME_ID['apple-game'], format: (n) => n.toLocaleString(), unitKey: 'game.pointUnit' },
    leaderboard: null,
    details: (stats, tpl) => {
      const rows: ResultDetail[] = [];
      if (stats.moves !== undefined) rows.push({ labelKey: 'game.appleGame.moves', value: tpl('game.appleGame.movesValue', stats.moves) });
      if (stats.biggest !== undefined) rows.push({ labelKey: 'game.appleGame.biggest', value: tpl('game.appleGame.biggestValue', stats.biggest) });
      if (stats.misses !== undefined) rows.push({ labelKey: 'game.appleGame.misses', value: tpl('game.appleGame.missesValue', stats.misses) });
      if (stats.secondsLeft) rows.push({ labelKey: 'game.appleGame.secondsLeft', value: tpl('game.appleGame.secondsLeftValue', stats.secondsLeft) });
      return rows;
    },
    hasRevive: false,
    shouldPauseOnBack: true,
    needsKeyboard: false,
    sound: true,
    background: '#FFFFFF',
    scrim: 'rgba(0,0,0,0.4)',
  },
  'suika-game': {
    titleKey: 'game.suikaGame.title',
    homeEmoji: '\u{1F349}',
    headline: () => 'game.suikaGame.hit.overflow',
    score: { order: SCORE_ORDER_BY_GAME_ID['suika-game'], format: (n) => n.toLocaleString(), unitKey: 'game.pointUnit' },
    leaderboard: null,
    details: (stats, t) => {
      const rows: ResultDetail[] = [];
      const fruit = stats.biggestTier === undefined ? undefined : SUIKA_FRUIT_NAME_KEY_BY_TIER[stats.biggestTier];
      if (fruit) rows.push({ labelKey: 'game.suikaGame.biggestTier', value: t(fruit) });
      if (stats.merges !== undefined) rows.push({ labelKey: 'game.suikaGame.merges', value: t('game.suikaGame.mergesValue', stats.merges) });
      if (stats.watermelons) rows.push({ labelKey: 'game.suikaGame.watermelons', value: t('game.suikaGame.watermelonsValue', stats.watermelons) });
      return rows;
    },
    hasRevive: true,
    shouldPauseOnBack: true,
    needsKeyboard: false,
    sound: true,
    background: '#CC8C52',
    scrim: 'rgba(0,0,0,0.4)',
  },
  'building-stack': {
    titleKey: 'game.buildingStack.title',
    homeEmoji: '\u{1F3D7}\u{FE0F}',
    headline: ({ hit }) => (hit === 'toppled' ? 'game.buildingStack.hit.toppled' : 'game.buildingStack.hit.missed'),
    score: { order: SCORE_ORDER_BY_GAME_ID['building-stack'], format: (n) => n.toLocaleString(), unitKey: 'game.buildingUnit' },
    leaderboard: null,
    details: (stats, t) => {
      const rows: ResultDetail[] = [];
      if (stats.perfects !== undefined) rows.push({ labelKey: 'game.buildingStack.perfects', value: t('game.buildingStack.perfectsValue', stats.perfects) });
      if (stats.bestCombo !== undefined) rows.push({ labelKey: 'game.buildingStack.bestCombo', value: t('game.buildingStack.bestComboValue', stats.bestCombo) });
      if (stats.stage !== undefined) rows.push({ labelKey: 'game.buildingStack.stage', value: t('game.buildingStack.stageValue', stats.stage) });
      const campus = stats.campus === undefined ? undefined : BUILDING_STACK_CAMPUS_KEY_BY_INDEX[stats.campus];
      if (campus) rows.push({ labelKey: 'game.buildingStack.campus', value: t(campus) });
      return rows;
    },
    hasRevive: false,
    shouldPauseOnBack: true,
    needsKeyboard: false,
    sound: true,
    background: '#9FD6FF',
    scrim: 'rgba(0,0,0,0.4)',
  },
  'bigger-building': {
    titleKey: 'game.biggerBuilding.title',
    homeEmoji: '\u{1F3D9}\u{FE0F}',
    headline: ({ hit }) => (hit === 'conquered' ? 'game.biggerBuilding.hit.conquered' : 'game.biggerBuilding.hit.wrong'),
    score: { order: SCORE_ORDER_BY_GAME_ID['bigger-building'], format: (n) => n.toLocaleString(), unitKey: 'game.correctUnit' },
    leaderboard: null,
    details: (stats, t) => {
      const rows: ResultDetail[] = [];
      const campus = stats.campus === undefined ? undefined : BIGGER_BUILDING_CAMPUS_KEY_BY_INDEX[stats.campus];
      if (campus) rows.push({ labelKey: 'game.biggerBuilding.campus', value: t(campus) });
      if (stats.total !== undefined) rows.push({ labelKey: 'game.biggerBuilding.total', value: t('game.biggerBuilding.totalValue', stats.total) });
      return rows;
    },
    hasRevive: false,
    shouldPauseOnBack: true,
    needsKeyboard: false,
    sound: true,
    background: '#000000',
    scrim: 'rgba(0,0,0,0.4)',
  },
} satisfies Record<string, FirstPartyGame>;

export type GameId = keyof typeof CONFIG;

export const FIRST_PARTY_GAMES: Readonly<Record<GameId, FirstPartyGame>> = CONFIG;

export function isRanked(game: FirstPartyGame): boolean {
  return game.leaderboard !== null;
}

export function scoreText(game: FirstPartyGame, score: number, t: (key: TranslationKey) => string): string {
  const { format, unitKey } = game.score;
  return unitKey ? `${format(score)}${t(unitKey)}` : format(score);
}
