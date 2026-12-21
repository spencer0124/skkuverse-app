import type {
  PlaceAction,
  PlaceBlock,
  PlaceBlockType,
  PlaceDetail,
  PlaceInstagramAction,
} from './place-detail.types';
import type { ActionType, I18nText } from '@skkuverse/shared';
import type { MapOverlay, MarkerAction } from '../overlay.types';

export type PlaceSectionKey = 'facts' | 'blocks';

export function placeSections(detail: PlaceDetail | null): PlaceSectionKey[] {
  const sections: PlaceSectionKey[] = ['facts'];
  if (detail !== null && detail.blocks.length > 0) sections.push('blocks');
  return sections;
}

const HIGHLIGHT_TYPES: readonly PlaceBlockType[] = ['list', 'table'];

export const HIGHLIGHT_MAX: Readonly<Record<'list' | 'table', number>> = { list: 3, table: 1 };

export function highlightBlock(blocks: readonly PlaceBlock[]): PlaceBlock | null {
  return blocks.find((block) => HIGHLIGHT_TYPES.includes(block.type)) ?? null;
}

export interface PlaceImage {
  id: string;
  url: string;
  caption: I18nText | null;
}

export type PlaceBodyItem =
  | { type: 'block'; id: string; block: PlaceBlock }
  | { type: 'gallery'; id: string; images: PlaceImage[] };

export function placeBody(blocks: readonly PlaceBlock[]): PlaceBodyItem[] {
  const items: PlaceBodyItem[] = [];
  for (const block of blocks) {
    if (block.type !== 'image') {
      items.push({ type: 'block', id: block.id, block });
      continue;
    }
    const image: PlaceImage = { id: block.id, url: block.url, caption: block.caption };
    const last = items[items.length - 1];
    if (last?.type === 'gallery') last.images.push(image);
    else items.push({ type: 'gallery', id: block.id, images: [image] });
  }
  return items;
}

type PlaceGalleryItem = Extract<PlaceBodyItem, { type: 'gallery' }>;

export function splitHero(blocks: readonly PlaceBlock[]): { hero: PlaceGalleryItem | null; rest: PlaceBodyItem[] } {
  const body = placeBody(blocks);
  const hero = body.find((item): item is PlaceGalleryItem => item.type === 'gallery') ?? null;
  return { hero, rest: body.filter((item) => item !== hero) };
}

export const NAVIGABLE_ACTION_TYPES: ReadonlySet<ActionType> = new Set([
  'route',
  'webview',
  'external',
  'miniapp',
]);

export function soleInstagram(
  actions: readonly MarkerAction[],
  detailActions: readonly PlaceAction[],
): PlaceInstagramAction | null {
  if (actions.some((a) => NAVIGABLE_ACTION_TYPES.has(a.actionType))) return null;
  if (detailActions.some((a) => a.type !== 'instagram')) return null;
  return detailActions.find((a): a is PlaceInstagramAction => a.type === 'instagram') ?? null;
}

export const SOLO_IMAGE_DEFAULT_ASPECT = 4 / 5;

export function soloImageSize(
  aspect: number,
  maxWidth: number,
  maxHeight: number,
): { width: number; height: number } {
  const ratio = Number.isFinite(aspect) && aspect > 0 ? aspect : SOLO_IMAGE_DEFAULT_ASPECT;
  const width = Math.min(maxWidth, maxHeight * ratio);
  return { width, height: width / ratio };
}

export function placeSheetOpensTall(place: MapOverlay | null): boolean {
  return place?.kind === 'marker' && place.locationAccuracy === 'area';
}
