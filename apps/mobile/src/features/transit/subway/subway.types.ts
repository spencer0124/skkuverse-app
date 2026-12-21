import type { Campus, LatLng, SubwayDirectionKey } from '@skkuverse/shared';
import type { ArrivalStatus, CallBasis } from '../transit.types';

export type Hex6 = string;

export interface SubwayTrain {
  trainNo: string;
  headsign: string;
  isExpress: boolean;
  arrivalAt: number;
  basis: CallBasis;
  status: ArrivalStatus;
  stopsAway: number | null;
  isFirstRun: boolean;
  isLastRun: boolean;
  onTrack: boolean;
}

export interface SubwayDirection {
  direction: SubwayDirectionKey;
  name: string;
  nextStationName: string | null;
  trains: SubwayTrain[];
}

export interface SubwayLineMarker {
  text: string;
  color: Hex6;
}

export interface SubwayLine {
  code: string;
  name: string;
  color: Hex6;
  marker: SubwayLineMarker;
}

export interface SubwayLineArrivals {
  line: SubwayLine;
  directions: SubwayDirection[];
}

export interface SubwayArrivals {
  stationId: string;
  stationName: string;
  coords: LatLng | null;
  lines: SubwayLineArrivals[];
}

export interface SubwayStation {
  id: string;
  title: string;
  campus: Campus | null;
  lines: SubwayLine[];
  coords: LatLng | null;
}

export interface SubwayArrivalsMeta {
  serverNowMs?: number;
}

export interface SubwayArrivalsAnswer extends SubwayArrivals, SubwayArrivalsMeta {
  receivedAtMs: number;
}
