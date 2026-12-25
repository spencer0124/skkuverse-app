---
title: FCM Notifications Architecture
type: explanation
status: accepted
owner: team@skkuverse.com
last-updated: 2026-12-26
audience: internal
---

# FCM Notifications Architecture

> What the app writes for push notifications and what it relies on when one arrives: the intent,
> the write rules, who draws and routes a notification, and the auth transition.

## Overview

- **The stack.** `@react-native-firebase/messaging` receives every message, holds the token and
  routes taps on what FCM draws. `expo-notifications` draws the one notification the app draws
  itself, owns the Android channels and sets the iOS icon badge.
- **No inbox:** the notices tab holds the history, so unread is only a local counter, mirrored onto
  the iOS icon. The tab bar hides it while `NOTICES_BADGE_VISIBLE`
  (`apps/mobile/src/bootstrap/tab-bar.rules.ts`) is false.

## The principle: what is recorded is intent, what is sent is derived

The client records intent only, in `users/{uid}/preferences/main` (`PreferencesDocument` in
`packages/shared/src/store/notifications.types.ts`), the one source of truth for what a user wants.
The topics a push goes to are derived from it outside this repository, and the client never writes
the derived fields, `subscribedTopics` and `derivedAt`.

- **Every change is one `updateDoc` on dot paths, never a transaction.** Firestore queues a write
  made offline and sends it later, which keeps a toggle made in a campus Wi-Fi dead spot, while a
  transaction fails at once offline. Only a missing document is seeded whole. Each write first
  primes App Check ([app-check.md](app-check.md)).
- **MMKV holds device-local state alone**: the token, the device id and the unread count.
  Preferences come from the `onSnapshot` listener, and no local copy is treated as the source.
- **The keys of `noticeTabEnabled` and `pickerSelections` are the notice tab ids** from
  `GET /notices/tabs`, and a picker tab key is its topic prefix (`pickerSelections.dept` stands for
  `dept:<id>` topics). Adding a tab is a release across repositories
  ([add-notice-tab.md](../how-to/add-notice-tab.md)).

### The `onboardedAt` discriminator

- It is null until onboarding completes, then a timestamp, and never moves back. The default
  document leaves it null.
- The wizard opens the onboarding gate (`completeOnboarding`) only after that write succeeds, so a
  failed write leaves the device on the gate, never ahead of Firestore with no document behind it.
- A sign-in on a second device restores automatically when it reads a non-null `onboardedAt`
  (`classifyAndRestoreOnboarding` in `apps/mobile/src/features/auth/auth.service.ts`).

## On the device: display, taps and badges

| | Who displays it | Who routes the tap |
| --- | --- | --- |
| iOS, foreground | The OS, because the `setNotificationHandler` in `apps/mobile/index.ts` asks for a banner | RNFB `onNotificationOpenedApp` |
| iOS, background or quit | The OS | RNFB `onNotificationOpenedApp` or `getInitialNotification` |
| Android, foreground | The app: `onMessage` calls `scheduleNotificationAsync` on the channel `resolveNotificationChannel` picks, since FCM draws nothing in the foreground | The expo response listener, or `getLastNotificationResponse` after a cold start |
| Android, background or quit | FCM, on the payload's `channelId`, which must be the channel the app would pick | RNFB |

A push names its kind in `data.type`, and the app routes `notice`, `miniapp`
([miniapp-notification-payload.md](../reference/miniapp-notification-payload.md)) and `announcement`
(below). A tap routes once.
`consumeNotificationResponse` (`apps/mobile/src/bootstrap/notifications/notifications.service.ts`)
skips a notification FCM drew, because RNFB already routes that tap, and it keeps the response ids
it handled in MMKV, because Android replays every pending response to each listener that registers
and again after a reload.

### The `announcement` push

An `announcement` is a one-off message from the maintainers that opens a place in the app. It carries
`actionType: 'route'` and an `actionValue` that is an `ALLOWED_PATHS` entry or a schedule link,
`/bus/schedule?groupId=<slug>&serviceId=<slug>&date=<YYYY-MM-DD>`. It sends no `category` and no
Android `channelId`, and no notice channel ever draws it. In the foreground `resolveNotificationChannel`
returns no channel, so the app posts it with `trigger: null` and expo-notifications files it under its own
fallback channel. In the background FCM draws it on the SDK's fallback channel, because the app sets no
default channel. A user who turned off every notice channel still gets it. This is the one push that
breaks the rule in the table above, on purpose.
`resolveNotificationTap` answers any other path, any other `actionType` and a missing `actionValue`
with no destination, so a push cannot reach an arbitrary route.

A sent push cannot be corrected, so a bad part of a schedule link costs that part and never the tap.
`parseScheduleLink` (`apps/mobile/src/bootstrap/deep-links/deep-links.rules.ts`) reads the first value
of each key and keeps `serviceId` and `date` only when they are valid. It drops unknown keys. A link
with no well-formed `groupId` opens the transit tab. A well-formed `groupId` the server does not know
opens the schedule screen on its load error, with a retry, as any failed config load does. The schedule screen then picks the service through
`resolveScheduleService`, and the day through `toInitialDayIndex`, which fall back to the remembered or
default service and to the server's selected day. A build from before this type opens the app and goes
nowhere, because its resolver returns no destination for an unknown `type`.

## Delivery and open metrics

- **iOS delivery is reported by the Notification Service Extension**
  (`apps/mobile/targets/NotificationService/`), which iOS runs only for an alert carrying
  `mutable-content: 1`. It reads the ids it reports from the payload, so it needs neither
  `FirebaseApp.configure()` nor a `GoogleService-Info.plist`.
- **Android delivery** is exported only with
  `messaging_android_notification_delivery_metrics_export_enabled` in `apps/mobile/firebase.json`.
- **Opens depend on swizzling.** The FCM SDK logs `notification_open` and
  `notification_foreground` from the notification center delegate it takes over, so setting
  `FirebaseAppDelegateProxyEnabled` to `NO` would stop iOS opens being logged.

## Auth transitions between an anonymous and a Google uid

A device document (`devices/{deviceId}`) names its owner's uid, so it moves with every uid change.
Device registration lives in `apps/mobile/src/features/notifications/device/device.service.ts`.

- **A uid change.** `onAuthStateChanged` in `apps/mobile/src/bootstrap/useAppInit.ts` compares the
  new uid with `authStore.lastKnownUid`, which signing out never resets, and calls
  `moveDeviceToCurrentUid`, whose retries each write under the uid current when they run.
- **Signing out.** `signOutFromGoogle` calls `unregisterDevice`, which marks the document
  `active: false`, before it signs out.
- **Signing in with Google.** Every Google sign-in path goes through `signInWithDeviceMigration`
  in `apps/mobile/src/features/auth/auth.service.ts`: `unregisterDevice` first, then the sign-in,
  then `await initializeFirestoreNotifications`, which writes the device document under the new
  uid before the caller moves on. A new sign-in path follows the same order. The unregister is
  skipped only on a device that provably has no document. A null token alone is not that proof.
