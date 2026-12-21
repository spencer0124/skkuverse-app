import { describe, it, expect } from 'vitest';
import { parseActionType } from '../sdui-action.rules';

describe('parseActionType', () => {
  it.each(['content', 'route', 'webview', 'external', 'miniapp'] as const)(
    'passes the wire value %s through unchanged',
    (value) => {
      expect(parseActionType(value)).toBe(value);
    },
  );

  it('maps the legacy "url" spelling to external', () => {
    expect(parseActionType('url')).toBe('external');
  });

  it('returns unknown for an unrecognised value instead of opening a browser', () => {
    expect(parseActionType('garbage')).toBe('unknown');
  });

  it('returns unknown for an empty string', () => {
    expect(parseActionType('')).toBe('unknown');
  });

  it('returns unknown for a missing action type', () => {
    expect(parseActionType(undefined)).toBe('unknown');
  });

  it('returns unknown for a non-string, rather than coercing it', () => {
    expect(parseActionType(7)).toBe('unknown');
    expect(parseActionType({ actionType: 'route' })).toBe('unknown');
  });
});
