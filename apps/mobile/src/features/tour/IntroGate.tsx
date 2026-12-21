import type { ReactNode } from 'react';
import { ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Button, FixedBottomCTA, TextButton, Txt, createThemedStyles } from '@skkuverse/sds';
import { useT, SdsSpacing, type TranslationKey } from '@skkuverse/shared';

import { GoogleIcon } from '@/components/GoogleIcon';
import { IntroDots } from '@/features/tour/components/IntroDots';
import { IntroEmojiField } from '@/features/tour/components/IntroEmojiField';
import { IntroPage } from '@/features/tour/components/IntroPage';
import { ScreenshotFigure } from '@/features/tour/components/ScreenshotFigure';
import type { IntroStepKey } from '@/platform/analytics.types';
import { INTRO_PAGE_KEYS } from './intro.constants';
import { useIntro } from './useIntro';

const SHUTTLE_SHOT = require('../../../assets/images/screenshots/shuttle.jpg');
const MAP_SHOT = require('../../../assets/images/screenshots/eskara-map.jpg');
const NOTICE_SHOT = require('../../../assets/images/screenshots/notice-detail.jpg');

interface IntroPageContent {
  titleKey: TranslationKey;
  bodyKey: TranslationKey;
  figure: ReactNode;
}

const INTRO_PAGES: Record<IntroStepKey, IntroPageContent> = {
  shuttle: {
    titleKey: 'intro.shuttleTitle',
    bodyKey: 'intro.shuttleBody',
    figure: <ScreenshotFigure source={SHUTTLE_SHOT} aspect={750 / 567} />,
  },
  map: {
    titleKey: 'intro.mapTitle',
    bodyKey: 'intro.mapBody',
    figure: <ScreenshotFigure source={MAP_SHOT} aspect={750 / 1533} />,
  },
  notices: {
    titleKey: 'intro.noticesTitle',
    bodyKey: 'intro.noticesBody',
    figure: <ScreenshotFigure source={NOTICE_SHOT} aspect={750 / 678} />,
  },
  login: {
    titleKey: 'intro.loginTitle',
    bodyKey: 'intro.loginBody',
    figure: <IntroEmojiField />,
  },
};

interface Props {
  onDone: () => void;
}

export function IntroScreen({ onDone }: Props) {
  const styles = useStyles();
  const { t } = useT();
  const {
    width,
    scrollRef,
    index,
    pageCount,
    signingIn,
    signInError,
    onLoginPage,
    handleMomentumEnd,
    handleAdvance,
    handleSkip,
    handleSignIn,
  } = useIntro(onDone);

  return (
    <SafeAreaView style={styles.container} edges={['top']}>
      <IntroDots count={pageCount} activeIndex={index} />

      <ScrollView
        ref={scrollRef}
        horizontal
        pagingEnabled
        scrollEnabled={!signingIn}
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleMomentumEnd}
        style={styles.pager}
      >
        {INTRO_PAGE_KEYS.map((key) => {
          const { titleKey, bodyKey, figure } = INTRO_PAGES[key];
          return <IntroPage key={key} width={width} title={t(titleKey)} body={t(bodyKey)} figure={figure} />;
        })}
      </ScrollView>

      <FixedBottomCTA>
        {onLoginPage ? (
          <>
            <Button
              tone="neutral"
              size="large"
              display="block"
              loading={signingIn}
              onPress={handleSignIn}
              leftAccessory={<GoogleIcon size={20} />}
            >
              {t('intro.loginCta')}
            </Button>
            <TextButton
              typography="t5"
              color="placeholder"
              fontWeight="medium"
              disabled={signingIn}
              onPress={handleSkip}
              style={styles.skipButton}
            >
              {t('intro.loginSkip')}
            </TextButton>
            {signInError ? (
              <Txt typography="t3" color="critical" style={styles.error}>
                {signInError}
              </Txt>
            ) : null}
          </>
        ) : (
          <Button tone="brand" size="large" display="block" onPress={handleAdvance}>
            {t('intro.next')}
          </Button>
        )}
      </FixedBottomCTA>
    </SafeAreaView>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  container: {
    flex: 1,
    backgroundColor: color.bg.layerDefault,
  },
  pager: {
    flex: 1,
  },
  skipButton: {
    alignSelf: 'center',
    marginTop: SdsSpacing.x1,
    paddingVertical: SdsSpacing.x2,
  },
  error: {
    textAlign: 'center',
    marginTop: SdsSpacing.x2,
  },
}));
