"""Reject SDK 57 builds that cannot launch with the iOS 27 scene lifecycle."""

import argparse
from pathlib import Path
import plistlib
import re
import zipfile


def read_info_plist(path):
    if path.suffix.lower() == ".ipa":
        with zipfile.ZipFile(path) as archive:
            names = [name for name in archive.namelist()
                     if re.fullmatch(r"Payload/[^/]+\.app/Info\.plist", name)]
            if len(names) != 1:
                raise ValueError("expected exactly one main app Info.plist in the IPA")
            return plistlib.loads(archive.read(names[0]))
    return plistlib.loads(path.read_bytes())


def validate_scene_manifest(info):
    manifest = info.get("UIApplicationSceneManifest")
    if not isinstance(manifest, dict):
        raise ValueError("UIApplicationSceneManifest is missing; iOS 27 launch would fail")
    configurations = manifest.get("UISceneConfigurations", {})
    if not isinstance(configurations, dict):
        raise ValueError("UISceneConfigurations must be a dictionary")
    scenes = configurations.get("UIWindowSceneSessionRoleApplication", [])
    if not isinstance(scenes, list) or not scenes:
        raise ValueError("no application window scene is configured")
    # SDK 57's official opt-in uses the runtime bundled with Expo, not a
    # generated SceneDelegate.swift. A made-up class name fails at launch.
    if any(not isinstance(scene, dict) or scene.get("UISceneDelegateClassName") != "EXExpoAppSceneDelegate"
           for scene in scenes):
        raise ValueError("SDK 57 scenes must use EXExpoAppSceneDelegate")


def validate_app_delegate(source):
    if "ExpoReactNativeFactoryProvider" not in source:
        raise ValueError("AppDelegate does not expose the React Native factory to the scene")
    if re.search(r"\b(?:factory|reactNativeFactory)\s*\.\s*startReactNative\s*\(", source):
        raise ValueError("legacy AppDelegate starts React Native before the scene connects")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paths", nargs="+", type=Path, help="Info.plist or IPA paths")
    parser.add_argument("--app-delegate", type=Path, help="generated SDK 57 AppDelegate.swift")
    args = parser.parse_args()
    try:
        for path in args.paths:
            validate_scene_manifest(read_info_plist(path))
            print(f"PASS {path}: SDK 57 scene lifecycle configured")
        if args.app_delegate:
            validate_app_delegate(args.app_delegate.read_text(encoding="utf-8"))
            print(f"PASS {args.app_delegate}: scene owns React Native startup")
    except (OSError, ValueError, plistlib.InvalidFileException, zipfile.BadZipFile) as error:
        parser.exit(1, f"FAIL: {error}\n")


if __name__ == "__main__":
    main()
