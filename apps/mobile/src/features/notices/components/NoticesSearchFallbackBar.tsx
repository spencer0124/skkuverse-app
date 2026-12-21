import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { MagnifyingGlassIcon } from 'phosphor-react-native';
import { useNoticesSearchPlaceholder } from '../useNoticesSearchPlaceholder';
import { bottomClearance } from '../tab-bar-clearance.rules';
import { useTabBarInset } from '@/components/useTabBarInset';
import { SdsShadows, SdsSpacing } from '@skkuverse/shared';
import { Pressable, useSemanticColors, createThemedStyles, Txt } from '@skkuverse/sds';

const ICON_SIZE = 20;
const CAPSULE_HEIGHT = 52;
const HORIZONTAL_INSET = 16;

export function NoticesSearchFallbackBar() {
  const styles = useStyles();
  const color = useSemanticColors();
  const router = useRouter();
  const placeholder = useNoticesSearchPlaceholder();
  const tabBarInset = useTabBarInset();
  const safeBottom = useSafeAreaInsets().bottom;
  const bottom = bottomClearance({ tabBarInset, safeBottom }) + SdsSpacing.x2;
  return (
    <View pointerEvents="box-none" style={[styles.wrap, { bottom }]}>
      <Pressable
        onPress={() => router.push('/notices/search')}
        bg="layerFloating"
        style={styles.capsule}
        accessibilityRole="button"
        accessibilityLabel={placeholder}
      >
        <View style={styles.iconLeft} pointerEvents="none">
          <MagnifyingGlassIcon size={ICON_SIZE} color={color.fg.neutralMuted} />
        </View>
        <Txt typography="t5" fontWeight="medium" style={styles.label}>{placeholder}</Txt>
      </Pressable>
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  wrap: {
    position: 'absolute',
    left: HORIZONTAL_INSET,
    right: HORIZONTAL_INSET,
  },
  capsule: {
    height: CAPSULE_HEIGHT,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: CAPSULE_HEIGHT / 2,
    ...SdsShadows.level3.shadowProps,
  },
  iconLeft: {
    position: 'absolute',
    left: 20,
    top: 0,
    bottom: 0,
    justifyContent: 'center',
  },
  label: {
    color: color.fg.neutral,
  },
}));
