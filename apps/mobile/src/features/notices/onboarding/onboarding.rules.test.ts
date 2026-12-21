import { describe, expect, it } from 'vitest';
import { initialState, isOnCampus, reducer } from './onboarding.rules';
import { ONBOARDING_STEP } from './onboarding.constants';
import type { OnboardingAction, OnboardingState, OnboardingStep } from './onboarding.types';

function at(step: OnboardingStep, overrides: Partial<OnboardingState> = {}): OnboardingState {
  return { ...initialState, step, ...overrides };
}

describe('reducer — login step skip', () => {
  it('NEXT from 3 lands on 4 when the user is not signed in', () => {
    expect(reducer(at(3), { type: 'NEXT' }).step).toBe(4);
  });

  it('NEXT from 3 jumps to 5 when the user is already signed in', () => {
    expect(reducer(at(3, { skipLogin: true }), { type: 'NEXT' }).step).toBe(5);
  });

  it('PREV from 5 lands on 4 when the user is not signed in', () => {
    expect(reducer(at(5), { type: 'PREV' }).step).toBe(4);
  });

  it('PREV from 5 jumps back to 3 when the login page was skipped', () => {
    expect(reducer(at(5, { skipLogin: true }), { type: 'PREV' }).step).toBe(3);
  });

  it('leaves every other transition alone', () => {
    const skipping = { skipLogin: true };
    expect(reducer(at(1, skipping), { type: 'NEXT' }).step).toBe(2);
    expect(reducer(at(2, skipping), { type: 'NEXT' }).step).toBe(3);
    expect(reducer(at(5, skipping), { type: 'NEXT' }).step).toBe(6);
    expect(reducer(at(6, skipping), { type: 'NEXT' }).step).toBe(7);
    expect(reducer(at(3, skipping), { type: 'PREV' }).step).toBe(2);
    expect(reducer(at(6, skipping), { type: 'PREV' }).step).toBe(5);
  });
});

describe('reducer — declined-notifications skip', () => {
  it('PREV from 7 jumps to 5, bypassing the unseeded category page', () => {
    const state = at(7, { notificationChoice: 'declined' });
    expect(reducer(state, { type: 'PREV' }).step).toBe(5);
  });

  it('PREV from 7 lands on 6 when notifications were accepted', () => {
    const state = at(7, { notificationChoice: 'accepted' });
    expect(reducer(state, { type: 'PREV' }).step).toBe(6);
  });

  it('is not shadowed by the login skip — both can be active at once', () => {
    const state = at(7, { notificationChoice: 'declined', skipLogin: true });
    const back = reducer(state, { type: 'PREV' });
    expect(back.step).toBe(5);
    expect(reducer(back, { type: 'PREV' }).step).toBe(3);
  });
});

describe('reducer — declining notifications', () => {
  it('records the choice and lands on completion, skipping the categories page', () => {
    const next = reducer(at(ONBOARDING_STEP.notification), { type: 'DECLINE_NOTIFICATIONS' });
    expect(next.notificationChoice).toBe('declined');
    expect(next.step).toBe(ONBOARDING_STEP.completion);
  });

  it('PREV from the landing page returns to the notification page', () => {
    const declined = reducer(at(ONBOARDING_STEP.notification), { type: 'DECLINE_NOTIFICATIONS' });
    expect(reducer(declined, { type: 'PREV' }).step).toBe(ONBOARDING_STEP.notification);
  });
});

describe('isOnCampus', () => {
  it.each([
    ['the same campus', 'hssc', true],
    ['the other campus', 'nsc', false],
    ['both campuses', 'both', true],
    ['no campus at all', null, true],
  ])('%s', (_case, sourceCampus, expected) => {
    expect(isOnCampus({ campus: sourceCampus }, 'hssc')).toBe(expected);
  });
});

describe('reducer — the seeded picker', () => {
  const seeded = { dept: ['cs', 'ee'] };
  const accepted = (overrides: Partial<OnboardingState> = {}) =>
    reducer(at(ONBOARDING_STEP.notification, { primaryDeptId: 'cs', interestDeptIds: ['ee'], ...overrides }), {
      type: 'ACCEPT_NOTIFICATIONS',
      pickerSelections: seeded,
    });

  it('is kept by accepting and by every action that leaves the department picks alone', () => {
    const state = accepted();
    expect(state.seededPickerSelections).toBe(seeded);
    expect(reducer(state, { type: 'NEXT' }).seededPickerSelections).toBe(seeded);
    expect(reducer(state, { type: 'PREV' }).seededPickerSelections).toBe(seeded);
    expect(reducer(state, { type: 'SET_USER', name: '홍길동' }).seededPickerSelections).toBe(seeded);
    expect(reducer(state, { type: 'DECLINE_NOTIFICATIONS' }).seededPickerSelections).toBe(seeded);
  });

  it.each<[string, OnboardingAction]>([
    ['choosing a primary department', { type: 'SET_PRIMARY_DEPT', deptId: 'me' }],
    ['skipping the primary department', { type: 'SKIP_PRIMARY_DEPT' }],
    ['adding an interest department', { type: 'TOGGLE_INTEREST_DEPT', deptId: 'me' }],
    ['removing an interest department', { type: 'TOGGLE_INTEREST_DEPT', deptId: 'ee' }],
    ['clearing the interest departments', { type: 'CLEAR_INTEREST_DEPTS' }],
    ['changing the campus, whose library and dorm boards it holds', { type: 'SET_CAMPUS', campus: 'nsc' }],
  ])('is dropped by %s', (_case, action) => {
    expect(reducer(accepted({ campus: 'hssc' }), action).seededPickerSelections).toBeNull();
  });

  it('is kept when the same campus is chosen again', () => {
    expect(reducer(accepted({ campus: 'hssc' }), { type: 'SET_CAMPUS', campus: 'hssc' }).seededPickerSelections).toBe(seeded);
  });

  it('is kept when an interest toggle is refused at the cap', () => {
    const full = accepted({ interestDeptIds: ['a', 'b', 'c', 'd'] });
    expect(reducer(full, { type: 'TOGGLE_INTEREST_DEPT', deptId: 'me' }).seededPickerSelections).toBe(seeded);
  });
});

describe('reducer — clamping', () => {
  it('NEXT does not advance past the last step', () => {
    expect(reducer(at(7), { type: 'NEXT' }).step).toBe(7);
    expect(reducer(at(7, { skipLogin: true }), { type: 'NEXT' }).step).toBe(7);
  });

  it('PREV does not retreat past the first step', () => {
    expect(reducer(at(1), { type: 'PREV' }).step).toBe(1);
    expect(reducer(at(1, { skipLogin: true }), { type: 'PREV' }).step).toBe(1);
  });
});

describe('reducer — skipLogin is inert outside navigation', () => {
  it('survives the selection actions untouched', () => {
    let state = at(1, { skipLogin: true });
    state = reducer(state, { type: 'SET_CAMPUS', campus: 'hssc' });
    state = reducer(state, { type: 'SET_PRIMARY_DEPT', deptId: 'cs' });
    state = reducer(state, { type: 'TOGGLE_INTEREST_DEPT', deptId: 'ee' });
    state = reducer(state, { type: 'SET_USER', name: '홍길동' });
    expect(state.skipLogin).toBe(true);
  });
});
