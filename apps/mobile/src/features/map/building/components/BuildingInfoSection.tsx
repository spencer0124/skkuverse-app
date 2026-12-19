import { View } from 'react-native';
import { SdsSpacing, getLocalizedText, useT } from '@skkuverse/shared';
import { Txt, createThemedStyles } from '@skkuverse/sds';
import { useAppLanguage } from '../../useAppLanguage';
import type { Building } from '../building.types';
import { InfoRow } from './InfoRow';

export function BuildingInfoSection({ building }: { building: Building }) {
  const styles = useStyles();
  const lang = useAppLanguage();
  const { t } = useT();
  const description = building.description ? getLocalizedText(building.description, lang) : '';

  return (
    <View>
      <InfoRow label={t('building.campus')} value={building.campusLabel} />
      {building.displayNo ? <InfoRow label={t('building.buildingNo')} value={building.displayNo} /> : null}
      {description !== '' && (
        <Txt typography="t5" color="neutralMuted" style={styles.description}>
          {description}
        </Txt>
      )}
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  description: {
    paddingHorizontal: SdsSpacing.x5,
    paddingTop: SdsSpacing.x2,
    paddingBottom: SdsSpacing.x2,
  },
}));
