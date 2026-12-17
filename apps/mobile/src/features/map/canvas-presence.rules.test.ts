import { describe, expect, it } from 'vitest';
import { canvasPresenceFor } from './canvas-presence.rules';

describe('canvasPresenceFor', () => {
  it('releases the map when iOS sends the app to the background', () => {
    expect(canvasPresenceFor('ios', 'background')).toBe('released');
  });

  it('brings the map back once the app is active again', () => {
    expect(canvasPresenceFor('ios', 'active')).toBe('live');
  });

  it('keeps the map through inactive, which Control Center and the notification pull-down pass through', () => {
    expect(canvasPresenceFor('ios', 'inactive')).toBe('live');
  });

  it('never releases the map on Android', () => {
    expect(canvasPresenceFor('android', 'background')).toBe('live');
  });
});
