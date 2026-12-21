import type { ReactNode } from 'react';
import type { MapTabId } from '../map-config.types';
import type { DetentPresentation } from '../sheet-stack.constants';
import { viewOf } from '../sheet-stack.rules';
import type { MapSheetEntry, MapSheetKind } from '../sheet-stack.types';
import type { MapSheetViewProps, MapSheetViewTable } from '../sheet-views.types';

interface MapSheetBodyChainProps {
  tab: MapTabId;
  bodies: readonly MapSheetEntry[];
  views: Partial<MapSheetViewTable>;
  root: ReactNode;
  sheet: MapSheetViewProps<MapSheetKind>['sheet'];
  presentation: DetentPresentation;
}

export function MapSheetBodyChain({ tab, bodies, views, root, sheet, presentation }: MapSheetBodyChainProps) {
  let body = root;
  for (const entry of bodies) {
    const def = viewOf(views, entry.request.kind);
    if (def?.presentation !== 'swap') continue;
    body = <def.View key={entry.id} tab={tab} entry={entry} fallback={body} sheet={sheet} presentation={presentation} />;
  }
  return body;
}
