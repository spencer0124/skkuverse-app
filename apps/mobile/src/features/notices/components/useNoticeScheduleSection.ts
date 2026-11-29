import { useCallback, useMemo, useState } from 'react';
import { useT, type TranslationKey } from '@skkuverse/shared';
import { TEXT_BUTTON_ARROW } from '@skkuverse/sds';
import {
  decideSchedulePhase,
  hasScheduleDetail,
  toScheduleDay,
  toScheduleMetaLine,
  toScheduleTimeText,
  toScheduleWhen,
} from '../notice-schedule.rules';
import type {
  NoticeScheduleEntry,
  NoticeScheduleItem,
  NoticeSchedulePhase,
  NoticeSchedulePlace,
  NoticeScheduleStatus,
} from '../notice-schedule.types';
import { useNoticeScheduleText } from './useNoticeScheduleText';

const STATUS_KEYS = {
  tentative: 'notices.schedule.status.tentative',
  rescheduled: 'notices.schedule.status.rescheduled',
  cancelled: 'notices.schedule.status.cancelled',
  suspended: 'notices.schedule.status.suspended',
} as const satisfies Partial<Record<NoticeScheduleStatus, TranslationKey>>;

export interface NoticeScheduleMapTarget {
  skkuId: number;
  spaceCd: string | null;
}

export interface NoticeSchedulePlaceLink {
  target: NoticeScheduleMapTarget;
  accessibilityLabel: string;
}

export interface NoticeSchedulePlaceModel {
  text: string;
  link: NoticeSchedulePlaceLink | null;
}

export interface NoticeScheduleMetaModel {
  lead: string | null;
  place: NoticeSchedulePlaceModel | null;
  text: string;
}

export interface NoticeSchedulePartModel {
  id: string;
  title: string;
  meta: NoticeScheduleMetaModel | null;
  status: NoticeScheduleStatus;
  statusText: string | null;
  isStruck: boolean;
}

export interface NoticeScheduleRowModel {
  id: string;
  title: string;
  meta: NoticeScheduleMetaModel | null;
  phase: NoticeSchedulePhase;
  status: NoticeScheduleStatus;
  statusText: string | null;
  isStruck: boolean;
  isExpandable: boolean;
  isExpanded: boolean;
  occurrenceTexts: string[];
  moreText: string | null;
  exceptText: string | null;
  parts: NoticeSchedulePartModel[];
  mapLinks: NoticeSchedulePlaceLink[];
}

interface Inputs {
  schedule: readonly NoticeScheduleItem[];
  now: Date;
}

export function useNoticeScheduleSection({ schedule, now }: Inputs) {
  const { t, tpl } = useT();
  const { dayText, whenText } = useNoticeScheduleText();
  const [expandedIds, setExpandedIds] = useState<ReadonlySet<string>>(() => new Set());

  const toggle = useCallback((id: string) => {
    setExpandedIds((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }, []);

  const rows = useMemo<NoticeScheduleRowModel[]>(() => {
    const placeOf = (place: NoticeSchedulePlace): NoticeSchedulePlaceModel =>
      place.mapTarget === null
        ? { text: place.text, link: null }
        : {
            text: `${place.text}${TEXT_BUTTON_ARROW}`,
            link: { target: place.mapTarget, accessibilityLabel: tpl('notices.schedule.placeOnMap', place.text) },
          };

    const metaOf = (when: string | null, place: NoticeSchedulePlace | undefined): NoticeScheduleMetaModel | null => {
      const line = toScheduleMetaLine(when, place);
      return line === null ? null : { ...line, place: line.place === null ? null : placeOf(line.place) };
    };

    const statusText = (entry: NoticeScheduleEntry): string | null =>
      entry.status === 'scheduled' ? null : t(STATUS_KEYS[entry.status]);

    const isStruck = (entry: NoticeScheduleEntry): boolean => entry.status === 'cancelled' || entry.status === 'suspended';

    return schedule.map((item) => {
      const occurrenceTexts =
        item.occurrences.length > 1
          ? item.occurrences.map((occurrence) => whenText(toScheduleWhen(occurrence, now)))
          : [];
      const omitted = item.omittedCount ?? 0;
      const isExpanded = expandedIds.has(item.id);
      const meta = metaOf(whenText(toScheduleWhen(item, now)), item.place);
      const parts = (item.parts ?? []).map((part) => ({
        id: part.id,
        title: part.title,
        meta: metaOf(
          part.rrule !== undefined || part.start?.date !== item.start?.date
            ? whenText(toScheduleWhen(part, now))
            : toScheduleTimeText(part),
          part.place,
        ),
        status: part.status,
        statusText: statusText(part),
        isStruck: isStruck(part),
      }));
      const visibleMetas = isExpanded ? [meta, ...parts.map((part) => part.meta)] : [meta];
      return {
        id: item.id,
        title: item.title,
        meta,
        phase: decideSchedulePhase(item, now),
        status: item.status,
        statusText: statusText(item),
        isStruck: isStruck(item),
        isExpandable: hasScheduleDetail(item),
        isExpanded,
        occurrenceTexts,
        moreText: omitted > 0 ? tpl('notices.schedule.moreOccurrences', omitted) : null,
        exceptText:
          item.exdate !== undefined && item.exdate.length > 0
            ? tpl(
                'notices.schedule.except',
                item.exdate.map((date) => dayText(toScheduleDay(date, now), false)).join(', '),
              )
            : null,
        parts,
        mapLinks: visibleMetas.flatMap((visible) => (visible?.place?.link ? [visible.place.link] : [])),
      };
    });
  }, [schedule, now, expandedIds, t, tpl, dayText, whenText]);

  return { rows, onToggle: toggle };
}
