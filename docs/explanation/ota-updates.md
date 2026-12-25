---
title: OTA Updates
type: explanation
status: accepted
owner: team@skkuverse.com
last-updated: 2026-12-26
audience: internal
---

# OTA Updates

> How the app replaces its JS bundle without a store release, and what cannot travel over the air. It also covers which channel a build listens on and how the client checks, downloads and applies an update. The maintainers publish updates from outside this repository.

## What cannot travel over the air

An update replaces the JS bundle only. Each of these needs a native rebuild and a store release:

- a change to the plugins, `ios` or `android` sections of `app.config.ts`;
- adding or removing a native module, or upgrading the Expo SDK or hot-updater;
- a change to the key the binary verifies updates with;
- a change to `version` in `app.config.ts`, which is the app version a beta update targets.

`version` moves with every native release, so a beta update built for a new binary never reaches
an old one. A production update targets the store versions the maintainers list outside this
repository, so one update reaches every listed binary. When the target matches no installed
build, the update reaches no device and nothing reports an error.
[hot-updater](https://github.com/gronxb/hot-updater) is pinned exact in `apps/mobile/package.json`.
The client may run ahead of its server only within one protocol generation. There is one OTA host
per hot-updater protocol generation (`OTA_BASE_URL` in `apps/mobile/config/constants.js`). At the
time of writing, clients 1.0.0-rc.31 to rc.35 share one catalog schema and artifact protocol on the
current host. A client that needs a newer protocol gets a new host and a native build, so binaries
built against the old host keep working unchanged.

## Channels

`beta` reaches TestFlight and Google Play internal testing builds, and `production` the store
builds. The `@hot-updater/expo` plugin writes the channel into the binary at prebuild, from
`EAS_BUILD_PROFILE` in `app.config.ts`, and the server cannot change it. Being in TestFlight does
not make a build beta: a store build shows up there too, and it asks for `production`.

## How the app takes an update

The binary embeds a public key and installs a bundle only when every file's hash carries a valid
signature from it, and otherwise keeps running the bundle it has.
OTA is self-hosted so that the maintainers decide who gets an update and when, without a paid Expo
service. A bundle is signed when it is deployed, so the server never holds the key.

`src/bootstrap/InitGate.tsx` checks behind the custom splash on a cold start, and a found update
downloads and `HotUpdater.reload()` restarts into it. A check that outlasts `OTA_TIMEOUT_MS` lets
the app in on the bundle it has. Every return from the background checks and downloads too.

On the install's first launch, `src/bootstrap/useAppInit.ts` sets up App Check and signs in only
once that check can no longer restart the app: when it answers with nothing to apply, or when
`OTA_TIMEOUT_MS` passes. App Check's first token request attests the device, so a fresh install
attests in the runtime that stays rather than in one an update replaces. Later launches set up App
Check at once. A first launch always runs the bundle embedded in the store build, so this reaches
fresh installs only with a store build.

Each request of a check waits up to the `requestTimeout` in `src/platform/ota-init.ts`. It is
longer than `OTA_TIMEOUT_MS`, so a check on a slow link keeps going after the splash lifts, and its
bundle waits for a safe reload. hot-updater's own default cut checks off on slow links. The timeout
bounds the JSON requests only. The native bundle download has its own timeouts.

A reload interrupts no task in two places only: behind the launch splash, and at a return after at
least `BACKGROUND_THRESHOLD_MS`. Any bundle that stages elsewhere waits in the runtime for the next
such return, which shows the splash and reloads at once, with no check. Checking again cannot find
that bundle, because hot-updater counts a staged bundle as the active one and answers no update.
When a long return finds nothing staged, it checks, and it reloads only when its bundle stages
within `OTA_TIMEOUT_MS` of the return. Nothing reloads while the app is in the background.
`src/platform/ota.rules.ts` holds these decisions.

If a bundle crashes before its first render, hot-updater starts the previous bundle next time and
blocks the one that crashed. So the app mounts behind the splash in React's first commit.
Drawing the splash alone first would show a frame sooner, but a bundle that crashes natively while
its screens mount would already count as healthy. A failure inside an error boundary is not a crash,
so a new bundle fixes it. An update that lands before its games are listed in the games registry
hides them ([in-app-games.md](in-app-games.md)).

## First-launch code needs a store build

A fresh install runs the bundle embedded in its store build until its first update applies. The
launch check always runs from that bundle. App Check setup and the anonymous sign-in run from it
too whenever the check applies nothing at launch. A change to that code reaches every fresh
install's first launch only with a store build. An update carries it to later launches.

`scripts/store-baseline.mjs` lists these paths. `store-baseline.json` records the commit that the
latest store build's bundle came from, and that build's version. The `workspace` CI job warns
about each listed file changed since that commit, and such a change never fails it. The job fails
only when the record is missing or names a commit outside this repository's history, or when a
listed path matches no file. Test files are left out, since they never reach a bundle.

At each store build, the release procedure, kept outside this repository, records the commit it
built from, then commits the record:

```bash
node scripts/store-baseline.mjs --set <commit>
```

The commit must be pushed, or CI cannot find it. The store builds that were current when the record
was introduced predate this repository's public history, so the first record names the first public
commit in their place.
