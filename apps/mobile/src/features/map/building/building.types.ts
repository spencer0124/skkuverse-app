import type { Campus, LocalizedText } from '@skkuverse/shared';
import type { MapTabId } from '../map-config.types';
import type { FACILITY_KINDS } from './building.constants';

export type FacilityKind = (typeof FACILITY_KINDS)[number];

export type FacilityIconKind = Exclude<FacilityKind, 'other'>;

export interface BuildingImage {
  url: string;
  filename: string;
}

export interface Accessibility {
  elevator: boolean;
  toilet: boolean;
}

export interface Building {
  skkuId: number;
  buildNo?: string;
  displayNo?: string;
  type: string;
  campus: Campus;
  campusLabel: string;
  name: LocalizedText;
  description?: LocalizedText;
  lat: number;
  lng: number;
  image?: BuildingImage;
  accessibility?: Accessibility;
  attachments: unknown[];
}

export interface FloorSpace {
  spaceCd: string;
  name: LocalizedText;
  conspaceCd?: string;
}

export interface FloorInfo {
  floor: LocalizedText;
  departments: string[];
  spaces: FloorSpace[];
}

export interface BuildingFacility {
  id: string;
  kind: FacilityKind;
  label: LocalizedText;
  name: LocalizedText;
  floor: string | null;
  spaceCd: string | null;
}

export interface BuildingConnection {
  targetSkkuId: number;
  targetBuildNo?: string;
  targetDisplayNo?: string;
  targetName: LocalizedText;
  fromFloor: LocalizedText;
  toFloor: LocalizedText;
}

export interface BuildingDetail {
  building: Building;
  floors: FloorInfo[];
  connections: BuildingConnection[];
  facilities: BuildingFacility[];
}

export interface SearchSpaceItem {
  spaceCd: string;
  name: LocalizedText;
  floor: LocalizedText;
}

export interface SearchFacilityHit {
  id: string;
  kind: FacilityKind;
  label: LocalizedText;
  name: LocalizedText;
  floor: LocalizedText;
  spaceCd: string | null;
}

export interface SpaceGroup {
  skkuId?: number;
  buildNo: string;
  displayNo?: string;
  campus: Campus | null;
  campusLabel: string;
  buildingName: LocalizedText;
  items: SearchSpaceItem[];
}

export interface CampusCounts {
  hssc: number;
  nsc: number;
  total: number;
}

export interface SearchCounts {
  building: CampusCounts;
  space: CampusCounts;
}

export interface BuildingSearchResult {
  keyword: string;
  buildingCount: number;
  spaceCount: number;
  facilityCount: number;
  buildings: Building[];
  spaces: SpaceGroup[];
  facilities: SearchFacilityHit[];
  counts: SearchCounts;
}

export interface MapNavPayload {
  kind: 'building';
  skkuId: number;
  highlightFloor?: string;
  highlightSpaceCd?: string;
  tab: MapTabId;
}
