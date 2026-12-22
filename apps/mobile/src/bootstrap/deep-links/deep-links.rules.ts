export const ALLOWED_PATHS = ['/home', '/campus', '/transit', '/map/hssc', '/search', '/taxi'];

export const TAB_PATHS: Record<string, string> = {
  '/home': '/(tabs)/home',
  '/campus': '/(tabs)/campus',
  '/transit': '/(tabs)/transit',
};

export const NOTICE_PATH_RE = /^\/notices\/([a-z0-9-]+)\/(\d+)$/;

export const SHARED_NOTICE_PATH_RE = /^\/notices\/([A-Za-z0-9_-]{8})$/;

export const MINIAPP_PATH_RE = /^\/m\/(.+)$/;

export const MAP_PATH_RE = /^\/map$/;

export const CHIP_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;

export const TRANSIT_PATH_RE = /^\/transit$/;

export const LINE_ID_RE = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const SCHEDULE_PATH = '/bus/schedule';

export interface ScheduleLink {
  groupId: string;
  serviceId?: string;
  date?: string;
}

const ISO_DATE_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function isCalendarDate(value: string): boolean {
  const match = ISO_DATE_RE.exec(value);
  if (!match) return false;
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])];
  const probe = new Date(Date.UTC(year, month - 1, day));
  return probe.getUTCFullYear() === year && probe.getUTCMonth() === month - 1 && probe.getUTCDate() === day;
}

export function isScheduleLink(value: string): boolean {
  return value === SCHEDULE_PATH || value.startsWith(`${SCHEDULE_PATH}?`);
}

// Parsed by hand: `URL` would normalise a trailing slash, a dot segment or an encoded slug into a pass.
// Keeps only the fields that are valid, so a bad `serviceId` or `date` costs that field and nothing else.
// `null` is "no usable groupId", which a caller must answer with a screen that needs none.
export function parseScheduleLink(value: string): ScheduleLink | null {
  if (!isScheduleLink(value)) return null;

  const firstOf = new Map<string, string>();
  for (const pair of value.slice(SCHEDULE_PATH.length + 1).split('&')) {
    const equalsAt = pair.indexOf('=');
    if (equalsAt === -1) continue;
    const key = pair.slice(0, equalsAt);
    if (!firstOf.has(key)) firstOf.set(key, pair.slice(equalsAt + 1));
  }

  const slugOf = (key: string) => {
    const slug = firstOf.get(key);
    return slug !== undefined && LINE_ID_RE.test(slug) ? slug : undefined;
  };
  const groupId = slugOf('groupId');
  if (groupId === undefined) return null;
  const serviceId = slugOf('serviceId');
  const requestedDate = firstOf.get('date');
  const date = requestedDate !== undefined && isCalendarDate(requestedDate) ? requestedDate : undefined;
  return { groupId, ...(serviceId !== undefined && { serviceId }), ...(date !== undefined && { date }) };
}

export function toScheduleRoute({ groupId, serviceId, date }: ScheduleLink): string {
  const query = [`groupId=${groupId}`];
  if (serviceId) query.push(`serviceId=${serviceId}`);
  if (date) query.push(`date=${date}`);
  return `${SCHEDULE_PATH}?${query.join('&')}`;
}
