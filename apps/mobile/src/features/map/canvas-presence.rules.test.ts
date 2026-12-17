import { describe, expect, it } from 'vitest';
import { canvasPresenceFor } from './canvas-presence.rules';

const GIB = 1024 ** 3;
const IPHONE_4GB = { os: 'ios', totalMemory: 3.55 * GIB } as const;
const IPHONE_6GB = { os: 'ios', totalMemory: 5.56 * GIB } as const;
const IPHONE_8GB = { os: 'ios', totalMemory: 7.47 * GIB } as const;
const IPHONE_12GB = { os: 'ios', totalMemory: 11.5 * GIB } as const;

describe('canvasPresenceFor', () => {
  it('releases the map when iOS sends a 4 GB or 6 GB iPhone to the background', () => {
    expect(canvasPresenceFor(IPHONE_4GB, 'background')).toBe('released');
    expect(canvasPresenceFor(IPHONE_6GB, 'background')).toBe('released');
  });

  it('releases the map on a phone that reports a full 6 GiB', () => {
    expect(canvasPresenceFor({ os: 'ios', totalMemory: 6 * GIB }, 'background')).toBe('released');
  });

  it('keeps the map in the background on an 8 GB or larger iPhone', () => {
    expect(canvasPresenceFor(IPHONE_8GB, 'background')).toBe('live');
    expect(canvasPresenceFor(IPHONE_12GB, 'background')).toBe('live');
  });

  it('keeps the map on a binary that cannot read the memory size', () => {
    expect(canvasPresenceFor({ os: 'ios', totalMemory: null }, 'background')).toBe('live');
  });

  it('brings the map back once the app is active again', () => {
    expect(canvasPresenceFor(IPHONE_6GB, 'active')).toBe('live');
  });

  it('keeps the map through inactive, which Control Center and the notification pull-down pass through', () => {
    expect(canvasPresenceFor(IPHONE_6GB, 'inactive')).toBe('live');
  });

  it('never releases the map on Android', () => {
    expect(canvasPresenceFor({ os: 'android', totalMemory: 3.5 * GIB }, 'background')).toBe('live');
  });
});
