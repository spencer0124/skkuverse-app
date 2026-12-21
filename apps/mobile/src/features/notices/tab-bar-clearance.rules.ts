export function bottomClearance({
  tabBarInset,
  safeBottom,
}: {
  tabBarInset: number;
  safeBottom: number;
}): number {
  return Math.max(tabBarInset, safeBottom);
}
