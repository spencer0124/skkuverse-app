import { useCallback, useEffect, useRef, type RefObject } from 'react';
import { View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';
import { ArrowRightIcon, CaretDownIcon, CaretRightIcon } from 'phosphor-react-native';
import { SdsDuration, SdsRadius, SdsSpacing, getLocalizedText } from '@skkuverse/shared';
import { Chip, Pressable, Txt, createThemedStyles, useSemanticColors } from '@skkuverse/sds';
import { useAppLanguage } from '../../useAppLanguage';
import type { FloorRow } from './floor-guide.rules';
import { FacilityIcon } from './FacilityIcon';
import { useControlFill } from './useControlFill';

const TILE_SIZE = 40;
const FACILITY_CHIP_SIZE = 30;
const FACILITY_ICON_SIZE = 14;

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
  const hasChips = row.facilityChips.length > 0 || row.connections.length > 0;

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
        <View style={styles.texts}>
          <Txt typography="t6" fontWeight="medium" numberOfLines={2} style={styles.label}>
            {row.label}
          </Txt>
          {hasChips && (
            <View style={styles.chips}>
              {row.facilityChips.map((chip) => (
                <View
                  key={chip.kind}
                  accessible
                  accessibilityRole="image"
                  accessibilityLabel={chip.label}
                  style={[styles.facilityChip, { backgroundColor: controlFill }]}
                >
                  <FacilityIcon kind={chip.kind} size={FACILITY_ICON_SIZE} color={color.fg.neutralSubtle} />
                </View>
              ))}
              {row.connections.map((connection) => (
                <Chip.Button
                  key={`${connection.targetSkkuId}:${connection.toFloor}`}
                  size="small"
                  style={styles.connectionChip}
                  onPress={() => onConnectionTap(connection.targetSkkuId, connection.toFloor)}
                >
                  <Chip.PrefixIcon>
                    <ArrowRightIcon size={FACILITY_ICON_SIZE} color={color.fg.neutral} weight="bold" />
                  </Chip.PrefixIcon>
                  <Chip.Label style={styles.connectionLabel}>{connection.label}</Chip.Label>
                </Chip.Button>
              ))}
            </View>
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
                  <FacilityIcon kind={line.kind} size={FACILITY_ICON_SIZE} color={color.fg.neutralSubtle} />
                )}
              </View>
              <Txt typography="t5" fontWeight="medium" style={styles.roomName}>
                {line.text}
              </Txt>
            </View>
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
  texts: {
    flex: 1,
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    columnGap: SdsSpacing.x1_5,
    rowGap: SdsSpacing.x2,
  },
  connectionChip: {
    paddingHorizontal: SdsSpacing.x1,
  },
  connectionLabel: {
    paddingHorizontal: SdsSpacing.x1,
  },
  label: {
    maxWidth: '100%',
    flexGrow: 1,
  },
  // WHY: an auto left margin keeps the group at the right edge on a line of its own, where the label's grow cannot push it.
  chips: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'flex-end',
    alignItems: 'center',
    gap: SdsSpacing.x1_5,
    maxWidth: '100%',
    marginLeft: 'auto',
  },
  facilityChip: {
    width: FACILITY_CHIP_SIZE,
    height: FACILITY_CHIP_SIZE,
    borderRadius: SdsRadius.full,
    alignItems: 'center',
    justifyContent: 'center',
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
    width: FACILITY_ICON_SIZE,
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
