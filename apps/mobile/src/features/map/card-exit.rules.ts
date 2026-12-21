import type { CloseTrigger } from './sheet-close.rules';

export interface CardExits {
  trip: { id: number; stage: 'leaving' | 'back' | 'away' } | null;
  gone: number | null;
}

export const NO_CARD_EXITS: CardExits = { trip: null, gone: null };

export type CardExitEvent =
  | { kind: 'navigateAway'; id: number }
  | { kind: 'gone'; id: number }
  | { kind: 'dismiss'; id: number }
  | { kind: 'focus' };

export interface CardExitStep {
  exits: CardExits;
  close: CloseTrigger | null;
  release: boolean;
  present: number | null;
}

const NOTHING = { close: null, release: false, present: null } as const;

export function stepCardExit(exits: CardExits, event: CardExitEvent): CardExitStep {
  const { trip, gone } = exits;
  switch (event.kind) {
    case 'navigateAway':
      return { exits: { ...exits, trip: { id: event.id, stage: 'leaving' } }, ...NOTHING };
    case 'gone':
      return { exits: { ...exits, gone: event.id }, ...NOTHING };
    case 'focus':
      if (trip?.stage === 'leaving') return { exits: { ...exits, trip: { id: trip.id, stage: 'back' } }, ...NOTHING, present: trip.id };
      if (trip?.stage === 'away') return { exits: { ...exits, trip: null }, ...NOTHING, present: trip.id };
      return { exits, ...NOTHING };
    case 'dismiss': {
      const { id } = event;
      if (trip?.id === id && trip.stage === 'leaving') {
        return { exits: { ...exits, trip: { id, stage: 'away' } }, ...NOTHING, close: { kind: 'navigateAway', id } };
      }
      if (trip?.id === id && trip.stage === 'back') {
        return { exits: { ...exits, trip: null }, ...NOTHING, close: { kind: 'navigateAway', id } };
      }
      return {
        exits: { trip, gone: null },
        close: gone === id ? { kind: 'dataGone', id } : { kind: 'cardDismiss', id },
        release: true,
        present: null,
      };
    }
  }
}
