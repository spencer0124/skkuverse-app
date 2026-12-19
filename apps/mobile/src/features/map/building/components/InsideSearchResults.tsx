import { View } from 'react-native';
import { SdsSpacing, useT } from '@skkuverse/shared';
import { Loader, Pressable, Txt, createThemedStyles, useSemanticColors } from '@skkuverse/sds';
import { FacilityIcon } from './FacilityIcon';
import type { InsideHit, InsideHitGroup, InsideSearchView } from './inside-search.rules';
import { useControlFill } from './useControlFill';

const ICON_CIRCLE = 30;

interface InsideSearchResultsProps {
  view: Exclude<InsideSearchView, 'idle'>;
  groups: InsideHitGroup[];
  onSelect: (hit: InsideHit) => void;
}

export function InsideSearchResults({ view, groups, onSelect }: InsideSearchResultsProps) {
  const styles = useStyles();
  const { t } = useT();

  if (view === 'loading') {
    return (
      <View style={styles.state}>
        <Loader size="small" />
      </View>
    );
  }
  if (view === 'empty' || view === 'error') {
    return (
      <View style={styles.state}>
        <Txt typography="t5" color="neutralSubtle" style={styles.stateText}>
          {t(view === 'empty' ? 'building.insideSearchEmpty' : 'building.insideSearchFailed')}
        </Txt>
      </View>
    );
  }

  return (
    <View>
      {groups.map((group) => (
        <View key={group.key}>
          <Txt typography="t4" fontWeight="bold" color="neutralSubtle" accessibilityRole="header" style={styles.floor}>
            {group.floorName}
          </Txt>
          {group.hits.map((hit) => (
            <HitRow key={hit.key} hit={hit} onSelect={onSelect} />
          ))}
        </View>
      ))}
    </View>
  );
}

function HitRow({ hit, onSelect }: { hit: InsideHit; onSelect: (hit: InsideHit) => void }) {
  const styles = useStyles();
  const color = useSemanticColors();
  const controlFill = useControlFill();
  const enabled = hit.target !== null;

  return (
    <Pressable bg="transparent" feedback="color" disabled={!enabled} onPress={() => onSelect(hit)} style={styles.row}>
      {hit.kind === 'room' ? (
        <>
          <Txt typography="t4" fontWeight="medium" color="neutralSubtle" style={styles.code}>
            {hit.code}
          </Txt>
          <Txt typography="t5" color="neutral" style={styles.name}>
            {hit.name}
          </Txt>
        </>
      ) : (
        <>
          {hit.facilityKind !== 'other' && (
            <View style={[styles.icon, { backgroundColor: controlFill }]}>
              <FacilityIcon kind={hit.facilityKind} size={14} color={color.fg.neutralSubtle} />
            </View>
          )}
          <Txt typography="t5" color="neutral" style={styles.name}>
            {hit.name}
          </Txt>
        </>
      )}
    </Pressable>
  );
}

const useStyles = createThemedStyles(() => ({
  floor: {
    paddingHorizontal: SdsSpacing.x5,
    paddingTop: SdsSpacing.x4,
    paddingBottom: SdsSpacing.x1,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x3,
    paddingHorizontal: SdsSpacing.x5,
    paddingVertical: SdsSpacing.x2_5,
  },
  code: {
    minWidth: SdsSpacing.x14,
  },
  name: {
    flex: 1,
  },
  icon: {
    width: ICON_CIRCLE,
    height: ICON_CIRCLE,
    borderRadius: ICON_CIRCLE / 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  state: {
    alignItems: 'center',
    paddingVertical: SdsSpacing.x10,
  },
  stateText: {
    textAlign: 'center',
  },
}));
