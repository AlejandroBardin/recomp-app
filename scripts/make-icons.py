#!/usr/bin/env python3
"""Genera los iconos de la PWA (PNG) a partir de un dibujo vectorial simple.

Requiere Pillow:  pip install pillow
Uso:              python scripts/make-icons.py
Salida:           frontend/public/icons/
"""
from pathlib import Path

from PIL import Image, ImageDraw

OUT = Path(__file__).resolve().parent.parent / "frontend" / "public" / "icons"
BG = (18, 17, 15, 255)
GOLD = (240, 193, 75, 255)
GOLD_SOFT = (158, 122, 38, 255)
SCALE = 4  # dibujar grande y reducir para suavizar bordes


def rounded_mask(size: int, radius: int) -> Image.Image:
    mask = Image.new("L", (size * SCALE, size * SCALE), 0)
    draw = ImageDraw.Draw(mask)
    draw.rounded_rectangle(
        (0, 0, size * SCALE - 1, size * SCALE - 1), radius=radius * SCALE, fill=255
    )
    return mask.resize((size, size), Image.LANCZOS)


def draw_mark(size: int, padding_ratio: float = 0.22) -> Image.Image:
    canvas = size * SCALE
    img = Image.new("RGBA", (canvas, canvas), (0, 0, 0, 0))
    draw = ImageDraw.Draw(img)
    draw.rounded_rectangle((0, 0, canvas - 1, canvas - 1), radius=canvas // 5, fill=BG)

    pad = int(canvas * padding_ratio)
    left, top = pad, pad
    right, bottom = canvas - pad, canvas - pad
    width = right - left
    height = bottom - top

    # Tres barras ascendentes
    bar_w = width * 0.16
    gap = width * 0.12
    base_y = bottom - height * 0.08
    heights = [0.38, 0.62, 0.9]
    for i, factor in enumerate(heights):
        x0 = left + i * (bar_w + gap)
        y0 = base_y - height * factor
        color = GOLD if i == 2 else GOLD_SOFT
        draw.rounded_rectangle(
            (x0, y0, x0 + bar_w, base_y), radius=bar_w * 0.35, fill=color
        )

    # Flecha que corona la barra más alta
    ax = left + 2 * (bar_w + gap) + bar_w
    ay = base_y - height * 0.9
    arrow = [
        (ax - width * 0.02, ay + height * 0.12),
        (ax + width * 0.16, ay - height * 0.10),
        (ax + width * 0.02, ay - height * 0.06),
    ]
    draw.line(arrow[:2], fill=GOLD, width=int(width * 0.06), joint="curve")

    return img.resize((size, size), Image.LANCZOS)


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    for size in (192, 512):
        icon = draw_mark(size)
        mask = rounded_mask(size, size // 5)
        icon.putalpha(mask)
        icon.save(OUT / f"icon-{size}.png")
        print(f"icon-{size}.png")

    # Maskable: el contenido va más centrado para sobrevivir al recorte circular.
    maskable = draw_mark(512, padding_ratio=0.3)
    maskable.save(OUT / "icon-maskable-512.png")
    print("icon-maskable-512.png")

    apple = draw_mark(180)
    apple.putalpha(rounded_mask(180, 180 // 5))
    apple.save(OUT / "apple-touch-icon.png")
    print("apple-touch-icon.png")


if __name__ == "__main__":
    main()
