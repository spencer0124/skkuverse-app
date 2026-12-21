import React from 'react';
import { StyleSheet, View } from 'react-native';
import {
  pickI18nText,
  SdsSpacing,
  useT,
} from '@skkuverse/shared';
import { Txt } from '@skkuverse/sds';
import { PlaceActionsRow } from './PlaceActionsRow';
import { PlaceGallery } from './PlaceGallery';
import { PlaceHighlight } from './PlaceHighlight';
import { statusLineOf } from './place-format.rules';
import { heroGallery, highlightBlock, placeBody, soleInstagram } from '../place-detail.rules';
import type { PlaceDetail } from '../place-detail.types';
import type { MapOverlay } from '../../overlay.types';
import { useAppLanguage } from '../../useAppLanguage';

interface PlaceSummaryProps {
  place: MapOverlay;
  detail: PlaceDetail | null;
  now: number;
  onNavigateAway?: () => void;
}

export function PlaceSummary({
  place,
  detail,
  now,
  onNavigateAway,
}: PlaceSummaryProps) {
  const { t, tpl } = useT();
  const lang = useAppLanguage();

  const orgSource = detail?.org ?? place.subtitle;
  const orgText = orgSource ? pickI18nText(orgSource, lang) : null;
  const meta = [
    detail?.locationLabel ? pickI18nText(detail.locationLabel, lang) : null,
    orgText,
  ]
    .filter(Boolean)
    .join(' · ');

  const blocks = detail?.blocks ?? [];
  const highlight = highlightBlock(blocks);
  const hero = heroGallery(placeBody(blocks));
  const status = statusLineOf(place.hours, now, t, tpl);
  const inlineInstagram = soleInstagram(place.actions, detail?.actions ?? []);

  return (
    <View style={styles.summary}>
      <View style={styles.heading}>
        <Txt typography="t3" color="neutralSubtle">
          {status.text}
        </Txt>
        {meta ? (
          <Txt typography="t3" color="neutralSubtle" numberOfLines={2}>
            {meta}
          </Txt>
        ) : null}
      </View>

      {inlineInstagram ? null : (
        <PlaceActionsRow
          actions={place.actions}
          detailActions={detail?.actions ?? []}
          onNavigateAway={onNavigateAway}
        />
      )}

      {highlight ? <PlaceHighlight block={highlight} /> : null}

      {hero ? <PlaceGallery images={hero.images} /> : null}
    </View>
  );
}

const styles = StyleSheet.create({
  summary: { gap: SdsSpacing.x3, paddingBottom: SdsSpacing.x5 },
  heading: { gap: SdsSpacing.x1 },
});
