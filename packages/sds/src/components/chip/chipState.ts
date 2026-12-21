import type { AccessibilityRole, AccessibilityState } from 'react-native';
import type { PressFeedbackKind } from '../../core/pressFeedback';

export type ChipKind = 'button' | 'toggle' | 'radio';

export interface ChipAccessibility {
  role: AccessibilityRole;
  state: AccessibilityState;
}

/** A toggle or radio reports its selection as `checked`; with `selected`, Android announces those checkable roles as not checked. */
export function chipAccessibility(
  kind: ChipKind,
  { selected, disabled }: { selected: boolean; disabled: boolean },
): ChipAccessibility {
  switch (kind) {
    case 'button':
      return { role: 'button', state: { disabled } };
    case 'toggle':
      return { role: 'togglebutton', state: { checked: selected, disabled } };
    case 'radio':
      return { role: 'radio', state: { checked: selected, disabled } };
  }
}

export function chipFeedback(selected: boolean): PressFeedbackKind {
  return selected ? 'scale' : 'both';
}

export function togglePressed(checked: boolean): boolean {
  return !checked;
}

export function isRadioItemSelected(groupValue: string | null, itemValue: string): boolean {
  return groupValue === itemValue;
}
