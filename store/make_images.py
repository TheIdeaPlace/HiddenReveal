"""Makes the extension's icons and the Chrome Web Store promo tile.

Run from anywhere: python store/make_images.py
Needs Pillow (pip install pillow). Writes icons/icon-16.png ... icon-128.png and
store/promo-small-440x280.png. Screenshots are made by store/make_screenshots.py.

The icon is the marker itself: yellow square brackets, like the "[hidden] ... [/hidden]"
markers the extension puts on a page, around a light blue bar standing for the hidden text,
on black. Yellow and light blue on black are both well over 3:1, so it reads at 16 pixels.
"""

from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

ROOT = Path(__file__).resolve().parent.parent
YELLOW = (255, 255, 0)
BLUE = (204, 221, 255)
BLACK = (0, 0, 0)


def icon(size=512):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    s = size / 512
    d.rounded_rectangle([0, 0, size - 1, size - 1], radius=int(96 * s), fill=BLACK)
    w = int(56 * s)          # bracket stroke
    top, bot = int(104 * s), int(408 * s)
    arm = int(72 * s)
    # left bracket
    lx = int(88 * s)
    d.rectangle([lx, top, lx + w, bot], fill=YELLOW)
    d.rectangle([lx, top, lx + arm + w, top + w], fill=YELLOW)
    d.rectangle([lx, bot - w, lx + arm + w, bot], fill=YELLOW)
    # right bracket
    rx = size - lx - w
    d.rectangle([rx, top, rx + w, bot], fill=YELLOW)
    d.rectangle([rx - arm, top, rx + w, top + w], fill=YELLOW)
    d.rectangle([rx - arm, bot - w, rx + w, bot], fill=YELLOW)
    # the hidden text
    d.rounded_rectangle([int(196 * s), int(222 * s), int(316 * s), int(290 * s)],
                        radius=int(16 * s), fill=BLUE)
    return img


def main():
    big = icon(512)
    (ROOT / "icons").mkdir(exist_ok=True)
    for n in (16, 32, 48, 128):
        big.resize((n, n), Image.LANCZOS).save(ROOT / "icons" / f"icon-{n}.png")

    tile = Image.new("RGB", (440, 280), BLACK)
    tile.paste(icon(128), (28, 76), icon(128))
    d = ImageDraw.Draw(tile)
    fonts = Path("C:/Windows/Fonts")
    bold = ImageFont.truetype(str(fonts / "segoeuib.ttf"), 34)
    reg = ImageFont.truetype(str(fonts / "segoeui.ttf"), 19)
    d.text((176, 92), "HiddenReveal", font=bold, fill=(255, 255, 255))
    d.text((176, 144), "See the text screen readers", font=reg, fill=YELLOW)
    d.text((176, 168), "and sighted users get", font=reg, fill=YELLOW)
    d.text((176, 192), "differently", font=reg, fill=YELLOW)
    tile.save(ROOT / "store" / "promo-small-440x280.png")


if __name__ == "__main__":
    main()
