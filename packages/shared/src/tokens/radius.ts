const scale = {
  r0_5: 2,
  r1: 4,
  r1_5: 6,
  r2: 8,
  r2_5: 10,
  r3: 12,
  r3_5: 14,
  r4: 16,
  r5: 20,
  r6: 24,
  full: 9999,
} as const;

export type SdsRadiusStep = keyof typeof scale;

export const SDS_RADIUS_STEPS = Object.keys(scale) as readonly SdsRadiusStep[];

export const SdsRadius = {
  ...scale,
  /** @deprecated Use `r1`. */
  xs: scale.r1,
  /** @deprecated Use `r2`. */
  sm: scale.r2,
  /** @deprecated Use `r3`. */
  md: scale.r3,
  /** @deprecated Use `r3_5`. */
  lg: scale.r3_5,
  /** @deprecated Use `r4`. */
  xl: scale.r4,
} as const;
