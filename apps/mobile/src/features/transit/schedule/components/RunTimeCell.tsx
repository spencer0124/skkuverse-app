import { StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { SdsRadius, SdsSpacing } from '@skkuverse/shared';
import { Txt, useSemanticColors, type TxtProps } from '@skkuverse/sds';

const FRAME_BORDER = 1;

interface RunTimeCellProps extends Pick<TxtProps, 'fontWeight' | 'color'> {
  time: string;
  framed: boolean;
  tabular: boolean;
  style: StyleProp<ViewStyle>;
}

export function RunTimeCell({ time, framed, tabular, style, fontWeight, color }: RunTimeCellProps) {
  const outline = useSemanticColors().stroke.neutralWeak;
  const text = (
    <Txt typography="t6" fontWeight={fontWeight} color={color} style={tabular && styles.tabular}>
      {time}
    </Txt>
  );
  return <View style={style}>{framed ? <View style={[styles.frame, { borderColor: outline }]}>{text}</View> : text}</View>;
}

const styles = StyleSheet.create({
  tabular: {
    fontVariant: ['tabular-nums'],
  },
  // WHY: the negative margins take back the frame's border and padding, so the time sits where a posted run's does.
  frame: {
    alignSelf: 'flex-start',
    borderWidth: FRAME_BORDER,
    borderStyle: 'dashed',
    borderRadius: SdsRadius.r1,
    paddingHorizontal: SdsSpacing.x1,
    paddingVertical: SdsSpacing.x0_5,
    marginHorizontal: -(SdsSpacing.x1 + FRAME_BORDER),
    marginVertical: -(SdsSpacing.x0_5 + FRAME_BORDER),
  },
});
