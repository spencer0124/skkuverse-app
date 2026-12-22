import { View } from 'react-native';
import { SdsSpacing } from '@skkuverse/shared';
import { createThemedStyles } from '@skkuverse/sds';
import { BrandLinkCard } from '@/components/BrandLinkCard';

export function ShuttleHintCard({ onPress }: { onPress: () => void }) {
  const styles = useStyles();

  return (
    <View style={styles.slot}>
      <BrandLinkCard
        emoji="🚌"
        caption="혜화역에서 학교까지"
        title="인사캠 셔틀버스를 탈 수 있어요"
        subtitle="눌러서 시간표와 위치를 확인해 보세요"
        onPress={onPress}
      />
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  slot: {
    paddingHorizontal: SdsSpacing.gutter,
    paddingTop: SdsSpacing.x3,
  },
}));
