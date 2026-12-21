import type { BgColorName } from '@skkuverse/shared';

export const SCALE_FEEDBACK_DEPTH = 2;
export const SCALE_FEEDBACK_WIDTH_DIVISOR = 4;
export const SCALE_FEEDBACK_MIN_BASIS = 24;

export function calculateScaleFeedback(width: number, height: number): number {
  'worklet';
  const basis = Math.max(height, width / SCALE_FEEDBACK_WIDTH_DIVISOR, SCALE_FEEDBACK_MIN_BASIS);
  return basis > 0 ? (basis - SCALE_FEEDBACK_DEPTH) / basis : 1;
}

export const CARD_PRESS_SCALE = 0.94;
export const CARD_PRESS_SCALE_DURATION = 280;
export const CARD_PRESS_FILL_DURATION = 180;
export const CARD_PRESS_FILL: BgColorName = 'neutralWeakPressed';

export type PressableBgToken = {
  [N in BgColorName]: `${N}Pressed` extends BgColorName ? N : never;
}[BgColorName];

export function pressedBgToken(token: PressableBgToken): BgColorName {
  return `${token}Pressed` as BgColorName;
}

export type PressFeedbackKind = 'both' | 'color' | 'scale' | 'none';

export type ScaleScope = 'self' | 'content';

export interface PressFeedbackInput {
  feedback: PressFeedbackKind;
  hasSurface: boolean;
  disabled: boolean;
  loading: boolean;
  reducedMotion: boolean;
  insideScalingPressable: boolean;
}

export interface PressFeedbackPolicy {
  color: boolean;
  scale: boolean;
}

export function resolvePressFeedback(input: PressFeedbackInput): PressFeedbackPolicy {
  if (input.disabled || input.loading || input.feedback === 'none') {
    return { color: false, scale: false };
  }
  return {
    color: input.hasSurface && (input.feedback === 'both' || input.feedback === 'color'),
    scale:
      (input.feedback === 'both' || input.feedback === 'scale') &&
      !input.reducedMotion &&
      !input.insideScalingPressable,
  };
}

export function heldBgToken(
  bg: PressableBgToken | undefined,
  policy: PressFeedbackPolicy,
): BgColorName | undefined {
  if (bg === undefined) return undefined;
  return policy.color ? pressedBgToken(bg) : bg;
}

export function scopeScales(input: Omit<PressFeedbackInput, 'disabled' | 'loading'>): boolean {
  return (
    input.insideScalingPressable ||
    resolvePressFeedback({ ...input, disabled: false, loading: false }).scale
  );
}
