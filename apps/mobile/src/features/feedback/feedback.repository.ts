import { addDoc, collection, getFirestore, serverTimestamp } from '@react-native-firebase/firestore';
import { authStore } from '@skkuverse/shared';
import { logHandledError } from '@/platform/crashlytics';
import { primeAppCheck } from '@/platform/app-check';

export interface FeedbackSubmission {
  text: string;
  source: string;
  noticeRef?: { sourceId: string; articleNo: number };
}

export async function submitNegativeFeedback(
  payload: FeedbackSubmission,
): Promise<boolean> {
  const auth = authStore.getState();
  if (auth.isAnonymous || !auth.uid) return false;

  // App Check tokens can go stale between writes (iOS simulator, sometimes Android), so the server answers PERMISSION_DENIED while the local cache accepts; a refresh avoids it.
  await primeAppCheck();

  try {
    await addDoc(collection(getFirestore(), 'feedback'), {
      type: 'review_prompt',
      source: payload.source,
      text: payload.text.slice(0, 2000),
      ...(payload.noticeRef && {
        sourceId: payload.noticeRef.sourceId,
        articleNo: payload.noticeRef.articleNo,
      }),
      createdAt: serverTimestamp(),
    });
    return true;
  } catch (e) {
    logHandledError('feedback/submit-failed', e);
    return false;
  }
}
