// QUIRK(whatwg-url): a non-ASCII path arrives percent-encoded, and parseIncomingLink lowercases a
// first segment's hex, so `//` and `///` spell it differently; keep every entry ASCII.
export const ALLOWED_PATHS = ['/home', '/campus', '/transit', '/map/hssc', '/search', '/taxi'];

export const TAB_PATHS: Record<string, string> = {
  '/home': '/(tabs)/home',
  '/campus': '/(tabs)/campus',
  '/transit': '/(tabs)/transit',
};

// WHY: anchored, so `/notices/cse/5847/extra` falls to home; a slug-only sourceId keeps an untrusted
// link's free text out of the detail route it opens.
export const NOTICE_PATH_RE = /^\/notices\/([a-z0-9-]+)\/(\d+)$/;

// WHY: the share code's own alphabet and length, case kept, since a lowercase slug pattern refuses
// most real codes. SEE: docs/reference/deep-link.md ("Notice share codes are looked up after mount")
export const SHARED_NOTICE_PATH_RE = /^\/notices\/([A-Za-z0-9_-]{8})$/;

// SEE: docs/reference/deep-link.md ("Mini app links are looked up after mount")
export const MINIAPP_PATH_RE = /^\/m\/(.+)$/;

// WHY: the `$` anchor keeps `/map/hssc` out, so it falls through to the whitelist and the floor map.
// WHY: intercepted, not whitelisted; a `/map` in ALLOWED_PATHS would be a second, unreachable path.
export const MAP_PATH_RE = /^\/map$/;

// WHY: shape only, a short slug, so an untrusted link or push carries no free text to the map tab;
// whether the config serves the chip is the map tab's to find out.
export const CHIP_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/;

// WHY: intercepted only with a well-formed `line`; a bare `/transit` falls through to the whitelist as the static tab link.
export const TRANSIT_PATH_RE = /^\/transit$/;

// WHY: shape only, like the mini-app slug; whether the group exists is the transit tab's to find out once mounted.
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

// WHY: parsed by hand, since `URL` would normalise a trailing slash, a dot segment or an encoded slug into a pass.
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
