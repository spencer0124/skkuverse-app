import { Stack } from 'expo-router';
import { isLiquidGlassAvailable } from 'expo-glass-effect';
import { NoticesTabScreen } from './NoticesTabScreen';
import { OnboardingLanding } from './components/OnboardingLanding';
import { NoticesSearchFallbackBar } from './components/NoticesSearchFallbackBar';
import { useNoticesTab } from './useNoticesTab';

const GLASS_AVAILABLE = isLiquidGlassAvailable();

export function NoticesTab() {
  const { showsLanding, openOnboarding, handleExistingAccountSignIn, signingIn, signInError } =
    useNoticesTab();

  // Inline setOptions is sticky, so both branches set `headerShown`.
  if (showsLanding) {
    return (
      <>
        <Stack.Screen options={{ headerShown: false }} />
        <OnboardingLanding
          onStartPress={openOnboarding}
          onExistingAccountPress={handleExistingAccountSignIn}
          loading={signingIn}
          signInError={signInError}
        />
      </>
    );
  }

  return (
    <>
      <Stack.Screen options={{ headerShown: true }} />
      <NoticesTabScreen />
      {!GLASS_AVAILABLE && <NoticesSearchFallbackBar />}
    </>
  );
}
