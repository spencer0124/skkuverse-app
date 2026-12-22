import { useState } from 'react';
import { useMutation } from '@tanstack/react-query';
import { track } from '@/platform/analytics';
import { logHandledError } from '@/platform/crashlytics';
import { REPORT_NOTE_MAX, TAXI_REPORT_REASONS } from '../taxi.constants';
import { reportTaxi } from '../taxi.repository';
import { TAXI_REPORT_RECEIVED, clampCodePoints, isAlreadyReported, toRefusalMessage, toSingleLine } from '../taxi.rules';
import type { TaxiReportReason } from '../taxi.types';

export interface TaxiReportTarget {
  postId: string;
  commentId: string | null;
}

export function useTaxiReport(target: TaxiReportTarget | null, onDone: (message: string) => void) {
  const [reason, setReason] = useState<TaxiReportReason>('abuse');
  const [note, setNote] = useState('');

  const send = useMutation({
    mutationFn: (current: TaxiReportTarget) => reportTaxi({ ...current, reason, note: note.trim() }),
    onSuccess: (_data, current) => {
      track('item_action', { view: 'taxi_post', item_id: current.postId, action: 'report' });
      done();
    },
    onError: (err) => {
      if (isAlreadyReported(err)) return done();
      logHandledError('taxi/report', err);
      onDone(toRefusalMessage(err, 'reportTaxi'));
    },
  });

  function done() {
    setNote('');
    setReason('abuse');
    onDone(TAXI_REPORT_RECEIVED);
  }

  return {
    reason,
    note,
    sending: send.isPending,
    onReason: (value: string) => setReason(TAXI_REPORT_REASONS.find((candidate) => candidate === value) ?? 'abuse'),
    onNote: (text: string) => setNote(clampCodePoints(toSingleLine(text), REPORT_NOTE_MAX)),
    onSend: () => {
      if (target !== null && !send.isPending) send.mutate(target);
    },
  };
}
