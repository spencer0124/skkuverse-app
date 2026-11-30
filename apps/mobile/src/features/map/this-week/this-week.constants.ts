/**
 * WHY: a prototype over two frozen weeks of real notices; the `thisWeekSheet` and `thisWeekPage` gates decide where it shows (`PRERELEASE_GATES`).
 */

import busy from './__fixtures__/this-week-2026-10-26.mock.json';
import quiet from './__fixtures__/this-week-2026-10-19.mock.json';
import { parseThisWeekFeed } from './this-week.schema';
import type { ThisWeekFeed, ThisWeekWeekId } from './this-week.types';

export const THIS_WEEK_DEFAULT_WEEK: ThisWeekWeekId = '2026-10-26';

export const THIS_WEEK_WEEK_IDS: readonly ThisWeekWeekId[] = ['2026-10-26', '2026-10-19'];

const NO_FEED: ThisWeekFeed = { now: 0, items: [] };

export const THIS_WEEK_WEEKS: Readonly<Record<ThisWeekWeekId, ThisWeekFeed>> = {
  '2026-10-26': parseThisWeekFeed(busy) ?? NO_FEED,
  '2026-10-19': parseThisWeekFeed(quiet) ?? NO_FEED,
};
