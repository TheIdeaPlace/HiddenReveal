"""Makes the Chrome Web Store screenshots (1280 by 800) from the sample page.

Run from anywhere: python store/make_screenshots.py
Needs Microsoft Edge or Google Chrome. Writes store/screenshot-1-markers.png and
store/screenshot-2-settings.png.

The extension isn't installed for this. A copy of the sample page loads reveal.js with a
stand-in for chrome.storage, shows the markers with most options on, and headless Edge or
Chrome takes the picture.
"""

import json
import shutil
import subprocess
import tempfile
import time
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
BROWSERS = [
    r"C:\Program Files (x86)\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Microsoft\Edge\Application\msedge.exe",
    r"C:\Program Files\Google\Chrome\Application\chrome.exe",
]

SETTINGS = {
    "ariaHidden": True, "inert": True, "srOnly": True, "ariaLabel": True,
    "ariaLabelledby": True, "ariaDescribedby": True, "ariaDescription": True,
    "alt": True, "title": True, "other": False, "otherAttrs": "",
    "visibleOnly": True, "skipMatching": True,
}

STUB = """<script>
window.chrome = { runtime: { lastError: null },
  storage: { sync: { get: (d, cb) => cb(Object.assign({}, d, %s)), set() {} } } };
</script>
<script src="reveal.js"></script>
<script>
window.addEventListener("load", async () => {
  await window.ahx.showMarkers(%s);
  %s
});
</script>"""


def browser():
    for b in BROWSERS:
        if Path(b).exists():
            return b
    raise SystemExit("Needs Microsoft Edge or Google Chrome.")


def shoot(work, name, open_panel, heading=None):
    page = (ROOT / "sample.html").read_text(encoding="utf-8")
    s = json.dumps(SETTINGS)
    then = "await window.ahx.togglePanel();" if open_panel else ""
    if heading is not None:
        # Hide the intro and the sections before this heading, so more kinds of marker fit on screen.
        # (Headless screenshots don't repaint after scrolling, so scrolling won't do.)
        then += (f"const stop = document.querySelectorAll('h2')[{heading}]; let n = document.querySelector('h1').nextElementSibling;"
                 "while (n && n !== stop) { const next = n.nextElementSibling;"
                 " if (!n.classList.contains('ahx-marker')) n.style.display = 'none'; n = next; }")
    scripts = STUB % (s, s, then)
    page = page.replace('<script src="reveal.js"></script>\n<script src="sample.js"></script>', scripts)
    html = work / f"{name}.html"
    html.write_text(page, encoding="utf-8")
    out = ROOT / "store" / f"{name}.png"
    out.unlink(missing_ok=True)
    subprocess.run([
        browser(), "--headless", "--disable-gpu", "--hide-scrollbars",
        f"--user-data-dir={work / ('profile-' + name)}", "--window-size=1280,800",
        "--force-device-scale-factor=1", "--virtual-time-budget=3000",
        f"--screenshot={out}", html.as_uri(),
    ], check=True, capture_output=True, timeout=60)
    # On Windows the launcher can exit before the browser has written the file.
    for _ in range(120):
        if out.exists() and out.stat().st_size:
            break
        time.sleep(0.5)
    else:
        raise SystemExit(f"The browser didn't write {out.name}.")
    time.sleep(1)
    print("wrote", out.relative_to(ROOT))


def main():
    with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as t:
        work = Path(t)
        shutil.copy(ROOT / "reveal.js", work / "reveal.js")
        shoot(work, "screenshot-1-markers", open_panel=False, heading=2)
        shoot(work, "screenshot-2-settings", open_panel=True)


if __name__ == "__main__":
    main()
