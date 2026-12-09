# RoadReady unification plan

## Product decisions

- One app named RoadReady; Poland and Italy are the first country modules.
- No RoadReady registration or cloud account is required.
- The Polish application is the initial code and store-identity baseline.
- Country of examination, interface language, exam language, and optional study
  translation are independent choices.
- Keep common navigation/components; country modules supply content, exam rules,
  relevant learning sections, and visual accents.
- A single Pro subscription covers the available countries in this app. Preserve existing purchased access; verify store/RevenueCat configuration
  and any users of the separate Italian app before deciding migration details.

## Work packages and acceptance criteria

1. **Country registry and exam modules.** Explicitly associate each country with
   its content endpoints, supported categories/languages, exam configuration, and
   presentation. Keep Polish and Italian timers, scoring, and navigation independent.
2. **Local data isolation.** Scope learning progress, saved questions, mock attempts,
   and exam preferences by country. Migrate existing Polish data exactly once, without
   wiping originals before the new state is saved. Shared preferences remain shared.
3. **Content loading.** Initially retain both existing admin/Hosting sources. Validate
   the requested country and content version, cache packages independently, and prevent
   an older request from replacing the country selected more recently. Previously
   downloaded content remains usable offline.
4. **Country selection.** First launch: country, licence category, question language,
   study translation, then learning. Remember the selection. Existing Polish users
   keep their country and onboarding state. Changing country preserves progress and
   requires ending/cancelling any active exam.
5. **Country-specific experience.** Keep shared navigation and design tokens. Integrate
   the Italian bank, localisation, question presentation, and exam behavior from the
   preserved source branch. New country modules must not alter another exam's rules.
6. **Billing.** Verify existing entitlement access and restore purchases. Do not reset
   free-tier usage by switching countries. Store-localised products determine prices.
7. **Build safeguards.** Port the Italian background-mode checks, explicit audio/video
   plugin settings, supported Node configuration, and ExpoModulesJSI/Xcode workaround
   where applicable. Compare CI workflows rather than overwriting the Polish one.
8. **Release validation.** Test an upgrade with existing Polish data, PL/IT/PL switching,
   stale requests, download failures, offline operation, both exam types, language
   changes, audio/video, and purchase restoration. Verify a signed native IPA and the
   background-mode guard before updating App Store metadata or availability.

## Source policy

`source/poland` and `source/italy` preserve the initial upstream snapshots. The `master`
branch contains the evolving unified application. Remotes `source-pl` and `source-it`
are for fetching/comparison. Development commits belong to the new repository only.

The runtime integration is implemented; see `roadready-implementation.md` for verification
and remaining native release checks. Subscriptions from the separate Italian bundle
identity are not automatically merged. App Store Connect availability is unchanged.
