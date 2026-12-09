# RoadReady

One driving-theory preparation app with separate country modules, starting with
Poland and Italy. The app does not require a RoadReady account; learning progress
is stored on the device.

## Current status

This repository is the starting point for unification, not a completed multi-country
release. The working application is based on the Polish project. Italian code and
its history are preserved in the `source/italy` branch for integration. Country
selection, isolated progress, and Italian exam/content integration are pending.

The display name is RoadReady. Existing Polish bundle/package IDs, URL scheme,
store products, and billing configuration are retained as the migration baseline;
they must be reviewed before connecting this repository to a release pipeline.
Publishing must wait until country switching and existing-user migration are tested.

## Sources

| Source | Snapshot commit | Preserved branch |
| --- | --- | --- |
| https://github.com/Pipi6901/roadready-pl | `12cf80ec7b228d8fde32f4f179dfd56e6606a45a` | `source/poland` |
| https://github.com/Pipi6901/roadready-it | `3306e53011dd9cedade6f888b59b1b5c07882f46` | `source/italy` |

Only committed GitHub source is included. Uncommitted changes in the original local
project folders are not part of this repository.

## Development

Read `CLAUDE.md`, `docs/00-decisions.md`, and `docs/roadready-unification.md` first.
Use Node 22 and the locked dependencies:

```sh
npm ci
npm run typecheck
npm run lint
npm start
```

Native purchase/onboarding SDKs require a development or store build; a web preview
does not validate native purchase, audio, or video behavior.

## Integration order

1. Country registry and independent exam modules.
2. Country-scoped persistence and migration of existing Polish progress.
3. Independent content packages, caching, and safe country switching.
4. Country selection, onboarding, and country-specific learning screens.
5. Billing compatibility and restore-purchase verification.
6. Regression tests, native builds, and App Store review preparation.
