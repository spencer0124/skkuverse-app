import type { TaxiAccess } from '../taxi.types';

export type TaxiPostMenuAction = 'close' | 'reopen' | 'leave' | 'report' | 'inquire' | 'delete';

export function toPostMenuActions(access: TaxiAccess, closedByAuthor: boolean): TaxiPostMenuAction[] {
  const actions: TaxiPostMenuAction[] = [];
  if (access.canToggleClosed) actions.push(closedByAuthor ? 'reopen' : 'close');
  if (access.canLeave) actions.push('leave');
  if (access.canReport) actions.push('report');
  actions.push('inquire');
  if (access.canDelete) actions.push('delete');
  return actions;
}
