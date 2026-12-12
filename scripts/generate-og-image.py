"""Generate public/og-image.png (1200x630) for social/search previews.

Run: python scripts/generate-og-image.py
Requires Pillow (pip install pillow). Output is committed; re-run only
when the og title/subtitle text or the emblem asset changes. The emblem
comes from the committed public/qc-media/site/betterquezoncity-emblem.webp.
"""
import os

from PIL import Image, ImageDraw, ImageFont

W, H = 1200, 630
BG = (11, 79, 217)       # portal accent blue (theme-color #0b4fd9)
GOLD = (245, 158, 11)    # accent rule
WHITE = (248, 250, 252)
MUTED = (219, 234, 254)  # blue-100
FAINT = (147, 197, 253)  # blue-300

FONT_CANDIDATES_BOLD = [
    r"C:\Windows\Fonts\arialbd.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf",
]
FONT_CANDIDATES_REG = [
    r"C:\Windows\Fonts\arial.ttf",
    "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
]


def font(candidates, size):
    for path in candidates:
        if os.path.exists(path):
            return ImageFont.truetype(path, size)
    return ImageFont.load_default()


def _first(candidates, size):
    for path in candidates:
        if os.path.exists(path):
            return (path, size)
    return (candidates[0], size)


def main():
    img = Image.new("RGB", (W, H), BG)
    d = ImageDraw.Draw(img)

    d.rectangle([0, 0, 14, H], fill=GOLD)

    emblem_path = os.path.join(
        os.path.dirname(__file__), "..", "public", "qc-media", "site", "betterquezoncity-emblem.webp"
    )
    emblem = Image.open(emblem_path).convert("RGBA")
    emblem = emblem.resize((440, 440), Image.LANCZOS)
    img.paste(emblem, (64, (H - 440) // 2), emblem)

    x = 556
    eyebrow = ImageFont.truetype(*_first(FONT_CANDIDATES_BOLD, 30))
    d.text((x, 118), "BUDGET.BETTERQUEZONCITY.ORG", font=eyebrow, fill=GOLD)

    title = font(FONT_CANDIDATES_BOLD, 84)
    d.text((x, 168), "Quezon City", font=title, fill=WHITE)
    d.text((x, 264), "Budget", font=title, fill=WHITE)

    sub = font(FONT_CANDIDATES_REG, 36)
    d.text((x, 392), "FY2027 projects  •  NEP vs House bill", font=sub, fill=MUTED)
    d.text((x, 442), "Senate  •  Hearings  •  GAA 2020–2026", font=sub, fill=MUTED)

    d.rectangle([x, 522, x + 460, 528], fill=GOLD)

    foot = font(FONT_CANDIDATES_REG, 26)
    d.text((x, 548), "Not an official LGU site", font=foot, fill=FAINT)

    out = os.path.join(os.path.dirname(__file__), "..", "public", "og-image.png")
    img.save(out)
    print("wrote", out)


if __name__ == "__main__":
    main()
