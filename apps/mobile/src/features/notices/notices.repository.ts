import {
  collection,
  deleteDoc,
  doc,
  getFirestore,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
} from '@react-native-firebase/firestore';
import type { BookmarkEntry } from '@skkuverse/shared';
import { logHandledError } from '@/platform/crashlytics';
import { primeAppCheck } from '@/platform/app-check';

const USERS = 'users';
const BOOKMARKS = 'bookmarks';

function bookmarkDocRef(uid: string, key: string) {
  return doc(getFirestore(), USERS, uid, BOOKMARKS, key);
}

function bookmarksColRef(uid: string) {
  return collection(getFirestore(), USERS, uid, BOOKMARKS);
}

export type BookmarkFields = Omit<BookmarkEntry, 'savedAt'>;

export function toPendingBookmark(fields: BookmarkFields): BookmarkEntry {
  return { ...fields, savedAt: serverTimestamp() };
}

export async function saveBookmark(
  uid: string,
  key: string,
  fields: BookmarkFields,
): Promise<void> {
  await primeAppCheck();
  await setDoc(bookmarkDocRef(uid, key), toPendingBookmark(fields));
}

export async function removeBookmark(uid: string, key: string): Promise<void> {
  await primeAppCheck();
  await deleteDoc(bookmarkDocRef(uid, key));
}

/** A composite index on this query is required; without it the listener fails with FAILED_PRECONDITION on attach. */
export function onBookmarksChanged(
  uid: string,
  callback: (entries: Record<string, BookmarkEntry>) => void,
  onError: (err: unknown) => void = (err) => logHandledError('bookmarks/onSnapshot', err),
): () => void {
  return onSnapshot(
    query(bookmarksColRef(uid), orderBy('savedAt', 'desc'), orderBy('articleNo', 'desc')),
    (snap) => {
      const entries: Record<string, BookmarkEntry> = {};
      snap.forEach((d) => {
        entries[d.id] = d.data() as BookmarkEntry;
      });
      callback(entries);
    },
    onError,
  );
}
