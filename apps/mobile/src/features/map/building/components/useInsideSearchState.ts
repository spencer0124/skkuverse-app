import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { AppLanguage } from '@skkuverse/shared';
import { SEARCH_DEBOUNCE_MS } from '../building.constants';
import type { FloorInfo } from '../building.types';
import { useBuildingInsideSearch } from '../useBuildingInsideSearch';
import { insideSearchView, toInsideHitGroups } from './inside-search.rules';

export function useInsideSearchState(skkuId: number, floors: FloorInfo[], lang: AppLanguage) {
  const [searching, setSearching] = useState(false);
  const [text, setText] = useState('');
  const [query, setQuery] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const stopTimer = useCallback(() => {
    if (timer.current !== null) clearTimeout(timer.current);
    timer.current = null;
  }, []);
  useEffect(() => stopTimer, [stopTimer]);

  const start = useCallback(() => setSearching(true), []);
  const cancel = useCallback(() => {
    stopTimer();
    setSearching(false);
    setText('');
    setQuery('');
  }, [stopTimer]);

  /** WHY: a blank field clears the results at once, and any other text waits for the typing to pause. */
  const onChangeText = useCallback(
    (value: string) => {
      setText(value);
      stopTimer();
      if (value.trim() === '') {
        setQuery('');
        return;
      }
      timer.current = setTimeout(() => setQuery(value.trim()), SEARCH_DEBOUNCE_MS);
    },
    [stopTimer],
  );

  const { data, isFetching, isError } = useBuildingInsideSearch(skkuId, query);
  const groups = useMemo(() => (data ? toInsideHitGroups(data, floors, lang) : null), [data, floors, lang]);
  const view = insideSearchView(query, { isFetching, isError, groups });

  return { searching, text, view, groups: groups ?? [], start, cancel, onChangeText };
}
