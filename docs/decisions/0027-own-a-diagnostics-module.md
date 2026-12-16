---
title: Own a Diagnostics Module
type: adr
status: accepted
owner: team@skkuverse.com
last-updated: 2026-12-16
audience: internal
---

# 0027. Own a diagnostics module

> Why the app has its own diagnostics module instead of another SDK, and the two choices that keep it
> small: the native side passes the system's reports through unread, and each kind of diagnosis is one
> entry in a list. Read this before you add a crash, performance or monitoring SDK, or change how a
> source plugs in.

## Status

Accepted on 2026-12-16.

## Context

Nothing installed could answer these questions about the app on iOS:

1. Why does iOS end the app in the background, how often, and on which OTA bundle?
2. Where does the main thread hang?

iOS itself records both. MetricKit gives an app its own exit counts once a day and a call stack for
each hang. What was missing is a way to get them out next to the `ota_id`, which is what most changes
to this app are released by.

## Decision

### 1. The module is the app's own

It lives in `apps/mobile/modules/diagnostics/` (native) and `apps/mobile/src/platform/diagnostics*`
(JavaScript), and it reports through the Analytics and Crashlytics setup the app already has.

| Alternative | Why not |
| --- | --- |
| Crashlytics alone | It records crashes and the errors the app logs. An exit by the system is neither, and it has no hang reports on iOS |
| App Store Connect and Xcode Organizer | Totals per store version, with no split by OTA bundle. For 3.6.2 they held no hang stacks |
| Sentry | Its termination detection covers the foreground only, and the question is about the background. A second crash handler also conflicts with Crashlytics |
| `react-native-metrickit-sdk` 0.1.0 | It never reads past payloads, and it picks the fields in Swift, so each new field needs a store build |
| `expo-observe` 57 | Its MetricKit subscriber keeps crash reports and drops hangs and exit counts |

### 2. The native side hands a report over unread

The Swift module passes each payload on as `{ kind, from, to, json }`, where `kind` is Apple's class
name and `json` is Apple's own serialization. Parsing, choosing fields and sending happen in
JavaScript. An OTA update can then change everything except which reports the system is asked for.

Apple calls `MXMetricManager` legacy from iOS 27. Its successor arrives as a new `kind`, with its own
parser beside the present one.

| Alternative | Why not |
| --- | --- |
| Parse in Swift and send a typed object | Each new field or fix needs a store build |
| Keep the payloads in files until JavaScript confirms each one | The system already holds what it has not delivered. The files would guard only the moment between delivery and the send, and they would need a size cap and a clean-up of their own |

### 3. A source is one entry, and the runner owns the rest

A `DiagnosticSource` has a name, a cap and a `start` that either begins collecting or answers
`unavailable`. `diagnostics.ts` owns the rest, which every source needs. It starts them after the
launch and contains their errors. It sends a report once, under the release the report is about, and
within the limits of GA4 and Crashlytics.

The list holds only sources that exist. A plugin interface or a remote switch waits until something
needs one.

## Consequences

- **A new field is an OTA update. A new kind of system report is a store build.**
- **The module must stay optional.** The same JavaScript reaches binaries built before the module
  existed, and Android has no native part, so `unavailable` is a normal answer and never an error.
- **The native sources sit under a folder named `ios/`**, which the ignore files used to drop
  everywhere. The patterns are now anchored, and `scripts/native-modules.test.mjs` fails if a module's
  sources are ignored again.
- **A report can be lost** if the app ends between the system's delivery and the send. The counts are
  a sample of device-days, so a rare missing one changes nothing.
- **The app depends on Apple's JSON**, which is documented only loosely and has changed between iOS
  versions. The tests read payloads written by the framework itself.

## Related

- [Diagnostics](../explanation/diagnostics.md): how the module works and how to add a source
- [Check iOS diagnostics](../how-to/check-ios-diagnostics.md): simulate a report, read a hang stack
