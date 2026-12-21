import type { SubwayDirectionKey, TranslationKey } from '@skkuverse/shared';
import { trackPosition } from './countdown.rules';
import type { SubwayDirection } from './subway.types';

export const TRACK_TICKS = [2 / 3, 1 / 3] as const;

export const TRACK_WINDOW_MS = 6 * 60_000;

const POSITION_BY_STOPS_AWAY = [1, ...TRACK_TICKS, 0] as const;
const FAR_END_STOPS_AWAY = POSITION_BY_STOPS_AWAY.length - 1;
const SHORT_OF_STATION = 0.03;

export function trainTrackPosition(
  train: { stopsAway: number | null; arrivalAt: number },
  now: number,
): number {
  const byTime = trackPosition(train.arrivalAt, now, TRACK_WINDOW_MS);
  const { stopsAway } = train;
  if (stopsAway == null) return byTime;
  if (stopsAway <= 0) return POSITION_BY_STOPS_AWAY[0];
  const k = Math.min(stopsAway, FAR_END_STOPS_AWAY);
  const fartherAnchor = POSITION_BY_STOPS_AWAY[k];
  const nearerAnchorShortOfStation = POSITION_BY_STOPS_AWAY[k - 1] - SHORT_OF_STATION;
  return Math.min(Math.max(byTime, fartherAnchor), Math.max(fartherAnchor, nearerAnchorShortOfStation));
}

const TRAINS_ON_TRACK = 2;

export function trainsOnTrack<T extends { onTrack: boolean }>(trains: readonly T[]): T[] {
  return trains.slice(0, TRAINS_ON_TRACK).filter((train) => train.onTrack);
}

export type TrackSide = 'left' | 'right';

export function directionSide(direction: SubwayDirectionKey): TrackSide {
  return direction === 'up' ? 'left' : 'right';
}

export function leftSideFirst(a: { direction: SubwayDirectionKey }, b: { direction: SubwayDirectionKey }): number {
  return Number(directionSide(a.direction) === 'right') - Number(directionSide(b.direction) === 'right');
}

export function directionLabel(
  direction: SubwayDirection,
  tpl: (key: TranslationKey, ...args: (string | number)[]) => string,
): { text: string; spoken: string } {
  if (direction.nextStationName == null) return { text: direction.name, spoken: direction.name };
  const template = directionSide(direction.direction) === 'left' ? 'subway.towardsLeft' : 'subway.towardsRight';
  return { text: tpl(template, direction.nextStationName), spoken: tpl('subway.towards', direction.nextStationName) };
}

export function trackX(position: number, side: TrackSide): number {
  return side === 'left' ? 1 - position : position;
}
