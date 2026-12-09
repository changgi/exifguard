#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""라이브 실조작 검증 — https://changgi.github.io/exifguard/ 에서 직접 눌러 확인한다.

사용법: python3 scripts/live_check.py [URL]
"""
from __future__ import annotations

import os
import pathlib
import re
import sys

for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")
sys.path.insert(0, str(pathlib.Path(__file__).resolve().parent))

import sandbox_browser as sb  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

HANGUL = re.compile(r"[\uac00-\ud7af]")


def main() -> int:
    url = (sys.argv[1] if len(sys.argv) > 1 else "https://changgi.github.io/exifguard/").rstrip("/") + "/"
    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name, ok, detail=""):
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        b = sb.launch(p, attempts=6, retry_wait=(0.5, 1.0, 2.0, 3.0, 5.0))
        ctx = b.new_context(viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))
        resp = page.goto(url, wait_until="load")
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=30000)
        check("HTTP 200", resp is not None and resp.status == 200, str(resp.status if resp else "none"))
        check("h1 하나", page.locator("h1").count() == 1)
        page.click("#sample-busy-2")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '60.8'", timeout=20000)
        check("표본 점수 60.8", abs(float(page.inner_text("#score")) - 60.8) < 0.05, page.inner_text("#score"))
        check("등급 D", page.inner_text("#grade") == "D", page.inner_text("#grade"))
        check("발견 7건", page.locator("#findings li").count() == 7, str(page.locator("#findings li").count()))
        check("사진 4", page.inner_text("#k-files") == "4", page.inner_text("#k-files"))
        check("위치 1", page.inner_text("#k-gps") == "1", page.inner_text("#k-gps"))
        check("사진 표 4행", page.locator("#photo-table tbody tr").count() == 4, str(page.locator("#photo-table tbody tr").count()))
        check("남은 값 4장", page.locator("#detail .photo-card").count() == 4, str(page.locator("#detail .photo-card").count()))
        with page.expect_download(timeout=20000) as dl:
            page.locator('#detail button[data-strip="sample-gps.jpg"]').click()
        check("정리본 내려받기", dl.value.suggested_filename == "sample-gps-clean.jpg", dl.value.suggested_filename)
        data = pathlib.Path(dl.value.path()).read_bytes()
        check("정리본에 Exif 없음", b"Exif\x00\x00" not in data, f"{len(data)} bytes")
        page.click("#sample-clean")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '100.0'", timeout=20000)
        check("지운 사진 100.0", page.inner_text("#score") == "100.0", page.inner_text("#score"))
        check("A+ 등급", page.inner_text("#grade") == "A+", page.inner_text("#grade"))
        page.click("#sample-busy-2")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '60.8'", timeout=20000)
        with page.expect_download(timeout=20000) as dl2:
            page.click("#export-csv")
        check("CSV 내려받기", dl2.value.suggested_filename.endswith(".csv"), dl2.value.suggested_filename)
        with page.expect_download(timeout=20000) as dl3:
            page.click("#export-md")
        check("Markdown 내려받기", dl3.value.suggested_filename.endswith(".md"), dl3.value.suggested_filename)

        page2 = ctx.new_page()
        err2: list[str] = []
        page2.on("console", lambda m: err2.append(m.text) if m.type == "error" else None)
        page2.on("pageerror", lambda e: err2.append(str(e)))
        page2.goto(url + "?lang=en", wait_until="load")
        page2.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=30000)
        body = page2.inner_text("body")
        ratio = len(HANGUL.findall(body)) / max(1, len(re.findall(r"[A-Za-z\uac00-\ud7af]", body)))
        check("영문판 한글 0.000", ratio < 0.001, f"{ratio:.4f}")
        check("영문판 점수 60.8", abs(float(page2.inner_text("#score")) - 60.8) < 0.05, page2.inner_text("#score"))
        check("영문판 콘솔 0", len(err2) == 0, "; ".join(err2[:2]))

        mp = ctx.new_page()
        mp.set_viewport_size({"width": 390, "height": 844})
        mp.goto(url, wait_until="load")
        mp.wait_for_timeout(1500)
        over = mp.evaluate("() => Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")
        check("390px 넘침 0", over <= 1, f"{over}px")
        b.close()

    check("콘솔 오류 0", len([e for e in errors if "favicon" not in e.lower()]) == 0, "; ".join(errors[:3]))
    ok = sum(1 for _, passed, _ in results if passed)
    print(f"\n{ok}/{len(results)} 통과")
    return 0 if ok == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
