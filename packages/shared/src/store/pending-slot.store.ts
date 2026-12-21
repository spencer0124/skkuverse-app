export type PendingSlotLog = (event: string, data: Record<string, unknown>) => void;

export interface PendingSlotOptions<T> {
  name: string;
  log?: PendingSlotLog;
  describe?: (value: T) => Record<string, unknown>;
}

export interface PendingSlot<T> {
  set: (value: T) => void;
  consume: (accept?: (value: T) => boolean) => T | null;
  subscribe: (listener: () => void) => () => void;
}

export function createPendingSlot<T>({ name, log, describe }: PendingSlotOptions<T>): PendingSlot<T> {
  let pending: { value: T } | null = null;
  const listeners = new Set<() => void>();
  return {
    set(value) {
      pending = { value };
      log?.(`${name}.set`, { ...describe?.(value), listenerCount: listeners.size });
      listeners.forEach((listener) => {
        listener();
      });
    },
    consume(accept) {
      if (!pending) return null;
      const { value } = pending;
      if (accept && !accept(value)) {
        log?.(`${name}.consume`, { ...describe?.(value), outcome: 'refused' });
        return null;
      }
      pending = null;
      log?.(`${name}.consume`, { ...describe?.(value), outcome: 'taken' });
      return value;
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
