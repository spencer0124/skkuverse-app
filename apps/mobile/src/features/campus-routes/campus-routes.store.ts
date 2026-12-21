export interface RouteViewSnapshot {
  expanded: readonly string[];
  scrollY: number;
}

const snapshots = new Map<string, RouteViewSnapshot>();

export const routeViewSnapshots = {
  save: (routeId: string, snapshot: RouteViewSnapshot): void => {
    snapshots.set(routeId, snapshot);
  },
  read: (routeId: string): RouteViewSnapshot | null => snapshots.get(routeId) ?? null,
};
