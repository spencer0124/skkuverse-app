import type { Campus } from '@skkuverse/shared';

export type CampusSuggestionVariant = 'switch' | 'show';

export interface CampusSuggestion {
  campus: Campus;
  label: string;
  variant: CampusSuggestionVariant;
}

export type DismissedSuggestionKey = `${Campus}:${CampusSuggestionVariant}`;
