"""Exercise the build guard against broken native startup artifacts."""

import importlib.util
from pathlib import Path
import plistlib
import tempfile
import unittest
import zipfile


spec = importlib.util.spec_from_file_location(
    "scene_guard", Path(__file__).resolve().parents[1] / "scripts/check-ios-scene-lifecycle.py")
guard = importlib.util.module_from_spec(spec)
spec.loader.exec_module(guard)


def scene_info(delegate="EXExpoAppSceneDelegate"):
    return {"UIApplicationSceneManifest": {"UISceneConfigurations": {
        "UIWindowSceneSessionRoleApplication": [{"UISceneDelegateClassName": delegate}]}}}


class SceneLifecycleTests(unittest.TestCase):
    def test_legacy_plist_is_rejected_before_build_or_upload(self):
        with self.assertRaisesRegex(ValueError, "UIApplicationSceneManifest is missing"):
            guard.validate_scene_manifest({"CFBundleIdentifier": "com.astonio.roadreadypl"})

    def test_valid_expo_scene_is_accepted_but_unknown_delegate_is_rejected(self):
        guard.validate_scene_manifest(scene_info())
        with self.assertRaisesRegex(ValueError, "EXExpoAppSceneDelegate"):
            guard.validate_scene_manifest(scene_info("$(PRODUCT_MODULE_NAME).MissingSceneDelegate"))

    def test_missing_or_malformed_application_scene_is_rejected(self):
        for configurations in ({}, [], {"UIWindowSceneSessionRoleApplication": []},
                               {"UIWindowSceneSessionRoleApplication": "broken"}):
            with self.subTest(configurations=configurations), self.assertRaises(ValueError):
                guard.validate_scene_manifest({"UIApplicationSceneManifest": {
                    "UISceneConfigurations": configurations}})

    def test_window_and_startup_must_move_out_of_app_delegate(self):
        guard.validate_app_delegate("class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {}")
        with self.assertRaisesRegex(ValueError, "factory"):
            guard.validate_app_delegate("class AppDelegate: ExpoAppDelegate {}")
        with self.assertRaisesRegex(ValueError, "legacy"):
            guard.validate_app_delegate("class AppDelegate: ExpoReactNativeFactoryProvider { "
                                        "factory.startReactNative(withModuleName: \"main\", in: window) }")

    def test_archive_checks_main_app_instead_of_extension(self):
        with tempfile.TemporaryDirectory() as directory:
            archive = Path(directory) / "test.ipa"
            with zipfile.ZipFile(archive, "w") as output:
                output.writestr("Payload/RoadReady.app/Info.plist", plistlib.dumps(scene_info()))
                output.writestr("Payload/RoadReady.app/PlugIns/Widget.appex/Info.plist", plistlib.dumps({}))
            guard.validate_scene_manifest(guard.read_info_plist(archive))


if __name__ == "__main__":
    unittest.main()
