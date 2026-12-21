import { CAMPUS_SHEET_POSITION } from './campus-sheet.rules';
import { useCampusSections } from './campus-sheet/useCampusSections';
import { useMapLinks } from './components/host/useMapLinks';
import { useMapLayout } from './useMapLayout';

export function useMapTab() {
  const { sheetContentBottom } = useMapLayout();

  const { data: campusFeed } = useCampusSections();
  const sections = campusFeed?.sections ?? [];

  useMapLinks();

  return {
    sheetPosition: CAMPUS_SHEET_POSITION,
    sections,
    sheetContentBottom,
  };
}
