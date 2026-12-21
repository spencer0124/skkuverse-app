import { describe, expect, it } from 'vitest';
import { NO_CARD_EXITS, stepCardExit, type CardExitEvent, type CardExits } from './card-exit.rules';

const CARD = 7;

function run(events: readonly CardExitEvent[], from: CardExits = NO_CARD_EXITS) {
  let exits = from;
  return events.map((event) => {
    const step = stepCardExit(exits, event);
    exits = step.exits;
    return { close: step.close, release: step.release, present: step.present };
  });
}

describe('stepCardExit — a card that leaves for another screen comes back once', () => {
  it('keeps the entry when the card is dismissed by navigating away, and presents it again on return', () => {
    const [left, dismissed, returned] = run([{ kind: 'navigateAway', id: CARD }, { kind: 'dismiss', id: CARD }, { kind: 'focus' }]);
    expect(left).toEqual({ close: null, release: false, present: null });
    expect(dismissed).toEqual({ close: { kind: 'navigateAway', id: CARD }, release: false, present: null });
    expect(returned).toEqual({ close: null, release: false, present: CARD });
  });

  it('on a fast round trip whose return lands before the dismissal, presents the card once the dismissal lands', () => {
    const [, returned, dismissed] = run([{ kind: 'navigateAway', id: CARD }, { kind: 'focus' }, { kind: 'dismiss', id: CARD }]);
    expect(returned.present).toBe(null);
    expect(dismissed).toEqual({ close: { kind: 'navigateAway', id: CARD }, release: false, present: CARD });
  });

  it('presents a card again only on its first return', () => {
    const steps = run([{ kind: 'navigateAway', id: CARD }, { kind: 'dismiss', id: CARD }, { kind: 'focus' }, { kind: 'focus' }]);
    expect(steps.map((s) => s.present)).toEqual([null, null, CARD, null]);
  });

  it('does nothing on a return when no card left', () => {
    expect(run([{ kind: 'focus' }])).toEqual([{ close: null, release: false, present: null }]);
  });
});

describe('stepCardExit — any other dismissal closes the card and releases the sheet', () => {
  it('closes as a card dismissal', () => {
    expect(run([{ kind: 'dismiss', id: CARD }])).toEqual([{ close: { kind: 'cardDismiss', id: CARD }, release: true, present: null }]);
  });

  it('closes as data gone when the card reported its data gone first, and only that once', () => {
    const [, first, second] = run([{ kind: 'gone', id: CARD }, { kind: 'dismiss', id: CARD }, { kind: 'dismiss', id: CARD }]);
    expect(first.close).toEqual({ kind: 'dataGone', id: CARD });
    expect(second.close).toEqual({ kind: 'cardDismiss', id: CARD });
  });

  it('closes another card normally while one is away', () => {
    const [, dismissed, returned] = run([{ kind: 'navigateAway', id: CARD }, { kind: 'dismiss', id: 8 }, { kind: 'dismiss', id: CARD }]);
    expect(dismissed).toEqual({ close: { kind: 'cardDismiss', id: 8 }, release: true, present: null });
    expect(returned.close).toEqual({ kind: 'navigateAway', id: CARD });
  });
});
