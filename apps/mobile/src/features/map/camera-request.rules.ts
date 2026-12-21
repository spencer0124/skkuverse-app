import type { Campus } from '@skkuverse/shared';
import type { CampusSuggestion, DismissedSuggestionKey } from './campus-proximity.types';
import type { MapTabId } from './map-config.types';
import type { MapCameraSnapshot } from './sheet-stack.types';
import { EXPLICIT_CAMERA_RESULT_WINDOW_MS } from './camera.constants';

export type CameraRequestKind = 'locate' | 'chip' | 'sheet' | 'launch';

export interface CameraRequest {
  kind: CameraRequestKind;
  at: number;
}

type PaddingEvent = { type: 'padding'; tab: MapTabId; top: { camera: MapCameraSnapshot | null } | null; at: number };

export type CameraRequestEvent =
  | { type: 'raise'; kind: CameraRequestKind; at: number }
  | { type: 'cancel' }
  | PaddingEvent
  | { type: 'settle'; pending: CameraRequest | null };

function isFreshSheetPush(pending: CameraRequest | null, { tab, top }: PaddingEvent): boolean {
  return tab === 'map' && pending === null && top !== null && top.camera === null;
}

export function reduceCameraRequest(pending: CameraRequest | null, event: CameraRequestEvent): CameraRequest | null {
  switch (event.type) {
    case 'raise':
      return { kind: event.kind, at: event.at };
    case 'cancel':
      return null;
    case 'padding':
      return isFreshSheetPush(pending, event) ? { kind: 'sheet', at: event.at } : pending;
    case 'settle':
      return event.pending;
  }
}

export type CameraIdleDecision =
  | { kind: 'agree' }
  | { kind: 'switch'; campus: Campus }
  | { kind: 'show'; suggestion: CampusSuggestion }
  | { kind: 'none' };

export interface CameraIdleOutcome {
  decision: CameraIdleDecision;
  pending: CameraRequest | null;
}

export interface DecideCameraIdleInputs {
  tab: MapTabId;
  resolved: CampusSuggestion | null;
  request: CameraRequest | null;
  now: number;
  silenced: boolean;
  dismissedKey: DismissedSuggestionKey | null;
}

export function decideCameraIdle({
  tab,
  resolved,
  request,
  now,
  silenced,
  dismissedKey,
}: DecideCameraIdleInputs): CameraIdleOutcome {
  if (tab !== 'map') return { decision: { kind: 'none' }, pending: request };

  const explicit = request !== null && now - request.at < EXPLICIT_CAMERA_RESULT_WINDOW_MS ? request : null;

  if (resolved === null) return { decision: { kind: 'agree' }, pending: explicit };

  if (explicit) {
    if (explicit.kind === 'sheet') return { decision: { kind: 'none' }, pending: null };
    if (resolved.variant === 'switch') return { decision: { kind: 'switch', campus: resolved.campus }, pending: null };
    return { decision: { kind: 'show', suggestion: resolved }, pending: null };
  }

  if (silenced || dismissedKey === `${resolved.campus}:${resolved.variant}`) {
    return { decision: { kind: 'none' }, pending: null };
  }
  return { decision: { kind: 'show', suggestion: resolved }, pending: null };
}

export type RestoreDecision =
  | { kind: 'skip' }
  | { kind: 'move'; request: 'sheet' | null };

export interface DecideRestoreInputs {
  tab: MapTabId;
  resolved: CampusSuggestion | null;
  request: CameraRequest | null;
  now: number;
}

export function decideRestore({ tab, resolved, request, now }: DecideRestoreInputs): RestoreDecision {
  const explicitPending =
    request !== null && request.kind !== 'sheet' && now - request.at < EXPLICIT_CAMERA_RESULT_WINDOW_MS;
  if (explicitPending) return { kind: 'skip' };
  const settleCanRaiseCard = tab === 'map' && resolved !== null;
  return { kind: 'move', request: settleCanRaiseCard ? 'sheet' : null };
}
