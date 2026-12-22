import type { TAXI_REPORT_REASONS, TAXI_STATUS_LABELS } from './taxi.constants';

export type TaxiReportReason = (typeof TAXI_REPORT_REASONS)[number];

export type TaxiCallable =
  | 'createTaxiPost'
  | 'joinTaxiPost'
  | 'leaveTaxiPost'
  | 'removeTaxiParticipant'
  | 'setTaxiPostClosed'
  | 'addTaxiComment'
  | 'deleteTaxiComment'
  | 'reportTaxi';

export interface TaxiServedPlace {
  id: string;
  label: string;
}

export interface TaxiPlaceChoice {
  group: string;
  label: string | null;
}

export interface TaxiPlace extends TaxiPlaceChoice {
  detail: string;
}

export type TaxiPlacesStatus = 'loading' | 'error' | 'ready';

export type TaxiPlaceRequest = { group: string; label: string; detail: string } | { group: string; detail: string };

export interface TaxiParticipant {
  uid: string;
  tag: string;
}

export interface TaxiPost {
  id: string;
  authorUid: string;
  authorTag: string;
  from: TaxiPlace;
  to: TaxiPlace;
  departAt: number;
  note: string;
  participantUids: string[];
  participants: TaxiParticipant[];
  closedByAuthor: boolean;
  commentCount: number;
}

export interface TaxiComment {
  id: string;
  authorUid: string | null;
  authorTag: string;
  text: string;
  deleted: boolean;
  createdAt: number;
}

export interface TaxiStatus {
  isPast: boolean;
  isComplete: boolean;
}

export type TaxiStatusKind = keyof typeof TAXI_STATUS_LABELS;

export interface TaxiCreateRequest {
  from: TaxiPlaceRequest;
  to: TaxiPlaceRequest;
  departAt: number;
  note: string;
}

export interface TaxiReportRequest {
  postId: string;
  commentId: string | null;
  reason: TaxiReportReason;
  note: string;
}

export type TaxiBoardTab = 'find' | 'history';

export interface TaxiBoardFilters {
  recruitingOnly: boolean;
  fromChoice: TaxiPlaceChoice | null;
  toChoice: TaxiPlaceChoice | null;
  dateKey: string | null;
}

export type TaxiBoardRow =
  | { kind: 'header'; id: string; title: string }
  | { kind: 'divider'; id: string }
  | { kind: 'post'; id: string; post: TaxiPost };

export type TaxiCommentRow =
  | { kind: 'deleted'; id: string }
  | {
      kind: 'text';
      id: string;
      tag: string;
      text: string;
      createdAt: number;
      isPostAuthor: boolean;
      isMine: boolean;
    };

export interface TaxiAccess {
  role: 'author' | 'participant' | 'visitor';
  canJoin: boolean;
  canLeave: boolean;
  canRemoveParticipants: boolean;
  canToggleClosed: boolean;
  canDelete: boolean;
  canComment: boolean;
  canReport: boolean;
}
