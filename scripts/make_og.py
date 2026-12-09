#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Exifguard 아이콘·공유 카드(og.png 1200×630)를 만든다. 화면과 같은 팔레트, Pillow 만 사용."""
from __future__ import annotations

import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parents[1]
ASSETS = ROOT / "assets"

FONT_SANS = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothic.ttf"]
FONT_SANS_B = ["/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSansCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumGothicBold.ttf"]
FONT_SERIF_B = ["/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Bold.otf", "/usr/share/fonts/pickle-hwp/NotoSerifCJKkr-Regular.otf", "/usr/share/fonts/truetype/nanum/NanumMyeongjoBold.ttf"]
FONT_MONO = ["/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf"]

PAPER = (243, 241, 234)
CARD = (255, 253, 248)
INK = (26, 34, 48)
MUT = (76, 85, 100)
FAINT = (92, 90, 76)
RULE = (213, 211, 198)
INDIGO = (59, 74, 107)
SIGNAL = (138, 90, 31)
OK = (47, 107, 87)


def _font(paths, size):
    for p in paths:
        if pathlib.Path(p).exists():
            try:
                return ImageFont.truetype(p, size)
            except OSError:
                continue
    return ImageFont.load_default()


sans = lambda s: _font(FONT_SANS, s)
sans_b = lambda s: _font(FONT_SANS_B, s)
serif_b = lambda s: _font(FONT_SERIF_B, s)
mono = lambda s: _font(FONT_MONO, s)


def rounded(draw, box, radius, fill, outline=None, width=1):
    draw.rounded_rectangle(box, radius=radius, fill=fill, outline=outline, width=width)


def icon(size, path):
    img = Image.new("RGBA", (size, size), (0, 0, 0, 0))
    d = ImageDraw.Draw(img)
    rounded(d, (0, 0, size - 1, size - 1), max(6, size // 7), INDIGO)
    # 위치 핀 — 사진이 남기는 한 점
    cx = size * 0.5
    r = size * 0.20
    top = size * 0.24
    d.ellipse((cx - r, top, cx + r, top + 2 * r), outline=(232, 238, 245), width=max(2, size // 32))
    d.polygon([(cx - r * 0.8, top + r * 1.55), (cx + r * 0.8, top + r * 1.55), (cx, top + 2 * r * 1.75)], fill=(232, 238, 245))
    d.ellipse((cx - r * 0.34, top + r * 0.66, cx + r * 0.34, top + r * 1.34), fill=(216, 160, 122))
    img.save(path)
    return img


def main():
    ASSETS.mkdir(parents=True, exist_ok=True)
    icon(512, ASSETS / "icon-512.png")
    icon(192, ASSETS / "icon-192.png")
    icon(180, ASSETS / "apple-touch-icon.png")
    icon(32, ASSETS / "favicon-32.png")
    svg = """<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Exifguard">
  <rect width="64" height="64" rx="13" fill="#3b4a6b"/>
  <circle cx="32" cy="27" r="12" fill="none" stroke="#e8eef8" stroke-width="2.5"/>
  <circle cx="32" cy="27" r="4.6" fill="#d8a07a"/>
  <path d="M23 35 L32 52 L41 35" fill="none" stroke="#e8eef8" stroke-width="2.5" stroke-linejoin="round"/>
</svg>
"""
    (ASSETS / "favicon.svg").write_text(svg, encoding="utf-8")

    W, H = 1200, 630
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    for y in range(H):
        if y % 4 == 0:
            d.line((0, y, W, y), fill=(238, 235, 226), width=1)
    d.rectangle((0, 0, W, 78), fill=(249, 247, 240))
    d.line((0, 78, W, 78), fill=RULE, width=2)
    d.text((64, 26), "Exifguard", font=serif_b(30), fill=INK)
    d.text((252, 34), "사진 메타데이터 판정", font=sans(17), fill=FAINT)
    d.text((W - 64, 38), "changgi.github.io/exifguard", font=mono(15), fill=FAINT, anchor="ra")

    d.text((64, 140), "이 사진,", font=serif_b(58), fill=INK)
    d.text((64, 210), "어디까지 말하는가", font=serif_b(58), fill=INDIGO)
    d.text((66, 300), "위치 좌표·촬영시각·기기 일련번호·작성자를 읽어", font=sans(22), fill=MUT)
    d.text((66, 336), "올리기 전에 지울 것을 가립니다.", font=sans(22), fill=MUT)

    x0, y0, x1, y1 = 700, 130, 1136, 546
    rounded(d, (x0, y0, x1, y1), 18, CARD, RULE, 2)
    d.rectangle((x0, y0, x1, y0 + 46), fill=(238, 235, 226))
    d.text((x0 + 20, y0 + 15), "판정 · 표본 4장", font=sans_b(15), fill=INK)
    d.text((x0 + 20, y0 + 74), "D", font=serif_b(56), fill=INDIGO)
    d.text((x0 + 70, y0 + 88), "60.8", font=serif_b(44), fill=INDIGO)
    d.text((x0 + 196, y0 + 96), "/ 100", font=mono(18), fill=FAINT)
    rows = [("위치 좌표", "1장", SIGNAL), ("일련번호", "1장", SIGNAL), ("촬영시각", "3장", SIGNAL), ("깨끗함", "1장", OK)]
    for i, (k, v, col) in enumerate(rows):
        ry = y0 + 178 + i * 56
        d.text((x0 + 24, ry), k, font=sans(18), fill=MUT)
        d.text((x1 - 24, ry - 3), v, font=sans_b(21), fill=col, anchor="ra")
        d.line((x0 + 24, ry + 38, x1 - 24, ry + 38), fill=(231, 228, 216), width=1)

    d.text((64, 470), "GPS", font=serif_b(40), fill=INDIGO)
    d.text((64, 520), "위치 좌표", font=sans(16), fill=MUT)
    d.text((216, 470), "Exif", font=serif_b(40), fill=INDIGO)
    d.text((216, 520), "기기·시각", font=sans(16), fill=MUT)
    d.text((392, 470), "0", font=serif_b(40), fill=INDIGO)
    d.text((392, 520), "전송", font=sans(16), fill=MUT)

    d.line((64, 580, W - 64, 580), fill=RULE, width=2)
    d.text((64, 594), "화소는 그대로 · 메타데이터만 덜어 낸 정리본 · 브라우저 안에서만", font=sans(15), fill=FAINT)
    img.save(ROOT / "og.png")
    print("icons + og.png")


if __name__ == "__main__":
    main()
