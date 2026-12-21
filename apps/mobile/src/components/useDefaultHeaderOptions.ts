import { useMemo } from 'react';
import type { NativeStackNavigationOptions } from 'expo-router';
import { useSemanticColors } from '@skkuverse/sds';
import { wantedSans } from '@skkuverse/shared';

const ICON_BACK = require('../../assets/header-icons/caret-left.png');

export function useDefaultHeaderOptions(): NativeStackNavigationOptions {
  const color = useSemanticColors();
  return useMemo(
    () => ({
      headerTitleAlign: 'center',
      headerBackButtonDisplayMode: 'minimal',
      headerShadowVisible: false,
      headerTintColor: color.fg.neutral,
      headerStyle: { backgroundColor: color.bg.layerDefault },
      headerTitleStyle: wantedSans('700'),
      headerBackImageSource: ICON_BACK,
    }),
    [color],
  );
}
