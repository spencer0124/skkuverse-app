import { useEffect, useRef, useState } from 'react';
import type { FlatList, LayoutChangeEvent } from 'react-native';

export function useScrollToComments(wanted: boolean, ready: boolean) {
  const listRef = useRef<FlatList>(null);
  const [commentsY, setCommentsY] = useState<number | null>(null);
  const landed = useRef(false);

  useEffect(() => {
    if (!wanted || !ready || commentsY === null || landed.current) return;
    landed.current = true;
    listRef.current?.scrollToOffset({ offset: commentsY, animated: false });
  }, [wanted, ready, commentsY]);

  return { listRef, onCommentsLayout: (event: LayoutChangeEvent) => setCommentsY(event.nativeEvent.layout.y) };
}
