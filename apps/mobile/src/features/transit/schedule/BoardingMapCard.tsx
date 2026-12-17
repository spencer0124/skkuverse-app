import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { G, Polygon, Polyline } from 'react-native-svg';
import { Image } from 'expo-image';
import { MapPinIcon } from 'phosphor-react-native';
import { SdsRadius, type LatLng } from '@skkuverse/shared';
import { Pressable, Txt, createThemedStyles, useSemanticColors } from '@skkuverse/sds';
import {
  EXIT_DIAMETER_PT,
  cardPoints,
  fitCamera,
  layoutCard,
  type CardLayout,
  type CardPoint,
} from './boarding-map.rules';
import { BOARDING_MAP_IMAGES } from './boarding-map-image.constants';
import { pickBoardingMapImage } from './boarding-map-image.rules';
import { useAppLanguage } from './components/useAppLanguage';
import type { BoardingStop, StopMap } from '../transit.types';

const CARD_HEIGHT = 180;
const CAMERA_PADDING = 36;
const PIN_SIZE = 22;
const WALK_STROKE_PT = 4;

const toSvgPoints = (points: readonly CardPoint[]) => points.map((p) => `${p.x},${p.y}`).join(' ');

interface BoardingMapCardProps {
  stop: BoardingStop & { coords: LatLng; map: StopMap };
  onPress: () => void;
  accessibilityLabel: string;
}

export function BoardingMapCard({ stop, onPress, accessibilityLabel }: BoardingMapCardProps) {
  const styles = useStyles();
  const lang = useAppLanguage();
  const [width, setWidth] = useState(0);
  const [isImageFailed, setImageFailed] = useState(false);

  const { coords, map } = stop;
  const image = isImageFailed ? null : pickBoardingMapImage(BOARDING_MAP_IMAGES, coords, map, lang);
  const layout =
    width > 0
      ? layoutCard(coords, map, fitCamera(cardPoints(coords, map), width, CARD_HEIGHT, CAMERA_PADDING), width, CARD_HEIGHT)
      : null;

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      bg="neutralWeak"
      style={styles.card}
      onLayout={(e) => setWidth(Math.round(e.nativeEvent.layout.width))}
    >
      {image ? (
        <Image
          source={image}
          style={StyleSheet.absoluteFill}
          contentFit="cover"
          onError={() => setImageFailed(true)}
          accessibilityIgnoresInvertColors
        />
      ) : layout ? (
        <CardMarks layout={layout} />
      ) : null}
    </Pressable>
  );
}

function CardMarks({ layout }: { layout: CardLayout }) {
  const styles = useStyles();
  const color = useSemanticColors();
  return (
    <View
      pointerEvents="none"
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={StyleSheet.absoluteFill}
    >
      <Svg style={StyleSheet.absoluteFill}>
        {layout.walks.map((walk, i) => (
          <G key={`walk-${i}`}>
            {walk.shaft.length >= 2 ? (
              <Polyline
                points={toSvgPoints(walk.shaft)}
                fill="none"
                stroke={color.bg.dataBrand}
                strokeWidth={WALK_STROKE_PT}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ) : null}
            <Polygon points={toSvgPoints(walk.head)} fill={color.bg.dataBrand} />
          </G>
        ))}
      </Svg>
      {layout.exits.map((exit) => (
        <View
          key={exit.id}
          style={[
            styles.exit,
            { left: exit.at.x - EXIT_DIAMETER_PT / 2, top: exit.at.y - EXIT_DIAMETER_PT / 2 },
          ]}
        >
          <Txt typography="t1" fontWeight="bold" color="onNeutralSolid">
            {exit.number}
          </Txt>
        </View>
      ))}
      <View style={[styles.pin, { left: layout.pin.x - PIN_SIZE / 2, top: layout.pin.y - PIN_SIZE }]}>
        <MapPinIcon
          size={PIN_SIZE}
          weight="fill"
          // eslint-disable-next-line sds/role-placement -- the pin marks a place in the data color the walk beside it is drawn in (bg.dataBrand); fg.brand is a darker pine in light
          color={color.bg.dataBrand}
        />
      </View>
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  card: {
    height: CARD_HEIGHT,
    borderRadius: SdsRadius.r3,
    overflow: 'hidden',
  },
  exit: {
    position: 'absolute',
    width: EXIT_DIAMETER_PT,
    height: EXIT_DIAMETER_PT,
    borderRadius: SdsRadius.full,
    backgroundColor: color.bg.neutralSolid,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pin: {
    position: 'absolute',
  },
}));
