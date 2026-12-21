import { StyleSheet, View } from 'react-native';
import { hexToColor, legibleOn, SdsRadius, SdsSpacing, SdsTypeScale } from '@skkuverse/shared';
import { Txt, useResolvedScheme, useSemanticColors } from '@skkuverse/sds';

const SIZE = SdsSpacing.x4_5;

const STROKE = 1.5;

const LINE = SdsTypeScale.t1.lineHeight;

interface LineMarkerProps {
  text: string;
  color: string;
}

export function LineMarker({ text, color }: LineMarkerProps) {
  const semantic = useSemanticColors();
  const scheme = useResolvedScheme();
  const served = hexToColor(color, semantic.bg.dataBrand);
  const ink = scheme === 'dark' ? legibleOn(served, semantic.bg.layerDefault) : served;

  return (
    <View style={[styles.circle, { borderColor: ink }]}>
      <Txt typography="t1" fontWeight="bold" style={[styles.text, { color: ink }]}>
        {text}
      </Txt>
    </View>
  );
}

const styles = StyleSheet.create({
  circle: {
    width: SIZE,
    height: SIZE,
    borderRadius: SdsRadius.full,
    borderWidth: STROKE,
  },
  text: {
    position: 'absolute',
    left: 0,
    right: 0,
    top: (SIZE - 2 * STROKE - LINE) / 2,
    height: LINE,
    textAlign: 'center',
  },
});
