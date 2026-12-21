import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createPendingSlot } from '@skkuverse/shared';
import { consumeLinkForLanding } from './link-landing';

let frames: (() => void)[] = [];
let at = '/settings';
const here = () => at;

beforeEach(() => {
  frames = [];
  at = '/settings';
  vi.stubGlobal('requestAnimationFrame', (callback: () => void) => {
    frames.push(callback);
    return frames.length;
  });
});

function slotHolding(link: string | null) {
  const slot = createPendingSlot<string>({ name: 'test' });
  if (link !== null) slot.set(link);
  return slot;
}

describe('consumeLinkForLanding', () => {
  it('takes the pending link out of its slot', () => {
    const slot = slotHolding('a');

    const landing = consumeLinkForLanding(slot, { landingPath: '/home', currentPath: here });

    expect(landing?.link).toBe('a');
    expect(slot.consume()).toBeNull();
  });

  it('answers null when nothing is pending', () => {
    expect(consumeLinkForLanding(slotHolding(null), { landingPath: '/home', currentPath: here })).toBeNull();
  });

  it.each([
    ['reached the landing path', '/home', true],
    ['stayed where it was consumed', '/settings', true],
    ['went somewhere else', '/profile', false],
  ])('wants the link when the user %s', (_case, now, wanted) => {
    const landing = consumeLinkForLanding(slotHolding('a'), { landingPath: '/home', currentPath: here });
    at = now;

    expect(landing?.isStillWanted()).toBe(wanted);
  });

  it('names where the user went when the link is no longer wanted', () => {
    const onLeft = vi.fn();
    const landing = consumeLinkForLanding(slotHolding('a'), { landingPath: '/home', currentPath: here, onLeft });
    at = '/profile';

    landing?.isStillWanted();

    expect(onLeft).toHaveBeenCalledWith('a', '/profile');
  });

  it('opens one frame later, once the tab navigation has landed', () => {
    const open = vi.fn();
    const landing = consumeLinkForLanding(slotHolding('a'), { landingPath: '/home', currentPath: here });

    landing?.openWhenLanded(open);
    expect(open).not.toHaveBeenCalled();
    at = '/home';
    frames.forEach((frame) => frame());

    expect(open).toHaveBeenCalledTimes(1);
  });

  it('drops the open when the user left before the frame', () => {
    const open = vi.fn();
    const landing = consumeLinkForLanding(slotHolding('a'), { landingPath: '/home', currentPath: here });

    landing?.openWhenLanded(open);
    at = '/profile';
    frames.forEach((frame) => frame());

    expect(open).not.toHaveBeenCalled();
  });
});
