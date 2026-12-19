import { useEffect, useRef } from 'react';
import { View, type TextInput } from 'react-native';
import { SdsSpacing, useT } from '@skkuverse/shared';
import { SearchField, TextButton, createThemedStyles } from '@skkuverse/sds';

interface InsideSearchBarProps {
  value: string;
  onChangeText: (text: string) => void;
  onCancel: () => void;
}

export function InsideSearchBar({ value, onChangeText, onCancel }: InsideSearchBarProps) {
  const styles = useStyles();
  const { t } = useT();
  const inputRef = useRef<TextInput>(null);

  useEffect(() => {
    inputRef.current?.focus();
  }, []);

  return (
    <View style={styles.bar}>
      <SearchField
        ref={inputRef}
        value={value}
        onChangeText={onChangeText}
        placeholder={t('building.insideSearchPlaceholder')}
        hasClearButton
        autoCorrect={false}
        autoCapitalize="none"
        style={styles.field}
      />
      <TextButton typography="t5" fontWeight="medium" color="neutralMuted" onPress={onCancel} style={styles.cancel}>
        {t('common.cancel')}
      </TextButton>
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x3,
    paddingHorizontal: SdsSpacing.x5,
    paddingVertical: SdsSpacing.x2,
  },
  field: {
    flex: 1,
  },
  cancel: {
    alignSelf: 'center',
  },
}));
