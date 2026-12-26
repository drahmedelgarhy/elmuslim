# ElmuslimWidgets (SwiftUI WidgetKit Extension) — Setup Guide

The complete native SwiftUI WidgetKit source files are ready in `ios/App/ElmuslimWidgets/`:
- `ElmuslimWidgetModels.swift` — shared Codable snapshot (`group.app.elmuslim` / `elmuslim_widget_snapshot_v1`)
- `ElmuslimWidgets.swift` — 3 widgets (**Zero Ads**, compliant with Apple Guideline 2.5.18):
  1. `PrayerTimesWidget` (`systemSmall`, `systemMedium`, `accessoryRectangular`)
  2. `QiblaBearingWidget` (`systemSmall`, `accessoryCircular`, deep link `app.elmuslim://open?view=qibla`)
  3. `QuranWirdWidget` (`systemSmall`, `systemMedium`, `accessoryInline`, deep link `app.elmuslim://open?view=quran`)
- `Info.plist` & `ElmuslimWidgets.entitlements`

The main app bridge is already wired:
- `SceneDelegate.swift`: `ElmuslimNativePlugin.syncWidgetSnapshot` + `app.elmuslim://open?view=...` deep links
- `www/assets/elmuslim-widget-bridge.js`: pushes live prayer times, Qibla bearing, daily Wird, and daily Ayah every 60s

## One-time Apple Developer Portal setup (required before enabling the Widget extension target in CI signing)
1. **Register App Group**: `group.app.elmuslim` under Identifiers → App Groups.
2. **Enable App Group** on existing `app.elmuslim` App ID (and add `com.apple.security.application-groups` with `group.app.elmuslim` to `ios/App/App/App.entitlements`, then regenerate `ELMUSLIM_IOS_PROVISION_PROFILE_B64`).
3. **Register Widget Extension App ID**: `app.elmuslim.widgets` with App Group `group.app.elmuslim` enabled.
4. **Create App Store Provisioning Profile** for `app.elmuslim.widgets` and add it as GitHub Secret `ELMUSLIM_WIDGET_PROVISION_PROFILE_B64`.
5. Add the `ElmuslimWidgets` extension target in Xcode / `configure_xcode_project.swift` with `PRODUCT_BUNDLE_IDENTIFIER = app.elmuslim.widgets`, `CODE_SIGN_ENTITLEMENTS = ElmuslimWidgets/ElmuslimWidgets.entitlements`, and embed it in `App.app/PlugIns/`.
