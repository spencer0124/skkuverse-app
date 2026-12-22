import type { PushPermissionStatus } from '@skkuverse/shared';

export interface TaxiNotifyPromptInput {
  isParticipant: boolean;
  isPast: boolean;
  /** null until the first OS permission read lands. */
  permission: PushPermissionStatus | null;
  seen: boolean;
}

export function shouldPromptTaxiNotifications({ isParticipant, isPast, permission, seen }: TaxiNotifyPromptInput): boolean {
  if (!isParticipant || isPast || seen || permission === null) return false;
  return permission === 'denied' || permission === 'notDetermined';
}
