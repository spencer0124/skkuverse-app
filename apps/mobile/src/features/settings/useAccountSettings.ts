import { useCallback, useRef, useState } from 'react';
import { Alert } from 'react-native';
import { useRouter } from 'expo-router';
import { type SheetRef } from '@skkuverse/sds';
import { useAuthStore, useT } from '@skkuverse/shared';
import { signOutFromGoogle, deleteAccount } from '@/features/auth/auth.service';
import type { DeleteAccountFeedback } from '@/features/auth/auth.types';

const ONBOARDING_GATE_TAB = '/(tabs)/notices';

type DeleteDialog = 'closed' | 'open' | 'leavingForFeedback';

export function useAccountSettings() {
  const router = useRouter();
  const { t } = useT();

  const isAnonymous = useAuthStore((s) => s.isAnonymous);
  const isSigningOut = useAuthStore((s) => s.isSigningOut);
  const photoURL = useAuthStore((s) => s.photoURL);
  const displayName = useAuthStore((s) => s.displayName);
  const email = useAuthStore((s) => s.email);

  const showProfile = !isAnonymous || isSigningOut;
  const [showSignOutDialog, setShowSignOutDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<DeleteDialog>('closed');
  const [isDeleting, setIsDeleting] = useState(false);
  const feedbackSheetRef = useRef<SheetRef>(null);

  const handleSignOut = async () => {
    setShowSignOutDialog(false);
    await signOutFromGoogle();
  };

  const setShowDeleteDialog = useCallback((open: boolean) => setDeleteDialog(open ? 'open' : 'closed'), []);

  const handleProceedToFeedback = useCallback(() => setDeleteDialog('leavingForFeedback'), []);

  const onDeleteDialogExited = useCallback(() => {
    if (deleteDialog !== 'leavingForFeedback') return;
    setDeleteDialog('closed');
    feedbackSheetRef.current?.present?.();
  }, [deleteDialog]);

  const handleSubmitDeletion = useCallback(
    async (feedback?: DeleteAccountFeedback) => {
      setIsDeleting(true);
      try {
        await deleteAccount(feedback);
        feedbackSheetRef.current?.dismiss?.();
        router.replace(ONBOARDING_GATE_TAB);
      } catch {
        Alert.alert(
          t('auth.deleteAccountErrorTitle'),
          t('auth.deleteAccountError'),
        );
      } finally {
        setIsDeleting(false);
      }
    },
    [router, t],
  );

  return {
    router,
    photoURL,
    displayName,
    email,
    showProfile,
    showSignOutDialog,
    setShowSignOutDialog,
    showDeleteDialog: deleteDialog === 'open',
    setShowDeleteDialog,
    onDeleteDialogExited,
    isDeleting,
    feedbackSheetRef,
    handleSignOut,
    handleProceedToFeedback,
    handleSubmitDeletion,
  };
}
