import type { ComponentType } from 'react';
import { StyleSheet } from 'react-native';
import { CopyIcon, EnvelopeSimpleIcon, PhoneIcon, type IconProps } from 'phosphor-react-native';
import { useT, SdsSpacing } from '@skkuverse/shared';
import { ListRow, Sheet, Txt, useSemanticColors, useSheetBottomInset } from '@skkuverse/sds';
import type { NoticeContact, NoticeContactChoice } from '../notice-refs.types';

interface Props {
  open: boolean;
  contact: NoticeContact | null;
  onChoose: (choice: NoticeContactChoice) => void;
  onDismiss: () => void;
}

export function NoticeContactSheet({ open, contact, onChoose, onDismiss }: Props) {
  const { t } = useT();
  const bottomInset = useSheetBottomInset();
  const isPhone = contact?.kind === 'phone';
  const value = contact?.value ?? '';

  return (
    <Sheet open={open} position={{ kind: 'fit' }} backdrop onDismiss={onDismiss} accessibility={{ label: value }}>
      <Sheet.View style={[styles.content, { paddingBottom: CONTENT_BOTTOM_PAD + bottomInset }]}>
        <Txt typography="t10" fontWeight="bold" color="neutral" numberOfLines={2} style={styles.title}>
          {value}
        </Txt>
        <ChoiceRow
          Icon={isPhone ? PhoneIcon : EnvelopeSimpleIcon}
          label={t(isPhone ? 'notices.contact.call' : 'notices.contact.email')}
          onPress={() => onChoose('reach')}
        />
        <ChoiceRow Icon={CopyIcon} label={t('notices.contact.copy')} onPress={() => onChoose('copy')} />
      </Sheet.View>
    </Sheet>
  );
}

function ChoiceRow({
  Icon,
  label,
  onPress,
}: {
  Icon: ComponentType<IconProps>;
  label: string;
  onPress: () => void;
}) {
  const color = useSemanticColors();
  return (
    <ListRow
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      verticalPadding="small"
      left={<Icon size={ICON_SIZE} color={color.fg.neutralSubtle} />}
      contents={<ListRow.Texts layout="1RowTypeA" top={label} />}
    />
  );
}

const ICON_SIZE = 20;
const CONTENT_BOTTOM_PAD = 24;

const styles = StyleSheet.create({
  content: {
    paddingTop: SdsSpacing.x5,
    width: '100%',
    maxWidth: 600,
    alignSelf: 'center',
  },
  title: {
    paddingHorizontal: SdsSpacing.x6,
    paddingBottom: SdsSpacing.x2,
  },
});
