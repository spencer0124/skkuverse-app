import { View } from 'react-native';
import { Badge, Button, ListHeader, ListRow, Txt, createThemedStyles } from '@skkuverse/sds';
import { SdsSpacing } from '@skkuverse/shared';
import type { TaxiParticipant } from '../taxi.types';

interface Props {
  participants: TaxiParticipant[];
  authorUid: string;
  canRemove: boolean;
  onRemove: (uid: string, tag: string) => void;
}

export function TaxiParticipantRows({ participants, authorUid, canRemove, onRemove }: Props) {
  const styles = useStyles();
  return (
    <View style={styles.container}>
      <ListHeader style={styles.header} title={<Txt typography="t6" fontWeight="bold" color="neutralMuted">참여자</Txt>} />
      {participants.map((participant) => {
        const isAuthor = participant.uid === authorUid;
        return (
          <ListRow
            key={participant.uid}
            horizontalPadding={0}
            verticalPadding="xsmall"
            style={styles.row}
            contents={
              <View style={styles.name}>
                <Txt typography="t7" color="neutral">
                  {participant.tag}
                </Txt>
                {isAuthor ? (
                  <Badge size="small" color="brandContrast" backgroundColor="brandWeak">
                    작성자
                  </Badge>
                ) : null}
              </View>
            }
            right={
              canRemove && !isAuthor ? (
                <Button tone="neutral" variant="weak" size="xsmall" onPress={() => onRemove(participant.uid, participant.tag)}>
                  내보내기
                </Button>
              ) : undefined
            }
          />
        );
      })}
    </View>
  );
}

const useStyles = createThemedStyles(() => ({
  container: {
    paddingBottom: SdsSpacing.x2,
  },
  header: {
    paddingHorizontal: SdsSpacing.gutter,
  },
  row: {
    paddingHorizontal: SdsSpacing.gutter,
  },
  name: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SdsSpacing.x1_5,
  },
}));
