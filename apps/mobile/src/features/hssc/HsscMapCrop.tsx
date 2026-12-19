import { useEffect, useMemo, useState } from 'react';
import { Image, InteractionManager, View } from 'react-native';
import { SvgAst, parse, type JsxAST } from 'react-native-svg';
import { createThemedStyles } from '@skkuverse/sds';
import { BUILDING_CENTERS } from './building-centers.constants';
import { IMAGE_LAYOUT, SVG_HEIGHT, SVG_WIDTH } from './image-layout.constants';
import { HSSC_SVG_XML } from './map-svg.constants';
import { cropRegionAround, intersects } from './map-crop.rules';

/** WHY: how much of the map a crop shows, in map units; the whole map is 4257 wide, and this is about a building and its neighbors. */
const CROP_UNITS = 1500;

/** WHY: parsing the 200 KB drawing costs tens of milliseconds, so it is done once for every crop that mounts. */
let parsedMap: JsxAST | null | undefined;
function getParsedMap(): JsxAST | null {
  if (parsedMap === undefined) parsedMap = parse(HSSC_SVG_XML);
  return parsedMap;
}

interface HsscMapCropProps {
  /** WHY: the floor map's own building name, a key of `BUILDING_CENTERS`. */
  building: string;
  width: number;
  height: number;
}

/**
 * WHY: drawn after the sheet's motion settles, since the first parse would drop frames from it; the placeholder
 * is the section's own surface.
 */
function useAfterInteractions(): boolean {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const handle = InteractionManager.runAfterInteractions(() => setReady(true));
    return () => handle.cancel();
  }, []);
  return ready;
}

export function HsscMapCrop({ building, width, height }: HsscMapCropProps) {
  const styles = useStyles();
  const ready = useAfterInteractions();
  const center = BUILDING_CENTERS[building];
  const region = useMemo(
    () => (center ? cropRegionAround(center, { width: SVG_WIDTH, height: SVG_HEIGHT }, width / height, CROP_UNITS) : null),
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
