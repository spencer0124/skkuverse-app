import type { ActionType } from '@skkuverse/shared';

export interface PlaceAction {
  actionType: ActionType;
  actionValue: string;
}

export interface RideExpansion {
  isExpanded: (index: number) => boolean;
  toggle: (index: number) => void;
}

export interface RoutePlace {
  name: string;
  action?: PlaceAction;
}

export interface BoardCall {
  isHeadwayGuess: boolean;
  isLastRun: boolean;
}

export interface UpcomingCall extends BoardCall {
  at: number;
}

interface LegBase {
  from: RoutePlace;
  to: RoutePlace;
  startAt: number;
  endAt: number;
  durationSec: number;
  label: string;
  icon: string;
  color?: string;
}

export type RouteLeg =
  | (LegBase & { kind: 'walk' })
  | (LegBase & { kind: 'transfer' })
  | (LegBase & {
      kind: 'ride';
      board: BoardCall;
      upcoming: UpcomingCall[];
      stops: RoutePlace[] | null;
      isRail: boolean;
    })
  | (LegBase & { kind: 'other' });

export type NotRunningReason = 'ended' | 'notStarted' | 'unavailable';

export interface RouteWarning {
  code: string;
  message: string;
}

interface OptionBase {
  id: string;
  name: string;
  warnings: RouteWarning[];
}

export type RouteOption =
  | (OptionBase & {
      status: 'running';
      leaveAt: number;
      arriveAt: number;
      legs: [RouteLeg, ...RouteLeg[]];
    })
  | (OptionBase & {
      status: 'notRunning';
      reason: NotRunningReason;
      nextServiceAt?: number;
    });

export type RunningOption = Extract<RouteOption, { status: 'running' }>;
export type NotRunningOption = Extract<RouteOption, { status: 'notRunning' }>;

export interface CampusRoute {
  id: string;
  name: string;
  options: RouteOption[];
}

export interface CampusRoutesAnswer {
  routes: CampusRoute[];
  serverNowMs?: number;
  receivedAtMs: number;
}

export interface BarSegmentView {
  minutes: number;
  color?: string;
}

export interface RunView {
  text: string;
  isLastRun: boolean;
}

export type RideTimingView =
  | { kind: 'upcoming'; runs: RunView[] }
  | { kind: 'planned'; board: RunView };

export type RideGlyph = 'train' | 'bus' | 'generic';

export interface RideView {
  label: string;
  glyph: RideGlyph;
  color?: string;
  board: RoutePlace;
  alight: RoutePlace;
  timing: RideTimingView;
  stopsSummary: string | null;
  stops: RoutePlace[];
}

export type TimelineItemView =
  | { kind: 'start'; place: RoutePlace }
  | {
      kind: 'step';
      emoji: string;
      text: string;
    }
  | ({ kind: 'ride' } & RideView)
  | { kind: 'end'; place: RoutePlace };

export type OptionView =
  | {
      id: string;
      status: 'running';
      name: string;
      minutes: number;
      leave: string;
      warnings: string[];
      bar: BarSegmentView[];
      timeline: TimelineItemView[];
    }
  | {
      id: string;
      status: 'notRunning';
      name: string;
      statusLine: string;
      warnings: string[];
    };
