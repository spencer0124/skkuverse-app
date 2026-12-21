export const CAMPUSES = ['hssc', 'nsc'] as const;

export type Campus = (typeof CAMPUSES)[number];
