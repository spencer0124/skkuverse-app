import { useCallback, useEffect, useMemo, useReducer } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { KeyboardController } from 'react-native-keyboard-controller';
import { useSemanticColors } from '@skkuverse/sds';
import { useT, type Campus, authStore } from '@skkuverse/shared';
import { requireSession } from '@/features/auth/auth.service';
import { logHandledError } from '@/platform/crashlytics';
import {
  logOnboardingStep,
  logScreenView,
} from '@/platform/analytics';
import { ONBOARDING_STEP, STEP_KEYS, UNSUPPORTED_DEPT_SURVEY_URL } from './onboarding.constants';
import { initialState, reducer } from './onboarding.rules';
import { decideOnboardingCompletion } from './completion.rules';
import { assembleOnboardingPickerSelections } from './picker-selections.rules';
import { commitOnboarding } from './onboarding.service';
import { fillProfileIfMissing } from '@/features/profile/profile.service';
import { openInAppBrowser } from '@/platform/handoff';
import { DEPT_TAB_KEY } from '../notices.constants';
import { useNoticeTabs } from '../useNoticeTabs';
import type { TabSource } from '../notices.types';
import { useNotificationChoice } from './components/useNotificationChoice';
import { useWizardBack } from './components/useWizardBack';
import { useWizardSignIn } from './components/useWizardSignIn';

export function useOnboarding() {
  const router = useRouter();
  const { t } = useT();
  const color = useSemanticColors();
  const [state, dispatch] = useReducer(reducer, undefined, () => {
    const auth = authStore.getState();
    const signedIn = !auth.isAnonymous && !!auth.uid;
    return {
      ...initialState,
      skipLogin: signedIn,
      userName: signedIn ? (auth.displayName ?? '') : null,
    };
  });

  useEffect(() => {
    KeyboardController.preload();
  }, []);

  useEffect(() => {
    const key = STEP_KEYS[state.step];
    if (key) {
      logScreenView(`onboarding_${key}`);
      logOnboardingStep({ step: key, action: 'enter' });
    }
  }, [state.step]);

  const {
    data: tabsConfig,
    isLoading: tabsLoading,
    isError: tabsError,
    refetch: refetchTabs,
  } = useNoticeTabs();
  const deptList: TabSource[] = useMemo(() => {
    const deptTab = tabsConfig?.tabs.find((t) => t.key === DEPT_TAB_KEY);
    return deptTab?.picker?.sources ?? [];
  }, [tabsConfig]);

  const { showExitDialog, setShowExitDialog, handleBack, handleLeave } = useWizardBack(
    state.step,
    dispatch,
  );
  const { loginLoading, loginError, handleSignIn } = useWizardSignIn(dispatch);
  const { handleEnable, skipNotificationsAndRegisterDevice } = useNotificationChoice({
    campus: state.campus,
    primaryDeptId: state.primaryDeptId,
    interestDeptIds: state.interestDeptIds,
    tabsConfig,
    dispatch,
  });

  const handleComplete = useCallback(async () => {
    if (!state.campus) return;
    logOnboardingStep({ step: 'completion', action: 'complete' });
    const campus: Campus = state.campus;

    const session = requireSession();
    const uid = 'uid' in session ? session.uid : null;
    const decision = decideOnboardingCompletion({
      uid,
      notificationChoice: state.notificationChoice,
    });

    if (decision === 'abort-no-uid' || !uid) {
      logHandledError(
        'onboarding/complete-no-uid',
        new Error('uid null at onboarding completion'),
      );
      const message = 'reason' in session ? session.messageKey : 'onboarding.seedErrorMessage';
      Alert.alert(t('onboarding.seedErrorTitle'), t(message));
      return;
    }

    const picker =
      state.seededPickerSelections ??
      assembleOnboardingPickerSelections({
        campus,
        primaryDeptId: state.primaryDeptId,
        interestDeptIds: state.interestDeptIds,
        tabsConfig,
      });
    try {
      await commitOnboarding({
        uid,
        decision,
        pickerSelections: picker,
        campus,
        primaryDeptId: state.primaryDeptId,
        interestDeptIds: state.interestDeptIds,
      });
    } catch (err) {
      logHandledError('onboarding/finalize', err);
      Alert.alert(
        t('onboarding.seedErrorTitle'),
        t('onboarding.seedErrorMessage'),
      );
      return;
    }

    fillProfileIfMissing(uid, { campus });

    router.dismissAll();
  }, [
    state.campus,
    state.primaryDeptId,
    state.interestDeptIds,
    state.notificationChoice,
    state.seededPickerSelections,
    router,
    tabsConfig,
    t,
  ]);

  const handleNext = useCallback(() => {
    dispatch({ type: 'NEXT' });
  }, []);

  const handleSkipInterests = useCallback(() => {
    logOnboardingStep({ step: 'interest_dept', action: 'clear_interest_depts' });
    dispatch({ type: 'CLEAR_INTEREST_DEPTS' });
    dispatch({ type: 'NEXT' });
  }, []);

  const openDeptSurveyAndSkipPrimaryDept = useCallback(async () => {
    logOnboardingStep({ step: 'primary_dept', action: 'go_dept_survey' });
    await openInAppBrowser(UNSUPPORTED_DEPT_SURVEY_URL, {
      presentationStyle: WebBrowser.WebBrowserPresentationStyle.PAGE_SHEET,
      controlsColor: color.fg.brand,
      toolbarColor: color.bg.layerDefault,
      dismissButtonStyle: 'close',
      showTitle: true,
      enableBarCollapsing: true,
    });
    dispatch({ type: 'SKIP_PRIMARY_DEPT' });
    dispatch({ type: 'NEXT' });
  }, [color]);

  const ctaDisabled = (() => {
    switch (state.step) {
      case ONBOARDING_STEP.campus: return state.campus === null;
      case ONBOARDING_STEP.primaryDept: return state.primaryDeptId === null;
      case ONBOARDING_STEP.interestDept: return state.interestDeptIds.length === 0;
      default: return false;
    }
  })();

  const ctaLabel = (() => {
    switch (state.step) {
      case ONBOARDING_STEP.notification: return t('onboarding.notificationCta');
      case ONBOARDING_STEP.completion: return t('onboarding.completionCta');
      default: return t('onboarding.next');
    }
  })();

  const onCtaPress = (() => {
    switch (state.step) {
      case ONBOARDING_STEP.login: return handleSignIn;
      case ONBOARDING_STEP.notification: return handleEnable;
      case ONBOARDING_STEP.completion: return handleComplete;
      default: return handleNext;
    }
  })();

  return {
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
  };
}
