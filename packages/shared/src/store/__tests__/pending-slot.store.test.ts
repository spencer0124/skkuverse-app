import { describe, it, expect, expectTypeOf, vi } from 'vitest';
import { createPendingSlot, type LogFields } from '../pending-slot.store';

describe('createPendingSlot', () => {
  it('hands a value to one consume, then holds nothing', () => {
    const slot = createPendingSlot<{ id: string }>({ name: 'test' });
    slot.set({ id: 'a' });

    const first = slot.consume();
    const second = slot.consume();

    expect(first).toStrictEqual({ id: 'a' });
    expect(second).toBeNull();
  });

  it('keeps only the newest of two unread values', () => {
    const slot = createPendingSlot<string>({ name: 'test' });
    slot.set('old');
    slot.set('new');

    expect(slot.consume()).toBe('new');
    expect(slot.consume()).toBeNull();
  });

  it('leaves a value its consumer refuses for the next one', () => {
    const slot = createPendingSlot<{ tab: 'map' | 'transit' }>({ name: 'test' });
    slot.set({ tab: 'transit' });

    const refused = slot.consume((v) => v.tab === 'map');
    const taken = slot.consume((v) => v.tab === 'transit');

    expect(refused).toBeNull();
    expect(taken).toStrictEqual({ tab: 'transit' });
    expect(slot.consume()).toBeNull();
  });

  it('holds a falsy value as a value', () => {
    const slot = createPendingSlot<boolean>({ name: 'test' });
    slot.set(false);

    expect(slot.consume()).toBe(false);
    expect(slot.consume()).toBeNull();
  });

  it('tells each subscriber after the value is readable, until it unsubscribes', () => {
    const slot = createPendingSlot<string>({ name: 'test' });
    const seen: (string | null)[] = [];
    const unsubscribe = slot.subscribe(() => seen.push(slot.consume()));

    slot.set('a');
    unsubscribe();
    slot.set('b');

    expect(seen).toStrictEqual(['a']);
    expect(slot.consume()).toBe('b');
  });

  it('logs set and a taken value with what describe names, a refused one as refused, and an empty consume not at all', () => {
    const log = vi.fn();
    const slot = createPendingSlot<{ id: string; tab: string; secret: string }>({
      name: 'pendingX',
      log,
      describe: (v) => ({ id: v.id, tab: v.tab }),
    });
    slot.subscribe(() => {});

    slot.set({ id: 'a', tab: 'transit', secret: 's' });
    slot.consume((v) => v.tab === 'map');
    slot.consume((v) => v.tab === 'transit');
    slot.consume();

    expect(log.mock.calls).toStrictEqual([
      ['pendingX.set', { id: 'a', tab: 'transit', listenerCount: 1 }],
      ['pendingX.consume', { id: 'a', tab: 'transit', outcome: 'refused' }],
      ['pendingX.consume', { id: 'a', tab: 'transit', outcome: 'taken' }],
    ]);
  });

  it('takes log fields that are flat values or key lists, never an object or an error', () => {
    expectTypeOf({ id: 'a', count: 1, ok: true, none: null, keys: ['type'] }).toExtend<LogFields>();
    expectTypeOf({ request: { url: 'https://example.com' } }).not.toExtend<LogFields>();
    expectTypeOf({ error: new Error('boom') }).not.toExtend<LogFields>();
  });
});
