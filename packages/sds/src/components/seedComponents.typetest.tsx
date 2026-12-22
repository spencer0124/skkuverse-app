import React from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { asSdsColor, type FgColorName, type SdsColor } from '@skkuverse/shared';
import { useSemanticColors } from '../core/theme';
import { Badge } from './badge';
import { Border } from './border';
import { Button } from './button';
import { ActionableCallout, Callout, DismissibleCallout } from './callout';
import { Chip } from './chip';
import { ListHeader } from './list-header';
import { TextButton } from './text-button';
import { IconButton } from './icon-button';
import { ListRow } from './list-row';
import { Loader } from './loader';
import { Pressable } from './pressable';
import { ResultSection } from './result-section';
import { Skeleton } from './skeleton';
import { Toast } from './toast';
import { Txt, type TxtColor } from './txt';
import type * as SdsApi from '../index';

const noop = () => {};

export function SeedComponentTypeTests() {
  return (
    <>
      <Chip.Toggle tone="brand" checked onCheckedChange={(checked: boolean) => void checked}>
        <Chip.Label>label</Chip.Label>
      </Chip.Toggle>
      {/* @ts-expect-error */}
      <Chip.Button tone="brand" onPress={noop}>
        <Chip.Label>label</Chip.Label>
      </Chip.Button>
      {/* @ts-expect-error */}
      <Chip.Button variant="outlineStrong" onPress={noop}>
        <Chip.Label>label</Chip.Label>
      </Chip.Button>
      {/* @ts-expect-error */}
      <Chip.RadioItem>
        <Chip.Label>label</Chip.Label>
      </Chip.RadioItem>
      {/* @ts-expect-error */}
      <Chip.Toggle checked>label</Chip.Toggle>
      {/* @ts-expect-error */}
      <Chip.RadioItem value="a">{`${1}`}</Chip.RadioItem>
      {/* @ts-expect-error */}
      <Chip.Button onPress={noop}><Chip.PrefixIcon>{null}</Chip.PrefixIcon>label</Chip.Button>

      <Callout tone="critical" description="text" />
      {/* @ts-expect-error */}
      <Callout tone="magic" description="text" />
      {/* @ts-expect-error */}
      <ActionableCallout description="text" onPress={noop} linkProps={{ children: 'link', onPress: noop }} />
      {/* @ts-expect-error */}
      <DismissibleCallout description="text" />

      <Button tone="critical" variant="weak" size="xsmall" onPress={noop}>
        label
      </Button>
      {/* @ts-expect-error */}
      <Button type="primary" onPress={noop}>
        label
      </Button>
      {/* @ts-expect-error */}
      <Button style="weak" onPress={noop}>
        label
      </Button>
      {/* @ts-expect-error */}
      <Button size="big" onPress={noop}>
        label
      </Button>
      {/* @ts-expect-error */}
      <Button tone="light" onPress={noop}>
        label
      </Button>

      <Loader tone="staticWhite" />
      {/* @ts-expect-error */}
      <Loader type="dark" />
      <Border variant="height16" />
      {/* @ts-expect-error */}
      <Border type="full" />
      <ListRow contents={<ListRow.Texts layout="1RowTypeA" top="t" />} verticalPadding="xsmall" />
      {/* @ts-expect-error */}
      <ListRow.Texts type="1RowTypeA" top="t" />
      {/* @ts-expect-error */}
      <ListRow verticalPadding="extraSmall" />
      <Badge size="xsmall">x</Badge>
      {/* @ts-expect-error */}
      <Badge size="tiny">x</Badge>
      <IconButton icon={null} variant="outline" label="x" />
      {/* @ts-expect-error */}
      <IconButton icon={null} variant="clear" label="x" />

      <ResultSection size="medium" primaryActionProps={{ children: 'retry', onPress: noop, loading: true }} />
      {/* @ts-expect-error */}
      <ResultSection primaryActionProps={{ children: 'retry', onPress: noop, type: 'primary' }} />
      {/* @ts-expect-error */}
      <ResultSection secondaryActionProps={{ children: 'later', onPress: noop, loading: true }} />
    </>
  );
}

const roleName: Extract<TxtColor, FgColorName> = 'neutralSubtle';
// @ts-expect-error
const notARole: Extract<TxtColor, FgColorName> = 'neutralSubtl';
void roleName;
void notARole;

const sheet = StyleSheet.create({ box: { padding: 8 }, surface: { backgroundColor: '#FFFFFF' } });
const textSheet = StyleSheet.create({ solid: { lineHeight: 20 } });

export function RefusalTypeTests() {
  const color = useSemanticColors();
  const vouched: SdsColor = asSdsColor('#1F3D2E');
  // @ts-expect-error
  const hex: SdsColor = '#191F28';

  return (
    <>
      <ActivityIndicator color={color.fg.brand} />
      <Txt color="neutralSubtle">x</Txt>
      <Txt style={{ color: vouched }}>x</Txt>
      {/* @ts-expect-error */}
      <Txt color="#191F28">x</Txt>
      {/* @ts-expect-error */}
      <Txt color={hex}>x</Txt>

      <Pressable bg="neutralWeak" style={sheet.box} />
      {/* @ts-expect-error */}
      <Pressable style={{ backgroundColor: color.bg.neutralWeak }} />
      {/* @ts-expect-error */}
      <Pressable style={sheet.surface} />
      {/* @ts-expect-error */}
      <Chip.Button style={{ backgroundColor: color.bg.brandSolid }} onPress={noop}>
        <Chip.Label>label</Chip.Label>
      </Chip.Button>

      <Txt color="neutralSubtle">x</Txt>
      <Txt color="onBrandSolid">x</Txt>

      <Badge color="informative" backgroundColor="informativeWeak">x</Badge>
      <Badge color={vouched} backgroundColor={vouched}>x</Badge>
      {/* @ts-expect-error */}
      <Badge color="#FF0000">x</Badge>
      {/* @ts-expect-error */}
      <Badge backgroundColor="#FFEEEE">x</Badge>
      <TextButton typography="t5" color="placeholder">x</TextButton>
      {/* @ts-expect-error */}
      <TextButton typography="t5" color="#8B95A1">x</TextButton>
      {/* @ts-expect-error */}
      <Button color="#FFFFFF" onPress={noop}>
        label
      </Button>
      {/* @ts-expect-error */}
      <IconButton icon={null} bgColor="#3182F6" label="x" />
      <ListHeader.TitleParagraph color="neutralMuted">x</ListHeader.TitleParagraph>
      {/* @ts-expect-error */}
      <ListHeader.TitleParagraph color="#4E5968">x</ListHeader.TitleParagraph>
      <Loader customStrokeColor="brandContrast" />
      {/* @ts-expect-error */}
      <Loader customStrokeColor="#FF6600" />

      <Txt fontWeight="semiBold">x</Txt>
      {/* @ts-expect-error */}
      <Txt fontWeight="extraBold">x</Txt>

      <Txt style={[sheet.box, { textAlign: 'center', color: vouched }]}>x</Txt>
      {/* @ts-expect-error */}
      <Txt style={{ fontSize: 15 }}>x</Txt>
      {/* @ts-expect-error */}
      <Txt style={textSheet.solid}>x</Txt>
      {/* @ts-expect-error */}
      <Txt style={[sheet.box, { letterSpacing: -0.2 }]}>x</Txt>
      {/* @ts-expect-error */}
      <Txt style={{ fontFamily: 'Courier' }}>x</Txt>
      {/* @ts-expect-error */}
      <Txt style={{ fontWeight: '700' }}>x</Txt>

      <ListRow contents={null} disabled />
      {/* @ts-expect-error */}
      <ListRow contents={null} disabled disabledStyle="type1" />
      <Skeleton shape="avatar" height={40} />
      <Skeleton borderRadius={12} height={40} />
      {/* @ts-expect-error */}
      <Skeleton shape="text" borderRadius={12} />
      {/* @ts-expect-error */}
      <Toast open text="x" duration={5} onClose={noop} />
    </>
  );
}

// @ts-expect-error
export type NoUseAdaptive = typeof SdsApi.useAdaptive;
// @ts-expect-error
export type NoAdaptiveColorProvider = typeof SdsApi.AdaptiveColorProvider;
// @ts-expect-error
export type NoColorSeeds = typeof SdsApi.colorSeeds;
// @ts-expect-error
export type NoGetAdaptiveColors = typeof SdsApi.getAdaptiveColors;
// @ts-expect-error
export const noTokenOverride: SdsApi.SDSProviderProps = { token: { color: { primary: '#000000' } } };
// @ts-expect-error
export type NoSdsColors = typeof import('@skkuverse/shared').SdsColors;
// @ts-expect-error
export type NoResolveSdsColors = typeof import('@skkuverse/shared').resolveSdsColors;
