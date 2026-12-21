import { useEffect } from 'react';
import { useNavigation } from 'expo-router';
import { useT, type TabRoute } from '@skkuverse/shared';

export function useBackMenuTitle(tab: TabRoute | null) {
  const { t } = useT();
  const navigation = useNavigation();
  useEffect(() => {
    if (tab) navigation.setOptions({ title: t(`nav.${tab}`) });
  }, [tab, t, navigation]);
}
