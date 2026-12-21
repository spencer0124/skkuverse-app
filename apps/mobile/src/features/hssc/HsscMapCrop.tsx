import { useEffect, useMemo, useState } from 'react';
import { Image, View } from 'react-native';
import { SvgAst, parse, type JsxAST } from 'react-native-svg';
import { createThemedStyles } from '@skkuverse/sds';
import { BUILDING_CENTERS } from './building-centers.constants';
import { IMAGE_LAYOUT, SVG_HEIGHT, SVG_WIDTH } from './image-layout.constants';
import { HSSC_SVG_XML } from './map-svg.constants';
import { cropRegionAround, intersects } from './map-crop.rules';

const CROP_WIDTH_MAP_UNITS = 1500;

let parsedMap: JsxAST | null | undefined;
function getParsedMap(): JsxAST | null {
  if (parsedMap === undefined) parsedMap = parse(HSSC_SVG_XML);
  return parsedMap;
}

interface HsscMapCropProps {
  building: string;
  width: number;
  height: number;
}

function useWhenIdle(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const handle = requestIdleCallback(() => setReady(true));
    return () => cancelIdleCallback(handle);
  }, []);
  return ready;
}

export function HsscMapCrop({ building, width, height }: HsscMapCropProps) {
  const styles = useStyles();
  const ready = useWhenIdle();
  const center = BUILDING_CENTERS[building];
  const region = useMemo(
    () => (center ? cropRegionAround(center, { width: SVG_WIDTH, height: SVG_HEIGHT }, width / height, CROP_WIDTH_MAP_UNITS) : null),
    [center, width, height],
  );
  const ast = ready && region ? getParsedMap() : null;
  if (!region) return null;
  const scale = width / region.width;

  return (
    <View pointerEvents="none" style={[styles.frame, { width, height }]}>
      {ast &&
        IMAGE_LAYOUT.filter((entry) => intersects(entry, region)).map((entry, i) => (
          <Image
            key={i}
            source={entry.source}
            resizeMode="stretch"
            style={{
              position: 'absolute',
              left: (entry.x - region.x) * scale,
              top: (entry.y - region.y) * scale,
              width: entry.width * scale,
              height: entry.height * scale,
            }}
          />
        ))}
      {ast && (
        <SvgAst
          ast={ast}
          override={{ width, height, viewBox: `${region.x} ${region.y} ${region.width} ${region.height}` }}
        />
      )}
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  frame: {
    overflow: 'hidden',
    backgroundColor: color.bg.neutralMuted,
  },
}));
