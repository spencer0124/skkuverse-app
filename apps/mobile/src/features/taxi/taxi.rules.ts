import { KST_OFFSET_MS, msIntoKstDay } from '@skkuverse/shared';
import { COMMENT_MAX, MAX_PARTICIPANTS, OTHER_PLACE_GROUP, OTHER_PLACE_LABEL, PLACE_DETAIL_MAX } from './taxi.constants';
import type {
  TaxiAccess,
  TaxiCallable,
  TaxiComment,
  TaxiCommentRow,
  TaxiPlace,
  TaxiPlaceChoice,
  TaxiPlacesStatus,
  TaxiPost,
  TaxiServedPlace,
  TaxiStatus,
  TaxiStatusKind,
} from './taxi.types';

const LINE_BREAK = /[\n\v\f\r\u0085\u2028\u2029]/;
const LINE_BREAKS = /[\n\v\f\r\u0085\u2028\u2029]+/g;

export function codePointLength(value: string): number {
  return Array.from(value).length;
}

export function clampCodePoints(value: string, max: number): string {
  const points = Array.from(value);
  return points.length <= max ? value : points.slice(0, max).join('');
}

export function hasLineBreak(value: string): boolean {
  return LINE_BREAK.test(value);
}

export function toSingleLine(value: string): string {
  return value.replace(LINE_BREAKS, ' ');
}

export const OTHER_CHOICE: TaxiPlaceChoice = { group: OTHER_PLACE_GROUP, label: null };

export function toPlaceChoices(served: readonly TaxiServedPlace[] | undefined): TaxiPlaceChoice[] {
  return [...(served ?? []).map(({ id, label }): TaxiPlaceChoice => ({ group: id, label })), OTHER_CHOICE];
}

export function toPlacesStatus(query: { data?: unknown; isError: boolean }): TaxiPlacesStatus {
  if (query.data !== undefined) return 'ready';
  return query.isError ? 'error' : 'loading';
}

export function toChoiceLabel(choice: TaxiPlaceChoice): string {
  return choice.label ?? OTHER_PLACE_LABEL;
}

export function isPlaceDetailValid(detail: string): boolean {
  const trimmed = detail.trim();
  const length = codePointLength(trimmed);
  return length >= 1 && length <= PLACE_DETAIL_MAX && !hasLineBreak(trimmed);
}

export function toPlaceText(place: TaxiPlace): string {
  return place.label === null ? place.detail : `${place.label} ${place.detail}`;
}

export function showsTaxiSignIn({ isAnonymous, uid }: { isAnonymous: boolean; uid: string | null }): boolean {
  return isAnonymous || uid === null;
}

export function decideTaxiStatus(post: Pick<TaxiPost, 'departAt' | 'closedByAuthor' | 'participantUids'>, now: number): TaxiStatus {
  return {
    isPast: post.departAt < now,
    isComplete: post.closedByAuthor || post.participantUids.length >= MAX_PARTICIPANTS,
  };
}

export function isRecruiting(status: TaxiStatus): boolean {
  return !status.isPast && !status.isComplete;
}

export function decideStatusKind(status: TaxiStatus): TaxiStatusKind {
  if (status.isPast) return 'past';
  return status.isComplete ? 'complete' : 'recruiting';
}

export function toHeadcount(post: Pick<TaxiPost, 'participantUids'>): string {
  return `${post.participantUids.length}/${MAX_PARTICIPANTS}명`;
}

export function decideTaxiAccess(post: TaxiPost, uid: string | null, now: number): TaxiAccess {
  const status = decideTaxiStatus(post, now);
  const isAuthor = uid !== null && post.authorUid === uid;
  const isParticipant = uid !== null && post.participantUids.includes(uid);
  const open = !status.isPast;
  return {
    role: isAuthor ? 'author' : isParticipant ? 'participant' : 'visitor',
    canJoin: uid !== null && !isParticipant && open && !status.isComplete,
    canLeave: isParticipant && !isAuthor && open,
    canRemoveParticipants: isAuthor && open,
    canToggleClosed: isAuthor && open,
    canDelete: isAuthor,
    canComment: isParticipant,
    canReport: uid !== null && !isAuthor,
  };
}

export function isCommentValid(text: string): boolean {
  const length = codePointLength(text.trim());
  return length >= 1 && length <= COMMENT_MAX;
}

export function commentTeaser(commentCount: number): string {
  return `댓글 ${commentCount}개, 참여하면 볼 수 있어요`;
}

export function toCommentRows(comments: readonly TaxiComment[], postAuthorUid: string, uid: string | null): TaxiCommentRow[] {
  return [...comments]
    .sort((a, b) => a.createdAt - b.createdAt || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0))
    .map((comment): TaxiCommentRow => {
      if (comment.deleted) return { kind: 'deleted', id: comment.id };
      return {
        kind: 'text',
        id: comment.id,
        tag: comment.authorTag,
        text: comment.text,
        createdAt: comment.createdAt,
        isPostAuthor: comment.authorUid !== null && comment.authorUid === postAuthorUid,
        isMine: comment.authorUid !== null && comment.authorUid === uid,
      };
    });
}

const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'] as const;

const pad2 = (n: number) => String(n).padStart(2, '0');

function kstShifted(epochMs: number): Date {
  return new Date(epochMs + KST_OFFSET_MS);
}

export function kstDayStart(epochMs: number): number {
  return epochMs - msIntoKstDay(epochMs);
}

export function kstDateKey(epochMs: number): string {
  return kstShifted(epochMs).toISOString().slice(0, 10);
}

export function dateKeyStart(dateKey: string): number {
  return Date.parse(`${dateKey}T00:00:00+09:00`);
}

export function formatDay(epochMs: number): string {
  const d = kstShifted(epochMs);
  return `${d.getUTCMonth() + 1}/${d.getUTCDate()}(${WEEKDAYS[d.getUTCDay()]})`;
}

export function formatClock(epochMs: number): string {
  const d = kstShifted(epochMs);
  return `${pad2(d.getUTCHours())}:${pad2(d.getUTCMinutes())}`;
}

export function formatDepartAt(departAt: number): string {
  return `${formatDay(departAt)} ${formatClock(departAt)}`;
}

export const TAXI_REFUSAL_COPY = {
  'sign-in required': '로그인이 필요해요',
  'not-skku': '성균관대 Google 계정(@g.skku.edu)으로 로그인해야 이용할 수 있어요',
  'bad-input': '입력을 다시 확인해 주세요',
  'bad-place': '출발 장소와 도착 장소를 다시 확인해 주세요',
  'bad-note': '특이사항은 한 줄, 100자 이내로 적어 주세요',
  'bad-depart-time': '시간은 10분 단위로 선택해 주세요',
  'depart-in-past': '이미 지난 시간이에요. 출발 시각을 다시 선택해 주세요',
  'depart-too-far': '오늘부터 7일 이내 날짜만 선택할 수 있어요',
  suspended: '이용이 제한됐어요',
  'open-pool-cap': '동시에 참여할 수 있는 모집은 5개까지예요',
  'post-interval': '연달아 모집할 수 없어요. 1분 뒤에 다시 모집해 주세요',
  'no-post': '없거나 삭제된 모집이에요',
  'post-departed': '이미 출발 시간이 지난 모집이에요',
  'already-joined': '이미 참여 중인 모집이에요',
  removed: '이 모집에서 제외돼 다시 참여할 수 없어요',
  'rejoin-used': '나갔다가 다시 참여하는 건 한 번만 할 수 있어요',
  'post-closed': '작성자가 마감한 모집이에요',
  'post-full': '자리가 가득 찬 모집이에요',
  'author-cannot-leave': '작성자는 나갈 수 없어요. 모집을 삭제해 주세요',
  'not-participant': '참여 중인 모집이 아니에요',
  'not-author': '작성자만 할 수 있어요',
  'cannot-remove-self': '작성자는 내보낼 수 없어요',
  'bad-text': '댓글은 1자 이상 300자 이하로 입력해 주세요',
  'comment-cap': '하루에 쓸 수 있는 댓글을 모두 썼어요',
  'comment-interval': '댓글을 너무 빨리 쓰고 있어요. 잠시 후 다시 시도해 주세요',
  'no-comment': '없거나 삭제된 댓글이에요',
  'already-deleted': '이미 삭제된 댓글이에요',
  'bad-reason': '신고 사유를 다시 선택해 주세요',
  'already-reported': '신고가 접수됐어요',
} as const;

export type TaxiRefusalReason = keyof typeof TAXI_REFUSAL_COPY;

const REFUSAL_COPY_BY_CALLABLE: { readonly [C in TaxiCallable]?: Partial<Record<TaxiRefusalReason, string>> } = {
  reportTaxi: { 'bad-note': '자세한 내용은 한 줄, 100자 이내로 적어 주세요' },
  removeTaxiParticipant: { 'not-participant': '이미 모집에서 나간 사람이에요' },
};

export const TAXI_GENERIC_FAILURE = '요청을 처리하지 못했어요. 잠시 후 다시 시도해 주세요';
export const TAXI_NETWORK_FAILURE = '인터넷 연결을 확인하고 다시 시도해 주세요';
export const TAXI_REPORT_RECEIVED = TAXI_REFUSAL_COPY['already-reported'];

const COPY_BY_CODE: ReadonlyMap<string, string> = new Map([
  ['unavailable', TAXI_NETWORK_FAILURE],
  ['deadline-exceeded', TAXI_NETWORK_FAILURE],
  ['unauthenticated', TAXI_REFUSAL_COPY['sign-in required']],
]);
const CODE_PREFIX = /^(functions|firestore)\//;
const MESSAGE_PREFIX = /^\[[^\]]*\]\s*/;

function isRefusalReason(value: string): value is TaxiRefusalReason {
  return Object.hasOwn(TAXI_REFUSAL_COPY, value);
}

export function refusalReasonOf(error: unknown): TaxiRefusalReason | null {
  if (typeof error !== 'object' || error === null) return null;
  const message: unknown = Reflect.get(error, 'message');
  if (typeof message !== 'string') return null;
  const reason = message.trim().replace(MESSAGE_PREFIX, '');
  return isRefusalReason(reason) ? reason : null;
}

function errorCodeOf(error: unknown): string | null {
  if (typeof error !== 'object' || error === null) return null;
  const code: unknown = Reflect.get(error, 'code');
  return typeof code === 'string' ? code.replace(CODE_PREFIX, '') : null;
}

export function toRefusalMessage(error: unknown, callable: TaxiCallable | null): string {
  const reason = refusalReasonOf(error);
  if (reason !== null) return (callable === null ? null : REFUSAL_COPY_BY_CALLABLE[callable]?.[reason]) ?? TAXI_REFUSAL_COPY[reason];
  const code = errorCodeOf(error);
  return (code === null ? null : COPY_BY_CODE.get(code)) ?? TAXI_GENERIC_FAILURE;
}

export function isAlreadyReported(error: unknown): boolean {
  return refusalReasonOf(error) === 'already-reported';
}
