"""Builds the zip to upload to the Chrome Web Store, and to attach to a GitHub release.

Run from anywhere: python store/build_zip.py
Writes dist/HiddenReveal-<version>.zip, holding only what the extension needs, with
manifest.json at the top. Fails if a file the manifest names is missing.
"""

import json
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
FILES = ["manifest.json", "background.js", "reveal.js", "sample.html", "sample.js",
         "README.md", "LICENSE"]


def main():
    manifest = json.loads((ROOT / "manifest.json").read_text(encoding="utf-8"))
    files = FILES + sorted(set(manifest["icons"].values()))
    for f in files:
        if not (ROOT / f).is_file():
            raise SystemExit(f"Missing {f}")
    out = ROOT / "dist" / f"HiddenReveal-{manifest['version']}.zip"
    out.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
        for f in files:
            z.write(ROOT / f, f)
    print("wrote", out.relative_to(ROOT), f"({len(files)} files)")


if __name__ == "__main__":
    main()
