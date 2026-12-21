---
title: Diagnostics
type: explanation
status: accepted
owner: team@skkuverse.com
last-updated: 2026-12-21
audience: internal
---

# Diagnostics

> How the app's diagnostics module collects what the system knows about it, what each report turns into, and how to read the result without being misled. Read it before you change a source or draw a conclusion from its events.

The module answers questions that a crash reporter cannot, such as why iOS ended the app in the
background. Why it is the app's own is [ADR 0027](../decisions/0027-own-a-diagnostics-module.md).

## The pieces

| Piece | Role |
| --- | --- |
| `apps/mobile/modules/diagnostics/` | The native module, iOS only. It passes each MetricKit payload to JavaScript unread |
| `apps/mobile/src/platform/diagnostics.ts` | The list of sources and the runner they share |
| `diagnostics-system*.ts` beside it | The iOS system reports: exits, memory and hangs |
| `diagnostics-requests*.ts` beside it | The slow API calls, on both platforms. `packages/shared/src/api/request-timing.ts` times every call and knows nothing of analytics |
| `diagnostics-install-move*.ts` beside it | Whether the data this launch found was written on another phone, on both platforms |

`startDiagnostics` is called once, from `apps/mobile/src/bootstrap/useAppInit.ts`.

## Nothing runs during the launch

At launch the runner only notes which release started. Every source waits for the splash to lift, and
the native module does not touch MetricKit until JavaScript listens.

The one exception is `atLaunch`, which a source can have for what only the launch's first moment can
read, such as the sign-in before the launch changes it. It reads state and starts nothing, and `start`
still waits for the splash.

Waiting loses nothing. The system holds a report until an app subscribes, and hands over every
undelivered one then. MetricKit's own timing decides when the first data comes:

- **It begins to count for an app when the app first uses it.** The first run of a build with the
  module starts the record, and the first daily report follows about a day later.
- **It delivers at most once a day for exits, and soon after the event for a hang.** A device that is
  not opened for days sends several daily reports at once.

## Which release a report belongs to

A daily report covers a window of time, and an update can land inside it. The runner keeps a
short history of which release ran from when. `releaseDuring` compares the window with it:

- **One release ran through the window:** the report carries its `ota_id`, `app_channel` and
  `app_version`.
- **An update landed inside the window:** each field the releases disagree on is `mixed`. MetricKit
  adds the counts up over the day, so they cannot be divided between the two.
- **The window starts before the history does:** the fields are `unknown`. This is the first day after
  an install, or after the update that brought the module.

These fields replace the default `ota_id` and `app_channel` on the event. The defaults name the
release that is running now, which is often not the one the report is about.

## What an exit report says

An `exit_report` is one device-day, so the number of rows is the denominator of any rate. Each row has
the window, the counts by cause and the memory figures. `systemReportsFrom`
(`diagnostics-system.rules.ts`) maps Apple's counters to the names, `bg_` for an exit in the
background and `fg_` for one in the foreground.

Read the causes with care:

- **`bg_normal` is not a problem.** It is iOS taking back an app it had suspended in good order.
- **`bg_memory_pressure` means the device needed memory**, and the app was in the way. A smaller
  suspended footprint (`suspended_memory_mb`) makes it less likely.
- **`bg_memory_limit` means the app itself used too much.** That one is the app's fault.
- **`bg_locked_file` is an app suspended while it held a lock** on a file or a database.
- **`bg_task_timeout` and `bg_completion_timeout` are background work that did not say it was done**,
  such as a background task or the handler of a silent push.
- **`bg_crash` and `fg_crash` repeat what Crashlytics has**, so look there for the stack.
- **`bg_other` and `fg_other` are causes this build has no name for.** Anything but 0 means that iOS
  added a counter.
- **A row with no counts at all** is a day whose report had no exit section. Apple does not say
  whether that means zero, so the event does not claim it.

## What a hang report says

iOS samples the main thread while it is stuck and merges the samples into one tree. The module follows
the heaviest branch, since that is where the time went.

- **GA4 gets a `hang_report`** with the duration, the innermost frame in the app's own code, and a
  `stack_id` that is the same on every device for the same app frames. It shows how common a hang is.
- **Crashlytics gets a non-fatal** titled `hang <frame>` with the stack. Each frame is
  `<image>+<offset>` with the image's UUID as its file, the form that `atos` needs. A deep stack keeps
  its innermost frames and the app's own. The message names the release that hung, because the
  session's own keys name the release that reports it.

The stack has no function names, since the symbols stay off the device.
[Check iOS diagnostics](../how-to/check-ios-diagnostics.md) turns it into names.

A run sends only a few of these non-fatals. Crashlytics keeps a small number per session, and a real
error must not be pushed out. The GA4 events go on past that.

## What a slow request says

A `slow_request` is one API call that kept the app waiting for `SLOW_REQUEST_MS` or more
(`diagnostics-requests.rules.ts`). The value comes from the launch's config request in 954
`app_ready` events, read on 2026-12-16: its median was 0.4 s and 1% took 3 s or more, 0.7% on iOS
and 2.1% on Android. Every timeout is past that too, the shortest being 4 s.

- **`ms` is the caller's whole wait**: the token, each attempt, the pause before the retry and the
  download. It is not the server's own time.
- **`route` is a template** such as `/building/:id`. The id and the query never leave the app.
- **`outcome` is the last attempt's**, so a slow success, a timeout and a server error stay apart.
- **A call the app was suspended in is left out**, because the clock ran on while the request did not.
- **There is no denominator.** The event says which routes are slow and how, and `app_ready` already
  measures the launch's own request on every launch.

A slow call during the launch is kept and sent once the splash has lifted.

## What an install move says

An `install_moved` is a launch that found the app's data written on another phone: an iCloud restore
or an iPhone-to-iPhone transfer, and on Android a restore from a build whose backup rules still copied
data. The source keeps the OS's identifier for the device (`identifierForVendor` on iOS, `ANDROID_ID`
on Android) in a store beside the device id, so a backup or a transfer carries both. A launch whose
identifier differs from the stored one reports once and stores the new one. The identifier never
leaves the phone.

Read it with care:

- **The count is a lower bound, and it follows the OTA update, not the moves.** A move shows only when
  the old phone ran this code before its last backup. An install that arrived earlier holds no stored
  identifier, so its first launch learns one and reports nothing. The denominator is `app_ready`
  instances, which includes the ones that cannot show a move yet.
- **The date is a launch of this code on the new phone, not the day of the move.** The event waits for
  the first launch that runs the check.
- **It counts data that outlived a change of identifier.** A restore onto the same phone can count too,
  and the event cannot tell the two apart.
- **The state is what the data brought, read before the launch signs anyone in.** `auth_state` is
  `signed_out` when the sign-in did not travel, which the launch then answers with an anonymous one.
  `anon` or `google` means the session came along. `onboarded` true beside `signed_out` is a phone
  that says onboarding is done and has nobody signed in.
- **`had_device_id` checks a premise.** True means a device id came with the data, the case in which
  two phones share one push registration. Expect true.
- **Whether a restore keeps GA4's instance id is not known**, so two phones may share one
  `user_pseudo_id`. Count events rather than users.
- **Expect almost none on Android.** `plugins/withNoDeviceTransfer.js` keeps all data off a new phone
  from its build on. Before it, the backup rules came from `expo-secure-store`'s config plugin and
  copied shared preferences alone, and this store is a file. A count above zero there means an older
  build restored more than that.

## Sent once, and bounded

MetricKit can deliver a window again, and a JavaScript reload asks for the same reports twice. So a
report carries a `dedupeKey` made from its window, and the keys already sent are kept on the device.
The key is stored before the send, so a crash in between loses one report instead of counting it
twice. Each source also has a cap per run.

## Adding a source

1. Write `diagnostics-<name>.rules.ts`: a pure function from what you collect to a
   `DiagnosticReport`. Give the report a `dedupeKey` only when its origin can deliver it again.
2. Write `diagnostics-<name>.ts`: a `DiagnosticSource` whose `start` begins collecting and calls
   `emit`. Answer `unavailable` when this platform or binary cannot supply it.
3. Add it to `SOURCES` in `diagnostics.ts`, and its event to `EventMap` and `DiagnosticEventName`.
4. Give it an `atLaunch` only when it must read something the launch changes before the splash lifts.

Send ids, counts, durations and memory figures. Never send an email, a name, a location or a full URL
([Analytics](analytics.md#adding-an-event)).

## Related

- [ADR 0027](../decisions/0027-own-a-diagnostics-module.md): the decision and the alternatives
- [Check iOS diagnostics](../how-to/check-ios-diagnostics.md): simulate a report, read a hang stack
- [Analytics](analytics.md): the events' rules and how to watch one arrive
