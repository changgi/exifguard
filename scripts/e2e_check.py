#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""화면 실조작 검증 (Playwright) — 표본 4장 → 점수 → 값 가리기 → 정리본 → 사진별 표
→ 내보내기 → 영문판 → 모바일.

정적 서버를 이 프로세스 안에서 띄우고 실제 브라우저로 눌러 확인한다. 실패하면 종료코드 1.

사용법: python3 scripts/e2e_check.py [--shots snapshots]
"""
from __future__ import annotations

import argparse
import functools
import http.server
import os
import pathlib
import re
import socketserver
import sys
import threading

ROOT = pathlib.Path(__file__).resolve().parents[1]
for cand in (pathlib.Path("/workspace/pwlibs"), pathlib.Path.home() / "pwlibs"):
    if cand.exists():
        os.environ["LD_LIBRARY_PATH"] = str(cand) + ":" + os.environ.get("LD_LIBRARY_PATH", "")
sys.path.insert(0, str(ROOT / "scripts"))

import sandbox_browser as sb  # noqa: E402
from playwright.sync_api import sync_playwright  # noqa: E402

HANGUL = re.compile(r"[\uac00-\ud7af]")


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def serve(directory: pathlib.Path, port: int = 0):
    handler = functools.partial(Quiet, directory=str(directory))
    socketserver.ThreadingTCPServer.allow_reuse_address = True
    httpd = socketserver.ThreadingTCPServer(("127.0.0.1", port), handler)
    httpd.daemon_threads = True
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--shots", default="")
    args = ap.parse_args()

    shots = pathlib.Path(args.shots) if args.shots else None
    if shots:
        shots.mkdir(parents=True, exist_ok=True)

    httpd = serve(ROOT)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/index.html"

    results: list[tuple[str, bool, str]] = []
    errors: list[str] = []

    def check(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, bool(ok), detail))
        print(("  ✓ " if ok else "  ✗ ") + name + (f" — {detail}" if detail else ""))

    with sync_playwright() as p:
        browser = sb.launch(p, attempts=6, retry_wait=(0.5, 1.0, 2.0, 3.0, 5.0))
        ctx = browser.new_context(viewport={"width": 1920, "height": 1080}, accept_downloads=True)
        page = ctx.new_page()
        page.on("console", lambda m: errors.append(m.text) if m.type == "error" else None)
        page.on("pageerror", lambda e: errors.append(str(e)))

        sb.goto(page, url, attempts=4)
        page.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)

        check("응답 200", page.title().startswith("Exifguard"), page.title())
        check("h1 하나", page.locator("h1").count() == 1)
        check("표본 자동 판정 — 입력 상태", "4장" in page.inner_text("#input-status"), page.inner_text("#input-status"))
        check("표본 점수 60.8", abs(float(page.inner_text("#score")) - 60.8) < 0.05, page.inner_text("#score"))
        check("등급 D", page.inner_text("#grade") == "D", page.inner_text("#grade"))
        check("발견 7건", page.locator("#findings li").count() == 7, str(page.locator("#findings li").count()))
        check("높음 3건", page.inner_text("#c-high") == "3", page.inner_text("#c-high"))
        check("보통 2건", page.inner_text("#c-med") == "2", page.inner_text("#c-med"))
        check("낮음 2건", page.inner_text("#c-low") == "2", page.inner_text("#c-low"))
        check("사진 4", page.inner_text("#k-files") == "4", page.inner_text("#k-files"))
        check("위치 1", page.inner_text("#k-gps") == "1", page.inner_text("#k-gps"))
        check("신원 2", page.inner_text("#k-ident") == "2", page.inner_text("#k-ident"))
        check("시각 3", page.inner_text("#k-time") == "3", page.inner_text("#k-time"))
        check("깨끗 1", page.inner_text("#k-clean") == "1", page.inner_text("#k-clean"))
        check("사진별 표 4행", page.locator("#photo-table tbody tr").count() == 4, str(page.locator("#photo-table tbody tr").count()))
        check("표에 좌표", "37.5665" in page.inner_text("#photo-table"), page.inner_text("#photo-table tbody tr:first-child")[:80])
        check("남은 값 카드 4장", page.locator("#detail .photo-card").count() == 4, str(page.locator("#detail .photo-card").count()))
        check("카드에 일련번호", "SN-2847-1193" in page.inner_text("#detail"), page.inner_text("#detail")[:80])
        check("보고서 문장 5개", page.locator("#report-body li").count() == 5, str(page.locator("#report-body li").count()))
        check("할 일 카드 3장", page.locator("#fix-cards .fixcard").count() == 3, str(page.locator("#fix-cards .fixcard").count()))

        if shots:
            page.screenshot(path=str(shots / "exifguard-01-busy-1920.png"), full_page=True)

        # 값 가리기
        page.click("#mask-toggle")
        page.wait_for_timeout(300)
        check("가리기 — 좌표 숨김", "37.5665" not in page.inner_text("#photo-table"), page.inner_text("#photo-table tbody tr:first-child")[:60])
        check("가리기 — 카드 숨김", "SN-2847-1193" not in page.inner_text("#detail"), page.inner_text("#detail")[:60])
        page.click("#mask-toggle")
        page.wait_for_timeout(300)
        check("다시 보이기", "37.5665" in page.inner_text("#photo-table"), page.inner_text("#photo-table tbody tr:first-child")[:40])

        # 정리본 한 장
        with page.expect_download() as dl:
            page.locator('#detail button[data-strip="sample-gps.jpg"]').click()
        check("정리본 내려받기", dl.value.suggested_filename == "sample-gps-clean.jpg", dl.value.suggested_filename)
        path = pathlib.Path(dl.value.path())
        data = path.read_bytes()
        check("정리본에 Exif 없음", b"Exif\x00\x00" not in data and b"SN-2847-1193" not in data, f"{len(data)} bytes")
        check("정리본은 JPEG", data[:2] == b"\xff\xd8", data[:2].hex())

        # 모두 내려받기 — 상태 문구
        page.click("#strip-all")
        page.wait_for_timeout(2500)
        check("모두 정리본 문구", "정리본 3장" in page.inner_text("#values-status"), page.inner_text("#values-status"))

        # 지운 사진
        page.click("#sample-clean")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '100.0'", timeout=15000)
        check("지운 사진 100.0", page.inner_text("#score") == "100.0", page.inner_text("#score"))
        check("A+ 등급", page.inner_text("#grade") == "A+", page.inner_text("#grade"))
        check("깨끗 1", page.inner_text("#k-clean") == "1", page.inner_text("#k-clean"))
        check("남은 값 없음 문구", "남은 값 없음" in page.inner_text("#detail"), page.inner_text("#detail")[:60])

        page.click("#sample-busy-2")
        page.wait_for_function("document.querySelector('#score').textContent.trim() === '60.8'", timeout=15000)
        with page.expect_download() as dl2:
            page.click("#export-csv")
        text = pathlib.Path(dl2.value.path()).read_text(encoding="utf-8-sig")
        check("CSV 내려받기", "파일" in text.splitlines()[0] and len(text.strip().splitlines()) == 5, text.splitlines()[0][:40])
        with page.expect_download() as dl3:
            page.click("#export-md")
        md = pathlib.Path(dl3.value.path()).read_text(encoding="utf-8")
        check("Markdown 내려받기", "사진 메타데이터 판정" in md, md[:30])
        page.click("#copy-report")
        page.wait_for_timeout(300)

        # 영문판
        en = ctx.new_page()
        en.on("console", lambda m: errors.append("en:" + m.text) if m.type == "error" else None)
        en.on("pageerror", lambda e: errors.append("en:" + str(e)))
        en.goto(url + "?lang=en", wait_until="load")
        en.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        check("영문 html lang", en.evaluate("document.documentElement.lang") == "en", en.evaluate("document.documentElement.lang"))
        en_txt = en.inner_text("body")
        ratio = len(HANGUL.findall(en_txt)) / max(1, len(re.findall(r"[A-Za-z\uac00-\ud7af]", en_txt)))
        check("영문판 한글 0.1% 미만", ratio < 0.001, f"{ratio:.4f}")
        check("영문 표본 점수 60.8", en.inner_text("#score") == "60.8", en.inner_text("#score"))
        check("영문 h1", "How much does" in en.inner_text("h1"), en.inner_text("h1")[:40])
        if shots:
            en.screenshot(path=str(shots / "exifguard-06-en-1920.png"), full_page=True)
        en.close()

        # 모바일
        mp = ctx.new_page()
        mp.set_viewport_size({"width": 390, "height": 844})
        mp.on("console", lambda m: errors.append("m:" + m.text) if m.type == "error" else None)
        mp.goto(url, wait_until="load")
        mp.wait_for_function("document.querySelector('#score').textContent.trim() !== '—'", timeout=25000)
        ow = mp.evaluate("Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - window.innerWidth")
        check("390 가로 넘침 0", ow <= 1, f"{ow}px")
        small = mp.evaluate("""() => [...document.querySelectorAll('a,button,input,select,textarea,summary,label.file')]
            .filter(el => el.offsetParent !== null)
            .filter(el => Number(getComputedStyle(el).opacity) > 0.05)
            .filter(el => { const r = el.getBoundingClientRect(); return r.width > 2 && r.height > 2 && (r.height < 44 || r.width < 24); }).length""")
        check("390 터치 타겟 44px", small == 0, f"{small} small")
        if shots:
            mp.screenshot(path=str(shots / "exifguard-07-390.png"), full_page=True)
        mp.close()

        check("콘솔 오류 0", len(errors) == 0, "; ".join(errors[:3]))
        ctx.close()
        browser.close()

    passed = sum(1 for _, ok, _ in results if ok)
    print(f"\n{passed}/{len(results)} 통과")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
