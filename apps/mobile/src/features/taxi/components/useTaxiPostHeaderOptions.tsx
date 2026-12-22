import { Platform } from 'react-native';
import type { NativeStackNavigationOptions } from 'expo-router';
import { DotsThreeIcon } from 'phosphor-react-native';
import { useSemanticColors } from '@skkuverse/sds';
import { HeaderIconButton } from '@/components/HeaderIconButton';

// QUIRK(react-native-screens): unstable_headerRightItems takes an SF Symbol or an image only, so the icon is a baked PNG.
const ICON_MORE = require('../../../../assets/header-icons/dots-three.png');

export function useTaxiPostHeaderOptions(onMore: () => void): NativeStackNavigationOptions {
  const color = useSemanticColors();
  return {
    title: '택시 같이 타기',
    ...(Platform.OS === 'ios'
      ? {
          unstable_headerRightItems: () => [
            {
              type: 'button' as const,
              label: '',
              icon: { type: 'image' as const, source: ICON_MORE, tinted: false },
              sharesBackground: true,
              accessibilityLabel: '더보기',
              onPress: onMore,
            },
          ],
        }
      : {
          headerRight: () => (
            <HeaderIconButton onPress={onMore} accessibilityLabel="더보기">
              <DotsThreeIcon size={22} color={color.fg.neutralMuted} weight="bold" />
            </HeaderIconButton>
          ),
        }),
  };
}
