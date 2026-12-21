import type { ActionType, Campus, I18nText, LatLng, PlaceKind } from '@skkuverse/shared';
import type { LayerLens } from './map-config.types';


export type MarkerTap =
  | { kind: 'skku_building'; placeId: string }
  | { kind: 'event'; placeId: string }
  | { kind: 'chip'; chipId: string }
  | { kind: 'bus_stop'; placeId: string; line?: { groupId: string; stationIndex: number } };

export type LocationAccuracy = 'exact' | 'area';

export type LineString = [LatLng, LatLng, ...LatLng[]];

export type LinearRing = [LatLng, LatLng, LatLng, LatLng, ...LatLng[]];

export interface OpeningWindow {
  startAt: string;
  endAt: string | null;
  label: I18nText | null;
}

export interface MarkerField {
  label: I18nText;
  value: I18nText;
}

export interface MarkerAction {
  id: string;
  label: I18nText;
  actionType: ActionType;
  actionValue: string;
  style?: 'primary' | 'secondary';
}

interface OverlayBase {
  id: string;
  layerId: string;
  campus: Campus;
  text: I18nText;
  subtitle: I18nText | null;
  hours: OpeningWindow[];
  fields: MarkerField[];
  actions: MarkerAction[];
  order: number;
  facets: Record<string, string[]>;
  orderByOption: Record<string, number>;
  tap: MarkerTap | null;
}

export type MapOverlay =
  | (OverlayBase & {
      kind: 'marker';
      lat: number;
      lng: number;
      pinPriority: number;
      locationAccuracy: LocationAccuracy;
    })
  | (OverlayBase & {
      kind: 'polygon';
      rings: [LinearRing, ...LinearRing[]];
    })
  | (OverlayBase & {
      kind: 'path';
      line: LineString;
    });

export type MarkerOverlay = Extract<MapOverlay, { kind: 'marker' }>;



export interface MapPlace {
  id: string;
  name: I18nText;
  coords: LatLng | null;
  layers: LayerLens;
}

export type FedPlaceKind = Extract<PlaceKind, 'bus_stop' | 'subway_station'>;
