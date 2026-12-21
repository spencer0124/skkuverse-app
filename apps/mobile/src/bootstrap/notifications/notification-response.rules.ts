export const MAX_HANDLED_RESPONSES = 20;

export function shouldHandleResponse(
  triggerType: string | undefined,
  identifier: string,
  handled: readonly string[],
): boolean {
  if (triggerType === 'push') return false;
  return !handled.includes(identifier);
}

export function rememberHandled(handled: readonly string[], identifier: string): string[] {
  return [...handled.filter((id) => id !== identifier), identifier].slice(
    -MAX_HANDLED_RESPONSES,
  );
}
