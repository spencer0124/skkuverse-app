import type { ReactNode } from 'react';
import { useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ResultSection, Skeleton } from '@skkuverse/sds';
import { useT, SdsRadius, SdsSpacing } from '@skkuverse/shared';
import type { GameId } from '../games.constants';
import { FIRST_PARTY_GAMES } from '../registry.rules';
import { boardLines, type MyLine } from '../leaderboard.rules';
import { BoardHeader } from './BoardHeader';
import { boardSectionPlan, OPEN_LAYOUT, type BoardSectionLayout } from './board-section.rules';
import { openLeaderboard } from '../games.service';
import { LeaderboardList } from './LeaderboardList';
import { ROW_MIN_HEIGHT } from './LeaderboardRow';
import { useBoardTop } from '../useBoardTop';
import { useMyBest } from '../useMyBest';
import { useBoardViewer } from './useBoardViewer';

interface Props {
  gameId: GameId;
  limit?: number;
  me?: MyLine | null;
  footer?: ReactNode;
  showHeader?: boolean;
  layout?: BoardSectionLayout;
}

export function LeaderboardTopSection({
  gameId,
  limit = 5,
  me,
  footer,
  showHeader = true,
  layout = OPEN_LAYOUT,
}: Props) {
  const router = useRouter();
  const { t } = useT();
  const { uid, isAnonymous } = useBoardViewer();
  const plan = boardSectionPlan(layout, limit);
  const reads = { refetchOnMount: plan.refetchOnMount };
  const top = useBoardTop(gameId, limit, reads);
  const myBest = useMyBest(gameId, me === undefined && uid && !isAnonymous ? uid : null, reads);
  const { order, format } = FIRST_PARTY_GAMES[gameId].score;

  const mine: MyLine | null = useMemo(() => {
    if (me !== undefined) return me;
    if (!myBest.data) return null;
    return { kind: 'entry', entry: myBest.data.entry, rank: myBest.data.rank };
  }, [me, myBest.data]);

  const lines = useMemo(() => {
    const all = top.data
      ? boardLines({ top: top.data, order, limit, me: mine, fill: true })
      : uid === null
        ? boardLines({ top: [], order, limit, me: null, fill: true })
        : [];
    return plan.dropsGapLine ? all.filter((line) => line.kind !== 'gap') : all;
  }, [top.data, order, limit, mine, uid, plan.dropsGapLine]);

  return (
    <View style={styles.section}>
      {showHeader && <BoardHeader typography="t7" onViewAll={() => openLeaderboard(router, gameId, 'game')} />}
      {top.isError ? (
        <ResultSection
          size="medium"
          description={t('game.leaderboardError')}
          primaryActionProps={{ children: t('common.retry'), onPress: () => void top.refetch() }}
          style={plan.fixedRows === null ? undefined : { minHeight: ROW_MIN_HEIGHT * plan.fixedRows }}
        />
      ) : lines.length === 0 ? (
        <Skeleton.Animate>
          <View style={styles.skeleton}>
            {Array.from({ length: plan.fixedRows ?? Math.min(limit, 3) }, (_, i) => (
              <Skeleton key={i} height={ROW_MIN_HEIGHT - SKELETON_GAP} borderRadius={SdsRadius.r3} />
            ))}
          </View>
        </Skeleton.Animate>
      ) : (
        <>
          <LeaderboardList lines={lines} format={format} />
          {plan.fixedRows !== null && lines.length < plan.fixedRows && <View style={{ height: ROW_MIN_HEIGHT * (plan.fixedRows - lines.length) }} />}
        </>
      )}
      {footer}
    </View>
  );
}

const SKELETON_GAP = 8;

const styles = StyleSheet.create({
  section: { gap: SdsSpacing.x1 },
  skeleton: { gap: SKELETON_GAP, paddingVertical: SKELETON_GAP / 2 },
});
