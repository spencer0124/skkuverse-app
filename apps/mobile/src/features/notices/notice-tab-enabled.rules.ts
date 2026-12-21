export function isNoticeTabEnabled(
  noticeTabEnabled: Record<string, boolean> | undefined,
  tabKey: string,
): boolean {
  return noticeTabEnabled?.[tabKey] !== false;
}
