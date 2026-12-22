import { ScrollView, View } from 'react-native';
import { Stack } from 'expo-router';
import { TaxiIcon } from 'phosphor-react-native';
import { Button, Chip, FixedBottomCTA, Loader, ResultSection, Tab, TextButton, createThemedStyles, useSemanticColors } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import { TaxiFilterSheet } from './components/TaxiFilterSheet';
import { TaxiPostList } from './components/TaxiPostList';
import { TaxiSignInGate } from './components/TaxiSignInGate';
import type { TaxiFilterKey } from './board.rules';
import { useTaxiBoard } from './useTaxiBoard';
import { useTaxiGate } from './useTaxiGate';

const FILTER_KEYS: readonly TaxiFilterKey[] = ['from', 'to', 'date'];

export function TaxiBoardScreen() {
  const gate = useTaxiGate();
  if (gate.uid === null || gate.showsSignIn) {
    return (
      <>
        <Stack.Screen options={{ title: '택시 같이 타기' }} />
        <TaxiSignInGate onSignIn={gate.onSignIn} loading={gate.signingIn} error={gate.signInError} />
      </>
    );
  }
  return <TaxiBoard uid={gate.uid} />;
}

function TaxiBoard({ uid }: { uid: string }) {
  const styles = useStyles();
  const color = useSemanticColors();
  const board = useTaxiBoard(uid);
  const isFind = board.tab === 'find';

  const header = (
    <View>
      {isFind ? (
        <>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.filterRow}>
            <Chip.Toggle checked={board.filters.hidePast} onCheckedChange={board.onToggleHidePast}>
              <Chip.Label>지난 모집 숨기기</Chip.Label>
            </Chip.Toggle>
            <Chip.Toggle checked={board.filters.recruitingOnly} onCheckedChange={board.onToggleRecruitingOnly}>
              <Chip.Label>모집중만</Chip.Label>
            </Chip.Toggle>
          </ScrollView>
          <View style={styles.dropdownRow}>
            {FILTER_KEYS.map((key) => (
              <TextButton key={key} variant="dropdown" typography="t5" color="neutral" onPress={() => board.openFilterSheet(key)}>
                {board.filterLabels[key]}
              </TextButton>
            ))}
          </View>
        </>
      ) : null}
    </View>
  );

  const empty =
    board.status === 'loading' ? (
      <Loader size="large" />
    ) : board.status === 'error' ? (
      <ResultSection
        asset={<TaxiIcon size={SdsSpacing.x10} color={color.fg.neutralSubtle} />}
        title="모집을 불러오지 못했어요"
        primaryActionProps={{ children: '다시 시도', onPress: board.onRefresh }}
      />
    ) : (
      <ResultSection
        asset={<TaxiIcon size={SdsSpacing.x10} color={color.fg.neutralSubtle} />}
        title={isFind ? '조건에 맞는 모집이 없어요' : '참여한 모집이 없어요'}
      />
    );

  return (
    <View style={styles.container}>
      <Stack.Screen options={{ title: '택시 같이 타기' }} />
      <Tab value={board.tab} onChange={board.onTabChange}>
        <Tab.Item value="find">모집 찾기</Tab.Item>
        <Tab.Item value="history">이용 내역</Tab.Item>
      </Tab>
      <TaxiPostList
        rows={board.status === 'ready' ? board.rows : []}
        now={board.now}
        header={header}
        empty={empty}
        refreshing={board.refreshing}
        loadingMore={board.loadingMore}
        onRefresh={board.onRefresh}
        onEndReached={board.onEndReached}
        onPressPost={board.openPost}
      />
      <TaxiFilterSheet sheet={board.filterSheet} onPick={board.onFilterPick} onClose={board.closeFilterSheet} />
      <FixedBottomCTA>
        <Button tone="brand" size="large" display="block" onPress={board.openCompose}>
          모집하기
        </Button>
      </FixedBottomCTA>
    </View>
  );
}

const useStyles = createThemedStyles(({ color }) => ({
  container: {
    flex: 1,
    backgroundColor: color.bg.layerDefault,
  },
  filterRow: {
    gap: SdsSpacing.x2,
    paddingHorizontal: SdsSpacing.gutter,
    paddingTop: SdsSpacing.x3,
  },
  dropdownRow: {
    flexDirection: 'row',
    gap: SdsSpacing.x4,
    paddingHorizontal: SdsSpacing.gutter,
    paddingVertical: SdsSpacing.x3,
  },
}));
