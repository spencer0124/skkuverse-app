export const MS_PER_MINUTE = 60_000;
export const MS_PER_DAY = 86_400_000;
export const KST_OFFSET_MS = 9 * 60 * MS_PER_MINUTE;

export function msIntoKstDay(now: number): number {
  return (((now + KST_OFFSET_MS) % MS_PER_DAY) + MS_PER_DAY) % MS_PER_DAY;
}

export function kstMinutesOfDay(now: number): number {
  return Math.floor(msIntoKstDay(now) / MS_PER_MINUTE);
}

export function kstDate(now: number): string {
  return new Date(now + KST_OFFSET_MS).toISOString().slice(0, 10);
}

const HHMM_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

export function toMinutesOfDay(hhmm: string): number | null {
  const m = HHMM_RE.exec(hhmm);
  if (m === null) return null;
  return Number(m[1]) * 60 + Number(m[2]);
}
