import type { I18nText } from '@skkuverse/shared';

export const PLACE_KINDS = [
  'pub',
  'booth',
  'promo',
  'foodTruck',
  'goods',
  'facility',
  'stage',
  'etc',
] as const;
export type PlaceKind = (typeof PLACE_KINDS)[number];

export interface PlaceListItem {
  emoji: string | null;
  title: I18nText;
  description: I18nText | null;
}

export interface PlaceTableRow {
  label: I18nText;
  value: I18nText;
}

export type PlaceBlock =
  | { type: 'text'; id: string; title: I18nText | null; body: I18nText }
  | { type: 'list'; id: string; title: I18nText | null; items: PlaceListItem[] }
  | { type: 'table'; id: string; title: I18nText | null; rows: PlaceTableRow[] }
  | { type: 'image'; id: string; title: I18nText | null; url: string; caption: I18nText | null }
  | { type: 'notice'; id: string; title: I18nText | null; items: I18nText[] };

export type PlaceBlockType = PlaceBlock['type'];

export interface PlaceInstagramAction {
  type: 'instagram';
  id: string;
  label: I18nText;
  profileUrl: string;
  postUrl: string | null;
}

export interface PlaceLinkAction {
  type: 'link';
  id: string;
  label: I18nText;
  url: string;
}

export type PlaceAction = PlaceLinkAction | PlaceInstagramAction;

export interface PlaceDetail {
  placeId: string;
  kind: PlaceKind;
  org: I18nText | null;
  isUnion: boolean;
  locationLabel: I18nText | null;
  actions: PlaceAction[];
  blocks: PlaceBlock[];
}
