import type { ReactNode } from 'react';
import { PlatformColor, View } from 'react-native';
import { GlassView, isLiquidGlassAvailable } from 'expo-glass-effect';
import { Pressable, type PressableProps, glassFloatShadow, createThemedStyles } from '@skkuverse/sds';
import { SdsRadius } from '@skkuverse/shared';

const GLASS_AVAILABLE = isLiquidGlassAvailable();

interface Props extends Omit<PressableProps, 'children' | 'style' | 'bg' | 'feedback' | 'scaleScope' | 'contentStyle'> {
  children: ReactNode;
  glass?: boolean;
}

export function HeaderIconButton({ children, glass = false, ...rest }: Props) {
  const styles = useStyles();
  if (glass && GLASS_AVAILABLE) {
    return (
      <View style={[styles.glassOuter, glassFloatShadow]}>
        <View style={styles.glassFillBase}>
          <GlassView style={styles.glassSurface} glassEffectStyle="regular" isInteractive>
            <Pressable feedback="none" hitSlop={10} {...rest} style={styles.glassPressable}>
              {children}
            </Pressable>
          </GlassView>
        </View>
      </View>
    );
  }
  return (
    <Pressable feedback="none" hitSlop={10} {...rest} style={styles.root}>
      {children}
    </Pressable>
  );
}

const useStyles = createThemedStyles(() => ({
  root: {
    width: 36,
    height: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  glassOuter: {
    width: 44,
    height: 44,
    borderRadius: SdsRadius.full,
  },
  glassFillBase: {
    width: 44,
    height: 44,
    borderRadius: SdsRadius.full,
    overflow: 'hidden',
    backgroundColor: PlatformColor('secondarySystemFill'),
  },
  glassSurface: {
    flex: 1,
  },
  glassPressable: {
    width: '100%',
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
