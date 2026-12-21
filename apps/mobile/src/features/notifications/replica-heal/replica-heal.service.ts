import { logHandledError } from '@/platform/crashlytics';
import { registerCurrentDeviceForNotifications } from '../useEnableNotificationsFlow';

const REPLICA_HEAL_DELAY_MS = 15_000;

let healTimer: ReturnType<typeof setTimeout> | null = null;

export function scheduleReplicaHeal(): void {
  if (healTimer) clearTimeout(healTimer);
  healTimer = setTimeout(() => {
    healTimer = null;
    registerCurrentDeviceForNotifications().catch((err) =>
      logHandledError('miniapp-push/replica-heal', err),
    );
  }, REPLICA_HEAL_DELAY_MS);
}
