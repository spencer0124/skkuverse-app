import { SafeAreaView } from 'react-native-safe-area-context';
import { LockIcon } from 'phosphor-react-native';
import { ResultSection, Txt, createThemedStyles, useSemanticColors } from '@skkuverse/sds';
import { SdsSpacing, useT } from '@skkuverse/shared';

interface Props {
  onSignIn: () => void;
  loading: boolean;
  error: string | null;
}

export function TaxiSignInGate({ onSignIn, loading, error }: Props) {
  const color = useSemanticColors();
  const styles = useStyles();
  const { t } = useT();
  return (
    <SafeAreaView style={styles.container} edges={['bottom']}>
      <ResultSection
        asset={<LockIcon size={SdsSpacing.x10} color={color.fg.placeholder} />}
        description="택시 같이 타기는 성균관대 계정으로 로그인하면 이용할 수 있어요"
        primaryActionProps={{ children: t('auth.googleSignIn'), onPress: onSignIn, tone: 'brand', loading }}
      />
      {error ? (
        <Txt typography="t3" color="critical" style={styles.error}>
          {error}
        </Txt>
      ) : null}
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  container: {
    flex: 1,
    backgroundColor: color.bg.layerDefault,
  },
  error: {
    textAlign: 'center',
    paddingHorizontal: SdsSpacing.x6,
  },
}));
