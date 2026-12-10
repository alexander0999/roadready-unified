# RoadReady

One driving-theory preparation app with separate country modules, starting with
Poland and Italy. The app does not require a RoadReady account; learning progress
is stored on the device.

## Current status

The unified implementation includes native country/category/language onboarding,
independent Polish and Italian question banks and exam rules, country-scoped
progress with legacy Polish migration, offline content/media isolation, and one
existing Pro entitlement shared across countries. Signed iOS/device and store
purchase verification remain release requirements; see [implementation and release checks](docs/roadready-implementation.md).

The display name is RoadReady. Existing Polish bundle/package IDs, URL scheme,
store products, and billing configuration are retained as the migration baseline;
they must be reviewed before connecting this repository to a release pipeline.
Automated switching and migration checks pass; validate the signed upgrade on a device before publishing.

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
npm test
python3 -m unittest discover -s tests -p test_ios_scene_lifecycle.py
npm run typecheck
npm run lint
npm start
```

Native purchase SDKs require a development or store build; a web preview
does not validate native purchase, audio, or video behavior.

## Implementation and release

See [completed work and release requirements](docs/roadready-implementation.md).
The original country repositories remain unchanged. Separate Italian-app purchases
are not automatically transferred between bundle IDs.
