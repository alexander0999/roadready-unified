"""Remove the SDK 57 nested xcodebuild quiet flag that causes false Xcode 27 errors.

See https://github.com/expo/expo/issues/50311. Keep real compiler failures fatal.
Re-evaluate this workaround when upgrading the locked expo-modules-jsi version.
"""

import argparse
import json
from pathlib import Path


def patch(package_dir):
    version = json.loads((package_dir / "package.json").read_text(encoding="utf-8"))["version"]
    if version not in {"57.0.3", "57.1.3"}:
        raise ValueError(f"re-evaluate the Xcode 27 workaround for expo-modules-jsi {version}")

    target = package_dir / "apple/scripts/build-xcframework.sh"
    source = target.read_text(encoding="utf-8")
    old = '    -configuration "$CONFIGURATION" \\\n    -quiet \\\n    -disableAutomaticPackageResolution \\\n'
    new = '    -configuration "$CONFIGURATION" \\\n    -disableAutomaticPackageResolution \\\n'
    if source.count(old) == 1:
        with target.open("w", encoding="utf-8", newline="\n") as output:
            output.write(source.replace(old, new))
        print(f"Patched expo-modules-jsi {version}: nested xcodebuild runs without -quiet")
    elif old not in source and source.count(new) == 1:
        print(f"expo-modules-jsi {version}: Xcode 27 workaround already applied")
    else:
        raise ValueError("unexpected ExpoModulesJSI build script; re-evaluate the Xcode 27 workaround")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument(
        "package_dir", nargs="?", type=Path,
        default=Path(__file__).resolve().parents[1] / "node_modules/expo-modules-jsi",
    )
    args = parser.parse_args()
    try:
        patch(args.package_dir)
    except (OSError, ValueError, KeyError) as error:
        parser.exit(1, f"FAIL: {error}\n")


if __name__ == "__main__":
    main()
