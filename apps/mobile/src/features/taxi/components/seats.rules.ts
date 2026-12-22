import { MAX_PARTICIPANTS } from '../taxi.constants';

export interface TaxiSeats {
  filled: readonly boolean[];
  label: string;
}

export function toSeats(participantCount: number): TaxiSeats {
  const taken = Math.min(Math.max(participantCount, 0), MAX_PARTICIPANTS);
  return {
    filled: Array.from({ length: MAX_PARTICIPANTS }, (_, seat) => seat < taken),
    label: `${MAX_PARTICIPANTS}명 중 ${taken}명 참여`,
  };
}
