---
title: Check iOS Diagnostics
type: how-to
status: accepted
owner: team@skkuverse.com
last-updated: 2026-12-16
audience: internal
---

# Check iOS diagnostics

> How to make an iPhone deliver a MetricKit report on demand, and how to turn a hang stack from Crashlytics into function names. Read it when you change the diagnostics module or look into a hang. The background is [Diagnostics](../explanation/diagnostics.md).

## Deliver a simulated report

MetricKit delivers nothing on the simulator, so this needs an iPhone connected to the Mac.

1. Start Metro with `EXPO_PUBLIC_ANALYTICS_DEBUG=1` in its environment.
2. In Xcode, add `-FIRDebugEnabled` to the scheme's launch arguments, then run the app on the iPhone.
3. Wait until the home screen shows. The Metro log prints `[diagnostics] system-reports: started`.
4. In Xcode, choose **Debug → Simulate MetricKit Payloads**.
5. Open **Firebase console → Analytics → DebugView**. One `exit_report` and one `hang_report` arrive.
   Their counts and frames are Apple's samples, so the frame is `testBinaryName+<offset>`.
6. Press `r` in the Metro terminal. The JavaScript reloads and reads the same reports again, and
   nothing new arrives.

The Metro log also prints the Crashlytics label of the hang. A dev build sends nothing to Crashlytics.

## Turn a hang stack into function names

You need the dSYMs of the store build that hung. EAS leaves them in the build's `.xcarchive`, under
`dSYMs/`.

1. Open the non-fatal in Crashlytics. Each frame reads `app+0x<offset>` with `<UUID>:<offset>` as its
   file.
2. Find the dSYM whose UUID is the frame's. Offsets mean nothing in another build:

   ```bash
   dwarfdump --uuid <archive>/dSYMs/*.dSYM
   ```

3. Pass it every offset of that UUID, innermost first:

   ```bash
   xcrun atos -arch arm64 -i -o <archive>/dSYMs/app.app.dSYM/Contents/Resources/DWARF/app \
     -offset 0x<offset> 0x<offset>
   ```

4. Read the innermost frame as it is. In every other frame the offset is where the call returns to,
   which can be the line after the call. Subtract 4 from the offset to name the call itself.

A frame of an Apple framework has no dSYM here. Its image name says which framework it is, and Xcode
has the symbols once an iPhone on the same iOS version has been connected.
