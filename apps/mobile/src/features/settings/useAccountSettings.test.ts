import { beforeEach, expect, test, vi } from 'vitest';
import type { SheetRef } from '@skkuverse/sds';
import { useAccountSettings } from './useAccountSettings';

const hooks = vi.hoisted(() => {
  const slots: unknown[] = [];
  let cursor = 0;
  let render = () => {};
  return {
    mount(run: () => void) {
      slots.length = 0;
      render = () => {
        cursor = 0;
        run();
      };
      render();
    },
    useState<T>(initial: T) {
      const slot = cursor++;
      if (!(slot in slots)) slots[slot] = initial;
      const set = (next: T) => {
        slots[slot] = next;
        render();
      };
      return [slots[slot] as T, set] as const;
    },
    useRef<T>(initial: T) {
      const slot = cursor++;
      if (!(slot in slots)) slots[slot] = { current: initial };
      return slots[slot] as { current: T };
    },
    useCallback<F>(fn: F) {
      cursor++;
      return fn;
    },
  };
});

vi.mock('react', async (importOriginal) => ({
  ...(await importOriginal<typeof import('react')>()),
  useState: hooks.useState,
  useRef: hooks.useRef,
  useCallback: hooks.useCallback,
}));
vi.mock('react-native', () => ({ Alert: { alert: vi.fn() } }));
vi.mock('expo-router', () => ({ useRouter: () => ({ replace: vi.fn() }) }));
vi.mock('@skkuverse/sds', () => ({}));
vi.mock('@skkuverse/shared', () => ({
  useAuthStore: <T>(select: (state: Record<string, unknown>) => T) =>
    select({ isAnonymous: false, isSigningOut: false, photoURL: null, displayName: null, email: null }),
  useT: () => ({ t: (key: string) => key }),
}));
vi.mock('@/features/auth/auth.service', () => ({ signOutFromGoogle: vi.fn(), deleteAccount: vi.fn() }));

const frames: FrameRequestCallback[] = [];

beforeEach(() => {
  frames.length = 0;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => frames.push(callback));
});

function flushFrames() {
  for (const callback of frames.splice(0)) callback(0);
}

function renderAccountSettings() {
  let latest: ReturnType<typeof useAccountSettings> | null = null;
  hooks.mount(() => {
    latest = useAccountSettings();
  });
  const view = () => {
    if (!latest) throw new Error('useAccountSettings never rendered');
    return latest;
  };
  const sheet: SheetRef = {
    snapToIndex: vi.fn(),
    snapToPosition: vi.fn(),
    expand: vi.fn(),
    collapse: vi.fn(),
    close: vi.fn(),
    forceClose: vi.fn(),
    present: vi.fn(),
    dismiss: vi.fn(),
  };
  view().feedbackSheetRef.current = sheet;
  return { view, sheet };
}

test('the feedback sheet opens once the delete dialog has left the screen, not on the next frame', () => {
  const { view, sheet } = renderAccountSettings();

  view().setShowDeleteDialog(true);
  view().handleProceedToFeedback();
  flushFrames();

  expect(view().showDeleteDialog).toBe(false);
  expect(sheet.present).not.toHaveBeenCalled();

  view().onDeleteDialogExited();
  expect(sheet.present).toHaveBeenCalledTimes(1);
});

test('a delete dialog closed without going on opens no sheet when it leaves', () => {
  const { view, sheet } = renderAccountSettings();

  view().setShowDeleteDialog(true);
  view().setShowDeleteDialog(false);
  view().onDeleteDialogExited();

  expect(sheet.present).not.toHaveBeenCalled();
});

test('a delete dialog reopened while it was leaving forgets the earlier choice', () => {
  const { view, sheet } = renderAccountSettings();

  view().setShowDeleteDialog(true);
  view().handleProceedToFeedback();
  view().setShowDeleteDialog(true);
  expect(view().showDeleteDialog).toBe(true);

  view().setShowDeleteDialog(false);
  view().onDeleteDialogExited();
  expect(sheet.present).not.toHaveBeenCalled();
});
