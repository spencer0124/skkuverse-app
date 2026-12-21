import { StyleSheet, View } from 'react-native';
import { Button, Loader, ResultSection } from '@skkuverse/sds';
import { useT, type Campus } from '@skkuverse/shared';
import { GoogleIcon } from '@/components/GoogleIcon';
import { OnboardingLayout } from '@/components/OnboardingLayout';
import { CampusStep } from '@/features/profile/CampusStep';
import { PrimaryDeptStep } from './components/PrimaryDeptStep';
import { InterestDeptStep } from './components/InterestDeptStep';
import { LoginStep } from './components/LoginStep';
import { NotificationStep } from './components/NotificationStep';
import { NoticeCategoriesStep } from './components/NoticeCategoriesStep';
import { CompletionStep } from './components/CompletionStep';
import { ExitDialog } from './components/ExitDialog';
import { ONBOARDING_STEP } from './onboarding.constants';
import { useOnboarding } from './useOnboarding';

export function OnboardingScreen() {
  const { t } = useT();
  const {
    state,
    dispatch,
    tabsLoading,
    tabsError,
    refetchTabs,
    deptList,
    loginLoading,
    loginError,
    showExitDialog,
    setShowExitDialog,
    handleBack,
    handleLeave,
    handleSignIn,
    handleSkipInterests,
    skipNotificationsAndRegisterDevice,
    openDeptSurveyAndSkipPrimaryDept,
    ctaDisabled,
    ctaLabel,
    onCtaPress,
  } = useOnboarding();

  const renderStep = () => {
    const needsDeptData =
      state.step >= ONBOARDING_STEP.primaryDept && state.step <= ONBOARDING_STEP.login;
    if (needsDeptData && tabsLoading && deptList.length === 0) {
      return (
        <View style={stepStyles.placeholder}>
          <Loader size="medium" tone="neutral" delay={700} />
        </View>
      );
    }
    if (needsDeptData && tabsError && deptList.length === 0) {
      return (
        <ResultSection
          size="medium"
          description={t('notifications.loadError')}
          primaryActionProps={{ children: t('notifications.retry'), onPress: () => refetchTabs() }}
        />
      );
    }

    switch (state.step) {
      case ONBOARDING_STEP.campus:
        return (
          <CampusStep
            selected={state.campus}
            onSelect={(campus: Campus) => dispatch({ type: 'SET_CAMPUS', campus })}
          />
        );
      case ONBOARDING_STEP.primaryDept:
        return (
          <PrimaryDeptStep
            campus={state.campus!}
            sources={deptList}
            selectedId={state.primaryDeptId}
            onSelect={(deptId: string) => dispatch({ type: 'SET_PRIMARY_DEPT', deptId })}
          />
        );
      case ONBOARDING_STEP.interestDept:
        return (
          <InterestDeptStep
            campus={state.campus!}
            primaryDeptId={state.primaryDeptId}
            sources={deptList}
            selectedIds={state.interestDeptIds}
            onToggle={(deptId: string) => dispatch({ type: 'TOGGLE_INTEREST_DEPT', deptId })}
          />
        );
      case ONBOARDING_STEP.login:
        return (
          <LoginStep
            campus={state.campus!}
            primaryDeptId={state.primaryDeptId}
            interestDeptIds={state.interestDeptIds}
            sources={deptList}
            loginError={loginError}
          />
        );
      case ONBOARDING_STEP.notification:
        return <NotificationStep />;
      case ONBOARDING_STEP.noticeCategories:
        return <NoticeCategoriesStep />;
      case ONBOARDING_STEP.completion:
        return <CompletionStep userName={state.userName ?? ''} />;
    }
  };

  return (
    <>
      <OnboardingLayout
        backLabel="뒤로"
        onBack={handleBack}
        ctaLabel={ctaLabel}
        ctaDisabled={ctaDisabled}
        onCtaPress={onCtaPress}
        minimal={state.step === ONBOARDING_STEP.completion}
        fullBleed={state.step === ONBOARDING_STEP.noticeCategories}
        ctaContent={
          state.step === ONBOARDING_STEP.login
            ? (
                <Button
                  tone="neutral"
                  size="large"
                  display="block"
                  loading={loginLoading}
                  onPress={handleSignIn}
                  leftAccessory={<GoogleIcon size={20} />}
                >
                  {t('onboarding.loginCta')}
                </Button>
              )
            : undefined
        }
        secondaryAction={
          state.step === ONBOARDING_STEP.primaryDept
            ? { label: t('onboarding.primaryDeptUnsupportedHelp'), onPress: openDeptSurveyAndSkipPrimaryDept }
            : state.step === ONBOARDING_STEP.interestDept
            ? { label: t('onboarding.skip'), onPress: handleSkipInterests }
            : state.step === ONBOARDING_STEP.notification
            ? { label: t('onboarding.notificationSkip'), onPress: skipNotificationsAndRegisterDevice }
            : undefined
        }
      >
        {renderStep()}
      </OnboardingLayout>

      <ExitDialog
        open={showExitDialog}
        onContinue={() => setShowExitDialog(false)}
        onLeave={handleLeave}
      />
    </>
  );
}

const stepStyles = StyleSheet.create({
  placeholder: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
});
