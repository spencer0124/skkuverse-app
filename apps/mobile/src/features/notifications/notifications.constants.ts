export const PUSH_MINIAPP_IDS: readonly string[] = ['eskara-2026'];

const PUSH_WINDOW_END_MS: Readonly<Record<string, number>> = {
  'eskara-2026': Date.parse('2026-10-03T00:00:00+09:00'),
};

export function hasMiniAppPush(miniAppId: string | undefined | null, nowMs: number): boolean {
  if (!miniAppId || !PUSH_MINIAPP_IDS.includes(miniAppId)) return false;
  const end = PUSH_WINDOW_END_MS[miniAppId];
  return end !== undefined && nowMs < end;
}

export function hasMiniAppPushToggle(miniAppId: string | undefined | null, nowMs: number, receivesPush: boolean): boolean {
  if (!miniAppId || !PUSH_MINIAPP_IDS.includes(miniAppId)) return false;
  return receivesPush || hasMiniAppPush(miniAppId, nowMs);
}

export function activeMiniAppOptIns(optIns: readonly string[], nowMs: number): string[] {
  return optIns.filter((id) => hasMiniAppPush(id, nowMs));
}
