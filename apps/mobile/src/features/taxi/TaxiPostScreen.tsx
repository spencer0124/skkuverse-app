import { FlatList, View } from 'react-native';
import { Stack } from 'expo-router';
import { TaxiIcon } from 'phosphor-react-native';
import {
  Border,
  Button,
  Callout,
  Dialog,
  FixedBottomCTA,
  ListHeader,
  Loader,
  ResultSection,
  Toast,
  Txt,
  createThemedStyles,
  useSemanticColors,
} from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { EnableNotificationsSheet } from '@/features/notifications/EnableNotificationsSheet';
import { TaxiCommentComposer } from './components/TaxiCommentComposer';
import { TaxiCommentRow } from './components/TaxiCommentRow';
import { TaxiParticipantRows } from './components/TaxiParticipantRows';
import { TaxiPostInfo } from './components/TaxiPostInfo';
import { TaxiPostMenuSheet } from './components/TaxiPostMenuSheet';
import { TaxiReportSheet } from './components/TaxiReportSheet';
import { TaxiSignInGate } from './components/TaxiSignInGate';
import { useScrollToComments } from './components/useScrollToComments';
import { useTaxiPostHeaderOptions } from './components/useTaxiPostHeaderOptions';
import { useTaxiGate } from './useTaxiGate';
import { useTaxiNotifyPrompt, TAXI_NOTIFY_COPY } from './useTaxiNotifyPrompt';
import { useTaxiPost } from './useTaxiPost';

interface Props {
  postId: string | undefined;
  opensAtComments: boolean;
}

export function TaxiPostScreen({ postId, opensAtComments }: Props) {
  const gate = useTaxiGate();
  if (gate.uid === null || gate.showsSignIn) {
    return (
      <>
        <Stack.Screen options={{ title: '택시 같이 타기' }} />
        <TaxiSignInGate onSignIn={gate.onSignIn} loading={gate.signingIn} error={gate.signInError} />
      </>
    );
  }
  return <TaxiPostDetail postId={postId ?? ''} uid={gate.uid} opensAtComments={opensAtComments} />;
}

function TaxiPostDetail({ postId, uid, opensAtComments }: { postId: string; uid: string; opensAtComments: boolean }) {
  const styles = useStyles();
  const color = useSemanticColors();
  const vm = useTaxiPost(postId, uid, opensAtComments);
  const { post, access, actions } = vm;
  const commentsReady = post !== null && access !== null && (!access.canComment || vm.commentsStatus === 'ready');
  const { listRef, onCommentsLayout } = useScrollToComments(opensAtComments, commentsReady);
  const headerOptions = useTaxiPostHeaderOptions(actions.openMenu);
  const { sheetRef: notifySheetRef, onDismiss: onNotifyDismiss } = useTaxiNotifyPrompt({
    postId,
    isParticipant: access?.canComment ?? false,
    isPast: vm.postStatus?.isPast ?? true,
  });
  const asset = <TaxiIcon size={SdsSpacing.x10} color={color.fg.neutralSubtle} />;

  if (post === null || access === null || vm.postStatus === null) {
    return (
      <View style={styles.container}>
        <Stack.Screen options={{ title: '택시 같이 타기' }} />
        {vm.status === 'missing' ? (
          <ResultSection asset={asset} title="없거나 삭제된 모집이에요" primaryActionProps={{ children: '모집 목록', onPress: vm.openBoard }} />
        ) : vm.status === 'error' ? (
          <ResultSection asset={asset} title="모집을 불러오지 못했어요" primaryActionProps={{ children: '다시 시도', onPress: vm.onRetry }} />
        ) : (
          <Loader size="large" />
        )}
      </View>
    );
  }

  const confirm = actions.confirm;
  const commentsShown = access.canComment && vm.commentsStatus === 'ready';
  const header = (
    <View>
      <TaxiPostInfo post={post} status={vm.postStatus} onToggleClosed={access.canToggleClosed ? actions.onToggleClosed : undefined} busy={actions.busy} />
      <Border variant="height16" />
      <TaxiParticipantRows
        participants={post.participants}
        authorUid={post.authorUid}
        canRemove={access.canRemoveParticipants}
        onRemove={actions.askRemove}
      />
      <Border variant="height16" />
      <View onLayout={onCommentsLayout}>
        <ListHeader
          style={styles.sectionHeader}
          title={
            <Txt typography="t6" fontWeight="bold" color="neutralMuted">
              {commentsShown ? `댓글 ${vm.shownCommentCount}` : '댓글'}
            </Txt>
          }
        />
        {!access.canComment ? (
          <View style={styles.commentsNote}>
            <Callout description={vm.commentTeaser} />
          </View>
        ) : null}
        {access.canComment && vm.commentsStatus === 'error' ? (
          <View style={styles.commentsNote}>
            <Callout description="댓글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요" />
          </View>
        ) : null}
        {commentsShown && vm.commentRows.length === 0 ? (
          <Txt typography="t6" color="neutralSubtle" style={styles.commentsNote}>
            아직 댓글이 없어요
          </Txt>
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Stack.Screen options={headerOptions} />
      <FlatList
        ref={listRef}
        data={access.canComment ? vm.commentRows : []}
        keyExtractor={(row) => row.id}
        renderItem={({ item }) => <TaxiCommentRow row={item} onDelete={actions.onDeleteComment} onReport={actions.openReport} />}
        ListHeaderComponent={header}
        ListFooterComponent={access.canComment && vm.commentsStatus === 'idle' ? <Loader size="small" /> : null}
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
      />
      {access.canJoin || access.canComment ? (
        <FixedBottomCTA>
          {access.canComment ? (
            <TaxiCommentComposer value={actions.draftComment} busy={actions.busy} onChange={actions.onDraftComment} onSend={actions.onSendComment} />
          ) : (
            <Button tone="brand" size="large" display="block" loading={actions.busy} onPress={actions.onJoin}>
              같이 타기
            </Button>
          )}
        </FixedBottomCTA>
      ) : null}
      <Dialog.Confirm
        open={confirm !== null}
        title={confirm?.kind === 'remove' ? `${confirm.tag}님을 내보낼까요?` : '모집을 삭제할까요?'}
        description={confirm?.kind === 'remove' ? '내보낸 사람은 이 모집에 다시 참여할 수 없어요' : '댓글도 함께 삭제되고 되돌릴 수 없어요'}
        onClose={actions.dismissConfirm}
        leftButton={
          <Button tone="neutral" variant="weak" size="small" display="block" onPress={actions.dismissConfirm}>
            취소
          </Button>
        }
        rightButton={
          <Button tone="critical" size="small" display="block" onPress={actions.onConfirm}>
            {confirm?.kind === 'remove' ? '내보내기' : '삭제'}
          </Button>
        }
      />
      <TaxiPostMenuSheet open={actions.menuOpen} actions={vm.menuActions} onClose={actions.closeMenu} onPick={actions.onMenuPick} />
      <TaxiReportSheet target={actions.reportTarget} onClose={actions.closeReport} onDone={actions.showNotice} />
      <EnableNotificationsSheet ref={notifySheetRef} copy={TAXI_NOTIFY_COPY} alsoEnableTaxi onDismiss={onNotifyDismiss} />
      <Toast open={actions.notice !== null} text={actions.notice ?? ''} onClose={actions.closeNotice} />
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  container: {
    flex: 1,
    backgroundColor: color.bg.layerDefault,
  },
  content: {
    paddingBottom: SdsSpacing.x16,
  },
  sectionHeader: {
    paddingHorizontal: SdsSpacing.gutter,
  },
  commentsNote: {
    paddingHorizontal: SdsSpacing.gutter,
    paddingBottom: SdsSpacing.x2,
  },
}));
