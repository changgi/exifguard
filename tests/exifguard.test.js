import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import {
  sniff, inspect, parseTiff, normalizeDate, strip, analyze, toCsv, formatBytes, VERSION, RULE_DATE,
} from "../assets/exifguard.js";

const read = (name) => new Uint8Array(readFileSync(new URL(`../data/${name}`, import.meta.url)));
const gps = inspect(read("sample-gps.jpg"), "sample-gps.jpg");
const date = inspect(read("sample-date.jpg"), "sample-date.jpg");
const text = inspect(read("sample-text.png"), "sample-text.png");
const clean = inspect(read("sample-clean.jpg"), "sample-clean.jpg");
const all = analyze([gps, date, text, clean]);

describe("형식 알아보기", () => {
  it("JPEG·PNG를 바이트로 가른다", () => {
    expect(sniff(read("sample-gps.jpg"))).toBe("jpeg");
    expect(sniff(read("sample-text.png"))).toBe("png");
  });

  it("HEIC는 읽지 못한다고 알린다", () => {
    const fake = new Uint8Array(32);
    fake.set([0, 0, 0, 24, 0x66, 0x74, 0x79, 0x70, 0x68, 0x65, 0x69, 0x63], 0);
    const r = inspect(fake, "IMG_0001.HEIC");
    expect(r.ok).toBe(false);
    expect(r.code).toBe("heif");
  });
});

describe("Exif 읽기", () => {
  it("위치·촬영시각·기기·일련번호·작성자를 읽는다", () => {
    expect(gps.ok).toBe(true);
    expect(gps.format).toBe("JPEG");
    expect(gps.width).toBe(960);
    expect(gps.height).toBe(640);
    expect(gps.gps.lat).toBeCloseTo(37.5665, 4);
    expect(gps.gps.lon).toBeCloseTo(126.9781, 3);
    expect(gps.taken).toBe("2026-11-18 14:32:07");
    expect(gps.make).toBe("Canon");
    expect(gps.model).toBe("EOS R6");
    expect(gps.serial).toBe("SN-2847-1193");
    expect(gps.owner).toBe("한결출판 편집부");
    expect(gps.copyright).toBe("© 2026 한결출판");
    expect(gps.software).toContain("Lightroom");
    expect(gps.found).toEqual(expect.arrayContaining(["gps", "serial", "owner", "taken", "device", "software"]));
  });

  it("좌표가 없는 사진은 gps가 null", () => {
    expect(date.ok).toBe(true);
    expect(date.gps).toBe(null);
    expect(date.taken).toBe("2026-11-03 09:12:44");
    expect(date.make).toBe("Apple");
  });

  it("PNG 텍스트 조각도 읽는다", () => {
    expect(text.ok).toBe(true);
    expect(text.format).toBe("PNG");
    expect(text.artist).toBe("김도현");
    expect(text.description).toContain("한결마을");
    expect(text.taken).toBe("2026-11-18 14:32:07");
  });

  it("메타데이터가 없으면 found가 비어 있다", () => {
    expect(clean.ok).toBe(true);
    expect(clean.hasAny).toBe(false);
    expect(clean.found).toEqual([]);
  });

  it("날짜 표기를 통일한다", () => {
    expect(normalizeDate("2026:11:18 14:32:07")).toBe("2026-11-18 14:32:07");
    expect(normalizeDate("2026-11-18T14:32:07")).toBe("2026-11-18 14:32:07");
    expect(normalizeDate("모름")).toBe("");
  });

  it("TIFF 조각이 아니면 null", () => {
    expect(parseTiff(new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]), 0, 0)).toBe(null);
  });
});

describe("판정", () => {
  it("표본 4장 — 60.8 D", () => {
    expect(all.ok).toBe(true);
    expect(all.score).toBe(60.8);
    expect(all.grade).toBe("D");
    expect(all.axes).toEqual({ location: 22.5, identity: 10.3, time: 6, hygiene: 22 });
  });

  it("발견 항목과 장수를 센다", () => {
    const codes = all.findings.map((f) => f.code);
    expect(codes).toEqual(expect.arrayContaining(["gps", "serial", "owner", "taken", "software", "device"]));
    expect(all.stats.withGps).toBe(1);
    expect(all.stats.withIdentity).toBe(2);
    expect(all.stats.withTime).toBe(3);
    expect(all.stats.clean).toBe(1);
  });

  it("지운 사진 한 장은 100.0 A+", () => {
    const r = analyze([clean]);
    expect(r.score).toBe(100);
    expect(r.grade).toBe("A+");
    expect(r.band).toBe("clean");
  });

  it("사진이 없으면 ok:false", () => {
    expect(analyze([]).ok).toBe(false);
  });
});

describe("정리본", () => {
  it("JPEG에서 Exif·XMP·IPTC를 덜어 낸다", () => {
    const out = strip(read("sample-gps.jpg"), "JPEG");
    expect(out.length).toBeLessThan(read("sample-gps.jpg").length);
    expect(out[0]).toBe(0xff);
    expect(out[1]).toBe(0xd8);
    const after = inspect(out, "stripped.jpg");
    expect(after.ok).toBe(true);
    expect(after.width).toBe(960);
    expect(after.height).toBe(640);
    expect(after.hasAny).toBe(false);
  });

  it("PNG에서 텍스트 조각을 덜어 낸다", () => {
    const out = strip(read("sample-text.png"), "PNG");
    expect(out.length).toBeLessThan(read("sample-text.png").length);
    const after = inspect(out, "stripped.png");
    expect(after.ok).toBe(true);
    expect(after.width).toBe(720);
    expect(after.artist).toBe("");
    expect(after.hasAny).toBe(false);
  });

  it("만들 수 없는 형식은 null", () => {
    expect(strip(new Uint8Array([1, 2, 3]), "TIFF")).toBe(null);
  });
});

describe("내보내기·표기", () => {
  it("CSV는 BOM과 머리글을 갖는다", () => {
    const csv = toCsv(all);
    expect(csv.startsWith("\uFEFF파일,")).toBe(true);
    expect(csv.trimEnd().split("\n")).toHaveLength(5);
  });

  it("영문 CSV", () => {
    expect(toCsv(all, "en").split("\n")[0]).toContain("File,Format");
  });

  it("용량 표기", () => {
    expect(formatBytes(68497)).toBe("67 KB");
    expect(formatBytes(2 * 1024 * 1024)).toBe("2.0 MB");
  });

  it("버전·규칙 날짜", () => {
    expect(VERSION).toBe("1.0.0");
    expect(RULE_DATE).toBe("2026-12-09");
  });
});
