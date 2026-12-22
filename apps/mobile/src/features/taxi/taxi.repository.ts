import { getApp } from '@react-native-firebase/app';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDocs,
  getFirestore,
  limit as limitTo,
  onSnapshot,
  orderBy,
  query,
  startAfter,
  where,
  type QueryDocumentSnapshot,
} from '@react-native-firebase/firestore';
import { getFunctions, httpsCallable } from '@react-native-firebase/functions';
import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { readNowOutsideRender } from '@/platform/clock';
import { HISTORY_PAGE_SIZE, PAST_PAGE_SIZE } from './taxi.constants';
import { parseTaxiComments, parseTaxiPost, parseTaxiPosts } from './taxi.schema';
import type { TaxiCallable, TaxiComment, TaxiCreateRequest, TaxiPost, TaxiReportRequest } from './taxi.types';

export type TaxiPageCursor = QueryDocumentSnapshot;

export interface TaxiPostsPage {
  posts: TaxiPost[];
  cursor: TaxiPageCursor | null;
  hasMore: boolean;
}

const posts = () => collection(getFirestore(), 'taxiPosts');
const commentsOf = (postId: string) => collection(getFirestore(), 'taxiPosts', postId, 'taxiComments');
const functions = () => getFunctions(getApp(), 'asia-northeast3');

function rowsOf(docs: readonly QueryDocumentSnapshot[]): unknown[] {
  return docs.map((snap) => ({ id: snap.id, ...snap.data() }));
}

function toPage(docs: readonly QueryDocumentSnapshot[], pageSize: number): TaxiPostsPage {
  return { posts: parseTaxiPosts(rowsOf(docs)), cursor: docs[docs.length - 1] ?? null, hasMore: docs.length === pageSize };
}

export async function fetchUpcomingPosts(nowMs: number): Promise<TaxiPost[]> {
  const snap = await getDocs(query(posts(), where('departAt', '>=', Timestamp.fromMillis(nowMs)), orderBy('departAt', 'asc')));
  return parseTaxiPosts(rowsOf(snap.docs));
}

export async function fetchPastPage(nowMs: number, cursor: TaxiPageCursor | null): Promise<TaxiPostsPage> {
  const constraints = [where('departAt', '<', Timestamp.fromMillis(nowMs)), orderBy('departAt', 'desc'), limitTo(PAST_PAGE_SIZE)];
  const snap = await getDocs(query(posts(), ...constraints, ...(cursor ? [startAfter(cursor)] : [])));
  return toPage(snap.docs, PAST_PAGE_SIZE);
}

export async function fetchHistoryPage(uid: string, cursor: TaxiPageCursor | null): Promise<TaxiPostsPage> {
  const constraints = [where('participantUids', 'array-contains', uid), orderBy('departAt', 'desc'), limitTo(HISTORY_PAGE_SIZE)];
  const snap = await getDocs(query(posts(), ...constraints, ...(cursor ? [startAfter(cursor)] : [])));
  return toPage(snap.docs, HISTORY_PAGE_SIZE);
}

export function subscribeTaxiPost(postId: string, onPost: (post: TaxiPost | null) => void, onError: (error: unknown) => void): () => void {
  return onSnapshot(
    doc(posts(), postId),
    (snap) => {
      if (!snap.exists()) return onPost(null);
      const post = parseTaxiPost({ id: snap.id, ...snap.data() });
      if (post) onPost(post);
      else onError(new Error('taxi post is unreadable'));
    },
    onError,
  );
}

export function subscribeTaxiComments(postId: string, onComments: (comments: TaxiComment[]) => void, onError: (error: unknown) => void): () => void {
  return onSnapshot(
    query(commentsOf(postId), orderBy('createdAt', 'asc')),
    (snap) => onComments(parseTaxiComments(rowsOf(snap.docs))),
    onError,
  );
}

function call<Request, Response>(name: TaxiCallable, request: Request): Promise<Response> {
  return httpsCallable<Request, Response>(functions(), name)(request).then(({ data }) => data);
}

export async function createTaxiPost(request: TaxiCreateRequest): Promise<string> {
  const { postId } = await call<TaxiCreateRequest, { postId?: unknown }>('createTaxiPost', request);
  if (typeof postId !== 'string' || postId === '') throw new Error('createTaxiPost answered with no post id');
  return postId;
}

export async function joinTaxiPost(postId: string): Promise<void> {
  await call('joinTaxiPost', { postId });
}

export async function leaveTaxiPost(postId: string): Promise<void> {
  await call('leaveTaxiPost', { postId });
}

export async function removeTaxiParticipant(postId: string, uid: string): Promise<void> {
  await call('removeTaxiParticipant', { postId, uid });
}

export async function setTaxiPostClosed(postId: string, closed: boolean): Promise<void> {
  await call('setTaxiPostClosed', { postId, closed });
}

export async function addTaxiComment(postId: string, text: string): Promise<void> {
  await call('addTaxiComment', { postId, text });
}

export async function deleteTaxiComment(postId: string, commentId: string): Promise<void> {
  await call('deleteTaxiComment', { postId, commentId });
}

export async function reportTaxi({ postId, commentId, reason, note }: TaxiReportRequest): Promise<void> {
  await call('reportTaxi', { postId, reason, ...(commentId !== null && { commentId }), ...(note !== '' && { note }) });
}

export async function deleteTaxiPost(postId: string): Promise<void> {
  await deleteDoc(doc(posts(), postId));
}

export const TAXI_BOARD_KEY = ['taxi', 'board'] as const;
export const TAXI_HISTORY_KEY = ['taxi', 'history'] as const;

const LIST_STALE_TIME = 15_000;
const FIRST_PAGE: TaxiPageCursor | null = null;

export function taxiUpcomingQueryOptions() {
  return queryOptions({
    queryKey: [...TAXI_BOARD_KEY, 'upcoming'],
    queryFn: () => fetchUpcomingPosts(readNowOutsideRender()),
    staleTime: LIST_STALE_TIME,
  });
}

export function taxiPastQueryOptions() {
  return infiniteQueryOptions({
    queryKey: [...TAXI_BOARD_KEY, 'past'],
    initialPageParam: FIRST_PAGE,
    queryFn: ({ pageParam }) => fetchPastPage(readNowOutsideRender(), pageParam),
    getNextPageParam: (last) => (last.hasMore ? last.cursor : undefined),
    staleTime: LIST_STALE_TIME,
  });
}

export function taxiHistoryQueryOptions(uid: string) {
  return infiniteQueryOptions({
    queryKey: [...TAXI_HISTORY_KEY, uid],
    initialPageParam: FIRST_PAGE,
    queryFn: ({ pageParam }) => fetchHistoryPage(uid, pageParam),
    getNextPageParam: (last) => (last.hasMore ? last.cursor : undefined),
    staleTime: LIST_STALE_TIME,
  });
}
