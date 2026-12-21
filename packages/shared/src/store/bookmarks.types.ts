import type { FieldValue, Timestamp } from '@react-native-firebase/firestore';

export interface BookmarkEntry {
  sourceId: string;
  articleNo: number;
  savedAt: Timestamp | FieldValue;

  title: string;
  department: string | null;
  date: string;
  sourceUrl: string;
  hasContent: boolean;
  hasAttachments: boolean;
}

export const bookmarkKey = (sourceId: string, articleNo: number): string =>
  `${sourceId}:${articleNo}`;

export const parseBookmarkKey = (
  key: string,
): { sourceId: string; articleNo: number } | null => {
  const idx = key.lastIndexOf(':');
  if (idx <= 0) return null;
  const tail = key.slice(idx + 1);
  if (tail === '') return null;
  const articleNo = Number(tail);
  if (!Number.isInteger(articleNo) || articleNo <= 0) return null;
  return { sourceId: key.slice(0, idx), articleNo };
};
