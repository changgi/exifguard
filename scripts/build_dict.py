#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""Exifguard 영문 사전을 만든다(키 = 화면에 보이는 한국어 그대로).

  python3 scripts/build_dict.py     → data/i18n-ko-en.json
"""
from __future__ import annotations

import json
import pathlib

ROOT = pathlib.Path(__file__).resolve().parents[1]

DICT = {
    "__title_en": "Exifguard — how much does this photo tell",
    "__meta": {
        "og:locale": "en_US",
        "og:title": "How much does this photo tell",
        "og:description": "Read the location, capture time, device serial and author left inside a photo, see the risk, and download a copy with the metadata stripped. The photo never leaves the browser.",
        "twitter:title": "Exifguard — how much does this photo tell",
        "twitter:description": "GPS, serial numbers and capture times, read and stripped on one screen. In the browser only.",
        "description": "Read the location, capture time, device and author left inside a photo before publishing it, and download a copy with the metadata stripped. The photo stays in the browser.",
    },
    "__css": "",
    # ── 머리말 · 내비 ─────────────────────────────────────────────
    "Exifguard 홈": "Exifguard home",
    "사진 메타데이터 판정": "Photo metadata check",
    "주요 섹션": "Main sections",
    "사진": "Photos",
    "판정": "Verdict",
    "사진별": "Per photo",
    "남은 값": "Remaining values",
    "할 일": "To do",
    "보고서": "Report",
    "규칙": "Rules",
    "사진 넣기로 바로 가기": "Skip to the photo input",
    # ── 히어로 ───────────────────────────────────────────────────
    "이 사진,": "How much does",
    "어디까지 말하는가": "this photo tell",
    "공개할 사진을 그대로 넣으면 파일 안에 남은 위치 좌표, 촬영시각, 기기 제조사·모델과 일련번호, 작성자·저작권, 편집 프로그램, 내장 미리보기를 읽습니다. 위치 한 점이면 그 사람이 어디 있었는지가 드러나고, 일련번호는 다른 사진과 이어 붙일 수 있습니다. 위험한 항목을 가려 주고, 메타데이터를 지운 사본까지 만들어 줍니다. 사진은 저장되지도 전송되지도 않습니다.": "Drop in a photo you mean to publish and Exifguard reads what the file still carries: GPS coordinates, capture time, camera make and model, body serial, author and copyright, editing software, and an embedded preview. One coordinate shows where a person was; a serial ties this photo to others. It marks what is risky and gives you a copy with the metadata removed. The photo is neither stored nor sent.",
    "바로 판정하기": "Try the sample",
    "내 사진 넣기": "Try my own photos",
    "판정 규칙": "Verdict rules",
    "위치 좌표": "GPS coordinates",
    "표본 사진": "sample photos",
    "전송": "sent",
    "브라우저 안": "in the browser",
    "판정 · 표본 사진 4장": "Check · 4 sample photos",
    "4장 · 67 KB": "4 photos · 67 KB",
    "위치 1장 · 신원 2장 · 깨끗 1장": "1 location · 2 identity · 1 clean",
    "위치": "Location",
    "신원": "Identity",
    "시각": "Time",
    "정리": "Cleanliness",
    "촬영": "Taken",
    "답사 01": "Survey 01",
    "답사 02": "Survey 02",
    "게시용": "For posting",
    "1장": "1 photo",
    "일련번호": "Serial",
    "지울 수 있음": "Strippable",
    "3장": "3 photos",
    # ── 01 사진 ──────────────────────────────────────────────────
    "01 — 사진": "01 — Photos",
    "공개할 사진을 그대로 끌어다 놓으세요": "Drag the photos you mean to publish",
    "JPEG·PNG·WebP·TIFF를 읽습니다. 아이폰의 HEIC는 아직 읽지 못하므로, 그때는 사진 앱에서 JPEG로 내보낸 뒤 넣어 주세요. 여러 장을 한 번에 넣으면 장별로 나눠 세고, 목록 전체의 위험을 점수 하나로 묶습니다.": "It reads JPEG, PNG, WebP and TIFF. iPhone HEIC is not read yet — export to JPEG in Photos and add that. Several photos at once are counted one by one, and the whole set is folded into a single score.",
    "사진 목록": "Photo list",
    "사진 파일 고르기": "Choose photo files",
    "표본 — 위치까지 남은 사진": "Sample — photos with the location left in",
    "표본 — 지운 사진": "Sample — a stripped photo",
    "비우기": "Clear",
    "여기에 사진을 놓거나": "Drop photos here",
    "위에서 파일을 고르세요. 파일은 이 브라우저 안에서만 읽습니다.": "or choose files above. They are read in this browser only.",
    "표본은 모두 가상의 사진입니다 — 좌표는 서울시청, 기기 일련번호·작성자는 한결출판의 가상 값입니다.": "Every sample is an invented photo — the coordinate is Seoul City Hall; the serial and author are invented for Han-gyeol Press.",
    # ── 02 판정 ──────────────────────────────────────────────────
    "02 — 판정": "02 — Verdict",
    "이 사진들을 그대로 올려도 되는가": "Can these photos go up as they are",
    "점수는 네 축의 합입니다. 한 축이라도 0에 가까우면 그 사진은 올리지 않는 것이 좋습니다. 점수와 별도로, 파일에 남은 값을 항목별로 적습니다.": "The score is the sum of four axes. If any axis nears zero, do not post that photo. Apart from the score, every value left in the file is listed item by item.",
    "판정 점수": "Verdict score",
    "높음": "High",
    "보통": "Medium",
    "낮음": "Low",
    "네 축": "Four axes",
    "발견한 것": "What was found",
    "전체": "All",
    # ── 03 사진별 ────────────────────────────────────────────────
    "03 — 사진별": "03 — Per photo",
    "어느 사진이 무엇을 말하는가": "Which photo tells what",
    "형식과 화소, 남은 값을 한 줄씩 적습니다. 위치는 좌표를 그대로 옮기지 않고 소수 넷째 자리에서 끊어 적습니다.": "Format, pixels and remaining values, one line each. Coordinates are cut at the fourth decimal rather than copied whole.",
    "일련번호·작성자": "Serial or author",
    "촬영시각": "Capture time",
    "깨끗함": "Clean",
    "사진별 판정": "Verdict per photo",
    "파일": "File",
    "형식": "Format",
    "화소": "Pixels",
    "용량": "Size",
    "기기": "Device",
    "사진 CSV": "Photos CSV",
    # ── 04 남은 값 ───────────────────────────────────────────────
    "04 — 남은 값": "04 — Remaining values",
    "파일이 들고 있는 것": "What the file is carrying",
    "화면을 다른 사람에게 보여 줄 때를 위해 값을 가릴 수 있습니다. 가리기는 화면에서만 하고, 파일은 그대로 둡니다.": "Values can be hidden for showing the screen to someone. Hiding happens on screen only; the file is untouched.",
    "값 가리기": "Hide values",
    "정리본 모두 내려받기": "Download all clean copies",
    # ── 05 할 일 ─────────────────────────────────────────────────
    "05 — 할 일": "05 — To do",
    "올리기 전에 지울 세 가지": "Three things to strip before posting",
    "지우는 순서는 위험한 것부터입니다. 정리본은 화소를 다시 압축하지 않고 메타데이터 구간만 덜어 내므로, 사진 자체는 달라지지 않습니다.": "Strip the riskiest first. A clean copy removes the metadata blocks without re-compressing the pixels, so the picture itself does not change.",
    "확인 목록": "Checklist",
    # ── 06 보고서 ────────────────────────────────────────────────
    "06 — 보고서": "06 — Report",
    "숫자에 조건을 붙여": "Put the conditions next to the numbers",
    "문장마다 그 숫자가 나온 조건(사진 수, 형식, 남은 항목)을 함께 적습니다. 이 보고서는 공개 심의를 대신하지 않고, 심의에 올릴 근거만 남깁니다.": "Every sentence carries the conditions that produced the number — photo count, formats, fields left. This report does not replace a disclosure review; it leaves the evidence to bring to one.",
    "문장 복사": "Copy sentences",
    "Markdown 저장": "Save Markdown",
    "CSV 저장": "Save CSV",
    "인쇄 · PDF": "Print · PDF",
    # ── 07 규칙 ──────────────────────────────────────────────────
    "07 — 규칙": "07 — Rules",
    "무엇을 읽고, 무엇은 읽지 않는가": "What is read, and what is not",
    "위치는 한 점이면 충분하다": "One point of location is enough",
    "사진에 적힌 위도·경도는 소수 여섯 자리까지 남습니다. 그 좌표는 집 주소만큼 좁고, 같은 자리에서 찍은 다른 사진과 겹치면 시간표가 됩니다. 촬영시각이 함께 있으면 “누가 언제 어디에 있었는지”가 완성됩니다. 이 도구는 좌표를 지도로 열지 않고 숫자로만 적습니다.": "A photo keeps latitude and longitude to six decimals. That point is as narrow as a home address, and when it meets other photos from the same spot it becomes a timetable. With the capture time it completes who was where, when. This tool writes coordinates as numbers and never opens them on a map.",
    "일련번호는 사진을 잇는 실이다": "A serial is the thread between photos",
    "기기 일련번호와 소유자 이름은 다른 사진·다른 문서와 이 사진을 같은 사람에게 묶습니다. 한 장에서는 이름이 지워졌어도 일련번호로 다시 이어집니다. 작성자·저작권 표기는 남겨야 할 때도 있으므로, 지우기 전에 무엇을 잃는지 함께 봅니다.": "A body serial and an owner name tie this photo to other photos and documents of the same person. Even with the name gone from one file, the serial joins them again. Credit and copyright sometimes must stay, so what is lost is shown before you strip.",
    "정리본은 화소를 건드리지 않는다": "A clean copy leaves the pixels alone",
    "JPEG은 Exif·XMP·IPTC·주석 구간만 덜어 내고 다시 압축하지 않습니다. PNG는 텍스트·eXIf 조각만 뺍니다. 그래서 해상도와 화질이 그대로이고, 색 프로필(ICC)도 남깁니다. TIFF는 원본을 직접 고치지 않고 정리본을 만들지 않습니다.": "For JPEG, only the Exif, XMP, IPTC and comment segments are removed; the file is not re-compressed. For PNG, only text and eXIf chunks go. Resolution and quality stay as they were, and the ICC profile remains. TIFF is not rewritten or copied.",
    "이 도구는 파일 안에 적힌 값만 읽습니다. 화면에 보이는 배경·간판·얼굴에서 장소와 사람을 알아보는 일, 촬영 뒤에 서비스가 붙인 값, 아이폰 HEIC·AVIF의 메타데이터, TIFF 안의 여러 장은 다루지 못합니다. 메타데이터를 지워도 사진에 찍힌 것은 지워지지 않습니다. 얼굴·차량번호·주소가 화면에 보이면 그것은 따로 가려야 합니다.": "This tool reads only values written in the file. It cannot recognise places or people from the background, signs or faces in the picture, values added by a service after capture, iPhone HEIC or AVIF metadata, or multiple pages inside a TIFF. Stripping metadata does not remove what was photographed: faces, plates and addresses in the frame still need covering.",
    # ── 바닥글 ───────────────────────────────────────────────────
    "공개할 사진 파일에 남은 위치·촬영시각·기기·작성자를 읽어 위험을 가리고, 메타데이터를 지운 사본을 만드는 정적 페이지입니다. 사진을 저장하거나 어디로 보내지 않습니다.": "A static page that reads the location, capture time, device and author left in a photo before publication, marks the risk, and makes a copy with the metadata stripped. It neither stores nor sends the photos.",
    "바닥글 링크": "Footer links",
    "GitHub 저장소": "GitHub repository",
    "사용 안내": "User guide",
    "MIT 라이선스": "MIT licence",
    "만든 사람": "Made by",
    "© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data (no server)",
    "버전": "Version",
    "· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
    "이 도구는 브라우저에서 사진의 메타데이터를 읽습니다. JavaScript를 켜 주세요.": "This tool reads photo metadata in your browser. Please turn on JavaScript.",
    # ── 속성 ─────────────────────────────────────────────────────
    "사진 메타데이터 판정 요약": "Photo metadata check summary",
    "심각도 필터": "Filter by severity",
}


def main() -> None:
    (ROOT / "data" / "i18n-ko-en.json").write_text(
        json.dumps(DICT, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    keys = [k for k in DICT if not k.startswith("__")]
    print(f"{len(keys)} keys written")


if __name__ == "__main__":
    main()
