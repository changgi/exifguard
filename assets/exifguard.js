/*!
 * exifguard.js — 사진 파일에 남은 메타데이터(위치·촬영시각·기기·작성자)를 읽어
 * 공개 전에 지워야 할 것을 가리고, 지운 사본을 만든다.
 *
 * 판정 축(100점)
 *   위치 30 · 신원 25 · 시각 20 · 정리 25
 *
 * JPEG(APP1 Exif·XMP, APP13 IPTC)·PNG(eXIf·tEXt)·WebP(EXIF·XMP)·TIFF를 직접 읽는다.
 * 외부 라이브러리 0, 네트워크 0. 파일은 브라우저를 떠나지 않는다.
 */

export const VERSION = '1.0.0';
export const RULE_DATE = '2026-12-09';

const dec = new TextDecoder('utf-8');

/* ── 바이트 도우미 ─────────────────────────────────────────── */

const ascii = (u8, start, end) => {
  let s = '';
  for (let i = start; i < end && i < u8.length; i++) {
    const c = u8[i];
    if (c === 0) break;
    s += String.fromCharCode(c);
  }
  return s.replace(/\0+$/, '').trim();
};

/** Exif 문자열은 UTF-8로 적힌 경우가 많다(한글 작성자·저작권). 구조 판독은 ascii()로 한다. */
const utf8 = (u8, start, end) => {
  const slice = u8.subarray(Math.max(0, start), Math.min(end, u8.length));
  const s = dec.decode(slice);
  const cut = s.indexOf('\0');
  return (cut >= 0 ? s.slice(0, cut) : s).trim();
};

const ratio = (n, d) => (d ? n / d : 0);

const pad2 = (n) => String(n).padStart(2, '0');

/* ── TIFF(Exif) 읽기 ──────────────────────────────────────── */

const TAG = {
  make: 0x010f, model: 0x0110, orientation: 0x0112, software: 0x0131,
  datetime: 0x0132, artist: 0x013b, copyright: 0x8298, exifIfd: 0x8769, gpsIfd: 0x8825,
  dateOriginal: 0x9003, dateDigitized: 0x9004, userComment: 0x9286,
  bodySerial: 0xa431, ownerName: 0xa430, lensSerial: 0xa435, lens: 0xa434,
  imageDescription: 0x010e,
};

const GPS_TAG = {
  latRef: 1, lat: 2, lonRef: 3, lon: 4, altRef: 5, alt: 6, timeStamp: 7, dateStamp: 29,
};

export function parseTiff(u8, start, end) {
  const view = new DataView(u8.buffer, u8.byteOffset + start, end - start);
  if (view.byteLength < 8) return null;
  const bom = view.getUint16(0, false);
  let le;
  if (bom === 0x4949) le = true;
  else if (bom === 0x4d4d) le = false;
  else return null;
  const magic = view.getUint16(2, le);
  if (magic !== 42) return null;

  const typeSize = { 1: 1, 2: 1, 3: 2, 4: 4, 5: 8, 6: 1, 7: 1, 8: 2, 9: 4, 10: 8, 11: 4, 12: 8 };
  const readValue = (type, count, entryOff) => {
    const size = (typeSize[type] || 1) * count;
    const dataOff = size <= 4 ? entryOff + 8 : view.getUint32(entryOff + 8, le);
    if (dataOff < 0 || dataOff + size > view.byteLength) return null;
    if (type === 2) return utf8(u8, start + dataOff, start + Math.min(dataOff + size, view.byteLength));
    if (type === 1 || type === 7) return view.getUint8(dataOff);
    if (type === 3) return view.getUint16(dataOff, le);
    if (type === 4) return view.getUint32(dataOff, le);
    if (type === 9) return view.getInt32(dataOff, le);
    if (type === 5 || type === 10) {
      const out = [];
      for (let k = 0; k < Math.min(count, 8); k++) {
        const o = dataOff + k * 8;
        if (o + 8 > view.byteLength) break;
        const n = type === 5 ? view.getUint32(o, le) : view.getInt32(o, le);
        const d = type === 5 ? view.getUint32(o + 4, le) : view.getInt32(o + 4, le);
        out.push(ratio(n, d));
      }
      return out;
    }
    return null;
  };

  const readIfd = (offset) => {
    const tags = new Map();
    if (offset + 2 > view.byteLength) return { tags, next: 0 };
    const count = view.getUint16(offset, le);
    for (let i = 0; i < count; i++) {
      const e = offset + 2 + i * 12;
      if (e + 12 > view.byteLength) break;
      const tag = view.getUint16(e, le);
      const type = view.getUint16(e + 2, le);
      const n = view.getUint32(e + 4, le);
      const v = readValue(type, n, e);
      if (v != null) tags.set(tag, v);
    }
    const next = offset + 2 + count * 12 + 4 <= view.byteLength ? view.getUint32(offset + 2 + count * 12, le) : 0;
    return { tags, next };
  };

  const ifd0Off = view.getUint32(4, le);
  const ifd0 = readIfd(ifd0Off);
  let exif = new Map();
  let gps = new Map();
  if (ifd0.tags.has(TAG.exifIfd)) {
    const off = Number(ifd0.tags.get(TAG.exifIfd));
    if (off > 0 && off < view.byteLength) exif = readIfd(off).tags;
  }
  if (ifd0.tags.has(TAG.gpsIfd)) {
    const off = Number(ifd0.tags.get(TAG.gpsIfd));
    if (off > 0 && off < view.byteLength) gps = readIfd(off).tags;
  }
  const hasThumb = Boolean(ifd0.next && ifd0.next + 2 < view.byteLength);

  const gpsOut = (() => {
    const lat = gps.get(GPS_TAG.lat);
    const lon = gps.get(GPS_TAG.lon);
    if (!Array.isArray(lat) || !Array.isArray(lon) || lat.length < 3 || lon.length < 3) return null;
    if (!lat[0] && !lon[0]) return null;
    const toDeg = (a) => a[0] + a[1] / 60 + a[2] / 3600;
    let la = toDeg(lat);
    let lo = toDeg(lon);
    if (String(gps.get(GPS_TAG.latRef) || '').toUpperCase().startsWith('S')) la = -la;
    if (String(gps.get(GPS_TAG.lonRef) || '').toUpperCase().startsWith('W')) lo = -lo;
    return { lat: Number(la.toFixed(6)), lon: Number(lo.toFixed(6)) };
  })();

  const str = (m, k) => {
    const v = m.get(TAG[k]);
    return typeof v === 'string' && v ? v : '';
  };

  return {
    make: str(ifd0.tags, 'make'),
    model: str(ifd0.tags, 'model'),
    software: str(ifd0.tags, 'software'),
    artist: str(ifd0.tags, 'artist'),
    copyright: str(ifd0.tags, 'copyright'),
    description: str(ifd0.tags, 'imageDescription'),
    datetime: str(ifd0.tags, 'datetime'),
    taken: str(exif, 'dateOriginal') || str(exif, 'dateDigitized') || str(ifd0.tags, 'datetime'),
    serial: str(exif, 'bodySerial'),
    owner: str(exif, 'ownerName'),
    lensSerial: str(exif, 'lensSerial'),
    lens: str(exif, 'lens'),
    gps: gpsOut,
    thumbnail: hasThumb,
  };
}

/* ── XMP·IPTC ─────────────────────────────────────────────── */

function readXmp(text) {
  const pick = (re) => {
    const m = text.match(re);
    return m ? m[1].trim() : '';
  };
  return {
    creator: pick(/<dc:creator>[\s\S]*?<rdf:li[^>]*>([\s\S]*?)<\/rdf:li>/i) || pick(/dc:creator="([^"]+)"/i),
    tool: pick(/<xmp:CreatorTool>([\s\S]*?)<\/xmp:CreatorTool>/i) || pick(/xmp:CreatorTool="([^"]+)"/i),
    city: pick(/<photoshop:City>([\s\S]*?)<\/photoshop:City>/i) || pick(/photoshop:City="([^"]+)"/i),
    country: pick(/<photoshop:Country>([\s\S]*?)<\/photoshop:Country>/i) || pick(/photoshop:Country="([^"]+)"/i),
    location: pick(/<Iptc4xmpCore:Location>([\s\S]*?)<\/Iptc4xmpCore:Location>/i),
    make: pick(/<tiff:Make>([\s\S]*?)<\/tiff:Make>/i),
    model: pick(/<tiff:Model>([\s\S]*?)<\/tiff:Model>/i),
  };
}

function readIptc(u8, start, end) {
  const out = { byline: '', city: '', copyright: '', caption: '' };
  const s = ascii(u8, start, Math.min(end, start + 4096));
  const marker = '8BIM';
  let i = s.indexOf(marker);
  while (i >= 0 && i + 12 < s.length) {
    const id = s.slice(i + 4, i + 8);
    if (id === '0404') {
      for (const [key, re] of [['byline', /[\x1c]0250(.+?)(?=[\x1c]|$)/s], ['city', /[\x1c]02Z?(.{1,3}?)(?=[\x1c]|$)/s], ['copyright', /[\x1c]02t(.+?)(?=[\x1c]|$)/s], ['caption', /[\x1c]02x(.+?)(?=[\x1c]|$)/s]]) {
        const m = s.slice(i).match(re);
        if (m) out[key] = m[1].replace(/\0/g, '').trim();
      }
    }
    i = s.indexOf(marker, i + 4);
  }
  return out;
}

/* ── 형식별 읽기 ──────────────────────────────────────────── */

export function sniff(u8) {
  if (u8.length >= 3 && u8[0] === 0xff && u8[1] === 0xd8) return 'jpeg';
  if (u8.length >= 8 && u8[0] === 0x89 && u8[1] === 0x50 && u8[2] === 0x4e && u8[3] === 0x47) return 'png';
  if (u8.length >= 12 && ascii(u8, 0, 4) === 'RIFF' && ascii(u8, 8, 12) === 'WEBP') return 'webp';
  if (u8.length >= 4 && (u8[0] === 0x49 && u8[1] === 0x49 || u8[0] === 0x4d && u8[1] === 0x4d) && (u8[2] === 42 || u8[2] === 0)) return 'tiff';
  if (u8.length >= 12 && ascii(u8, 4, 8) === 'ftyp') {
    const brand = ascii(u8, 8, 12).toLowerCase();
    if (['heic', 'heix', 'hevc', 'hevx', 'mif1', 'msf1', 'avif'].includes(brand)) return 'heif';
  }
  return 'unknown';
}

function readJpeg(u8) {
  const meta = { width: null, height: null, hasICC: false };
  const extra = { xmp: null, iptc: null, comment: '' };
  let i = 2;
  while (i < u8.length - 1) {
    if (u8[i] !== 0xff) { i += 1; continue; }
    const marker = u8[i + 1];
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) { i += 2; continue; }
    if (marker === 0xd9) break;
    const len = (u8[i + 2] << 8) | u8[i + 3];
    const p = i + 4;
    const end = i + 2 + len;
    if (marker === 0xe1) {
      const head = ascii(u8, p, p + 6);
      if (head.startsWith('Exif')) {
        const t = parseTiff(u8, p + 6, end);
        if (t) Object.assign(meta, t);
      } else if (ascii(u8, p, p + 29).startsWith('http://ns.adobe.com/xap/1.0/')) {
        extra.xmp = readXmp(dec.decode(u8.subarray(p + 29, end)));
      }
    } else if (marker === 0xe2) {
      if (ascii(u8, p, p + 12).startsWith('ICC_PROFILE')) meta.hasICC = true;
    } else if (marker === 0xed) {
      extra.iptc = readIptc(u8, p, end);
    } else if (marker === 0xfe) {
      extra.comment = dec.decode(u8.subarray(p, end)).replace(/\0/g, '').trim();
    }
    if (marker >= 0xc0 && marker <= 0xcf && marker !== 0xc4 && marker !== 0xc8 && marker !== 0xcc) {
      meta.height = (u8[p + 1] << 8) | u8[p + 2];
      meta.width = (u8[p + 3] << 8) | u8[p + 4];
    }
    if (marker === 0xda) break;
    i = end;
  }
  return { meta, extra };
}

function readPng(u8) {
  const meta = { width: null, height: null, hasICC: false };
  const extra = { xmp: null, iptc: null, text: {} };
  const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let i = 8;
  while (i + 12 <= u8.length) {
    const len = view.getUint32(i, false);
    const type = ascii(u8, i + 4, i + 8);
    const p = i + 8;
    const end = p + len;
    if (end > u8.length) break;
    if (type === 'IHDR') {
      meta.width = view.getUint32(p, false);
      meta.height = view.getUint32(p + 4, false);
    } else if (type === 'eXIf') {
      const t = parseTiff(u8, p, end);
      if (t) Object.assign(meta, t);
    } else if (type === 'iCCP') {
      meta.hasICC = true;
    } else if (type === 'tEXt') {
      const raw = dec.decode(u8.subarray(p, end));
      const nul = raw.indexOf('\0');
      if (nul > 0) extra.text[raw.slice(0, nul)] = raw.slice(nul + 1).trim();
    } else if (type === 'iTXt') {
      const raw = dec.decode(u8.subarray(p, end));
      const parts = raw.split('\0');
      if (parts.length >= 5) extra.text[parts[0]] = parts.slice(4).join(' ').trim();
    } else if (type === 'zTXt') {
      const raw = dec.decode(u8.subarray(p, end));
      const nul = raw.indexOf('\0');
      if (nul > 0) extra.text[raw.slice(0, nul)] = '(압축된 텍스트)';
    } else if (type === 'IEND') break;
    i = end + 4;
  }
  return { meta, extra };
}

function readWebp(u8) {
  const meta = { width: null, height: null, hasICC: false };
  const extra = { xmp: null, iptc: null };
  const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  let i = 12;
  while (i + 8 <= u8.length) {
    const type = ascii(u8, i, i + 4);
    const len = view.getUint32(i + 4, true);
    const p = i + 8;
    const end = Math.min(p + len, u8.length);
    if (type === 'VP8X') {
      meta.width = 1 + (u8[p + 4] | (u8[p + 5] << 8) | (u8[p + 6] << 16));
      meta.height = 1 + (u8[p + 7] | (u8[p + 8] << 8) | (u8[p + 9] << 16));
    } else if (type === 'VP8 ') {
      if (u8[p + 3] === 0x9d && u8[p + 4] === 0x01 && u8[p + 5] === 0x2a) {
        meta.width = (u8[p + 6] | (u8[p + 7] << 8)) & 0x3fff;
        meta.height = (u8[p + 8] | (u8[p + 9] << 8)) & 0x3fff;
      }
    } else if (type === 'VP8L') {
      const bits = u8[p + 1] | (u8[p + 2] << 8) | (u8[p + 3] << 16) | (u8[p + 4] << 24);
      meta.width = (bits & 0x3fff) + 1;
      meta.height = ((bits >> 14) & 0x3fff) + 1;
    } else if (type === 'EXIF') {
      const s = ascii(u8, p, p + 6).startsWith('Exif') ? p + 6 : p;
      const t = parseTiff(u8, s, end);
      if (t) Object.assign(meta, t);
    } else if (type === 'XMP ') {
      extra.xmp = readXmp(dec.decode(u8.subarray(p, end)));
    } else if (type === 'ICCP') {
      meta.hasICC = true;
    }
    i = p + len + (len % 2);
  }
  return { meta, extra };
}

function readTiffFile(u8) {
  const t = parseTiff(u8, 0, u8.length);
  return { meta: t || { width: null, height: null }, extra: { xmp: null, iptc: null } };
}

/* ── 한 파일 읽기 ─────────────────────────────────────────── */

const DATE_RE = /(\d{4})[:\-](\d{2})[:\-](\d{2})[ T](\d{2}):(\d{2}):(\d{2})/;

export function normalizeDate(v) {
  const s = String(v || '');
  const m = s.match(DATE_RE);
  if (!m) return '';
  const [, y, mo, d, h, mi, se] = m;
  return `${y}-${mo}-${d} ${h}:${mi}:${se}`;
}

export function inspect(bytes, name = '', type = '') {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  const format = sniff(u8);
  if (format === 'heif') {
    return { ok: false, code: 'heif', format: 'HEIF', name, size: u8.length, type };
  }
  if (format === 'unknown') {
    return { ok: false, code: 'unknown', format: '?', name, size: u8.length, type };
  }
  const read = format === 'jpeg' ? readJpeg : format === 'png' ? readPng : format === 'webp' ? readWebp : readTiffFile;
  let res;
  try {
    res = read(u8);
  } catch (e) {
    return { ok: false, code: 'error', format: format.toUpperCase(), name, size: u8.length, type };
  }
  const m = res.meta || {};
  const extra = res.extra || {};
  const xmp = extra.xmp || {};
  const iptc = extra.iptc || {};
  const text = extra.text || {};

  const taken = normalizeDate(m.taken || m.datetime || text['Creation Time'] || text['creation_time'] || '');
  const gps = m.gps || null;
  const make = m.make || xmp.make || '';
  const model = m.model || xmp.model || '';
  const artist = m.artist || xmp.creator || iptc.byline || text['Author'] || text['Artist'] || '';
  const owner = m.owner || '';
  const serial = m.serial || m.lensSerial || '';
  const software = m.software || xmp.tool || extra.comment || '';
  const copyright = m.copyright || iptc.copyright || '';
  const city = xmp.city || iptc.city || '';
  const country = xmp.country || '';
  const locationText = xmp.location || '';
  const description = m.description || text['Description'] || text['Comment'] || '';
  const thumbnail = Boolean(m.thumbnail);

  const found = [];
  if (gps) found.push('gps');
  if (serial) found.push('serial');
  if (owner || artist) found.push('owner');
  if (copyright) found.push('copyright');
  if (taken) found.push('taken');
  if (make || model) found.push('device');
  if (software) found.push('software');
  if (thumbnail) found.push('thumbnail');
  if (city || country || locationText) found.push('place');
  if (description) found.push('description');

  return {
    ok: true,
    code: 'ok',
    name,
    type,
    size: u8.length,
    format: format === 'jpeg' ? 'JPEG' : format === 'png' ? 'PNG' : format === 'webp' ? 'WebP' : 'TIFF',
    width: m.width || null,
    height: m.height || null,
    hasICC: Boolean(m.hasICC),
    gps,
    taken,
    make,
    model,
    artist,
    owner,
    serial,
    software,
    copyright,
    city,
    country,
    locationText,
    description,
    thumbnail,
    found,
    hasAny: found.length > 0,
  };
}

/* ── 지우기 ───────────────────────────────────────────────── */

/** APP1(Exif·XMP)·APP13(IPTC)·COM을 뺀 JPEG. 다시 압축하지 않으므로 화소는 그대로다. */
export function stripJpeg(u8) {
  const out = [];
  out.push(u8[0], u8[1]);
  let i = 2;
  while (i < u8.length - 1) {
    if (u8[i] !== 0xff) { i += 1; continue; }
    const marker = u8[i + 1];
    if (marker === 0xda) { // SOS — 이후는 그대로 복사
      for (let k = i; k < u8.length; k++) out.push(u8[k]);
      break;
    }
    if (marker === 0xd8 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd7)) {
      out.push(u8[i], u8[i + 1]);
      i += 2;
      continue;
    }
    if (marker === 0xd9) { out.push(0xff, 0xd9); break; }
    const len = (u8[i + 2] << 8) | u8[i + 3];
    const end = i + 2 + len;
    const head = ascii(u8, i + 4, i + 10);
    const drop = marker === 0xed || marker === 0xfe
      || (marker === 0xe1 && (head.startsWith('Exif') || ascii(u8, i + 4, i + 33).startsWith('http://ns.adobe.com/xap/1.0/')));
    if (!drop) for (let k = i; k < end; k++) out.push(u8[k]);
    i = end;
  }
  return new Uint8Array(out);
}

export function stripPng(u8) {
  const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const out = [];
  for (let k = 0; k < 8; k++) out.push(u8[k]);
  let i = 8;
  const drop = new Set(['eXIf', 'tEXt', 'iTXt', 'zTXt']);
  while (i + 12 <= u8.length) {
    const len = view.getUint32(i, false);
    const type = ascii(u8, i + 4, i + 8);
    const end = i + 12 + len;
    if (end > u8.length + 4) break;
    if (!drop.has(type)) for (let k = i; k < Math.min(end, u8.length); k++) out.push(u8[k]);
    if (type === 'IEND') break;
    i = end;
  }
  return new Uint8Array(out);
}

export function stripWebp(u8) {
  const view = new DataView(u8.buffer, u8.byteOffset, u8.byteLength);
  const body = [];
  let i = 12;
  while (i + 8 <= u8.length) {
    const type = ascii(u8, i, i + 4);
    const len = view.getUint32(i + 4, true);
    const end = Math.min(i + 8 + len + (len % 2), u8.length);
    if (type !== 'EXIF' && type !== 'XMP ') {
      const copy = u8.subarray(i, end);
      if (type === 'VP8X' && len >= 6) {
        const chunk = new Uint8Array(copy);
        chunk[8] &= 0x03; // EXIF·XMP 플래그를 끈다
        body.push(chunk);
      } else {
        body.push(copy);
      }
    }
    i = end;
  }
  const total = body.reduce((s, c) => s + c.length, 0);
  const head = new Uint8Array(12);
  head.set([0x52, 0x49, 0x46, 0x46], 0);
  const size = total + 4;
  head[4] = size & 0xff; head[5] = (size >> 8) & 0xff; head[6] = (size >> 16) & 0xff; head[7] = (size >> 24) & 0xff;
  head.set([0x57, 0x45, 0x42, 0x50], 8);
  const out = new Uint8Array(12 + total);
  out.set(head, 0);
  let off = 12;
  for (const c of body) { out.set(c, off); off += c.length; }
  return out;
}

export function strip(bytes, format) {
  const u8 = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
  if (format === 'JPEG') return stripJpeg(u8);
  if (format === 'PNG') return stripPng(u8);
  if (format === 'WebP') return stripWebp(u8);
  return null;
}

/* ── 판정 ─────────────────────────────────────────────────── */

function gradeFor(score) {
  if (score >= 95) return 'A+';
  if (score >= 90) return 'A';
  if (score >= 85) return 'B+';
  if (score >= 80) return 'B';
  if (score >= 70) return 'C';
  if (score >= 60) return 'D';
  return 'F';
}

const AXIS_MAX = { location: 30, identity: 25, time: 20, hygiene: 25 };

export function analyze(files = []) {
  const total = files.length;
  if (!total) return { ok: false };
  const share = (pred) => files.filter(pred).length / total;
  const gpsShare = share((f) => f.ok && f.gps);
  const serialShare = share((f) => f.ok && (f.serial || f.owner || f.artist));
  const deviceShare = share((f) => f.ok && (f.make || f.model) && !(f.serial || f.owner || f.artist));
  const takenShare = share((f) => f.ok && f.taken);
  const softShare = share((f) => f.ok && f.software);
  const thumbShare = share((f) => f.ok && f.thumbnail);
  const badShare = share((f) => !f.ok);
  const textShare = share((f) => f.ok && f.found.includes('description') && !f.taken);
  const placeShare = share((f) => f.ok && (f.city || f.country || f.locationText));

  const axes = {
    location: Math.round(30 * (1 - Math.min(1, gpsShare + placeShare * 0.5)) * 10) / 10,
    identity: Math.round(25 * (1 - Math.min(1, serialShare + deviceShare * 0.35)) * 10) / 10,
    time: Math.round(20 * (1 - Math.min(1, takenShare * 0.8 + softShare * 0.2)) * 10) / 10,
    hygiene: Math.max(0, Math.round((25 - thumbShare * 8 - softShare * 6 - badShare * 8 - textShare * 4) * 10) / 10),
  };
  // 위험한 쪽이 0에 닿으면 그 축이 병목이 되도록, 위치·신원은 내림 처리한다.
  const score = Math.round((axes.location + axes.identity + axes.time + axes.hygiene) * 10) / 10;

  const findings = [];
  const push = (code, severity, list, data = {}) => {
    if (!list.length) return;
    findings.push({ code, severity, files: list.map((f) => f.name).slice(0, 40), data: { n: list.length, ...data } });
  };
  push('gps', 'high', files.filter((f) => f.ok && f.gps), {
    points: files.filter((f) => f.ok && f.gps).map((f) => `${f.gps.lat.toFixed(4)}, ${f.gps.lon.toFixed(4)}`).slice(0, 4),
  });
  push('serial', 'high', files.filter((f) => f.ok && f.serial), {
    names: files.filter((f) => f.ok && f.serial).map((f) => f.serial).slice(0, 4),
  });
  push('owner', 'high', files.filter((f) => f.ok && (f.owner || f.artist)), {
    names: files.filter((f) => f.ok && (f.owner || f.artist)).map((f) => f.owner || f.artist).slice(0, 4),
  });
  push('place', 'med', files.filter((f) => f.ok && (f.city || f.country || f.locationText)), {
    names: files.filter((f) => f.ok && (f.city || f.country || f.locationText)).map((f) => [f.city, f.country, f.locationText].filter(Boolean).join(' · ')).slice(0, 4),
  });
  push('taken', 'med', files.filter((f) => f.ok && f.taken), {
    names: files.filter((f) => f.ok && f.taken).map((f) => f.taken).slice(0, 4),
  });
  push('software', 'med', files.filter((f) => f.ok && f.software), {
    names: files.filter((f) => f.ok && f.software).map((f) => f.software).slice(0, 4),
  });
  push('thumbnail', 'med', files.filter((f) => f.ok && f.thumbnail), {});
  push('device', 'low', files.filter((f) => f.ok && (f.make || f.model)), {
    names: files.filter((f) => f.ok && (f.make || f.model)).map((f) => `${f.make} ${f.model}`.trim()).slice(0, 4),
  });
  push('heif', 'med', files.filter((f) => !f.ok && f.code === 'heif'), {});
  push('unreadable', 'med', files.filter((f) => !f.ok && f.code !== 'heif'), {});
  push('no_meta', 'low', files.filter((f) => f.ok && !f.hasAny), {});

  return {
    ok: true,
    files,
    axes,
    score,
    grade: gradeFor(score),
    band: score >= 92 ? 'clean' : score >= 60 ? 'partial' : 'exposed',
    findings,
    stats: {
      files: total,
      withGps: files.filter((f) => f.ok && f.gps).length,
      withIdentity: files.filter((f) => f.ok && (f.serial || f.owner || f.artist)).length,
      withTime: files.filter((f) => f.ok && f.taken).length,
      withDevice: files.filter((f) => f.ok && (f.make || f.model)).length,
      withSoftware: files.filter((f) => f.ok && f.software).length,
      withThumbnail: files.filter((f) => f.ok && f.thumbnail).length,
      clean: files.filter((f) => f.ok && !f.hasAny).length,
      unreadable: files.filter((f) => !f.ok).length,
      bytes: files.reduce((s, f) => s + (f.size || 0), 0),
      ruleDate: RULE_DATE,
    },
  };
}

export function toCsv(result, lang = 'ko') {
  const en = lang === 'en';
  const head = en
    ? ['File', 'Format', 'Pixels', 'Size', 'Location', 'Taken', 'Device', 'Serial', 'Author', 'Software', 'Verdict']
    : ['파일', '형식', '크기(px)', '용량', '위치', '촬영시각', '기기', '일련번호', '작성자', '소프트웨어', '판정'];
  const esc = (v) => `"${String(v == null ? '' : v).replace(/"/g, '""')}"`;
  const verdict = (f) => (!f.ok ? (en ? 'unreadable' : '읽지 못함') : f.gps || f.serial || f.owner ? (en ? 'exposed' : '노출') : f.hasAny ? (en ? 'traces' : '흔적') : (en ? 'clean' : '깨끗'));
  const lines = [head.join(',')];
  for (const f of result.files) {
    lines.push([
      f.name, f.format, f.width && f.height ? `${f.width}×${f.height}` : '',
      Math.round((f.size || 0) / 1024), f.gps ? `${f.gps.lat.toFixed(4)}, ${f.gps.lon.toFixed(4)}` : '',
      f.taken || '', [f.make, f.model].filter(Boolean).join(' '), f.serial || '',
      f.owner || f.artist || '', f.software || '', verdict(f),
    ].map(esc).join(','));
  }
  return '\uFEFF' + lines.join('\n') + '\n';
}

export const formatBytes = (n) => (n >= 1024 * 1024 ? `${(n / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`);
