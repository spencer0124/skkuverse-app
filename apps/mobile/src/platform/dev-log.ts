import { createMMKV } from 'react-native-mmkv';
import type { LogFields } from '@skkuverse/shared';

const mmkv = createMMKV({ id: 'skkubus-debug' });
const KEY = 'dev-log:notif';
const MAX = 500;

type LogEntry = { ts: string; tag: string; data: LogFields | undefined };

function loadFromDisk(): LogEntry[] {
  try {
    const raw = mmkv.getString(KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as LogEntry[]) : [];
  } catch {
    return [];
  }
}

let buf: LogEntry[] = loadFromDisk();

export function devLog(tag: string, data?: LogFields): void {
  const entry: LogEntry = { ts: new Date().toISOString(), tag, data };
  buf.push(entry);
  if (buf.length > MAX) buf = buf.slice(-MAX);
  try {
    mmkv.set(KEY, JSON.stringify(buf));
  } catch {}
  if (__DEV__) {
    console.log(`[${tag}]`, data);
  }
}

export function getDevLogs(): LogEntry[] {
  return buf.slice();
}

export function clearDevLogs(): void {
  buf = [];
  try {
    mmkv.remove(KEY);
  } catch {}
}

export function formatLogsForShare(): string {
  return buf
    .map((e) => `[${e.ts}] ${e.tag}\n${JSON.stringify(e.data, null, 2)}`)
    .join('\n\n');
}
