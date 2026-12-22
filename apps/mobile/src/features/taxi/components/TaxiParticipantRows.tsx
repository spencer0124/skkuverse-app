import { Badge, Button, ListHeader, ListRow, Txt } from '@skkuverse/sds';
import type { TaxiParticipant } from '../taxi.types';

interface Props {
  participants: TaxiParticipant[];
  authorUid: string;
  canRemove: boolean;
  onRemove: (uid: string, tag: string) => void;
}

export function TaxiParticipantRows({ participants, authorUid, canRemove, onRemove }: Props) {
  return (
    <>
      <ListHeader title={<Txt typography="t6" fontWeight="bold" color="neutralMuted">참여자</Txt>} />
      {participants.map((participant) => {
        const isAuthor = participant.uid === authorUid;
        return (
          <ListRow
            key={participant.uid}
            verticalPadding="xsmall"
            contents={
              <ListRow.Texts
                layout="1RowTypeA"
                top={participant.tag}
              />
            }
            left={isAuthor ? <Badge size="small" color="brandContrast" backgroundColor="brandWeak">작성자</Badge> : undefined}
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
    </>
  );
}
