import { useCampusSections } from './campus-sheet/useCampusSections';
import { useMapLinks } from './components/host/useMapLinks';
import { useMapLayout } from './useMapLayout';

export function useMapTab() {
  const { sheetContentBottom } = useMapLayout();

  const { data: campusFeed } = useCampusSections();
  const sections = campusFeed?.sections ?? [];

  useMapLinks();

  return {
    sections,
    sheetContentBottom,
  };
}
