export const MAX_HANDLED_RESPONSES = 20;

export function shouldHandleResponse(
  triggerType: string | undefined,
  identifier: string,
  handled: readonly string[],
): boolean {
  const isDrawnByFcm = triggerType === 'push';
  const isReplay = handled.includes(identifier);
  return !isDrawnByFcm && !isReplay;
}

export function rememberHandled(handled: readonly string[], identifier: string): string[] {
  return [...handled.filter((id) => id !== identifier), identifier].slice(
    -MAX_HANDLED_RESPONSES,
  );
}
