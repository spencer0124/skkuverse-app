import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { ArrowRightIcon, CaretDownIcon, CaretRightIcon } from 'phosphor-react-native';
import { SdsDuration, SdsRadius, SdsSpacing, getLocalizedText, useT } from '@skkuverse/shared';
import { Chip, Pressable, Txt, createThemedStyles, useSemanticColors } from '@skkuverse/sds';
import { useAppLanguage } from '../../useAppLanguage';
import type { FloorRow } from './floor-guide.rules';
import { FacilityIcon } from './FacilityIcon';
import { useControlFill } from './useControlFill';

const TILE_SIZE = 40;
const ROW_ICON_SIZE = 16;
const LINE_ICON_SIZE = 14;

/** WHY: a request to scroll to a floor row, or to a room on an open floor; a new `nonce` asks again for the same target. */
export interface FloorFocus {
  floorIndex: number;
  spaceCd: string | null;
  nonce: number;
}

interface FloorGuideProps {
  rows: FloorRow[];
  expandedIndex: number | null;
  onToggle: (index: number) => void;
  highlightSpaceCd?: string;
  onConnectionTap: (targetSkkuId: number, toFloor: string) => void;
  focus: FloorFocus | null;
  /** WHY: the target's top in `contentRef`'s coordinates, which is what the sheet's scroll view scrolls by. */
  contentRef: RefObject<View | null>;
  onFocusMeasured: (y: number, nonce: number) => void;
}

export function FloorGuide({
  rows,
  expandedIndex,
  onToggle,
  highlightSpaceCd,
  onConnectionTap,
  focus,
  contentRef,
  onFocusMeasured,
}: FloorGuideProps) {
  const targets = useRef(new Map<string, View>());
  const targetRef = useCallback(
    (key: string) => (node: View | null) => {
      if (node) targets.current.set(key, node);
      else targets.current.delete(key);
    },
    [],
  );

  useEffect(() => {
    if (!focus) return;
    const handle = requestAnimationFrame(() => {
      const target = (focus.spaceCd && targets.current.get(`room:${focus.spaceCd}`)) || targets.current.get(`floor:${focus.floorIndex}`);
      const content = contentRef.current;
      if (!target || !content) return;
      target.measureLayout(content, (_x, y) => onFocusMeasured(y, focus.nonce), () => {});
    });
    return () => cancelAnimationFrame(handle);
  }, [focus, contentRef, onFocusMeasured]);

  return (
    <View>
      {rows.map((row, i) => (
        <View key={row.index} ref={targetRef(`floor:${row.index}`)} collapsable={false}>
          <FloorRowView
            row={row}
            isFirst={i === 0}
            expanded={expandedIndex === row.index}
            onToggle={() => onToggle(row.index)}
            highlightSpaceCd={highlightSpaceCd}
            onConnectionTap={onConnectionTap}
            roomRef={targetRef}
          />
        </View>
      ))}
    </View>
  );
}

interface FloorRowViewProps {
  row: FloorRow;
  isFirst: boolean;
  expanded: boolean;
  onToggle: () => void;
  highlightSpaceCd?: string;
  onConnectionTap: (targetSkkuId: number, toFloor: string) => void;
  roomRef: (key: string) => (node: View | null) => void;
}

function FloorRowView({ row, isFirst, expanded, onToggle, highlightSpaceCd, onConnectionTap, roomRef }: FloorRowViewProps) {
  const styles = useStyles();
  const color = useSemanticColors();
  const controlFill = useControlFill();
  const lang = useAppLanguage();
  const { tpl } = useT();
  const { facilityIcons, connectionSummary } = row;

  return (
    <View>
      {!isFirst && <View style={styles.divider} />}
      <Pressable bg="transparent" feedback="color" onPress={onToggle} accessibilityState={{ expanded }} style={styles.row}>
        <View
          style={[
            styles.tile,
            { backgroundColor: expanded ? color.bg.neutralInverted : controlFill },
          ]}
        >
          <Txt typography="t3" fontWeight="bold" color={expanded ? 'neutralInverted' : 'neutralSubtle'}>
            {row.badge}
          </Txt>
        </View>
        <Txt typography="t6" fontWeight="medium" numberOfLines={2} style={styles.label}>
          {row.label}
        </Txt>
        <View style={styles.trailing}>
          {facilityIcons.shown.length > 0 && (
            <View accessible accessibilityRole="image" accessibilityLabel={facilityIcons.label} style={styles.icons}>
              {facilityIcons.shown.map((chip) => (
                <FacilityIcon key={chip.kind} kind={chip.kind} size={ROW_ICON_SIZE} color={color.fg.neutralSubtle} />
              ))}
              {facilityIcons.extra > 0 && (
                <Txt typography="t3" fontWeight="medium" color="neutralSubtle">
                  +{facilityIcons.extra}
                </Txt>
              )}
            </View>
          )}
          {connectionSummary.kind === 'single' && (
            <Chip.Button
              size="small"
              style={styles.connectionChip}
              onPress={() => onConnectionTap(connectionSummary.chip.targetSkkuId, connectionSummary.chip.toFloor)}
            >
              <Chip.PrefixIcon>
                <ArrowRightIcon size={LINE_ICON_SIZE} color={color.fg.neutral} weight="bold" />
              </Chip.PrefixIcon>
              <Chip.Label style={styles.connectionLabel}>{connectionSummary.chip.label}</Chip.Label>
            </Chip.Button>
          )}
          {connectionSummary.kind === 'many' && (
            <Chip.Button size="small" style={styles.connectionChip} onPress={onToggle}>
              <Chip.PrefixIcon>
                <ArrowRightIcon size={LINE_ICON_SIZE} color={color.fg.neutral} weight="bold" />
              </Chip.PrefixIcon>
              <Chip.Label style={styles.connectionLabel}>{tpl('building.connectionCount', connectionSummary.count)}</Chip.Label>
            </Chip.Button>
          )}
        </View>
        {expanded ? (
          <CaretDownIcon size={18} color={color.fg.placeholder} />
        ) : (
          <CaretRightIcon size={18} color={color.fg.placeholder} />
        )}
      </Pressable>

      {expanded && (
        <Animated.View
          entering={FadeIn.duration(SdsDuration.fast)}
          exiting={FadeOut.duration(SdsDuration.instant)}
          style={styles.rooms}
        >
          {row.facilityLines.map((line) => (
            <View key={line.id} style={styles.facilityLine}>
              <View style={styles.facilityLineIcon}>
                {line.kind !== 'other' && (
                  <FacilityIcon kind={line.kind} size={LINE_ICON_SIZE} color={color.fg.neutralSubtle} />
                )}
              </View>
              <Txt typography="t5" fontWeight="medium" style={styles.roomName}>
                {line.text}
              </Txt>
            </View>
          ))}
          {row.connections.map((connection) => (
            <Pressable
              key={`${connection.targetSkkuId}:${connection.toFloor}`}
              bg="transparent"
              feedback="color"
              accessibilityRole="button"
              onPress={() => onConnectionTap(connection.targetSkkuId, connection.toFloor)}
              style={styles.facilityLine}
            >
              <View style={styles.facilityLineIcon}>
                <ArrowRightIcon size={LINE_ICON_SIZE} color={color.fg.neutral} weight="bold" />
              </View>
              <Txt typography="t5" fontWeight="medium" style={styles.roomName}>
                {connection.label}
              </Txt>
            </Pressable>
          ))}
          {row.rooms.map((room) => {
            const highlighted = room.spaceCd === highlightSpaceCd;
            return (
              <View
                key={room.spaceCd}
                ref={roomRef(`room:${room.spaceCd}`)}
                collapsable={false}
                style={[styles.room, highlighted && styles.roomHighlight]}
              >
                <Txt
                  typography="t4"
                  fontWeight={highlighted ? 'bold' : 'medium'}
                  color={highlighted ? 'brand' : 'neutralSubtle'}
                  style={styles.roomCode}
                >
                  {room.spaceCd}
                </Txt>
                <Txt
                  typography="t5"
                  fontWeight={highlighted ? 'medium' : 'regular'}
                  color={highlighted ? 'brand' : 'neutral'}
                  style={styles.roomName}
                >
                  {getLocalizedText(room.name, lang)}
                </Txt>
              </View>
            );
          })}
        </Animated.View>
      )}
    </View>
  );
}

const ROW_INSET = SdsSpacing.x5 + TILE_SIZE + SdsSpacing.x3;

const useStyles = createThemedStyles(({ color }) => ({
  divider: {
    height: 1,
    marginLeft: ROW_INSET,
    backgroundColor: color.stroke.neutralSubtle,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x3,
    paddingHorizontal: SdsSpacing.x5,
    paddingVertical: SdsSpacing.x3,
  },
  tile: {
    width: TILE_SIZE,
    height: TILE_SIZE,
    borderRadius: SdsRadius.r3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  label: {
    flex: 1,
  },
  trailing: {
    flexDirection: 'row',
    alignItems: 'center',
    flexShrink: 0,
    gap: SdsSpacing.x2,
  },
  icons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x1,
  },
  connectionChip: {
    paddingHorizontal: SdsSpacing.x1,
  },
  connectionLabel: {
    paddingHorizontal: SdsSpacing.x1,
  },
  rooms: {
    paddingLeft: ROW_INSET,
    paddingRight: SdsSpacing.x5,
    paddingBottom: SdsSpacing.x3,
  },
  room: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x3,
    paddingVertical: SdsSpacing.x2_5,
  },
  facilityLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x2,
    paddingVertical: SdsSpacing.x2_5,
  },
  facilityLineIcon: {
    width: LINE_ICON_SIZE,
    alignItems: 'center',
  },
  roomHighlight: {
    backgroundColor: color.bg.brandWeak,
  },
  roomCode: {
    minWidth: SdsSpacing.x14,
  },
  roomName: {
    flex: 1,
  },
}));
