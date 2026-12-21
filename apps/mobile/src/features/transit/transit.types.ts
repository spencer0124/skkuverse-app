import type { ActionType, Campus, I18nText, LatLng, TransitGroupState } from '@skkuverse/shared';
import type { EntrySource } from '@/platform/analytics.rules';
import type { STOP_END } from './schedule/boarding-map.rules';
import type { ISO_WEEKDAYS } from './schedule/week.rules';
import type { SubwayLineMarker } from './subway/subway.types';

export type Hex6 = string;

export type TransitSheetRequest =
  | { kind: 'line'; groupId: string; source: EntrySource }
  | {
      kind: 'bus_stop';
      stopId: string;
      source: EntrySource;
      line?: { groupId: string; stationIndex: number };
    }
  | { kind: 'subway_station'; stationId: string; line?: string; source: EntrySource };
export type TransitSheetRequestOf<K extends TransitSheetRequest['kind']> = Extract<TransitSheetRequest, { kind: K }>;

export type BusGroupVisibility =
  | { type: 'always' }
  | { type: 'dateRange'; from: string; until: string };

export interface BusGroupCard {
  themeColor: Hex6;
  iconType: string;
  busTypeText: string;
}

export interface TransferLine {
  line: string;
  color: Hex6;
}

export interface RealtimeStation {
  index: number;
  name: string;
  subtitle?: string;
  stationNumber?: string;
  directionId?: string;
  isFirstStation: boolean;
  isLastStation: boolean;
  isRotationStation: boolean;
  isPassThrough: boolean;
  isAlightOnly: boolean;
  stopId?: string;
  transferLines: TransferLine[];
}

export interface RealtimeDirection {
  id: string;
  label: string;
  fromIndex: number;
  toIndex: number;
}

export interface RealtimeScreenConfig {
  liveEndpoint?: string;
  directions: RealtimeDirection[];
  refreshInterval: number;
  lastStationIndex: number;
  isLoop: boolean;
  hasPlates: boolean;
  hasLowFloor: boolean;
  stations: RealtimeStation[];
  features: Record<string, unknown>[];
}

export type StopAction = 'board' | 'alight';
export type StopTiming = 'scheduled' | 'estimated';

export interface SequenceStop {
  label: string;
  action: StopAction;
  timing: StopTiming;
  stopId?: string;
  detail?: string;
  note?: string;
}

export interface StopMapMarker {
  id: string;
  kind: 'subwayExit';
  label: string;
  number: number;
  coords: LatLng;
}

export type StopMapWalkEnds =
  | { from: typeof STOP_END; to: StopMapMarker['id'] }
  | { from: StopMapMarker['id']; to: typeof STOP_END };

export type StopMapPath = StopMapWalkEnds & {
  kind: 'walk';
  points: [LatLng, LatLng, ...LatLng[]];
};

export interface StopMap {
  markers: StopMapMarker[];
  paths: StopMapPath[];
}

interface BoardingStopBase {
  id: string;
  name: string;
  detail?: string;
  photoUrl?: string;
  streetViewUrl?: string;
  subwayStation?: { id: string; title: string };
}

export type BoardingStop = BoardingStopBase &
  ({ coords?: undefined; map?: undefined } | { coords: LatLng; map?: StopMap });

export type ServiceSelector = 'segmented' | 'chips';

export type RefreshTarget = 'traffic' | 'crowding';

export interface ServiceRefresh {
  targets: RefreshTarget[];
  intervalSec: number;
}

export interface BusService {
  serviceId: string;
  label: string;
  endpoint: string;
  stopSequences?: Record<string, SequenceStop[]>;
  refresh?: ServiceRefresh;
}

export interface RouteBadge {
  id: string;
  label: string;
  color: Hex6;
}

export interface ScheduleScreenConfig {
  services: BusService[];
  defaultServiceId?: string;
  serviceSelector: ServiceSelector;
  stops: BoardingStop[];
  routeBadges: RouteBadge[];
  features: Record<string, unknown>[];
}


interface BusGroupBase {
  id: string;
  label: string;
  visibility: BusGroupVisibility;
  card: BusGroupCard;
}

export interface RealtimeBusGroup extends BusGroupBase {
  screenType: 'realtime';
  screen: RealtimeScreenConfig;
}

export interface ScheduleBusGroup extends BusGroupBase {
  screenType: 'schedule';
  screen: ScheduleScreenConfig;
}

export type BusGroup = RealtimeBusGroup | ScheduleBusGroup;

export type LiveOperation = 'running' | 'ended' | 'noData';

export type ArrivalStatus = 'arriving' | 'enRoute' | 'waitingToDepart' | 'scheduled' | 'unknown';

export type CallBasis = 'provider' | 'estimate' | 'timetable' | 'unknown';

export interface LiveArrival {
  status: ArrivalStatus;
  expectedArrivalAtMs: number | null;
  stopsAway: number | null;
  isLastRun: boolean;
  vehicleId: string | null;
  providerText: string | null;
}

export interface LiveStation {
  stationIndex: number;
  operation: LiveOperation;
  arrivals: LiveArrival[];
}

export type RealtimeCrowding = 'relaxed' | 'normal' | 'crowded';

export type VehicleStatus = 'inTransit' | 'atStop' | 'waitingToDepart';

export interface VehiclePosition {
  stationIndex: number;
  status: VehicleStatus;
  progress: number | null;
  sectionMeters: number | null;
  nextStationAtMs: number | null;
  positionAtMs: number;
  checkedAtMs: number;
}

export interface TrajectoryKnot {
  atMs: number;
  s: number;
}

export interface LiveVehicle {
  id: string;
  plateNumber: string | null;
  crowding: RealtimeCrowding | null;
  isLowFloor: boolean | null;
  position: VehiclePosition | null;
  trajectory: TrajectoryKnot[] | null;
}

export interface LiveGroup {
  groupId: string;
  updatedAtMs: number | null;
  operation: LiveOperation;
  vehicles: LiveVehicle[];
  stations: LiveStation[];
  serverNowMs?: number;
}


export interface BusStop {
  id: string;
  name: I18nText;
  coords: LatLng | null;
  campus: Campus | null;
  routes: BusStopRoute[];
}

export type BusStopRoute =
  | {
      kind: 'live';
      groupId: string;
      label: I18nText;
      stationIndex: number;
      towards: I18nText | null;
      action: StopAction;
    }
  | {
      kind: 'timetable';
      groupId: string;
      label: I18nText;
      serviceId: string;
      routeType: string;
      action: StopAction;
    };

export interface LineStation {
  station: RealtimeStation;
  stopId: string | null;
  name: I18nText | null;
  coords: LatLng | null;
  campus: Campus | null;
  towards: I18nText | null;
}

export type TimetableOperation = 'running' | 'suspended' | 'noData';

export interface TimetableRun {
  runDepartureAtMs: number;
  atMs: number | null;
  isEstimate: boolean;
  isLastRun: boolean;
}

interface StopRouteBase {
  groupId: string;
  label: string;
  action: StopAction;
}

export type StopRoute =
  | (StopRouteBase & {
      kind: 'live';
      stationIndex: number;
      towards: string | null;
      direction: { id: string; label: string } | null;
      operation: LiveOperation;
      updatedAtMs: number | null;
      vehicles: LiveVehicle[];
      arrivals: LiveArrival[];
    })
  | (StopRouteBase & {
      kind: 'timetable';
      serviceId: string;
      routeType: string;
      operation: TimetableOperation;
      runs: TimetableRun[];
    });

export interface StopArrivals {
  stop: {
    id: string;
    name: string;
    coords: LatLng | null;
  };
  routes: StopRoute[];
  serverNowMs?: number;
}


export interface LinkAction {
  actionType: ActionType;
  actionValue: string;
}

export type ScheduleNoticeStyle = 'info' | 'warning' | 'ai';

export interface ScheduleNotice {
  style: ScheduleNoticeStyle;
  text: string;
  source: string;
  link?: LinkAction;
}

export type EtaSource = 'live' | 'frozen' | 'predicted' | 'unknown';

export type ScheduleCrowding = 'unknown' | 'spacious' | 'crowded' | 'full';

export interface ScheduleEntry {
  index: number;
  time: string;
  routeType: string;
  busCount: number;
  notes?: string;
  stopTimes?: [time: string, ...(string | null)[]];
  eta?: { source: EtaSource; updatedAt: string };
  crowding: ScheduleCrowding;
}

export type IsoWeekday = (typeof ISO_WEEKDAYS)[number];

export interface DaySchedule {
  date: string;
  dayOfWeek: IsoWeekday;
  display: string;
  label?: string;
  notices: ScheduleNotice[];
  schedule: ScheduleEntry[];
}

export interface SmartSchedule {
  serviceId: string;
  status: string;
  from?: string;
  selectedDate?: string;
  days: DaySchedule[];
  resumeDate?: string;
  message?: string;
}

export interface TransitIcon {
  type: string;
  color: string;
  text: string;
}

export interface TransitLine {
  code: string;
  name: string;
  color: Hex6;
  marker: SubwayLineMarker;
}

export interface TransitItemBase {
  id: string;
  title: string;
  subtitle: string | null;
  action: LinkAction;
}

export type TransitRowItem =
  | (TransitItemBase & { kind: 'bus'; groupId: string; icon: TransitIcon; mark?: string })
  | (TransitItemBase & { kind: 'subway'; stationId: string; lines: TransitLine[] })
  | (TransitItemBase & { kind: 'link'; icon: TransitIcon });

export interface TransitGroup {
  kind: 'group';
  id: string;
  title: string;
  subtitle: string | null;
  icon: TransitIcon;
  initialState: TransitGroupState;
  items: [TransitRowItem, ...TransitRowItem[]];
}

export type TransitItem = TransitRowItem | TransitGroup;

export type TransitItemKind = TransitItem['kind'];

export interface TransitSection {
  type: 'item_list';
  id: string;
  title: string | null;
  campus: Campus | null;
  items: [TransitItem, ...TransitItem[]];
}

export interface TransitLayout {
  version: number;
  sections: TransitSection[];
}
