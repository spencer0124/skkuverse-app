import type { Campus } from '@skkuverse/shared';
import type { MapChipList, MapLayerDef } from '../map-config.types';
import type { MapOverlay } from '../overlay.types';
import { isLayerVisible, type LayerVisibilityInputs } from '../layers.rules';

export interface VisibleOverlaysInput {
  markers: readonly MapOverlay[];
  layers: readonly MapLayerDef[];
  state: LayerVisibilityInputs;
  now: number;
}

export function selectVisibleOverlays({
  markers,
  layers,
  state,
  now,
}: VisibleOverlaysInput): MapOverlay[] {
  const visible = new Set<string>();
  for (const layer of layers) {
    if (isLayerVisible(layer, state, now)) visible.add(layer.id);
  }
  if (visible.size === 0) return [];
  return markers.filter(
    (m) => m.tap !== null && m.tap.kind !== 'chip' && visible.has(m.layerId),
  );
}

export interface EventListShownInput {
  chipServed: boolean;
  overlays: readonly MapOverlay[];
  listed: readonly MapOverlay[];
  campus: Campus;
}

function eventCampusOf(overlays: readonly MapOverlay[]): Campus | undefined {
  return overlays[0]?.campus;
}

export function isEventListShown({ chipServed, overlays, listed, campus }: EventListShownInput): boolean {
  return chipServed && listed.length > 0 && eventCampusOf(overlays) === campus;
}

function compareByCodeUnit(a: string, b: string): number {
  return a < b ? -1 : a > b ? 1 : 0;
}

function byId(a: MapOverlay, b: MapOverlay): number {
  return compareByCodeUnit(a.id, b.id);
}

export function sortPlaces(markers: readonly MapOverlay[]): MapOverlay[] {
  return [...markers].sort((a, b) => {
    if (a.order !== b.order) return a.order - b.order;
    return byId(a, b);
  });
}

export type FacetSelection = Readonly<Record<string, readonly string[]>>;

export function defaultFacetSelection(list: MapChipList, now: number): FacetSelection {
  const out: Record<string, readonly string[]> = {};
  for (const facet of list.facets) {
    if (facet.select === 'optional') {
      out[facet.id] = facet.options.map((o) => o.id);
      continue;
    }
    const timed = facet.options.flatMap((option) =>
      option.window
        ? [{ id: option.id, start: Date.parse(option.window.startAt), end: Date.parse(option.window.endAt) }]
        : [],
    );
    const current = timed.find((o) => now >= o.start && now < o.end);
    const next = [...timed].filter((o) => o.start > now).sort((a, b) => a.start - b.start)[0];
    const last = [...timed].sort((a, b) => b.end - a.end)[0];
    const pick = (current ?? next ?? last)?.id ?? facet.options[0]?.id;
    out[facet.id] = pick ? [pick] : [];
  }
  return out;
}

export function isWholeFacet(facet: MapChipList['facets'][number], held: readonly string[] | undefined): boolean {
  return held !== undefined && facet.options.every((o) => held.includes(o.id));
}

export function toggleChecklist(
  facet: MapChipList['facets'][number],
  held: readonly string[],
  optionId: string | null,
): readonly string[] {
  const all = facet.options.map((o) => o.id);
  if (optionId === null) return all;
  if (isWholeFacet(facet, held)) return [optionId];
  const toggled = held.includes(optionId) ? held.filter((id) => id !== optionId) : [...held, optionId];
  return toggled.length === 0 ? all : all.filter((id) => toggled.includes(id));
}

export function isFacetNarrowed(facet: MapChipList['facets'][number], held: readonly string[]): boolean {
  return facet.select === 'required' || !isWholeFacet(facet, held);
}

export function filterByFacets(
  places: readonly MapOverlay[],
  list: MapChipList,
  selection: FacetSelection,
): MapOverlay[] {
  const active = list.facets.flatMap((facet) => {
    const held = selection[facet.id];
    if (!held || held.length === 0 || isWholeFacet(facet, held)) return [];
    return [[facet.id, held] as const];
  });
  if (active.length === 0) return [...places];
  return places.filter((place) =>
    active.every(([facetId, held]) => (place.facets[facetId] ?? []).some((o) => held.includes(o))),
  );
}

export function sortForList(
  places: readonly MapOverlay[],
  list: MapChipList,
  selection: FacetSelection,
): MapOverlay[] {
  if (list.sort.key === 'title') {
    return [...places].sort((a, b) => compareByCodeUnit(a.text.ko, b.text.ko) || byId(a, b));
  }
  const scope = list.sort.scopeFacetId;
  const held = scope ? (selection[scope] ?? []) : [];
  if (!scope || held.length === 0) {
    return [...places].sort((a, b) => a.order - b.order || byId(a, b));
  }
  const rankOf = (p: MapOverlay): [number, number] => {
    const mine = p.facets[scope] ?? [];
    const at = held.findIndex((o) => mine.includes(o));
    if (at < 0) return [held.length, p.order];
    return [at, p.orderByOption[held[at]!] ?? p.order];
  };
  return [...places].sort((a, b) => {
    const [ga, oa] = rankOf(a);
    const [gb, ob] = rankOf(b);
    return ga - gb || oa - ob || byId(a, b);
  });
}
