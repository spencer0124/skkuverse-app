import { beforeEach, describe, expect, it, vi } from 'vitest';
// @ts-expect-error -- react-dom ships no types in this repo, and the probe needs only renderToStaticMarkup
import { renderToStaticMarkup as renderUntyped } from 'react-dom/server';
import type { ReactNode } from 'react';
import { useEngagementStore } from '@skkuverse/shared';
import { useTransitTab } from './useTransitTab';

const renderToStaticMarkup: (element: ReactNode) => string = renderUntyped;

const harness = vi.hoisted(() => ({
  focus: null as (() => void) | null,
  triggerShuttleReview: vi.fn(),
}));

vi.mock('expo-router/react-navigation', () => ({
  useFocusEffect: (onFocus: () => void) => {
    harness.focus = onFocus;
  },
}));
vi.mock('@/features/web/web.service', () => ({ handleSduiAction: vi.fn() }));
vi.mock('@/platform/analytics', () => ({ firstTransitTapMs: () => 0, track: vi.fn() }));
vi.mock('@/features/feedback/useReviewPrompt', () => ({
  useReviewPrompt: () => ({ triggerIfEligible: harness.triggerShuttleReview, host: null }),
}));
vi.mock('./components/useTransitGroups', () => ({ useTransitGroups: () => ({}) }));
vi.mock('./components/useTransitLoadError', () => ({ useTransitLoadError: () => null }));
vi.mock('./useTransitLayout', () => ({
  useTransitLayout: () => ({ data: undefined, isLoading: false, isError: false, refetch: vi.fn() }),
}));

function mountTab(): () => void {
  function Probe() {
    useTransitTab({ reviewIcon: null });
    return null;
  }
  renderToStaticMarkup(<Probe />);
  const onFocus = harness.focus;
  if (!onFocus) throw new Error('the tab registered no focus effect');
  return onFocus;
}

function visitShuttleSchedule(times: number): void {
  for (let i = 0; i < times; i++) useEngagementStore.getState().incrementInjaShuttleVisit();
}

beforeEach(() => {
  useEngagementStore.setState(useEngagementStore.getInitialState());
  harness.focus = null;
  harness.triggerShuttleReview.mockReset();
});

describe('the shuttle review prompt on transit tab focus', () => {
  it('prompts with the visit count when a visit since the last focus reached the threshold', () => {
    const focus = mountTab();
    focus();

    visitShuttleSchedule(3);
    focus();

    expect(harness.triggerShuttleReview).toHaveBeenCalledExactlyOnceWith(3);
  });

  it('does not prompt again on a focus with no new visit', () => {
    const focus = mountTab();
    visitShuttleSchedule(3);
    focus();

    focus();

    expect(harness.triggerShuttleReview).toHaveBeenCalledTimes(1);
  });

  it('does not prompt below the threshold', () => {
    const focus = mountTab();

    visitShuttleSchedule(2);
    focus();

    expect(harness.triggerShuttleReview).not.toHaveBeenCalled();
  });

  it('does not prompt at mount for visits made before it', () => {
    useEngagementStore.setState({ injaShuttleVisitCount: 5 });
    const focus = mountTab();

    focus();

    expect(harness.triggerShuttleReview).not.toHaveBeenCalled();
  });
});
