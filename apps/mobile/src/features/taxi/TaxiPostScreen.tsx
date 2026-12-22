import { FlatList, View } from 'react-native';
import { Stack } from 'expo-router';
import { TaxiIcon } from 'phosphor-react-native';
import {
  Button,
  Callout,
  Dialog,
  FixedBottomCTA,
  Loader,
  ResultSection,
  TextButton,
  Toast,
  Txt,
  createThemedStyles,
  useSemanticColors,
} from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { TaxiCommentComposer } from './components/TaxiCommentComposer';
import { TaxiCommentRow } from './components/TaxiCommentRow';
import { TaxiParticipantRows } from './components/TaxiParticipantRows';
import { TaxiPostInfo } from './components/TaxiPostInfo';
import { TaxiReportSheet } from './components/TaxiReportSheet';
import { TaxiSignInGate } from './components/TaxiSignInGate';
import { useScrollToComments } from './components/useScrollToComments';
import { useTaxiGate } from './useTaxiGate';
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
  const header = (
    <View>
      <TaxiPostInfo post={post} status={vm.postStatus} />
      <TaxiParticipantRows
        participants={post.participants}
        authorUid={post.authorUid}
        canRemove={access.canRemoveParticipants}
        onRemove={actions.askRemove}
      />
      <View style={styles.buttons}>
        {access.canLeave ? (
          <Button tone="neutral" variant="weak" size="medium" loading={actions.busy} onPress={actions.onLeave}>
            나가기
          </Button>
        ) : null}
        {access.canToggleClosed ? (
          <Button tone="neutral" variant="weak" size="medium" disabled={actions.busy} onPress={actions.onToggleClosed}>
            {post.closedByAuthor ? '다시 모집' : '모집 완료'}
          </Button>
        ) : null}
        {access.canDelete ? (
          <Button tone="critical" variant="weak" size="medium" disabled={actions.busy} onPress={actions.askDelete}>
            모집 삭제
          </Button>
        ) : null}
      </View>
      <View style={styles.links}>
        {access.canReport ? (
          <TextButton typography="t3" color="neutralSubtle" onPress={() => actions.openReport(null)}>
            모집 신고
          </TextButton>
        ) : null}
        <TextButton typography="t3" color="neutralSubtle" onPress={actions.onInquire}>
          문의하기
        </TextButton>
      </View>
      <View onLayout={onCommentsLayout} style={styles.commentsHead}>
        <Txt typography="t6" fontWeight="bold" color="neutralMuted">
          댓글
        </Txt>
        {!access.canComment ? <Callout description={vm.commentTeaser} /> : null}
        {access.canComment && vm.commentsStatus === 'error' ? (
          <Callout description="댓글을 불러오지 못했어요. 잠시 후 다시 시도해 주세요" />
        ) : null}
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: '택시 같이 타기' }} />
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
      <TaxiReportSheet target={actions.reportTarget} onClose={actions.closeReport} onDone={actions.showNotice} />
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
  buttons: {
    flexDirection: 'row',
    gap: SdsSpacing.x2,
    paddingHorizontal: SdsSpacing.gutter,
    paddingTop: SdsSpacing.x4,
  },
  links: {
    flexDirection: 'row',
    gap: SdsSpacing.x4,
    paddingHorizontal: SdsSpacing.gutter,
    paddingTop: SdsSpacing.x3,
  },
  commentsHead: {
    gap: SdsSpacing.x2,
    paddingHorizontal: SdsSpacing.gutter,
    paddingTop: SdsSpacing.x6,
    paddingBottom: SdsSpacing.x2,
  },
}));
