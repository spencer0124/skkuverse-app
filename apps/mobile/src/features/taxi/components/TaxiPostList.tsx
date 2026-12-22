import { FlatList, RefreshControl } from 'react-native';
import type { ReactElement } from 'react';
import { Border, ListHeader, Loader, Txt, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import type { TaxiBoardRow } from '../taxi.types';
import { TaxiPostRow } from './TaxiPostRow';

interface Props {
  rows: TaxiBoardRow[];
  now: number;
  header: ReactElement;
  empty: ReactElement;
  refreshing: boolean;
  loadingMore: boolean;
  onRefresh: () => void;
  onEndReached: () => void;
  onPressPost: (postId: string) => void;
}

export function TaxiPostList({ rows, now, header, empty, refreshing, loadingMore, onRefresh, onEndReached, onPressPost }: Props) {
  const styles = useStyles();
  return (
    <FlatList
      data={rows}
      keyExtractor={(row) => row.id}
      renderItem={({ item }) => {
        switch (item.kind) {
          case 'header':
            return <ListHeader title={<Txt typography="t6" fontWeight="bold" color="neutralMuted">{item.title}</Txt>} />;
          case 'divider':
            return <Border variant="height16" />;
          case 'post':
            return <TaxiPostRow post={item.post} now={now} onPress={onPressPost} />;
        }
      }}
      ListHeaderComponent={header}
      ListEmptyComponent={empty}
      ListFooterComponent={loadingMore ? <Loader size="small" /> : null}
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.5}
      contentContainerStyle={styles.content}
    />
  );
}

const useStyles = createThemedStyles(() => ({
  content: {
    flexGrow: 1,
    paddingBottom: SdsSpacing.x16,
  },
}));
