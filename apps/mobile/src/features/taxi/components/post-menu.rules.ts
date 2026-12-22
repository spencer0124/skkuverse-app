import type { TaxiAccess } from '../taxi.types';

export type TaxiPostMenuAction = 'leave' | 'report' | 'inquire' | 'delete';

export function toPostMenuActions(access: TaxiAccess): TaxiPostMenuAction[] {
  const actions: TaxiPostMenuAction[] = [];
  if (access.canLeave) actions.push('leave');
  if (access.canReport) actions.push('report');
  actions.push('inquire');
  if (access.canDelete) actions.push('delete');
  return actions;
}
