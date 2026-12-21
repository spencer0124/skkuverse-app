const RECOVERABLE_CODES = new Set(['permission-denied', 'not-found']);

export function isMissingPrefsDocError(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const code = (err as { code?: unknown }).code;
  if (typeof code !== 'string') return false;
  const last = code.includes('/') ? code.slice(code.lastIndexOf('/') + 1) : code;
  return RECOVERABLE_CODES.has(last);
}
