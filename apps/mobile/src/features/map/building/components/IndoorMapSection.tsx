import { useState } from 'react';
import { View, type LayoutChangeEvent } from 'react-native';
import { ArrowRightIcon, ArrowsOutSimpleIcon } from 'phosphor-react-native';
import { SdsRadius, SdsSpacing, getLocalizedText, useT } from '@skkuverse/shared';
import { Pressable, Txt, createThemedStyles, useSemanticColors } from '@skkuverse/sds';
import { getHsscBuildingName } from '@/features/hssc/building-names.constants';
import { HsscMapCrop } from '@/features/hssc/HsscMapCrop';
import { useAppLanguage } from '../../useAppLanguage';
import type { BuildingConnection } from '../building.types';
import { BottomFade } from './BottomFade';
import { BuildingRing } from './BuildingRing';
import { toConnectedBuildings } from './indoor-map.rules';

const ASPECT = 16 / 9;
const EXPAND_SIZE = 32;
const CONNECTED_ARROW_SIZE = 14;

interface IndoorMapSectionProps {
  /** WHY: the floor map's own building name, which the crop centers on. */
  hsscName: string;
  connections: BuildingConnection[];
  onOpenMap: () => void;
  onConnectionTap: (targetSkkuId: number) => void;
}

export function IndoorMapSection({ hsscName, connections, onOpenMap, onConnectionTap }: IndoorMapSectionProps) {
  const styles = useStyles();
  const color = useSemanticColors();
  const lang = useAppLanguage();
  const { t } = useT();
  const [width, setWidth] = useState(0);
  const connected = toConnectedBuildings(connections);
  const names = new Map(connections.map((c) => [c.targetSkkuId, getLocalizedText(c.targetName, lang)]));

  const cropHeight = Math.round(width / ASPECT);

  const handleLayout = (event: LayoutChangeEvent) => setWidth(Math.round(event.nativeEvent.layout.width));

  return (
    <View>
      {connected.length > 0 && (
        <View style={styles.connected}>
          {connected.map((building) => (
            <Pressable
              key={building.skkuId}
              bg="transparent"
              feedback="color"
              onPress={() => onConnectionTap(building.skkuId)}
              style={styles.connectedItem}
            >
              <ArrowRightIcon size={CONNECTED_ARROW_SIZE} color={color.fg.neutralMuted} weight="bold" />
              {building.displayNo ? <BuildingRing hsscName={getHsscBuildingName(building.nameKo)} displayNo={building.displayNo} size="small" /> : null}
              <Txt typography="t5" fontWeight="medium">
                {names.get(building.skkuId) ?? building.nameKo}
              </Txt>
            </Pressable>
          ))}
        </View>
      )}
      <View style={styles.crop} onLayout={handleLayout}>
        <Pressable
          bg="transparent"
          feedback="none"
          onPress={onOpenMap}
          accessibilityLabel={t('building.indoorMapOpen')}
          style={styles.cropPressable}
        >
          {width > 0 && (
            <BottomFade width={width} height={cropHeight}>
              <HsscMapCrop building={hsscName} width={width} height={cropHeight} />
            </BottomFade>
          )}
          <View style={styles.expand}>
            <ArrowsOutSimpleIcon size={16} color={color.fg.neutral} weight="bold" />
          </View>
        </Pressable>
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  connected: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    columnGap: SdsSpacing.x4,
    rowGap: SdsSpacing.x2,
    paddingHorizontal: SdsSpacing.x5,
    paddingBottom: SdsSpacing.x3,
  },
  connectedItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x2,
    paddingVertical: SdsSpacing.x1,
  },
  crop: {
    marginHorizontal: SdsSpacing.x5,
    borderRadius: SdsRadius.r3,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: color.stroke.neutralSubtle,
  },
  cropPressable: {
    width: '100%',
  },
  expand: {
    position: 'absolute',
    right: SdsSpacing.x2,
    bottom: SdsSpacing.x2,
    width: EXPAND_SIZE,
    height: EXPAND_SIZE,
    borderRadius: SdsRadius.full,
    backgroundColor: color.bg.layerDefault,
    alignItems: 'center',
    justifyContent: 'center',
  },
}));
