import { useEffect, useEffectEvent } from 'react';
import { View, Image, StyleSheet } from 'react-native';
import { createThemedStyles } from '@skkuverse/sds';

interface Props {
  isReady?: boolean;
  onDismiss?: () => void;
  onLogoShown?: () => void;
}

export function SKKUverseSplash({ isReady = false, onDismiss, onLogoShown }: Props) {
  const s = useS();

  const dismiss = useEffectEvent(() => onDismiss?.());
  useEffect(() => {
    if (isReady) dismiss();
  }, [isReady]);

  return (
    <View style={s.root}>
      <Image
        source={require('../../assets/images/splash-icon.png')}
        style={s.icon}
        resizeMode="contain"
        onLoadEnd={onLogoShown}
      />
    </View>
  );
}

const useS = createThemedStyles(({ color }) => ({
  root: {
    ...StyleSheet.absoluteFill,
    backgroundColor: color.bg.layerDefault,
    alignItems: 'center',
    justifyContent: 'center',
  },
  icon: {
    width: 160,
    height: 160,
  },
}));
