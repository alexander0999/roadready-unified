# Unified RoadReady — implementation and release checks

Implemented on 2026-12-09, application version **1.1.0**.

## Implemented behavior

- First launch selects Poland or Italy, licence category, question language,
  optional study translation and exam date. Country can be changed later.
  Native onboarding replaces the obsolete hosted Adapty flow and SDK.
- Each country supplies its own question bank, topics, supported categories,
  languages and exam configuration. Shared navigation and theme remain consistent.
  Italian true/false presentation and Polish basic/specialist weighting are preserved.
- Progress, saved questions, exam attempts, learning preferences and media are
  country-scoped. Returning to a country restores its state. Interface language,
  theme, subscription and free daily allowance remain shared.
- Existing Polish settings/onboarding are retained. Legacy progress is copied
  once to `progress:v2:PL`; the original is retained and a failed copy can be retried.
  Settings/progress write failures retain the current in-memory state and expose retry.
- Switching country cancels unfinished exams and removes previous-country screens
  from navigation. Running exams retain their initial country, rules and question set.
  An incomplete bank cannot masquerade as a full examination.
- Both existing Hosting content sources remain independent. Packages are validated
  before use; caches are country-specific, late requests cannot replace another
  country's content, unchanged versions avoid redownloading the full bank.
  Native content is stored in files; web content in IndexedDB to support large banks.
- Media identity includes country and source URL. Downloads and deletion apply to
  the selected country's pack. Web video handles playback interruption during navigation.
- Existing Polish store identity and RevenueCat products/entitlement are preserved.
  One Pro entitlement unlocks both countries; switching does not reset daily usage.
  Prices come from localized store offerings rather than hardcoded Polish currency.
- Display name is RoadReady with a neutral icon without a flag/year. The existing
  bundle/package ID `com.astonio.roadreadypl` and URL scheme are preserved.
- Codemagic retains the Polish signing workflow, adds Node 22, country/migration
  tests, lint, the ExpoModulesJSI workaround and background-audio checks on generated
  Info.plist and archived IPA. Audio/video background capabilities are explicitly off.

## Verification performed

- 15 automated tests: settings migration, country preference round trips, migration
  retry, content validation/deduplication/late responses/offline fallback, exam paper
  composition and timing, immutable session configuration, translation fallback,
  country-specific wording and media identity.
- TypeScript: no errors. ESLint: no errors or warnings.
- Expo production export: web, iOS Hermes and Android Hermes bundles generated.
  This validates JavaScript bundling, not native compilation or signing.
- Expo configuration introspection: no audio background mode; guard script passed.
  CI YAML parsed; the JSI patch was checked for repeat-safe application.
- Current published packages were downloaded to QA scratch only: Poland 3,518
  questions / 23 topics; Italy 7,020 questions / 25 topics. Both passed validation
  and can form a complete category B exam. These are observed package contents,
  not a claim that every category/language is complete or officially endorsed.
- Isolated Chrome mobile-width smoke test: Italian onboarding, native Vero/Falso,
  study translation, answer/bookmark, first Polish setup, independent Polish
  bookmark, return to Italy, saved question display, offline reload from IndexedDB.
- Existing-user browser fixture: 250 XP and saved Polish question survived migration;
  legacy data remained unchanged and repeated onboarding was skipped.
- Browser smoke run ended with no uncaught page errors. Native audio/video,
  filesystem and purchase SDKs require device checks below.

## Codemagic and TestFlight release checklist

1. Connect the new private GitHub repository to Codemagic. Use the implementation
   branch for a manual review build, or `master` after merge. The automatic workflow
   currently listens to pushes to `master`.
2. Attach the existing Polish `app_store_vars` group and signing access. Its
   `APP_STORE_APP_ID` must point to the existing Polish App Store app, matching
   `com.astonio.roadreadypl`. Keep credentials in Codemagic, never in Git.
3. Create App Store version 1.1.0; ensure its build number is unused. A newly connected
   Codemagic app has a separate build counter, so check it before upload.
4. Build/sign the IPA. Both background-mode guards must pass. Install as an upgrade
   over the released Polish app with actual existing progress and purchases.
5. On iPhone, verify PL -> IT -> PL, saved questions, completed and interrupted exams,
   audio/TTS language, image/video playback, offline pack download/deletion and app
   relaunch. Check each advertised licence category and translated question coverage.
6. Verify existing Polish Pro access, sandbox purchase, cancellation and restore
   purchases through RevenueCat. Update the hosted paywall copy to RoadReady and
   shared-country access. The external dashboard was not changed by this implementation.
7. Decide how to support buyers of the separate Italian app: its bundle ID and
   receipt identity differ; their purchases are not automatically transferable here.
   Keep that app available until an explicit migration policy is chosen.
8. Update App Store name, description, screenshots, subscription descriptions and
   review notes for country selection. Review storefront availability separately.
   No App Store metadata, availability or external billing settings were changed.
9. Android purchase configuration still contains the inherited placeholder public
   SDK key; configure the actual Android project/products before an Android release.

No RoadReady account or cloud progress sync was introduced. Uninstalling or changing
phones does not gain cross-device synchronization from this work.

## Icon provenance

Tool: OpenAI image generation (`image_gen.imagegen`), editing the existing brand icon.
Repository asset: `assets/icon-unified.png`. Chat deliverable: `outputs/roadready-icon.png`.
The source image was inspected; output is opaque RGB and used by Expo for native icon
sizes. Original icon assets are retained for reference.

Prompt:

> Use case: precise-object-edit / logo-brand. Asset type: production iOS and Android
> app icon for the unified RoadReady driving theory app. Image 1 is the edit target
> and the established brand reference. Produce a square 1024 by 1024 opaque app icon,
> full bleed with no rounded corner mask. Preserve the recognizable white steering
> wheel and rising road motif, deep navy blue background and green road shoulders
> from the reference. Remove the Polish flag entirely and fill that area seamlessly
> with navy. Remove ALL lettering, the RoadReady wordmark, the 2026 badge, every numeral
> and the bottom white banner. Recompose the existing white steering-wheel-and-road
> emblem as a single large, clean, centered symbol, approximately 75 percent of the
> square, with generous uniform safe margins. Crisp simple geometric edges suitable
> for a small app icon; preserve the brand's blue, green and white palette. Flat
> polished artwork, no extra symbols, no flags, no map, no text, no year, no watermark,
> no mockup, no perspective or device frame.


## iOS launch compatibility follow-up — 2026-12-10

The first signed build was reported to exit immediately on launch. Static/native
configuration inspection found a real compatibility defect: Expo 57.0.7 / RN 0.86.0
with floating Xcode `latest` retained application-based startup and no scene manifest.
Expo documents that iOS 27 SDK builds require UIScene; old Hermes V1 also has a memory
regression with Worklets/Reanimated. No device crash stack was available, so these
findings are not a claim that every cause of the reported crash has been proven.

The follow-up stays on SDK 57, aligns its current patch versions, updates RN to
0.86.3, enables `expo-build-properties` -> `ios.enableSceneSupport`, and uses the
compatible Reanimated 4.5.4 / Worklets 0.10.2 patches. It retains app version 1.1.0,
bundle ID, subscriptions and local progress. No data reset or reinstall is needed.
The exact resolved versions are recorded in package-lock.json.

New CI checks reject a generated plist or IPA missing the SDK 57 scene delegate;
the generated AppDelegate must expose its React Native factory and leave startup
to Expo's scene delegate. Five Python tests cover the old broken plist, an unknown
scene class, malformed configurations, legacy AppDelegate startup and IPA parsing.
Run them with `python3 -m unittest discover -s tests -p test_ios_scene_lifecycle.py`.
The existing background-audio checks remain enabled. The guarded JSI quiet-flag
workaround also covers the inspected expo-modules-jsi 57.1.3 script.

Rebuild from the new master commit in Codemagic. In TestFlight install the new,
higher build number of 1.1.0 over the existing app and verify cold launch before
repeating the country/progress/purchase checks. Signed device launch is still the
acceptance check; JavaScript export alone does not establish it.

Sources: [Expo SDK 57 release notes](https://expo.dev/changelog/sdk-57),
[Expo SDK 57 scene opt-in](https://github.com/expo/fyi/blob/main/ios-scene-lifecycle.md#staying-on-sdk-57-with-xcode-27),
[Reanimated 4.5.4 patches](https://github.com/software-mansion/react-native-reanimated/releases/tag/4.5.4).

Follow-up verification: 15 country/migration tests and 5 scene-guard tests pass;
TypeScript and ESLint pass. The installed SDK template was generated and official
iOS config mods evaluated on Windows (the normal prebuild CLI rejects iOS on
Windows). Both scene and background-mode guards passed against its real Info.plist;
AppDelegate conforms to ExpoReactNativeFactoryProvider and no longer starts React
Native directly. `expo install --check` reports no dependency changes, with the two
intentional animation patch pins excluded. This is configuration generation, not
an Xcode archive or an iPhone launch test.

The follow-up production export completed for web, iOS Hermes and Android Hermes.
The browser smoke scenario was repeated on that export: Italian onboarding and
answer/bookmark, PL -> IT restoration, offline reload and the legacy Polish upgrade
fixture all passed, with no uncaught page errors. The old generated plist was also
run through the new guard and rejected for its missing scene manifest.
