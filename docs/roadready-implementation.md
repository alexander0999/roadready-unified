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
