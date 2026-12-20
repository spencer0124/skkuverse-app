---
title: Analytics
type: explanation
status: accepted
owner: team@skkuverse.com
last-updated: 2026-12-20
audience: internal
---

# Analytics

> How the app logs to Firebase Analytics (GA4) and Crashlytics, and where each piece is set. It also holds the rules a new or changed event follows. Read it before you add an event or change what one sends.

## What is sent

Everything leaves through `apps/mobile/src/platform/analytics.ts`, the only file that imports
`@react-native-firebase/analytics`. A dev build sends nothing unless
`EXPO_PUBLIC_ANALYTICS_DEBUG=1` turns it on for a DebugView session
([Checking an event](#checking-an-event)).

| Piece | Where it is set |
| --- | --- |
| Events | `track(name, params)`, typed by `EventMap` in `apps/mobile/src/platform/analytics.types.ts` and held to GA4's param limits by `sanitizeParams` in `analytics.rules.ts`. The `log*` wrappers beside `track` stay; a new event never adds one |
| Default params | `app_channel` and `ota_id` on every event, from `releaseContext` (`apps/mobile/src/platform/ota.ts`), so a behaviour can be pinned to a build and an OTA update |
| User properties | `app_channel`, `notif_perm`, `auth_state`, `preferred_campus` and `app_language`, set at launch by `apps/mobile/src/bootstrap/useAppInit.ts` (`auth_state` from its auth listener). After launch, `apps/mobile/src/bootstrap/useForegroundSync.ts` keeps `notif_perm`, `app_language` and `preferred_campus` current: on a return to the foreground, after a permission answer and on a change of campus. `att_status` (`granted`, `denied` or `undetermined`) is iOS only and comes from `apps/mobile/src/platform/tracking.ts` each time an ad slot asks for the answer, a banner or a game's rewarded ad alike, so ad revenue can be sliced by the App Tracking Transparency answer |
| User id | The Firebase uid, from the same auth listener, cleared on sign-out |
| Screen views | From the pathname, by `SCREEN_NAMES` and `decideScreenView` (`apps/mobile/src/bootstrap/screen-names.rules.ts`), logged by `ScreenViewTracker` in `InitGate`. `screen-names.rules.test.mts` fails on a route with no name |
| Start-up | `app_ready`, once per JS runtime as the splash lifts in `apps/mobile/src/bootstrap/InitGate.tsx`. `ms` runs from the bundle's evaluation, and `boot_check_ms` is how long the launch still waits for the force-update check once the update check and init are done. The check starts at mount, so it is near 0 when the answer is already back. One `<gate>_ms` per entry of `LAUNCH_GATES` (`apps/mobile/src/bootstrap/launch-gates.rules.ts`) says how long that gate ran, from its start to its end, so the gate the splash waited on is the longest of `ota_check_ms`, `init_ms` and `app_config_ms`, which all start at mount, after the bundle's evaluation that `ms` counts from, so `ms` minus that longest gate is mostly the time before mount. `ota_check` is the update check and its download, `init` is `useAppInit` up to its ready flag, `anon_sign_in` is the bounded wait for the cold-start anonymous sign-in inside `init`, and `app_config` is the whole force-update request, of which `boot_check_ms` is the part still running after the other two ended. App Check has no gate: `setupAppCheck` returns at once, and its token wait is the sign-in's probe, inside `anon_sign_in_ms`. On an install's first run `init` waits for `ota_check` before it signs in, so `init_ms` includes it. `signed_in` says whether a session exists then. When none does, `anon_result` and `ac_kind` name the anonymous sign-in's last failure, and are absent while its first attempt is still running, so signed-out launches can be counted by cause. An update found at launch reloads before the splash lifts, so a launch sends one. A return after 5 minutes in the background that applies an update reloads into a new runtime, which sends its own, told apart by `ota_id` |
| Start-up stall | `launch_stuck`, once per JS runtime, from `apps/mobile/src/bootstrap/useLaunchStuck.ts`, when the splash is still up after `LAUNCH_STUCK_AFTER_MS` of the launch spent in the foreground. The clock starts at the bundle's evaluation like `app_ready.ms` and stops while the app is in the background, so a launch left in the background sends nothing until it has had that long in front of the user. `phase` is `ota`, `init` or `ready`. `pending` lists the gates that have not ended, comma-joined in `LAUNCH_GATES` order, or `none`, and a gate that never started is pending too. `<gate>_ms` is how long each started gate has run so far, and `ms` is the time since the bundle's evaluation on the wall clock, background included. Filter on `first_launch` first, since an install's first run checks for an update and then signs in one after the other, and can pass the limit with nothing wrong. The force-update and error screens replace the splash, so a launch on either sends nothing. A launch that lifts after sending still sends `app_ready`, so the pair gives how long it was stuck |
| Install source | `install_source`, Android only, once per install, from `apps/mobile/src/platform/analytics-install.ts`. It carries the `utm_*` fields of the Google Play link that led to the install, so put them on a poster or a post to tell it apart. An install older than the event sends its own on its next launch, with `first_launch` false, while Google Play still remembers it |
| Returns | `app_foreground`, from `useForegroundSync.ts`, with `bg_ms` and, when the app itself sent the user away a moment before, `handoff`. An app-made hand-off goes through the wrappers in `apps/mobile/src/platform/handoff.ts` |
| Diagnostics | `exit_report` and `hang_report`, what iOS itself recorded about the app, `slow_request`, and `install_moved`, once when the app's data arrives on another phone, from `apps/mobile/src/platform/diagnostics.ts`. The first two carry the `ota_id` and `app_channel` of the release the report is about, which can be `mixed` or `unknown` ([Diagnostics](diagnostics.md)) |
| Breadcrumbs | Every event, as a Crashlytics log line `ev:<name> <id>` |
| Crash keys | `ota_id` and `app_channel`, the default params' names and values, set by `initCrashlytics` first thing in `apps/mobile/index.ts` |

### Notification permission

`notif_perm` is read with `checkPermission()` in `apps/mobile/src/platform/messaging.ts`, the check
every notification screen uses, so the property and the screens agree. It is sent only when it
changed. Expo's `getPermissionsAsync()` would not do: it tracks the requests Expo made, and the app
asks through `PermissionsAndroid`. Why Android reports only `granted` or `denied`, and why a stored
answer is never passed, are tagged at `NotifPerm` and `syncNotificationPermission`.

## Adding an event

The rules every change keeps (`track()` and `EventMap` only, `useViewTracking` for a sheet, ids
never emails or location, `markTabSwitch`, the params only the shared-map shell sends, a game's
telemetry never submitted) are in [`CLAUDE.md`](../../CLAUDE.md) ("Key Technical Details") and the
tagged comments in `apps/mobile/src/platform/analytics*.ts`. This section adds what they leave out.

Reach for the reusable events first. They exist so that a new feature needs no new event name, and
so that sources and dwell times compare across features:

| Event | For |
| --- | --- |
| `view_open` / `view_close` | A sheet, modal or hosted page. `useViewTracking(view, itemId, source)` sends the open when `itemId` turns non-null. It sends the close with `dwell_ms` when `itemId` changes or turns null, and on unmount |
| `item_action` | A deliberate action inside a view, such as opening a link or sharing |
| `link_open` | An entry from a deep link or a notification tap |

A new view, action or source is one member on `ViewName`, `ItemAction` or `EntrySource` in
`analytics.rules.ts`. When none of these fits, add a member to `EventMap` and call `track`:

- **Names are `object_action` in snake_case**, a closed set within GA4's event-name quota, never
  built from strings.
- **Log ids, not labels.** A label is translated and renamed, while an id joins across both.
- **A closed set is a literal union**, never `string`.
- **Never log** an email, a nickname, an `emailPrefix`, free text the user typed about themselves,
  or the device's location. The GPS fix is the user's location, and the map camera is not.

A `source` that has to cross a route, such as into a mini app's shell or the Hall of Fame, travels
as a route param and is read back with `asEntrySource`, which turns anything unknown into `other`.
A server `route` action given a source carries it as a `source` query param (`withEntrySource`), so
the screen it opens can read it. A deep link's campaign tag, `?src=<slug>`, reaches `link_open.src`
on any path: put one on a QR code or a post to tell it apart in the data.

A notice link opened by its share code sends its `link_open` once the code is looked up, as kind
`notice`. Its `item_id` is the notice's `<sourceId>/<articleNo>`, the same as an article link's, so
both count against one notice. It is absent when the lookup fails. The code never reaches
analytics.

## The building sheet

The sheet in the shared map logs through `item_action` with `view` set to `building_sheet` and the
building's id as `item_id`. A tap on a section chip sends `action` `section`, and `target` names the
section: `calendar`, `indoorMap`, `floors`, `facilities`, `accessibility` or `info`. The search inside a
building sends `action` `search`, with `target` `open` when the field opens and `room` or `facility` when a
hit is tapped. The query is text the reader typed, so it is never sent. The native-tabs card logs none of
these, so its events stay as they were.

The calendar link opens the page of one building (`/map/building/<skkuId>/calendar`). The page opens a
`view_open` with `view` set to `building_calendar`, the building's id as `item_id` and `building_sheet` as the
source, and its own `screen_view`. A tap on a row sends `item_action` with `view` `building_calendar`, `action`
`link` and `target` `notice`.

## Game runs

A run's `game_start`, `game_end` and `game_submit` share its `play_id`, and `game_action` names it
while a run is on. `game_end` carries the page's display stats as `s_*` and its telemetry as `t_*`
(`buildGameEndParams` in `apps/mobile/src/features/games/host/host.rules.ts`). Each game computes
its telemetry in skkuverse-mini: `games/wave-run/src/game/telemetry.ts` and
`games/subway-typing/src/lib/telemetry.ts`.

## Checking an event

1. Build for the simulator with `EXPO_PUBLIC_ANALYTICS_DEBUG=1` in the environment.
2. Launch it with DebugView on:

   ```bash
   xcrun simctl launch booted com.example.skkumap -FIRDebugEnabled
   ```

3. Open **Firebase console → Analytics → DebugView** and watch the events arrive with their
   params.

## Reading the data

The recipes for reading these events, the property's console settings and the dates on which an
event changed meaning are kept outside this repository.
