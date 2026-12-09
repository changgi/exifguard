#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""표본 사진 네 장을 만든다 — 위치까지 남은 사진 / 촬영시각만 남은 사진 / 글자가 붙은 PNG / 깨끗한 사진.

JPEG APP1(Exif)은 손으로 조립한다(외부 패키지 0). 화소는 Pillow 로 그린 가상의 풍경이며,
파일에 적히는 사람 이름·기기 일련번호·좌표는 모두 가상이다.

실행: python3 scripts/make_samples.py
"""
from __future__ import annotations

import pathlib
import struct

from PIL import Image, ImageDraw, PngImagePlugin

ROOT = pathlib.Path(__file__).resolve().parents[1]
DATA = ROOT / "data"

# ── TIFF/Exif 조립 ───────────────────────────────────────────────
ASCII, SHORT, LONG, RATIONAL, BYTE = 2, 3, 4, 5, 1


def _entry(tag, typ, count, payload):
    return struct.pack("<HHI", tag, typ, count) + payload


def build_tiff(tags0, tags_exif, tags_gps):
    """tags: [(tag, type, value)] — 값을 아직 직렬화하지 않은 파이썬 값으로 받는다."""
    def entry_size(typ, count):
        unit = {ASCII: 1, SHORT: 2, LONG: 4, RATIONAL: 8, BYTE: 1}[typ]
        return unit * count

    n0 = len(tags0) + 2  # ExifIFD·GPSIFD 포인터
    size0 = 2 + 12 * n0 + 4
    sizeE = 2 + 12 * len(tags_exif) + 4
    sizeG = 2 + 12 * len(tags_gps) + 4
    off0, offE, offG = 8, 8 + size0, 8 + size0 + sizeE
    str_base = offG + sizeG

    blob = bytearray()

    def encode(tags, ifd_offset, pointers):
        out = bytearray(struct.pack("<H", len(tags) + len(pointers)))
        for tag, typ, value in tags:
            if typ == ASCII:
                raw = value.encode("utf-8") + b"\0"
                count = len(raw)
                if count <= 4:
                    out += _entry(tag, typ, count, raw.ljust(4, b"\0"))
                else:
                    pos = str_base + len(blob)
                    blob.extend(raw)
                    if len(blob) % 2:
                        blob.append(0)
                    out += _entry(tag, typ, count, struct.pack("<I", pos))
            elif typ == LONG:
                out += _entry(tag, typ, 1, struct.pack("<I", value))
            elif typ == SHORT:
                out += _entry(tag, typ, 1, struct.pack("<H", value) + b"\0\0")
            elif typ == RATIONAL:
                pos = str_base + len(blob)
                for num, den in value:
                    blob.extend(struct.pack("<II", num, den))
                out += _entry(tag, typ, len(value), struct.pack("<I", pos))
            elif typ == BYTE:
                out += _entry(tag, typ, 1, bytes([value]) + b"\0\0\0")
        for tag, target in pointers:
            out += _entry(tag, LONG, 1, struct.pack("<I", target))
        out += struct.pack("<I", 0)
        assert len(out) == (2 + 12 * (len(tags) + len(pointers)) + 4)
        return out

    ifd0 = encode(tags0, off0, [(34665, offE), (34853, offG)])
    exif = encode(tags_exif, offE, [])
    gps = encode(tags_gps, offG, [])
    return b"II" + struct.pack("<HI", 42, off0) + bytes(ifd0) + bytes(exif) + bytes(gps) + bytes(blob)


def app1(tiff: bytes) -> bytes:
    payload = b"Exif\0\0" + tiff
    return b"\xff\xe1" + struct.pack(">H", len(payload) + 2) + payload


def scene(path: pathlib.Path, hue: int):
    img = Image.new("RGB", (960, 640), (243, 241, 234))
    d = ImageDraw.Draw(img)
    for y in range(640):
        t = y / 640
        d.line((0, y, 960, y), fill=(int(196 + 30 * t), int(178 + 40 * t), int(150 + 45 * t)))
    d.ellipse((120, 90, 300, 270), fill=(233, 214, 176))
    d.rectangle((0, 470, 960, 640), fill=(52 + hue, 62, 74))
    for x in range(0, 960, 96):
        d.polygon([(x, 470), (x + 48, 400), (x + 96, 470)], fill=(84, 96, 108))
    img.save(path, "JPEG", quality=82)


def with_exif(src: pathlib.Path, dst: pathlib.Path, tags0, tags_exif, tags_gps):
    raw = src.read_bytes()
    assert raw[:2] == b"\xff\xd8"
    dst.write_bytes(raw[:2] + app1(build_tiff(tags0, tags_exif, tags_gps)) + raw[2:])


def main() -> None:
    DATA.mkdir(exist_ok=True)
    tmp = DATA / "_scene.jpg"
    scene(tmp, 0)

    with_exif(
        tmp, DATA / "sample-gps.jpg",
        [(271, ASCII, "Canon"), (272, ASCII, "EOS R6"), (305, ASCII, "Adobe Lightroom 13.2 (Windows)"),
         (315, ASCII, "한결출판 편집부"), (306, ASCII, "2026:11:18 14:32:07"), (33432, ASCII, "© 2026 한결출판")],
        [(36867, ASCII, "2026:11:18 14:32:07"), (42032, ASCII, "한결출판 편집부"), (42033, ASCII, "SN-2847-1193")],
        [(1, ASCII, "N"), (2, RATIONAL, [(37, 1), (33, 1), (5940, 100)]),
         (3, ASCII, "E"), (4, RATIONAL, [(126, 1), (58, 1), (4100, 100)]), (5, BYTE, 0), (6, RATIONAL, [(38, 1)])],
    )
    with_exif(
        tmp, DATA / "sample-date.jpg",
        [(271, ASCII, "Apple"), (272, ASCII, "iPhone 15 Pro"), (305, ASCII, "17.4.1")],
        [(36867, ASCII, "2026:11:03 09:12:44")],
        [],
    )

    with_exif(
        tmp, DATA / "sample-gps-en.jpg",
        [(271, ASCII, "Canon"), (272, ASCII, "EOS R6"), (305, ASCII, "Adobe Lightroom 13.2 (Windows)"),
         (315, ASCII, "Han-gyeol Press Editorial"), (306, ASCII, "2026:11:18 14:32:07"), (33432, ASCII, "(c) 2026 Han-gyeol Press")],
        [(36867, ASCII, "2026:11:18 14:32:07"), (42032, ASCII, "Han-gyeol Press Editorial"), (42033, ASCII, "SN-2847-1193")],
        [(1, ASCII, "N"), (2, RATIONAL, [(37, 1), (33, 1), (5940, 100)]),
         (3, ASCII, "E"), (4, RATIONAL, [(126, 1), (58, 1), (4100, 100)]), (5, BYTE, 0), (6, RATIONAL, [(38, 1)])],
    )

    clean = Image.open(tmp)
    clean.save(DATA / "sample-clean.jpg", "JPEG", quality=82)

    png = Image.new("RGB", (720, 480), (246, 243, 236))
    d = ImageDraw.Draw(png)
    d.rectangle((60, 60, 660, 420), outline=(59, 74, 107), width=6)
    d.text((90, 100), "Han-gyeol Village, survey photo", fill=(40, 49, 63))
    info = PngImagePlugin.PngInfo()
    info.add_text("Author", "김도현")
    info.add_text("Description", "한결마을 답사 기록 — 2026년 11월")
    info.add_text("Creation Time", "2026:11:18 14:32:07")
    info.add_text("Software", "Han-gyeol Photo Desk 2.1")
    png.save(DATA / "sample-text.png", "PNG", pnginfo=info)

    info_en = PngImagePlugin.PngInfo()
    info_en.add_text("Author", "Kim Do-hyeon")
    info_en.add_text("Description", "Han-gyeol Village survey — November 2026")
    info_en.add_text("Creation Time", "2026:11:18 14:32:07")
    info_en.add_text("Software", "Han-gyeol Photo Desk 2.1")
    png.save(DATA / "sample-text-en.png", "PNG", pnginfo=info_en)

    tmp.unlink(missing_ok=True)
    for name in ("sample-gps.jpg", "sample-gps-en.jpg", "sample-date.jpg", "sample-clean.jpg", "sample-text.png", "sample-text-en.png"):
        p = DATA / name
        print(name, p.stat().st_size, "bytes")


if __name__ == "__main__":
    main()
