#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""출시 전 점검 하네스 H1~H7.

  H1 파일·발행 메타·사전 커버리지   H2 표본 엔진 수치   H3 비밀값·개인정보   H4 단위 테스트
  H5 화면 실조작      H6 디자인 감사      H7 외부 의존(CDN 0)

빠른 점검(기본): H1·H2·H3·H4·H7
전체 점검: --with-e2e --with-audit  (브라우저 필요)

사용법: python3 harness/check.py [--with-e2e] [--with-audit] [--json 보고서경로]
"""
from __future__ import annotations

import argparse
import json
import pathlib
import re
import struct
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parents[1]
PB: list[tuple[str, str, bool, str]] = []
NODE_BIN = pathlib.Path("/workspace/.node/node-v22.23.5-linux-x64/bin")
NODE_PATH = str(NODE_BIN / "node") if (NODE_BIN / "node").exists() else "node"


def ok(key: str, name: str, detail: str = "") -> None:
    PB.append((key, name, True, detail))
    print(f"  ✓ {key} {name}" + (f" — {detail}" if detail else ""))


def bad(key: str, name: str, detail: str = "") -> None:
    PB.append((key, name, False, detail))
    print(f"  ✗ {key} {name}" + (f" — {detail}" if detail else ""))


def png_size(path: pathlib.Path):
    with open(path, "rb") as fh:
        head = fh.read(24)
    if head[:8] != b"\x89PNG\r\n\x1a\n":
        return None
    return struct.unpack(">II", head[16:24])


def h1_files() -> None:
    need = [
        "index.html", "og.png", "robots.txt", "sitemap.xml", "manifest.webmanifest",
        "assets/app.css", "assets/app.js", "assets/exifguard.js",
        "assets/favicon.svg", "assets/favicon-32.png", "assets/apple-touch-icon.png",
        "data/sample-gps.jpg", "data/sample-gps-en.jpg", "data/sample-date.jpg",
        "data/sample-clean.jpg", "data/sample-text.png", "data/sample-text-en.png",
        "data/i18n-ko-en.json", "i18n.js", "README.md", "LICENSE",
    ]
    missing = [f for f in need if not (ROOT / f).exists()]
    if missing:
        bad("H1", "필수 파일", ",".join(missing))
    else:
        ok("H1", "필수 파일", f"{len(need)}개")

    html = (ROOT / "index.html").read_text(encoding="utf-8")
    meta_need = [
        'property="og:image"', 'property="og:image:width"', 'property="og:image:height"',
        'rel="canonical"', 'property="og:url"', 'rel="apple-touch-icon"', 'rel="icon"',
        'name="viewport"', 'name="twitter:card"', 'name="theme-color"',
    ]
    missing_meta = [m for m in meta_need if m not in html]
    if missing_meta:
        bad("H1", "발행 메타", ", ".join(missing_meta))
    else:
        ok("H1", "발행 메타", "og·canonical·아이콘·viewport")

    size = png_size(ROOT / "og.png")
    if size == (1200, 630):
        ok("H1", "공유 카드 크기", "1200×630")
    else:
        bad("H1", "공유 카드 크기", str(size))

    sitemap = (ROOT / "sitemap.xml").read_text(encoding="utf-8")
    if "<urlset" in sitemap and "exifguard" in sitemap:
        ok("H1", "sitemap", "URL 1건")
    else:
        bad("H1", "sitemap", "형식 오류")

    head = html.split("</head>", 1)[0]
    boot = re.search(r'<script id="lang-boot"', head)
    body_at = html.find("<body>")
    boot_at = html.find('id="lang-boot"')
    if boot and 0 < boot_at < body_at:
        ok("H1", "lang-boot 선행", "head 안 · 본문 앞")
    else:
        bad("H1", "lang-boot 선행", "head 에 id=lang-boot 없음")

    out = subprocess.run([sys.executable, "scripts/check_dict.py"], cwd=ROOT, capture_output=True, text=True, timeout=60)
    if out.returncode == 0:
        ok("H1", "KO/EN 사전 커버리지", out.stdout.strip().splitlines()[-1][:80])
    else:
        bad("H1", "KO/EN 사전 커버리지", out.stdout.strip()[-200:])


def h2_engine() -> None:
    script = r"""
import fs from 'node:fs';
import { inspect, analyze, strip } from './assets/exifguard.js';
const read = (n) => new Uint8Array(fs.readFileSync(new URL('./data/' + n, import.meta.url)));
const files = ['sample-gps.jpg', 'sample-date.jpg', 'sample-text.png', 'sample-clean.jpg'].map((n) => inspect(read(n), n));
const r = analyze(files);
const out = strip(read('sample-gps.jpg'), 'JPEG');
const after = inspect(out, 'stripped.jpg');
const got = {
  score: r.score, grade: r.grade, gps: r.stats.withGps, ident: r.stats.withIdentity,
  time: r.stats.withTime, clean: r.stats.clean, findings: r.findings.length,
  axes: JSON.stringify(r.axes), lat: files[0].gps.lat, serial: files[0].serial,
  strippedHasMeta: after.hasAny, strippedWidth: after.width, strippedGps: Boolean(after.gps),
};
const want = {
  score: 60.8, grade: 'D', gps: 1, ident: 2, time: 3, clean: 1, findings: 7,
  axes: JSON.stringify({ location: 22.5, identity: 10.3, time: 6, hygiene: 22 }),
  lat: 37.5665, serial: 'SN-2847-1193', strippedHasMeta: false, strippedWidth: 960, strippedGps: false,
};
const same = Object.entries(want).every(([k, v]) => got[k] === v);
console.log(JSON.stringify({ ok: same, got }));
"""
    tmp = ROOT / "_engine_probe.mjs"
    tmp.write_text(script, encoding="utf-8")
    try:
        out = subprocess.run([NODE_PATH, str(tmp)], cwd=ROOT, capture_output=True, text=True, timeout=120)
        data = json.loads(out.stdout.strip().splitlines()[-1]) if out.stdout.strip() else {}
        if data.get("ok"):
            ok("H2", "진단 수치", str(data.get("got")))
        else:
            bad("H2", "진단 수치", (out.stdout.strip()[:220] + out.stderr.strip()[:200]))
    finally:
        tmp.unlink(missing_ok=True)


SECRET_PATTERNS = [
    (re.compile(r"sk-ant-[A-Za-z0-9_-]{16,}"), "Anthropic 키"),
    (re.compile(r"ghp_[A-Za-z0-9]{30,}"), "GitHub 토큰"),
    (re.compile(r"AKIA[0-9A-Z]{16}"), "AWS 키"),
    (re.compile(r"eyJhbGciOi[A-Za-z0-9_-]{20,}"), "JWT"),
    (re.compile(r"\b01[016789]-?\d{3,4}-?\d{4}\b"), "휴대전화번호"),
    (re.compile(r"\b\d{6}-[1-4]\d{6}\b"), "주민등록번호"),
]


def h3_privacy() -> None:
    hits: list[str] = []
    for path in ROOT.rglob("*"):
        if not path.is_file():
            continue
        rel = path.relative_to(ROOT)
        if any(part in {".git", "node_modules", ".build", "reports", "snapshots", "__pycache__", "harness", "tests"} for part in rel.parts):
            continue
        if path.suffix.lower() not in {".html", ".js", ".css", ".json", ".txt", ".md", ".py", ".xml", ".webmanifest", ".csv"}:
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        for pattern, label in SECRET_PATTERNS:
            if pattern.search(text):
                hits.append(f"{rel}:{label}")
    if hits:
        bad("H3", "비밀값·개인정보", ", ".join(hits[:4]))
    else:
        ok("H3", "비밀값·개인정보", "키·연락처·주민번호 0건")

    sample = (ROOT / "data/sample-gps.jpg").read_bytes()
    if b"Exif" in sample and b"SN-2847-1193" in sample:
        ok("H3", "표본 표기", "가상 사진·가상 기관·가상 좌표")
    else:
        bad("H3", "표본 표기", "표본 표기 확인 필요")


def h4_tests() -> None:
    env = {
        "NODE_OPTIONS": "--require ./scripts/local-dns.cjs",
        "PATH": f"{NODE_BIN}:/usr/local/bin:/usr/bin:/bin",
        "HOME": str(pathlib.Path.home()),
    }
    out = subprocess.run([str(NODE_BIN / "npx"), "vitest", "run", "--pool=forks"], cwd=ROOT, capture_output=True, text=True, timeout=300, env=env)
    line = [ln for ln in out.stdout.splitlines() if "Tests" in ln and "passed" in ln]
    if out.returncode == 0:
        ok("H4", "단위 테스트", re.sub(r"\x1b\[[0-9;]*m", "", line[-1]).strip() if line else "vitest ok")
    else:
        bad("H4", "단위 테스트", (out.stdout[-300:] + out.stderr[-200:]).replace("\n", " ")[:200])


def h5_e2e() -> None:
    out = subprocess.run([sys.executable, "scripts/e2e_check.py"], cwd=ROOT, capture_output=True, text=True, timeout=600)
    tail = [ln for ln in out.stdout.splitlines() if "통과" in ln]
    if out.returncode == 0:
        ok("H5", "화면 실조작", tail[-1].strip() if tail else "e2e ok")
    else:
        bad("H5", "화면 실조작", (tail[-1] if tail else out.stdout[-200:]).strip())


def h6_audit() -> None:
    out = subprocess.run(
        ["bash", "scripts/audit_local.sh", "8194", str(ROOT / "reports" / "d17")],
        cwd=ROOT, capture_output=True, text=True, timeout=600,
        env={**__import__("os").environ, "LD_LIBRARY_PATH": "/workspace/pwlibs:" + __import__("os").environ.get("LD_LIBRARY_PATH", "")},
    )
    m = re.search(r"(\d+\.\d)/100 \(([A-F]\+?)\)", out.stdout)
    if m and float(m.group(1)) >= 97:
        ok("H6", "디자인 감사", f"{m.group(1)} {m.group(2)}")
    else:
        bad("H6", "디자인 감사", out.stdout[-200:].replace("\n", " "))


def h7_deps() -> None:
    html = (ROOT / "index.html").read_text(encoding="utf-8")
    remote = re.findall(r'<script[^>]+src="(https?://[^"]+)"', html)
    for tag in re.findall(r"<link[^>]+>", html):
        rel = re.search(r'rel="([^"]+)"', tag)
        href = re.search(r'href="(https?://[^"]+)"', tag)
        if rel and href and "canonical" not in rel.group(1):
            remote.append(href.group(1))
    for tag in re.findall(r"<img[^>]+>", html):
        src = re.search(r'src="(https?://[^"]+)"', tag)
        if src:
            remote.append(src.group(1))
    if remote:
        bad("H7", "외부 의존", ", ".join(remote[:3]))
    else:
        ok("H7", "외부 의존", "CDN 0")

    js = "".join((ROOT / "assets" / f).read_text(encoding="utf-8") for f in ("app.js", "exifguard.js"))
    if re.search(r"from\s+['\"]https?", js):
        bad("H7", "JS 원격 import", "외부 모듈 import 발견")
    else:
        ok("H7", "JS 원격 import", "0건 — 표준 라이브러리만")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("--with-e2e", action="store_true")
    ap.add_argument("--with-audit", action="store_true")
    ap.add_argument("--json", default="")
    args = ap.parse_args()

    print("H1 파일·발행 메타")
    h1_files()
    print("H2 표본 엔진 수치")
    h2_engine()
    print("H3 비밀값·개인정보")
    h3_privacy()
    print("H4 단위 테스트")
    h4_tests()
    print("H7 외부 의존")
    h7_deps()
    if args.with_e2e:
        print("H5 화면 실조작")
        h5_e2e()
    if args.with_audit:
        print("H6 디자인 감사")
        h6_audit()

    passed = sum(1 for _, _, good, _ in PB if good)
    total = len(PB)
    print(f"\n  {passed}/{total} 통과")

    if args.json:
        pathlib.Path(args.json).write_text(
            json.dumps({"passed": passed, "total": total, "items": [
                {"key": k, "name": n, "ok": g, "detail": d} for k, n, g, d in PB
            ]}, ensure_ascii=False, indent=2),
            encoding="utf-8",
        )
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(main())
