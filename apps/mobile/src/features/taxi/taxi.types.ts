import type { TAXI_REPORT_REASONS, TAXI_ROUTES } from './taxi.constants';

export type TaxiRoute = (typeof TAXI_ROUTES)[number];
export type TaxiReportReason = (typeof TAXI_REPORT_REASONS)[number];

export interface TaxiPlace {
  id: string | null;
  label: string;
}

export interface TaxiParticipant {
  uid: string;
  tag: string;
}

export interface TaxiPost {
  id: string;
  authorUid: string;
  authorTag: string;
  route: TaxiRoute;
  place: TaxiPlace;
  departFrom: number;
  departTo: number;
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

export interface TaxiSpot {
  id: string;
  label: string;
  campus: 'hssc' | 'nsc';
}

export type TaxiCreateRequest = {
  route: TaxiRoute;
  departFrom: number;
  departTo: number;
  note: string;
} & ({ place: { id: string; label: string } } | { placeText: string });

export interface TaxiReportRequest {
  postId: string;
  commentId: string | null;
  reason: TaxiReportReason;
  note: string;
}

export interface TaxiBoardFilters {
  hidePast: boolean;
  recruitingOnly: boolean;
  route: TaxiRoute | null;
  dateKey: string | null;
  placeLabel: string | null;
}

export type TaxiBoardRow =
  | { kind: 'header'; id: string; title: string }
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

export type TaxiRefusalOutcome = { kind: 'refused'; reason: string | null; message: string };
