import React from 'react';
import { View } from 'react-native';
import {
  Badge,
  BadgeNavRow,
  Border,
  ListHeader,
  ListRow,
  borderVariantMap,
  listRowVariantMap,
} from '@skkuverse/sds';
import { Caption } from './Caption';
import { Group } from './Group';
import { useStyles } from './Section';
import { noop } from './catalog.constants';

export function ListStates() {
  const styles = useStyles();
  return (
    <>
      <Group label="ListRow — verticalPadding (listRowVariantMap)">
        <View style={styles.frame}>
          {listRowVariantMap.verticalPadding.map((verticalPadding, index) => (
            <React.Fragment key={verticalPadding}>
              {index > 0 ? <Border variant="padding24" /> : null}
              <ListRow
                verticalPadding={verticalPadding}
                contents={<ListRow.Texts layout="1RowTypeA" top={`verticalPadding="${verticalPadding}"`} />}
                withArrow
                onPress={noop}
              />
            </React.Fragment>
          ))}
        </View>
      </Group>

      <Group label="ListRow — horizontalPadding · alignment · faded">
        <View style={styles.frame}>
          {listRowVariantMap.horizontalPadding.map((horizontalPadding) => (
            <ListRow
              key={horizontalPadding}
              horizontalPadding={horizontalPadding === 'none' ? 0 : undefined}
              contents={<ListRow.Texts layout="2RowTypeA" top={`horizontalPadding="${horizontalPadding}"`} bottom="A second line" />}
              onPress={noop}
            />
          ))}
          <Border variant="full" />
          {listRowVariantMap.leftAlignment.map((alignment) => (
            <ListRow
              key={alignment}
              leftAlignment={alignment}
              rightAlignment={alignment}
              left={<ListRow.LeftText>Left</ListRow.LeftText>}
              contents={
                <ListRow.Texts layout="3RowTypeA" top={`alignment="${alignment}"`} middle="The main line" bottom="And a third" />
              }
              right={<Badge size="small">Right</Badge>}
            />
          ))}
          <Border variant="full" />
          {listRowVariantMap.faded.map((faded) => (
            <ListRow
              key={String(faded)}
              disabled={faded}
              contents={<ListRow.Texts layout="1RowTypeB" top={faded ? 'disabled (faded)' : 'enabled'} />}
              withArrow
              onPress={noop}
            />
          ))}
        </View>
      </Group>

      <Group label="ListRow — card (press to see the inset card)">
        <View style={styles.frame}>
          {listRowVariantMap.card.map((card) => (
            <ListRow
              key={String(card)}
              card={card}
              contents={<ListRow.Texts layout="2RowTypeE" top={`card={${card}}`} bottom="A caption line" />}
              right={<Badge size="small">Thumb</Badge>}
              onPress={noop}
            />
          ))}
        </View>
      </Group>

      <Group label="ListHeader — upper · right text · right arrow · lower">
        <ListHeader
          upper={<ListHeader.DescriptionParagraph>Upper description</ListHeader.DescriptionParagraph>}
          title={<ListHeader.TitleParagraph typography="t7" fontWeight="bold">Title</ListHeader.TitleParagraph>}
          right={<ListHeader.RightText typography="t3">Right text</ListHeader.RightText>}
        />
        <ListHeader
          title={<ListHeader.TitleParagraph typography="t9" fontWeight="bold">A larger title</ListHeader.TitleParagraph>}
          right={<ListHeader.RightArrow typography="t3" onPress={noop}>More</ListHeader.RightArrow>}
          lower={<ListHeader.DescriptionParagraph>Lower description</ListHeader.DescriptionParagraph>}
        />
      </Group>

      <Group label="Border — variant (borderVariantMap)">
        {borderVariantMap.variant.map((variant) => (
          <View key={variant} style={styles.rowBlock}>
            <Caption>{`variant="${variant}"`}</Caption>
            <Border variant={variant} />
          </View>
        ))}
      </Group>

      <Group label="BadgeNavRow — with subtitle · disabled">
        <View style={styles.frame}>
          <BadgeNavRow badge="A" title="A row with a badge" subtitle="And its subtitle" onPress={noop} />
          <BadgeNavRow badge="B" title="Disabled" onPress={noop} disabled />
        </View>
      </Group>
    </>
  );
}
