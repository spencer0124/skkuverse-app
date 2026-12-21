import type { TrajectoryKnot, VehiclePosition } from '../transit.types';

export const STATION_ROW_HEIGHT = 66;
export const LEFT_PADDING = 70;
export const PLATE_GUTTER = 60;
export const PULSE_SIZE = 28;

export function dotCenterY(stationIndex: number): number {
  return STATION_ROW_HEIGHT * stationIndex + STATION_ROW_HEIGHT / 2;
}

export interface LineShape {
  lastStationIndex: number;
  isLoop: boolean;
}

export function markerTop(s: number, line: LineShape): number {
  const last = Math.max(0, line.lastStationIndex);
  const placed = line.isLoop ? Math.max(0, s) % (last + 1) : Math.min(Math.max(0, s), last);
  return dotCenterY(placed) - PULSE_SIZE / 2;
}

export const ASSUMED_SPEED_MPS = 4;

export const MAX_TRACKED_PROGRESS = 0.95;

function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}

function secondsToNextStop(position: VehiclePosition, served: number): number | null {
  if (position.nextStationAtMs !== null && position.nextStationAtMs > position.positionAtMs) {
    return (position.nextStationAtMs - position.positionAtMs) / 1000;
  }
  if (position.sectionMeters === null || position.sectionMeters <= 0) return null;
  return (position.sectionMeters * (1 - served)) / ASSUMED_SPEED_MPS;
}

export function trackedProgress(position: VehiclePosition, atMs: number): number {
  if (position.status !== 'inTransit') return 0;
  const served = clamp01(position.progress ?? 0);
  const seconds = secondsToNextStop(position, served);
  if (seconds === null || seconds <= 0) return served;
  const share = clamp01((atMs - position.positionAtMs) / (seconds * 1000));
  const estimated = Math.min(served + (1 - served) * share, MAX_TRACKED_PROGRESS);
  return Math.max(served, estimated);
}

export const SNAP_AFTER_MS = 30_000;

function hasTickGap(lastTickMs: number, nowMs: number): boolean {
  return nowMs - lastTickMs > SNAP_AFTER_MS;
}

export function resumedAt({
  foregroundAtMs,
  lastTickMs,
  nowMs,
}: {
  foregroundAtMs: number;
  lastTickMs: number;
  nowMs: number;
}): number {
  return hasTickGap(lastTickMs, nowMs) ? Math.max(foregroundAtMs, nowMs) : foregroundAtMs;
}

export interface PlanStamp {
  atMs: number;
  pollAtMs: number;
}

export function shouldSnap(
  last: PlanStamp | undefined,
  { nowMs, pollAtMs, resumedAtMs }: { nowMs: number; pollAtMs: number; resumedAtMs: number },
): boolean {
  if (!last) return true;
  if (nowMs - last.atMs > SNAP_AFTER_MS) return true;
  if (last.atMs < resumedAtMs) return true;
  return pollAtMs !== last.pollAtMs && last.pollAtMs <= resumedAtMs;
}

export const FRESH_POLL_WAIT_MS = 3_000;

export function isAwaitingFreshPoll({
  pollAtMs,
  resumedAtMs,
  nowMs,
}: {
  pollAtMs: number;
  resumedAtMs: number;
  nowMs: number;
}): boolean {
  if (pollAtMs === 0 || pollAtMs > resumedAtMs) return false;
  return nowMs - resumedAtMs < FRESH_POLL_WAIT_MS;
}

export const NEW_TRIP_DROP_PT = STATION_ROW_HEIGHT * 2;

export const LEAP_PT = STATION_ROW_HEIGHT / 4;

export interface MarkerPlanState {
  displayed: number;
  target: number;
  debt: number;
  debtAtMs: number;
}

export interface MarkerPlan {
  top: number;
  glide: boolean;
  state: MarkerPlanState;
}

function gapBehindTarget(targetTop: number, drawnTop: number): number {
  return Math.max(0, targetTop - drawnTop);
}

function remainingDebt(debt: number, debtAtMs: number, nowMs: number, spreadMs: number): number {
  return debt * Math.max(0, 1 - (nowMs - debtAtMs) / spreadMs);
}

export function planMarker(
  state: MarkerPlanState | undefined,
  targetTop: number,
  nowMs: number,
  spreadMs: number,
  mayGlideBack = false,
): MarkerPlan {
  if (!state || state.displayed - targetTop >= NEW_TRIP_DROP_PT) {
    return {
      top: targetTop,
      glide: false,
      state: { displayed: targetTop, target: targetTop, debt: 0, debtAtMs: nowMs },
    };
  }
  if (mayGlideBack && targetTop < state.displayed) {
    return {
      top: targetTop,
      glide: true,
      state: { displayed: targetTop, target: targetTop, debt: 0, debtAtMs: nowMs },
    };
  }
  let { debt, debtAtMs } = state;
  if (targetTop - state.target > LEAP_PT) {
    const current = Math.max(
      state.displayed,
      state.target - remainingDebt(debt, debtAtMs, nowMs, spreadMs),
    );
    debt = gapBehindTarget(targetTop, current);
    debtAtMs = nowMs;
  }
  const top = Math.max(state.displayed, targetTop - remainingDebt(debt, debtAtMs, nowMs, spreadMs));
  return { top, glide: true, state: { displayed: top, target: targetTop, debt, debtAtMs } };
}

export const GLIDE_MS = 1000;

export const SLOW_AFTER_MS = 120_000;

export const FREEZE_AFTER_MS = 180_000;

export const PRE_DEPARTURE_CAP = 0.25;

export function trajectoryS(knots: readonly TrajectoryKnot[], atMs: number): number {
  const first = knots[0]!;
  if (atMs <= first.atMs) return first.s;
  for (let i = 1; i < knots.length; i++) {
    const a = knots[i - 1]!;
    const b = knots[i]!;
    if (atMs < b.atMs) return a.s + ((b.s - a.s) * (atMs - a.atMs)) / (b.atMs - a.atMs);
  }
  return knots[knots.length - 1]!.s;
}

export function agedOffsetMs(ageMs: number): number {
  if (ageMs <= SLOW_AFTER_MS) return ageMs;
  return SLOW_AFTER_MS + (Math.min(ageMs, FREEZE_AFTER_MS) - SLOW_AFTER_MS) / 2;
}

export interface MarkerTarget {
  s: number;
  dimmed: boolean;
  following: boolean;
  standing: boolean;
}

function ageSinceChecked(position: VehiclePosition, nowMs: number): number {
  return nowMs - position.checkedAtMs;
}

export function markerTarget(
  position: VehiclePosition,
  trajectory: readonly TrajectoryKnot[] | null,
  line: LineShape,
  serverNowMs: number,
): MarkerTarget {
  const glideEndMs = serverNowMs + GLIDE_MS;
  const ageMs = ageSinceChecked(position, glideEndMs);
  const atMs = position.checkedAtMs + agedOffsetMs(ageMs);
  const dimmed = ageMs > SLOW_AFTER_MS;
  const last = Math.max(0, line.lastStationIndex);
  const index = Math.min(position.stationIndex, last);
  if ((!line.isLoop && index >= last) || position.status === 'waitingToDepart') {
    return { s: index, dimmed, following: false, standing: true };
  }
  if (trajectory) {
    const reach = position.status === 'atStop' ? PRE_DEPARTURE_CAP : MAX_TRACKED_PROGRESS;
    const s = Math.min(Math.max(trajectoryS(trajectory, atMs), index), index + reach);
    return { s, dimmed, following: true, standing: false };
  }
  if (position.status === 'atStop') return { s: index, dimmed, following: false, standing: true };
  return { s: index + trackedProgress(position, atMs), dimmed, following: false, standing: false };
}

export const CHASE_SHARE = 0.4;

export function planTrajectoryMarker(
  state: MarkerPlanState | undefined,
  targetTop: number,
  nowMs: number,
): MarkerPlan {
  if (!state || state.displayed - targetTop >= NEW_TRIP_DROP_PT) {
    return {
      top: targetTop,
      glide: false,
      state: { displayed: targetTop, target: targetTop, debt: 0, debtAtMs: nowMs },
    };
  }
  const gap = targetTop - state.displayed;
  const top =
    gap <= 0
      ? state.displayed
      : gap <= LEAP_PT
        ? targetTop
        : state.displayed + Math.max(LEAP_PT, gap * CHASE_SHARE);
  return {
    top,
    glide: true,
    state: { displayed: top, target: targetTop, debt: gapBehindTarget(targetTop, top), debtAtMs: nowMs },
  };
}
