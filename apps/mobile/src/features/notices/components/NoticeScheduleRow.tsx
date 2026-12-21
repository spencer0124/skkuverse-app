import { View, type AccessibilityActionEvent } from 'react-native';
import { CaretDownIcon, CaretUpIcon } from 'phosphor-react-native';
import { SdsRadius, SdsSpacing, SdsTypeScale } from '@skkuverse/shared';
import { Badge, Pressable, Txt, createThemedStyles, useSemanticColors } from '@skkuverse/sds';
import type { NoticeScheduleStatus, UnknownScheduleStatus } from '../notice-schedule.types';
import type {
  NoticeScheduleExpanderModel,
  NoticeScheduleMapTarget,
  NoticeScheduleMetaModel,
  NoticeScheduleRowModel,
} from './useNoticeScheduleSection';

const RAIL_WIDTH = SdsSpacing.x4;
const HALO_SIZE = SdsSpacing.x4;
const DOT_SIZE = SdsSpacing.x1_5;
const LINE_WIDTH = SdsSpacing.x0_5;
const TITLE_LINE_HEIGHT = SdsTypeScale.t6.lineHeight;
const HALO_TOP = (TITLE_LINE_HEIGHT - HALO_SIZE) / 2;
const DOT_CENTER = HALO_TOP + HALO_SIZE / 2;
const RING_SIZE = SdsSpacing.x2;
const MIN_TARGET_SIZE = 44;
const EXPANDER_CARET_SIZE = SdsSpacing.x4;

const STATUS_BADGE = {
  scheduled: null,
  tentative: { color: 'warningContrast', backgroundColor: 'warningWeak' },
  rescheduled: { color: 'informativeContrast', backgroundColor: 'informativeWeak' },
  cancelled: { color: 'criticalContrast', backgroundColor: 'criticalWeak' },
  suspended: { color: 'neutralMuted', backgroundColor: 'neutralWeak' },
} as const;

export function StatusBadge({ status, text }: { status: NoticeScheduleStatus | UnknownScheduleStatus; text: string | null }) {
  const badge = status === null ? null : STATUS_BADGE[status];
  if (badge === null || text === null) return null;
  return (
    <Badge size="xsmall" color={badge.color} backgroundColor={badge.backgroundColor} fontWeight="bold">
      {text}
    </Badge>
  );
}

interface ScheduleMetaProps {
  meta: NoticeScheduleMetaModel;
  lineBreakStrategyIOS?: 'hangul-word';
  onMapPress: (target: NoticeScheduleMapTarget) => void;
}

function ScheduleMeta({ meta, lineBreakStrategyIOS, onMapPress }: ScheduleMetaProps) {
  const { place } = meta;
  const link = place?.link ?? null;
  return (
    <Txt typography="t4" color="neutralSubtle" lineBreakStrategyIOS={lineBreakStrategyIOS}>
      {meta.textBeforePlace}
      {place !== null && link === null ? place.text : null}
      {place !== null && link !== null ? (
        <Txt
          typography="t4"
          color="brand"
          accessibilityRole="link"
          accessibilityLabel={link.accessibilityLabel}
          onPress={() => onMapPress(link.target)}
          suppressHighlighting
        >
          {place.text}
        </Txt>
      ) : null}
    </Txt>
  );
}

const MAP_ACTION_PREFIX = 'map-';

interface Props {
  row: NoticeScheduleRowModel;
  isFirst: boolean;
  isLast: boolean;
  onToggle: (id: string) => void;
  onMapPress: (target: NoticeScheduleMapTarget) => void;
}

export function NoticeScheduleRow({ row, isFirst, isLast, onToggle, onMapPress }: Props) {
  const styles = useStyles();
  const color = useSemanticColors();
  const isMuted = row.phase === 'past' || row.isStruck;
  const dotStyle = row.phase === 'past' ? styles.dotPast : styles.dotActive;

  const body = (
    <>
      <View style={styles.rail}>
        {isFirst && isLast ? null : (
          <View style={[styles.line, isFirst ? styles.lineFromDot : null, isLast ? styles.lineToDot : null]} />
        )}
        <View style={[styles.halo, row.phase === 'ongoing' ? styles.haloOngoing : null]}>
          <View style={[styles.dot, dotStyle]} />
        </View>
      </View>
      <View style={styles.content}>
        <View style={styles.titleRow}>
          <Txt
            typography="t6"
            fontWeight="semiBold"
            color={isMuted ? 'neutralSubtle' : 'neutral'}
            lineBreakStrategyIOS="hangul-word"
            style={[styles.shrink, row.isStruck ? styles.struck : null]}
          >
            {row.title}
          </Txt>
          <StatusBadge status={row.status} text={row.statusText} />
        </View>
        {row.meta !== null ? (
          <ScheduleMeta meta={row.meta} lineBreakStrategyIOS="hangul-word" onMapPress={onMapPress} />
        ) : null}
        {row.isExpanded ? (
          <View style={styles.detail}>
            {row.parts.map((part) => (
              <View key={part.id} style={styles.part}>
                <View style={styles.titleRow}>
                  <Txt
                    typography="t4"
                    fontWeight="semiBold"
                    color={part.isStruck ? 'neutralSubtle' : 'neutral'}
                    lineBreakStrategyIOS="hangul-word"
                    style={[styles.shrink, part.isStruck ? styles.struck : null]}
                  >
                    {part.title}
                  </Txt>
                  <StatusBadge status={part.status} text={part.statusText} />
                </View>
                {part.meta !== null ? <ScheduleMeta meta={part.meta} onMapPress={onMapPress} /> : null}
              </View>
            ))}
            {row.occurrenceTexts.map((text, index) => (
              <View key={index} style={styles.bullet}>
                <Txt typography="t4" color="neutralMuted" style={styles.bulletDot}>
                  {'•'}
                </Txt>
                <Txt typography="t4" color="neutralMuted" lineBreakStrategyIOS="hangul-word" style={styles.shrink}>
                  {text}
                </Txt>
              </View>
            ))}
            {row.moreText !== null ? (
              <Txt typography="t4" color="neutralSubtle">
                {row.moreText}
              </Txt>
            ) : null}
            {row.exceptText !== null ? (
              <Txt typography="t4" color="neutralSubtle">
                {row.exceptText}
              </Txt>
            ) : null}
          </View>
        ) : null}
      </View>
      {row.isExpandable ? (
        <View style={styles.chevron}>
          {row.isExpanded ? (
            <CaretUpIcon size={20} color={color.fg.neutralSubtle} />
          ) : (
            <CaretDownIcon size={20} color={color.fg.neutralSubtle} />
          )}
        </View>
      ) : null}
    </>
  );

  if (!row.isExpandable) return <View style={styles.row}>{body}</View>;

  const onAccessibilityAction = ({ nativeEvent }: AccessibilityActionEvent) => {
    const link = row.mapLinks.find((_, index) => `${MAP_ACTION_PREFIX}${index}` === nativeEvent.actionName);
    if (link !== undefined) onMapPress(link.target);
  };

  return (
    <Pressable
      bg="layerDefault"
      onPress={() => onToggle(row.id)}
      accessibilityRole="button"
      accessibilityState={{ expanded: row.isExpanded }}
      accessibilityLabel={row.meta === null ? row.title : `${row.title}, ${row.meta.text}`}
      accessibilityActions={row.mapLinks.map((link, index) => ({
        name: `${MAP_ACTION_PREFIX}${index}`,
        label: link.accessibilityLabel,
      }))}
      onAccessibilityAction={onAccessibilityAction}
      style={styles.row}
    >
      {body}
    </Pressable>
  );
}

interface ExpanderProps {
  expander: NoticeScheduleExpanderModel;
  isFirst: boolean;
  isLast: boolean;
  onToggle: (expander: NoticeScheduleExpanderModel) => void;
}

export function NoticeScheduleExpanderRow({ expander, isFirst, isLast, onToggle }: ExpanderProps) {
  const styles = useStyles();
  const color = useSemanticColors();
  const Caret = expander.isExpanded ? CaretUpIcon : CaretDownIcon;

  return (
    <Pressable
      bg="layerDefault"
      onPress={() => onToggle(expander)}
      accessibilityRole="button"
      accessibilityState={{ expanded: expander.isExpanded }}
      accessibilityLabel={expander.label}
      style={[styles.row, styles.expanderRow]}
    >
      <View style={[styles.rail, styles.expanderRail]}>
        <View style={isFirst ? styles.railGap : styles.railSegment} />
        <View style={styles.ring} />
        <View style={isLast ? styles.railGap : styles.railSegment} />
      </View>
      <View style={styles.expanderLabel}>
        <Txt typography="t4" fontWeight="medium" color="neutralMuted" lineBreakStrategyIOS="hangul-word" style={styles.shrink}>
          {expander.label}
        </Txt>
        <Caret size={EXPANDER_CARET_SIZE} color={color.fg.neutralMuted} />
      </View>
    </Pressable>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  row: {
    flexDirection: 'row',
    paddingHorizontal: SdsSpacing.gutter,
    paddingVertical: SdsSpacing.x1,
  },
  rail: {
    width: RAIL_WIDTH,
    alignItems: 'center',
  },
  line: {
    position: 'absolute',
    top: -SdsSpacing.x1,
    bottom: -SdsSpacing.x1,
    width: LINE_WIDTH,
    backgroundColor: color.bg.neutralMuted,
  },
  lineFromDot: {
    top: DOT_CENTER,
  },
  lineToDot: {
    bottom: undefined,
    height: DOT_CENTER + SdsSpacing.x1,
  },
  halo: {
    width: HALO_SIZE,
    height: HALO_SIZE,
    marginTop: HALO_TOP,
    borderRadius: SdsRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  haloOngoing: {
    backgroundColor: color.bg.brandWeak,
  },
  dot: {
    width: DOT_SIZE,
    height: DOT_SIZE,
    borderRadius: SdsRadius.full,
  },
  dotActive: {
    backgroundColor: color.bg.brandSolid,
  },
  dotPast: {
    backgroundColor: color.stroke.control,
  },
  content: {
    flex: 1,
    paddingLeft: SdsSpacing.x3,
    paddingBottom: SdsSpacing.x2,
    gap: SdsSpacing.x0_5,
  },
  titleRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: SdsSpacing.x2,
  },
  shrink: {
    flexShrink: 1,
  },
  struck: {
    textDecorationLine: 'line-through',
  },
  chevron: {
    paddingLeft: SdsSpacing.x2,
    paddingTop: HALO_TOP,
  },
  detail: {
    paddingTop: SdsSpacing.x2,
    gap: SdsSpacing.x2,
  },
  part: {
    gap: SdsSpacing.x0_5,
  },
  bullet: {
    flexDirection: 'row',
  },
  bulletDot: {
    width: SdsSpacing.x4,
  },
  expanderRow: {
    minHeight: MIN_TARGET_SIZE,
  },
  expanderRail: {
    marginVertical: -SdsSpacing.x1,
  },
  railSegment: {
    flex: 1,
    width: LINE_WIDTH,
    backgroundColor: color.bg.neutralMuted,
  },
  railGap: {
    flex: 1,
  },
  ring: {
    width: RING_SIZE,
    height: RING_SIZE,
    borderRadius: SdsRadius.full,
    borderWidth: LINE_WIDTH,
    borderColor: color.stroke.control,
  },
  expanderLabel: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x1,
    paddingLeft: SdsSpacing.x3,
  },
}));
