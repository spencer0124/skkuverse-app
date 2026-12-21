import { Stack } from 'expo-router';
import { NoticesTabScreen } from './NoticesTabScreen';
import { OnboardingLanding } from './components/OnboardingLanding';
import { NoticesSearchFallbackBar } from './components/NoticesSearchFallbackBar';
import { useIsNoticesAccessoryShown } from './useNoticesAccessoryAllowed';
import { useNoticesTab } from './useNoticesTab';

export function NoticesTab() {
  const { showsLanding, openOnboarding, handleExistingAccountSignIn, signingIn, signInError } =
    useNoticesTab();
  const isAccessoryShown = useIsNoticesAccessoryShown();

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
      {!isAccessoryShown && <NoticesSearchFallbackBar />}
    </>
  );
}
