import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'expo-router';
import { logHandledError } from '@/platform/crashlytics';
import { useNow } from '@/platform/clock';
import { toPostMenuActions } from './components/post-menu.rules';
import { useTaxiPostActions } from './components/useTaxiPostActions';
import { subscribeTaxiComments, subscribeTaxiPost } from './taxi.repository';
import { commentTeaser, decideTaxiAccess, decideTaxiStatus, toCommentRows } from './taxi.rules';
import type { TaxiComment, TaxiPost } from './taxi.types';

type PostState = { kind: 'loading' } | { kind: 'missing' } | { kind: 'error' } | { kind: 'ready'; post: TaxiPost };
type CommentsState = { kind: 'idle' } | { kind: 'error' } | { kind: 'ready'; comments: TaxiComment[] };

const CLOCK_EVERY_MS = 30_000;

export function useTaxiPost(postId: string, uid: string, opensAtComments: boolean) {
  const router = useRouter();
  const now = useNow(CLOCK_EVERY_MS);
  const [state, setState] = useState<PostState>({ kind: 'loading' });
  const [commentsState, setCommentsState] = useState<CommentsState>({ kind: 'idle' });
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    return subscribeTaxiPost(
      postId,
      (post) => setState(post ? { kind: 'ready', post } : { kind: 'missing' }),
      (err) => {
        logHandledError('taxi/post-subscribe', err);
        setState({ kind: 'error' });
      },
    );
  }, [postId, attempt]);

  const post = state.kind === 'ready' ? state.post : null;
  const isParticipant = post !== null && post.participantUids.includes(uid);

  useEffect(() => {
    if (!isParticipant) return;
    return subscribeTaxiComments(
      postId,
      (comments) => setCommentsState({ kind: 'ready', comments }),
      (err) => {
        logHandledError('taxi/comments-subscribe', err);
        setCommentsState({ kind: 'error' });
      },
    );
  }, [postId, isParticipant, attempt]);

  const actions = useTaxiPostActions(post);

  const access = useMemo(() => (post ? decideTaxiAccess(post, uid, now) : null), [post, uid, now]);
  const commentRows = useMemo(
    () => (post && isParticipant && commentsState.kind === 'ready' ? toCommentRows(commentsState.comments, post.authorUid, uid) : []),
    [post, isParticipant, commentsState, uid],
  );

  return {
    status: state.kind,
    post,
    access,
    postStatus: post ? decideTaxiStatus(post, now) : null,
    now,
    commentRows,
    commentsStatus: isParticipant ? commentsState.kind : ('idle' as const),
    shownCommentCount: commentRows.filter((row) => row.kind === 'text').length,
    menuActions: post && access ? toPostMenuActions(access, post.closedByAuthor) : [],
    commentTeaser: post ? commentTeaser(post.commentCount) : '',
    opensAtComments,
    uid,
    actions,
    onRetry: () => {
      setState({ kind: 'loading' });
      setCommentsState({ kind: 'idle' });
      setAttempt((n) => n + 1);
    },
    openBoard: () => router.dismissTo('/taxi' as never),
  };
}
