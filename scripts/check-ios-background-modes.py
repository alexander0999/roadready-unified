"""Reject unused background audio in the generated iOS project or shipped IPA."""

import argparse
from pathlib import Path
import plistlib
import re
import zipfile


def read_info_plist(path):
    if path.suffix.lower() == ".ipa":
        with zipfile.ZipFile(path) as archive:
            names = [
                name for name in archive.namelist()
                if re.fullmatch(r"Payload/[^/]+\.app/Info\.plist", name)
            ]
            if len(names) != 1:
                raise ValueError("expected exactly one main app Info.plist in the IPA")
            return plistlib.loads(archive.read(names[0]))
    with path.open("rb") as source:
        return plistlib.load(source)


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("paths", nargs="+", type=Path, help="Info.plist or IPA paths")
    args = parser.parse_args()
    for path in args.paths:
        try:
            modes = read_info_plist(path).get("UIBackgroundModes", [])
            if not isinstance(modes, list) or any(not isinstance(mode, str) for mode in modes):
                raise ValueError("UIBackgroundModes must be an array of strings")
            if "audio" in modes:
                raise ValueError(
                    "unused audio background mode is enabled (App Review 2.5.4); "
                    "check the expo-audio and expo-video plugins in app.json"
                )
        except (OSError, ValueError, plistlib.InvalidFileException, zipfile.BadZipFile) as error:
            parser.exit(1, f"FAIL {path}: {error}\n")
        print(f"PASS {path}: no audio background mode")


if __name__ == "__main__":
    main()
