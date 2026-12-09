# Exifguard — 이 사진, 어디까지 말하는가

공개할 사진을 넣으면 파일 안에 남은 값을 읽는다 — **GPS 좌표, 촬영시각, 기기 제조사·모델과 일련번호, 작성자·저작권, 편집 프로그램, 내장 미리보기, PNG 텍스트**. 위험한 항목을 가려 주고, 메타데이터를 지운 사본까지 만든다. 사진은 브라우저를 떠나지 않는다 — 서버도, 전송도, 저장도 없다.

**라이브** · https://changgi.github.io/exifguard/ (영문 `?lang=en`)

## 무엇을 판정하나

| 축 | 배점 | 보는 것 |
|---|---|---|
| 위치 | 30 | GPS 좌표, XMP·IPTC의 도시·장소 |
| 신원 | 25 | 기기 일련번호·소유자·작성자 (기기 모델만은 0.35 가중) |
| 시각 | 20 | 촬영일시, 편집 프로그램의 흔적 |
| 정리 | 25 | 내장 미리보기, 읽지 못한 형식, 텍스트 잔존 |

점수는 “이 사진 묶음을 그대로 올려도 되는가”의 준비도이고, 화면에 찍힌 얼굴·간판·번호판은 별개다.

## 읽는 형식

| 형식 | 읽는 곳 | 정리본 |
|---|---|---|
| JPEG | APP1 Exif(TIFF IFD0·Exif·GPS), APP1 XMP, APP13 IPTC, COM | APP1·APP13·COM 제거, 재압축 없음 |
| PNG | eXIf(TIFF), tEXt·iTXt·zTXt, IHDR | eXIf·텍스트 조각 제거 |
| WebP | VP8X·VP8·VP8L, EXIF·XMP 청크 | EXIF·XMP 제거, RIFF·VP8X 크기 보정 |
| TIFF | IFD0·Exif·GPS | 만들지 않음(원본 보존) |
| HEIC·AVIF | 읽지 못함 — JPEG로 내보낸 뒤 다시 | — |

정리본은 화소를 다시 압축하지 않으므로 해상도·화질이 그대로이고, ICC 색 프로필도 남긴다.

## 쓰는 법

1. 사진을 끌어다 놓거나 파일을 고른다. 여러 장을 한 번에 넣어도 된다.
2. 판정에서 남은 항목을 확인하고, **값 가리기**로 화면을 가린 뒤 발표·공유해도 된다.
3. **정리본**을 내려받아 그 파일을 올린다. 원본은 그대로 둔다.

## 개발

```bash
python3 scripts/make_samples.py      # 표본 사진 6장(국문·영문)
python3 scripts/build_dict.py        # 영문 사전
python3 scripts/build_i18n.py data/i18n-ko-en.json i18n.js scripts/i18n.template.js
npx vitest run --pool=forks          # 단위 테스트 19
python3 scripts/e2e_check.py --shots snapshots   # 화면 실조작 40
python3 harness/check.py --with-e2e --with-audit # 출시 전 점검
```

- `assets/exifguard.js` — 형식 판독·Exif 파서·정리본 생성 (의존성 0)
- `assets/app.js` — 화면·내려받기
- `i18n.js` — 한국어 문자열을 키로 쓰는 영문 오버레이 (외부 요청 0)

## 한계

파일에 적힌 값만 읽는다. 화면에 찍힌 배경·간판·얼굴로 장소와 사람을 알아보는 일, 촬영 뒤 서비스가 붙인 값, HEIC·AVIF 메타데이터, TIFF 안의 여러 장은 다루지 못한다. 메타데이터를 지워도 사진에 찍힌 것은 지워지지 않는다.

MIT License · © 2026 송창기
