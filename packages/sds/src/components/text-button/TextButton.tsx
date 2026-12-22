import React, { type ReactNode } from 'react';
import { type GestureResponderEvent, type StyleProp } from 'react-native';
import { CaretDownIcon } from 'phosphor-react-native';
import type { FgColorName } from '@skkuverse/shared';
import { useSemanticColors } from '../../core/theme';
import { createRecipe } from '../../core/createRecipe';
import { useTypographyTheme } from '../../core/TypographyProvider';
import type { TypographyKeys } from '../../foundation/typography';
import { IconSlot } from '../icon-slot/IconSlot';
import { Pressable, type PressableStyle } from '../pressable';
import { pressableSlot } from '../pressable/pressableSlot';
import { Txt } from '../txt';
import { txtSlot } from '../txt/txtSlot';
import { TEXT_BUTTON_ARROW, TEXT_BUTTON_CARET_SCALE, textButtonRecipe } from './textButtonRecipe';

export interface TextButtonProps {
  children: ReactNode;
  typography: TypographyKeys;
  variant?: 'arrow' | 'underline' | 'clear' | 'dropdown';
  fontWeight?: 'regular' | 'medium' | 'semiBold' | 'bold';
  color?: FgColorName;
  disabled?: boolean;
  onPress?: (event: GestureResponderEvent) => void;
  accessibilityLabel?: string;
  style?: StyleProp<PressableStyle>;
}

const useTextButtonRecipe = createRecipe(textButtonRecipe);

export const textButtonVariantMap = useTextButtonRecipe.variantMap;

export function TextButton({
  children,
  typography,
  variant = 'clear',
  fontWeight,
  color,
  disabled = false,
  onPress,
  accessibilityLabel,
  style,
}: TextButtonProps) {
  const styles = useTextButtonRecipe({ variant, disabled });
  const semantic = useSemanticColors();
  const { typography: scale } = useTypographyTheme();
  const caretSize = Math.round(scale[typography].fontSize * TEXT_BUTTON_CARET_SCALE);

  return (
    <Pressable
      disabled={disabled}
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      style={[pressableSlot(styles.root), style]}
    >
      <Txt
        typography={typography}
        fontWeight={fontWeight ?? (variant === 'dropdown' ? 'bold' : 'regular')}
        style={[txtSlot(styles.label), !disabled && color !== undefined && { color: semantic.fg[color] }]}
      >
        {children}
        {variant === 'arrow' ? TEXT_BUTTON_ARROW : ''}
      </Txt>
      {variant === 'dropdown' && (
        <IconSlot box={{ width: caretSize, height: caretSize }} color={styles.caret.color}>
          <CaretDownIcon weight="bold" />
        </IconSlot>
      )}
    </Pressable>
  );
}
