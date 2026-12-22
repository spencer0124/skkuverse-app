import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  CATEGORY_CHANNELS,
  NotificationChannelId,
  mapCategoryToChannel,
  resolveNotificationChannel,
} from './notification-channels.rules.ts';

describe('mapCategoryToChannel', () => {
  test('board categories land in their own channel', () => {
    assert.equal(mapCategoryToChannel('학사'), NotificationChannelId.ACADEMIC);
    assert.equal(mapCategoryToChannel('장학'), NotificationChannelId.SCHOLARSHIP);
    assert.equal(mapCategoryToChannel('채용/모집'), NotificationChannelId.CAREER);
  });

  test('anything unlisted falls back to GENERAL', () => {
    for (const category of [undefined, '', '일반', 'constructor', '__proto__']) {
      assert.equal(mapCategoryToChannel(category), NotificationChannelId.GENERAL, String(category));
    }
  });

  test('every mapped channel is one the app registers', () => {
    const registered = new Set<string>(Object.values(NotificationChannelId));
    for (const channel of CATEGORY_CHANNELS.values()) {
      assert.ok(registered.has(channel), channel);
    }
  });
});

describe('resolveNotificationChannel', () => {
  test('a mini app goes to its channel whatever the category', () => {
    assert.equal(resolveNotificationChannel({ type: 'miniapp', category: '학사' }), NotificationChannelId.MINIAPP);
  });

  test('every taxi push type lands in the channel the server names for it', () => {
    const expected: Record<string, string> = {
      taxi_comment: 'taxi_comment',
      taxi_join: 'taxi_activity',
      taxi_leave: 'taxi_activity',
      taxi_removed: 'taxi_activity',
      taxi_participant_removed: 'taxi_activity',
      taxi_post_deleted: 'taxi_activity',
      taxi_departure: 'taxi_departure',
    };
    for (const [type, channel] of Object.entries(expected)) {
      assert.equal(resolveNotificationChannel({ type, category: '학사' }), channel, type);
    }
  });

  test('an unknown taxi type falls back to GENERAL', () => {
    assert.equal(resolveNotificationChannel({ type: 'taxi_new_thing' }), NotificationChannelId.GENERAL);
  });

  test('a notice goes by its category, and a non-string one is ignored', () => {
    assert.equal(resolveNotificationChannel({ type: 'notice', category: '학사' }), NotificationChannelId.ACADEMIC);
    assert.equal(resolveNotificationChannel({ type: 'notice', category: 3 }), NotificationChannelId.GENERAL);
    assert.equal(resolveNotificationChannel(undefined), NotificationChannelId.GENERAL);
  });

  test('an announcement takes no notice channel, whatever its category', () => {
    assert.equal(resolveNotificationChannel({ type: 'announcement' }), null);
    assert.equal(resolveNotificationChannel({ type: 'announcement', category: '학사' }), null);
  });
});
