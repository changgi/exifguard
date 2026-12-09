/*!
 * app.js — Exifguard 화면. 판독은 exifguard.js, 이 파일은 입력·그리기·내려받기만 한다.
 */
import { inspect, analyze, strip, toCsv, formatBytes, VERSION, RULE_DATE } from "./exifguard.js";

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const EN = document.documentElement.lang === "en";
const NF = new Intl.NumberFormat(EN ? "en-US" : "ko-KR");
const plural = (n, word) => `${NF.format(n)} ${word}${n === 1 ? "" : "s"}`;

const AXES = [
  { key: "location", max: 30 },
  { key: "identity", max: 25 },
  { key: "time", max: 20 },
  { key: "hygiene", max: 25 },
];

const SAMPLES_BUSY = EN
  ? ["sample-gps-en.jpg", "sample-date.jpg", "sample-text-en.png", "sample-clean.jpg"]
  : ["sample-gps.jpg", "sample-date.jpg", "sample-text.png", "sample-clean.jpg"];
const SAMPLES_CLEAN = ["sample-clean.jpg"];

const T = {
  ko: {
    ready: (s) => `${NF.format(s.files)}장 · 위치 ${NF.format(s.withGps)} · 신원 ${NF.format(s.withIdentity)} · 시각 ${NF.format(s.withTime)} · 깨끗 ${NF.format(s.clean)}`,
    empty: "사진을 기다리는 중입니다.",
    noFiles: "판정할 사진이 없습니다.",
    noFilesShort: "사진이 없습니다.",
    band: {
      clean: "이대로 올려도 됨 — 남은 것은 화면에 찍힌 것",
      partial: "절반쯤 남음 — 위치와 일련번호부터",
      exposed: "그대로 올리면 드러남 — 위치부터 지우세요",
    },
    scoreNote: (v) => `규칙 ${v}`,
    axesNote: (p) => `${p} / 4 축`,
    sev: { high: "높음", med: "보통", low: "낮음" },
    noFindings: "남은 값을 찾지 못했습니다. 화면에 찍힌 얼굴·간판·차량번호는 따로 가려야 합니다.",
    axes: { location: "위치", identity: "신원", time: "시각", hygiene: "정리" },
    code: {
      gps: {
        title: (d) => `위치 좌표가 남은 사진 ${NF.format(d.n)}장`,
        text: (d) => `${(d.points || []).join(" · ")} — 이 좌표는 집 주소만큼 좁습니다. 촬영시각과 함께 있으면 “누가 언제 어디에 있었는지”가 됩니다.`,
      },
      serial: {
        title: (d) => `기기 일련번호가 남은 사진 ${NF.format(d.n)}장`,
        text: (d) => `${(d.names || []).join(", ")} — 다른 사진과 이 사진을 같은 기기로 묶는 열쇠입니다.`,
      },
      owner: {
        title: (d) => `작성자·소유자 이름이 남은 사진 ${NF.format(d.n)}장`,
        text: (d) => `${(d.names || []).join(", ")} — 이름이 지워져도 일련번호·촬영시각으로 다시 이어집니다. 함께 지우세요.`,
      },
      place: {
        title: (d) => `장소 이름이 적힌 사진 ${NF.format(d.n)}장`,
        text: (d) => `${(d.names || []).join(", ")} — 좌표는 없어도 도시·장소가 글자로 남아 있습니다.`,
      },
      taken: {
        title: (d) => `촬영시각이 남은 사진 ${NF.format(d.n)}장`,
        text: (d) => `${(d.names || []).join(", ")} — 시각은 위치·일련번호와 겹칠 때 가장 위험합니다.`,
      },
      software: {
        title: (d) => `편집 프로그램이 적힌 사진 ${NF.format(d.n)}장`,
        text: (d) => `${(d.names || []).join(", ")} — 어떤 도구로 고쳤는지가 드러납니다. “무보정”이라는 주장과 어긋날 수 있습니다.`,
      },
      thumbnail: {
        title: (d) => `내장 미리보기가 남은 사진 ${NF.format(d.n)}장`,
        text: () => "원본을 자르기 전의 장면이 미리보기에 남아 있을 수 있습니다. 잘라서 지운 것이 사진 안에 남습니다.",
      },
      device: {
        title: (d) => `기기 제조사·모델이 적힌 사진 ${NF.format(d.n)}장`,
        text: (d) => `${(d.names || []).join(", ")} — 기기 종류만으로도 누구인지 좁힐 수 있습니다.`,
      },
      heif: {
        title: (d) => `읽지 못한 HEIC·AVIF 사진 ${NF.format(d.n)}장`,
        text: () => "아이폰 기본 형식은 아직 읽지 못합니다. 사진 앱에서 JPEG로 내보낸 뒤 다시 넣어 주세요.",
      },
      unreadable: {
        title: (d) => `열지 못한 파일 ${NF.format(d.n)}장`,
        text: () => "사진이 아니거나 파일이 잘렸습니다. 다른 사본으로 다시 시도해 보세요.",
      },
      no_meta: {
        title: (d) => `메타데이터가 없는 사진 ${NF.format(d.n)}장`,
        text: () => "지울 값이 없습니다. 다만 화면에 찍힌 얼굴·간판·번호판은 메타데이터와 별개입니다.",
      },
    },
    fixLost: (v) => `−${v.toFixed(1)}점`,
    fixEmpty: "잃은 점수가 없습니다. 남은 것은 화면에 찍힌 것을 사람이 보는 몫입니다.",
    fixNote: (n) => `확인 ${NF.format(n)}건`,
    next: {
      location: "위치 좌표를 지우세요. 정리본을 내려받으면 Exif·XMP·IPTC 구간이 함께 빠집니다.",
      identity: "일련번호·소유자·작성자를 지우세요. 이름을 지우고 일련번호를 남기면 다시 이어집니다.",
      time: "촬영시각과 편집 프로그램을 지우세요. 공개용 사본에는 촬영일만 남기는 것도 방법입니다.",
      hygiene: "내장 미리보기와 읽지 못한 형식을 정리하세요. HEIC는 JPEG로 내보낸 뒤 확인하세요.",
    },
    chip: { exposed: "노출", traces: "흔적", clean: "깨끗", bad: "읽지 못함" },
    table: { empty: "사진이 없습니다.", more: (n) => `외 ${NF.format(n)}장`, none: "—" },
    kv: {
      gps: "위치", taken: "촬영시각", device: "기기", serial: "일련번호", owner: "작성자",
      copyright: "저작권", software: "소프트웨어", place: "장소", description: "설명", none: "남은 값 없음",
    },
    detail: { note: (n) => `${NF.format(n)}장`, strip: "정리본", fail: "읽지 못함", size: "용량" },
    masked: "값을 가렸습니다.",
    unmasked: "값을 보입니다.",
    stripOne: (n) => `${n}을 내려받았습니다.`,
    stripNone: "지울 값이 있는 사진이 없습니다.",
    stripFail: "이 형식은 정리본을 만들지 않습니다.",
    stripAll: (n) => `정리본 ${NF.format(n)}장을 내려받았습니다.`,
    report: (r) => {
      const S = r.stats;
      const L = [];
      L.push(`${NF.format(S.files)}장을 읽어 위치 ${NF.format(S.withGps)}장, 일련번호·작성자 ${NF.format(S.withIdentity)}장, 촬영시각 ${NF.format(S.withTime)}장, 기기 정보 ${NF.format(S.withDevice)}장을 찾았습니다. 메타데이터가 없는 사진은 ${NF.format(S.clean)}장입니다.`);
      L.push(`전체 용량은 ${formatBytes(S.bytes)}이고, 읽지 못한 파일은 ${NF.format(S.unreadable)}장입니다.`);
      L.push(`판정은 ${r.score.toFixed(1)}점 ${r.grade}이며, 네 축은 위치 ${r.axes.location}/30 · 신원 ${r.axes.identity}/25 · 시각 ${r.axes.time}/20 · 정리 ${r.axes.hygiene}/25입니다.`);
      L.push("위치는 좌표를 지도로 열지 않고 숫자로만 적었고, 정리본은 화소를 다시 압축하지 않고 메타데이터 구간만 덜어 냈습니다.");
      L.push("이 판정은 파일에 적힌 값만 봅니다. 화면에 찍힌 얼굴·간판·번호판, 촬영 뒤 서비스가 붙인 값, HEIC·AVIF의 메타데이터는 다루지 못합니다.");
      return L;
    },
    copied: "복사했습니다.",
    copyFail: "복사하지 못했습니다. 문장을 직접 선택해 주세요.",
    savedMd: "Markdown을 저장했습니다.",
    savedCsv: "CSV를 저장했습니다.",
    bigFile: "20MB보다 큰 파일은 넣지 마세요.",
    fileError: "파일을 읽지 못했습니다.",
    sampleFail: "표본을 불러오지 못했습니다.",
  },
  en: {
    ready: (s) => `${NF.format(s.files)} photos · ${NF.format(s.withGps)} location · ${NF.format(s.withIdentity)} identity · ${NF.format(s.withTime)} time · ${NF.format(s.clean)} clean`,
    empty: "Waiting for photos.",
    noFiles: "No photos to check.",
    noFilesShort: "No photos.",
    band: {
      clean: "Safe to post — what remains is what the picture shows",
      partial: "Half still there — location and serial first",
      exposed: "Visible as it stands — strip the location first",
    },
    scoreNote: (v) => `rules ${v}`,
    axesNote: (p) => `${p} / 4 axes`,
    sev: { high: "High", med: "Medium", low: "Low" },
    noFindings: "Nothing found. Faces, signs and plates shown in the picture still need covering.",
    axes: { location: "Location", identity: "Identity", time: "Time", hygiene: "Cleanliness" },
    code: {
      gps: {
        title: (d) => `GPS coordinates — ${plural(d.n, "photo")}`,
        text: (d) => `${(d.points || []).join(" · ")} — that point is as narrow as a home address. With a timestamp it becomes who was where, when.`,
      },
      serial: {
        title: (d) => `Device serial — ${plural(d.n, "photo")}`,
        text: (d) => `${(d.names || []).join(", ")} — the key that ties this photo to other photos from the same camera.`,
      },
      owner: {
        title: (d) => `Author or owner name — ${plural(d.n, "photo")}`,
        text: (d) => `${(d.names || []).join(", ")} — even with the name gone, serial and time link them again. Remove them together.`,
      },
      place: {
        title: (d) => `Place name — ${plural(d.n, "photo")}`,
        text: (d) => `${(d.names || []).join(", ")} — no coordinates, but the city or location survives as text.`,
      },
      taken: {
        title: (d) => `Capture time — ${plural(d.n, "photo")}`,
        text: (d) => `${(d.names || []).join(", ")} — time is most dangerous when it meets a location or a serial.`,
      },
      software: {
        title: (d) => `Editing software — ${plural(d.n, "photo")}`,
        text: (d) => `${(d.names || []).join(", ")} — which tool touched the file is visible, and may contradict “unretouched”.`,
      },
      thumbnail: {
        title: (d) => `Embedded preview — ${plural(d.n, "photo")}`,
        text: () => "The frame before a crop can survive in the preview. What you cropped out stays inside the file.",
      },
      device: {
        title: (d) => `Camera make and model — ${plural(d.n, "photo")}`,
        text: (d) => `${(d.names || []).join(", ")} — the device alone narrows who it was.`,
      },
      heif: {
        title: (d) => `${NF.format(d.n)} HEIC or AVIF photos not read`,
        text: () => "The iPhone default format is not read yet. Export to JPEG in Photos and try again.",
      },
      unreadable: {
        title: (d) => `${NF.format(d.n)} files could not be opened`,
        text: () => "Not a photo, or truncated. Try another copy.",
      },
      no_meta: {
        title: (d) => `No metadata — ${plural(d.n, "photo")}`,
        text: () => "Nothing to strip. Faces, signs and plates in the picture are a separate matter.",
      },
    },
    fixLost: (v) => `−${v.toFixed(1)} pts`,
    fixEmpty: "No points lost. What remains is for a person to look at what the picture shows.",
    fixNote: (n) => `${NF.format(n)} to check`,
    next: {
      location: "Strip the coordinates. Downloading the clean copy drops the Exif, XMP and IPTC blocks together.",
      identity: "Strip serial, owner and author. Removing the name but keeping the serial links it again.",
      time: "Strip the capture time and the editing software. Keeping only a date on the public copy is one option.",
      hygiene: "Clear the embedded preview and unreadable formats. Export HEIC to JPEG and check again.",
    },
    chip: { exposed: "exposed", traces: "traces", clean: "clean", bad: "unreadable" },
    table: { empty: "No photos.", more: (n) => `+${NF.format(n)}`, none: "—" },
    kv: {
      gps: "Location", taken: "Taken", device: "Device", serial: "Serial", owner: "Author",
      copyright: "Copyright", software: "Software", place: "Place", description: "Description", none: "Nothing left",
    },
    detail: { note: (n) => `${NF.format(n)} photos`, strip: "Clean copy", fail: "Unreadable", size: "Size" },
    masked: "Values hidden.",
    unmasked: "Values shown.",
    stripOne: (n) => `Downloaded ${n}.`,
    stripNone: "No photo has anything to strip.",
    stripFail: "A clean copy is not made for this format.",
    stripAll: (n) => `Downloaded ${NF.format(n)} clean copies.`,
    report: (r) => {
      const S = r.stats;
      const L = [];
      L.push(`${NF.format(S.files)} photos were read: ${NF.format(S.withGps)} carry a location, ${NF.format(S.withIdentity)} a serial or author, ${NF.format(S.withTime)} a capture time, ${NF.format(S.withDevice)} camera details. ${NF.format(S.clean)} carry no metadata at all.`);
      L.push(`The set is ${formatBytes(S.bytes)}; ${NF.format(S.unreadable)} files could not be read.`);
      L.push(`The verdict is ${r.score.toFixed(1)} ${r.grade}: location ${r.axes.location}/30, identity ${r.axes.identity}/25, time ${r.axes.time}/20, cleanliness ${r.axes.hygiene}/25.`);
      L.push("Coordinates are written as numbers, never opened on a map, and a clean copy is made by removing metadata blocks without re-compressing the pixels.");
      L.push("The check sees only values written in the file. Faces, signs and plates in the picture, values added by a service after capture, and HEIC or AVIF metadata are not covered.");
      return L;
    },
    copied: "Copied.",
    copyFail: "Could not copy. Select the text and copy it yourself.",
    savedMd: "Markdown saved.",
    savedCsv: "CSV saved.",
    bigFile: "Do not add files over 20 MB.",
    fileError: "Could not read the file.",
    sampleFail: "Could not load the sample.",
  },
};

const t = T[EN ? "en" : "ko"];
const sevCount = (r, sev) => r.findings.filter((f) => f.severity === sev).length;

let items = [];
let state = null;
let filter = "all";
let masked = false;

function renderEmpty() {
  for (const id of ["#score", "#grade"]) $(id).textContent = "\u2014";
  $("#gate").textContent = t.noFiles;
  $("#gate").dataset.pass = "0";
  for (const id of ["#c-high", "#c-med", "#c-low", "#k-gps", "#k-ident", "#k-time", "#k-clean"]) $(id).textContent = "0";
  $("#k-files").textContent = "\u2014";
  for (const id of ["#axis-bars", "#findings", "#detail", "#fix-cards", "#fix-list", "#report-body"]) $(id).innerHTML = "";
  $("#photo-table tbody").innerHTML = "";
  $("#photos-note").textContent = t.table.none;
  $("#fix-note").textContent = "\u2014";
}

function verdictOf(info) {
  if (!info.ok) return "bad";
  if (info.gps || info.serial || info.owner || info.artist) return "exposed";
  if (info.hasAny) return "traces";
  return "clean";
}

function renderChips() {
  const box = $("#file-list");
  box.innerHTML = "";
  for (const it of items) {
    const li = document.createElement("li");
    li.className = "file-chip";
    li.dataset.v = verdictOf(it.info);
    const img = document.createElement("img");
    img.width = 74;
    img.height = 52;
    img.alt = EN ? `Preview of ${it.info.name}` : `${it.info.name} 미리보기`;
    img.loading = "lazy";
    if (it.thumb) img.src = it.thumb;
    const body = document.createElement("span");
    body.className = "file-chip__body";
    const name = document.createElement("b");
    name.textContent = it.info.name;
    const meta = document.createElement("span");
    meta.textContent = it.info.ok
      ? `${it.info.format} · ${it.info.width || "?"}×${it.info.height || "?"} · ${formatBytes(it.info.size)}`
      : `${it.info.format} · ${t.detail.fail}`;
    body.append(name, meta);
    li.append(img, body);
    box.appendChild(li);
  }
}

function run() {
  state = items.length ? analyze(items.map((i) => i.info)) : null;
  if (!state) {
    renderEmpty();
    $("#input-status").textContent = t.empty;
    return;
  }
  render();
}

function render() {
  const r = state;
  $("#input-status").textContent = t.ready(r.stats);
  $("#score").textContent = r.score.toFixed(1);
  $("#grade").textContent = r.grade;
  $("#score-note").textContent = t.scoreNote(r.stats.ruleDate);
  const passed = AXES.filter((a) => r.axes[a.key] >= a.max * 0.9).length;
  $("#axes-note").textContent = t.axesNote(passed);
  $("#gate").textContent = t.band[r.band];
  $("#gate").dataset.pass = r.band === "clean" ? "1" : "0";
  $("#c-high").textContent = String(sevCount(r, "high"));
  $("#c-med").textContent = String(sevCount(r, "med"));
  $("#c-low").textContent = String(sevCount(r, "low"));
  $("#k-files").textContent = NF.format(r.stats.files);
  $("#k-gps").textContent = NF.format(r.stats.withGps);
  $("#k-ident").textContent = NF.format(r.stats.withIdentity);
  $("#k-time").textContent = NF.format(r.stats.withTime);
  $("#k-clean").textContent = NF.format(r.stats.clean);

  renderChips();
  renderAxes(r);
  renderFindings(r);
  renderTable(r);
  renderDetail(r);
  renderFixes(r);
  renderReport(r);
}

function renderAxes(r) {
  const box = $("#axis-bars");
  box.innerHTML = "";
  for (const a of AXES) {
    const v = r.axes[a.key];
    const row = document.createElement("div");
    row.className = "axis";
    row.dataset.on = v >= a.max * 0.9 ? "1" : "0";
    const name = document.createElement("span");
    name.className = "axis__name";
    name.textContent = t.axes[a.key];
    const track = document.createElement("span");
    track.className = "axis__track";
    const fill = document.createElement("i");
    fill.style.width = `${Math.max(0, Math.min(100, (v / a.max) * 100))}%`;
    track.appendChild(fill);
    const val = document.createElement("span");
    val.className = "axis__val";
    val.textContent = `${v.toFixed(1)} / ${a.max}`;
    row.append(name, track, val);
    box.appendChild(row);
  }
}

function renderFindings(r) {
  const box = $("#findings");
  box.innerHTML = "";
  const list = r.findings.filter((f) => filter === "all" || f.severity === filter);
  if (!list.length) {
    const li = document.createElement("li");
    li.className = "finding--empty";
    li.textContent = t.noFindings;
    box.appendChild(li);
    return;
  }
  for (const f of list) {
    const c = t.code[f.code] || { title: () => f.code, text: () => "" };
    const li = document.createElement("li");
    li.dataset.sev = f.severity;
    const badge = document.createElement("span");
    badge.className = "sev";
    badge.dataset.sev = f.severity;
    badge.textContent = t.sev[f.severity];
    const body = document.createElement("div");
    body.className = "finding__body";
    const head = document.createElement("div");
    head.className = "finding__head";
    const h = document.createElement("b");
    h.className = "finding__title";
    h.textContent = c.title(f.data);
    head.appendChild(h);
    if (f.files.length) {
      const where = document.createElement("span");
      where.className = "finding__line";
      where.textContent = f.files.slice(0, 3).join(", ") + (f.files.length > 3 ? ` ${t.table.more(f.files.length - 3)}` : "");
      head.appendChild(where);
    }
    const p = document.createElement("p");
    p.className = "finding__text";
    p.textContent = c.text(f.data);
    body.append(head, p);
    li.append(badge, body);
    box.appendChild(li);
  }
}

function renderTable(r) {
  const tb = $("#photo-table tbody");
  tb.innerHTML = "";
  if (!r.files.length) {
    const tr = document.createElement("tr");
    const td = document.createElement("td");
    td.colSpan = 8;
    td.textContent = t.table.empty;
    tr.appendChild(td);
    tb.appendChild(tr);
    return;
  }
  for (const f of r.files) {
    const tr = document.createElement("tr");
    const name = document.createElement("td");
    name.className = "work-title";
    name.textContent = f.name;
    const fmt = document.createElement("td");
    fmt.textContent = f.format;
    const px = document.createElement("td");
    px.className = "num";
    px.textContent = f.ok && f.width ? `${f.width}×${f.height}` : t.table.none;
    const size = document.createElement("td");
    size.className = "num";
    size.textContent = formatBytes(f.size || 0);
    const gps = document.createElement("td");
    gps.className = "num";
    gps.dataset.secret = "1";
    gps.textContent = f.ok && f.gps ? `${f.gps.lat.toFixed(4)}, ${f.gps.lon.toFixed(4)}` : t.table.none;
    const taken = document.createElement("td");
    taken.className = "num";
    taken.dataset.secret = "1";
    taken.textContent = f.ok && f.taken ? f.taken.slice(5, 16) : t.table.none;
    const dev = document.createElement("td");
    dev.textContent = f.ok ? [f.make, f.model].filter(Boolean).join(" ") || t.table.none : t.table.none;
    const st = document.createElement("td");
    const chip = document.createElement("span");
    const v = verdictOf(f);
    chip.className = "chip";
    chip.dataset.state = v === "clean" ? "pass" : v === "bad" ? "fail" : "warn";
    chip.textContent = t.chip[v];
    st.appendChild(chip);
    tr.append(name, fmt, px, size, gps, taken, dev, st);
    tb.appendChild(tr);
  }
  $("#photos-note").textContent = t.detail.note(r.files.length);
}

function kvRow(label, value, secret = true) {
  const row = document.createElement("div");
  row.className = "kv-row";
  const k = document.createElement("span");
  k.className = "kv-row__k";
  k.textContent = label;
  const v = document.createElement("span");
  v.className = "kv-row__v";
  v.textContent = value;
  if (secret) v.dataset.secret = "1";
  row.append(k, v);
  return row;
}

function renderDetail(r) {
  const box = $("#detail");
  box.innerHTML = "";
  for (const it of items) {
    const f = it.info;
    const card = document.createElement("article");
    card.className = "photo-card";
    const head = document.createElement("div");
    head.className = "photo-card__head";
    const img = document.createElement("img");
    img.width = 132;
    img.height = 92;
    img.alt = EN ? `Preview of ${f.name}` : `${f.name} 미리보기`;
    if (it.thumb) img.src = it.thumb;
    const hb = document.createElement("div");
    hb.className = "photo-card__title";
    const b = document.createElement("b");
    b.textContent = f.name;
    const meta = document.createElement("span");
    meta.textContent = f.ok
      ? `${f.format} · ${f.width || "?"}×${f.height || "?"} · ${formatBytes(f.size)}`
      : `${f.format} · ${t.detail.fail}`;
    hb.append(b, meta);
    head.append(img, hb);
    card.appendChild(head);

    const rows = document.createElement("div");
    rows.className = "kv";
    if (!f.ok) {
      const p = document.createElement("p");
      p.className = "hint";
      p.style.margin = "0";
      p.textContent = f.code === "heif" ? t.code.heif.text() : t.code.unreadable.text();
      rows.appendChild(p);
    } else if (!f.hasAny) {
      const p = document.createElement("p");
      p.className = "hint";
      p.style.margin = "0";
      p.textContent = t.kv.none;
      rows.appendChild(p);
    } else {
      if (f.gps) rows.appendChild(kvRow(t.kv.gps, `${f.gps.lat.toFixed(4)}, ${f.gps.lon.toFixed(4)}`));
      if (f.taken) rows.appendChild(kvRow(t.kv.taken, f.taken));
      if (f.make || f.model) rows.appendChild(kvRow(t.kv.device, [f.make, f.model].filter(Boolean).join(" ")));
      if (f.serial) rows.appendChild(kvRow(t.kv.serial, f.serial));
      if (f.owner) rows.appendChild(kvRow(t.kv.owner, f.owner));
      if (f.artist && f.artist !== f.owner) rows.appendChild(kvRow(t.kv.owner, f.artist));
      if (f.copyright) rows.appendChild(kvRow(t.kv.copyright, f.copyright));
      if (f.software) rows.appendChild(kvRow(t.kv.software, f.software));
      if (f.city || f.country || f.locationText) rows.appendChild(kvRow(t.kv.place, [f.city, f.country, f.locationText].filter(Boolean).join(" · ")));
      if (f.description) rows.appendChild(kvRow(t.kv.description, f.description));
    }
    card.appendChild(rows);

    const foot = document.createElement("div");
    foot.className = "photo-card__foot";
    const chip = document.createElement("span");
    const v = verdictOf(f);
    chip.className = "chip";
    chip.dataset.state = v === "clean" ? "pass" : v === "bad" ? "fail" : "warn";
    chip.textContent = t.chip[v];
    foot.appendChild(chip);
    if (f.ok && f.hasAny && f.format !== "TIFF") {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "btn small ghost";
      btn.textContent = t.detail.strip;
      btn.dataset.strip = f.name;
      btn.addEventListener("click", () => downloadOne(it));
      foot.appendChild(btn);
    }
    card.appendChild(foot);
    box.appendChild(card);
  }
  applyMask();
}

function renderFixes(r) {
  const box = $("#fix-cards");
  box.innerHTML = "";
  const ranked = AXES.map((a) => ({ a, lost: Math.round((a.max - r.axes[a.key]) * 10) / 10 })).sort((x, y) => y.lost - x.lost);
  const top = ranked.filter((x) => x.lost > 0.05).slice(0, 3);
  if (!top.length) {
    const p = document.createElement("p");
    p.className = "hint";
    p.textContent = t.fixEmpty;
    box.appendChild(p);
  }
  top.forEach(({ a, lost }, i) => {
    const card = document.createElement("article");
    card.className = "fixcard";
    const num = document.createElement("span");
    num.className = "fixcard__num";
    num.textContent = String(i + 1).padStart(2, "0");
    const h = document.createElement("h3");
    h.textContent = t.axes[a.key];
    const lostEl = document.createElement("span");
    lostEl.className = "fixcard__lost";
    lostEl.textContent = t.fixLost(lost);
    const next = document.createElement("p");
    next.className = "fixcard__next";
    next.textContent = t.next[a.key];
    card.append(num, h, lostEl, next);
    box.appendChild(card);
  });

  const ol = $("#fix-list");
  ol.innerHTML = "";
  for (const f of r.findings.slice(0, 12)) {
    const c = t.code[f.code] || { title: () => f.code, text: () => "" };
    const li = document.createElement("li");
    li.textContent = `${c.title(f.data)} — ${c.text(f.data)}`;
    ol.appendChild(li);
  }
  $("#fix-note").textContent = t.fixNote(r.findings.length);
}

function renderReport(r) {
  const ol = $("#report-body");
  ol.innerHTML = "";
  for (const line of t.report(r)) {
    const li = document.createElement("li");
    li.textContent = line;
    ol.appendChild(li);
  }
}

function applyMask() {
  for (const el of $$("[data-secret]")) {
    if (!el.dataset.value) el.dataset.value = el.textContent;
    el.textContent = masked && el.dataset.value !== t.table.none ? "••••••" : el.dataset.value;
  }
}

function download(name, blob) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1500);
}

function cleanName(name) {
  const dot = name.lastIndexOf(".");
  return dot > 0 ? `${name.slice(0, dot)}-clean${name.slice(dot)}` : `${name}-clean`;
}

function downloadOne(it, silent = false) {
  const out = strip(it.bytes, it.info.format);
  if (!out) {
    $("#values-status").textContent = t.stripFail;
    return;
  }
  const mime = it.info.format === "PNG" ? "image/png" : it.info.format === "WebP" ? "image/webp" : "image/jpeg";
  const copy = cleanName(it.info.name);
  download(copy, new Blob([out], { type: mime }));
  if (!silent) $("#values-status").textContent = t.stripOne(copy);
}

async function addFiles(list) {
  const files = [...list];
  if (!files.length) return;
  const added = [];
  for (const file of files) {
    if (file.size > 20 * 1024 * 1024) {
      $("#input-status").textContent = t.bigFile;
      continue;
    }
    try {
      const buf = new Uint8Array(await file.arrayBuffer());
      const info = inspect(buf, file.name || "photo", file.type || "");
      const thumb = info.ok && ["JPEG", "PNG", "WebP"].includes(info.format)
        ? URL.createObjectURL(new Blob([buf], { type: file.type || (info.format === "PNG" ? "image/png" : "image/jpeg") }))
        : "";
      added.push({ bytes: buf, info, thumb });
    } catch (e) {
      $("#input-status").textContent = t.fileError;
    }
  }
  items = items.concat(added);
  run();
}

async function loadSamples(names) {
  try {
    const files = [];
    for (const name of names) {
      const res = await fetch(`data/${name}`);
      if (!res.ok) throw new Error(name);
      const blob = await res.blob();
      files.push(new File([blob], name, { type: blob.type || "image/jpeg" }));
    }
    clearItems();
    await addFiles(files);
  } catch (e) {
    $("#input-status").textContent = t.sampleFail;
  }
}

function clearItems() {
  for (const it of items) if (it.thumb) URL.revokeObjectURL(it.thumb);
  items = [];
}

function wire() {
  const onPick = (e) => {
    addFiles(e.target.files || []);
    e.target.value = "";
  };
  $("#file-input").addEventListener("change", onPick);
  $("#file-input-top").addEventListener("change", onPick);

  $("#sample-busy").addEventListener("click", () => loadSamples(SAMPLES_BUSY));
  $("#sample-busy-2").addEventListener("click", () => loadSamples(SAMPLES_BUSY));
  $("#sample-clean").addEventListener("click", () => loadSamples(SAMPLES_CLEAN));
  $("#clear-btn").addEventListener("click", () => {
    clearItems();
    state = null;
    renderEmpty();
    $("#input-status").textContent = t.empty;
  });

  const drop = $("#drop");
  for (const ev of ["dragenter", "dragover"]) {
    drop.addEventListener(ev, (e) => { e.preventDefault(); drop.dataset.over = "1"; });
  }
  for (const ev of ["dragleave", "drop"]) {
    drop.addEventListener(ev, (e) => { e.preventDefault(); drop.dataset.over = "0"; });
  }
  drop.addEventListener("drop", (e) => {
    if (e.dataTransfer && e.dataTransfer.files) addFiles(e.dataTransfer.files);
  });

  $$(".seg").forEach((b) => {
    b.addEventListener("click", () => {
      filter = b.dataset.sev;
      $$(".seg").forEach((x) => x.setAttribute("aria-pressed", String(x === b)));
      if (state) renderFindings(state);
    });
  });

  $("#mask-toggle").addEventListener("click", () => {
    masked = !masked;
    $("#mask-toggle").setAttribute("aria-pressed", String(masked));
    $("#mask-toggle").textContent = masked ? (EN ? "Show values" : "값 보이기") : (EN ? "Hide values" : "값 가리기");
    $("#values-status").textContent = masked ? t.masked : t.unmasked;
    applyMask();
  });

  $("#strip-all").addEventListener("click", () => {
    const targets = items.filter((it) => it.info.ok && it.info.hasAny && it.info.format !== "TIFF");
    if (!targets.length) {
      $("#values-status").textContent = t.stripNone;
      return;
    }
    targets.forEach((it, i) => setTimeout(() => downloadOne(it, true), i * 400));
    $("#values-status").textContent = t.stripAll(targets.length);
  });

  $("#copy-report").addEventListener("click", async () => {
    if (!state) return;
    try {
      await navigator.clipboard.writeText(t.report(state).map((l, i) => `${i + 1}. ${l}`).join("\n"));
      $("#report-status").textContent = t.copied;
    } catch (e) {
      $("#report-status").textContent = t.copyFail;
    }
  });
  $("#export-md").addEventListener("click", () => {
    if (!state) return;
    const md = `# ${EN ? "Photo metadata check" : "사진 메타데이터 판정"}\n\n` + t.report(state).map((l) => `- ${l}`).join("\n") + "\n";
    download("exifguard-report.md", new Blob([md], { type: "text/markdown;charset=utf-8" }));
    $("#report-status").textContent = t.savedMd;
  });
  const csv = () => {
    if (!state) return;
    download("exifguard-photos.csv", new Blob([toCsv(state, EN ? "en" : "ko")], { type: "text/csv;charset=utf-8" }));
    $("#report-status").textContent = t.savedCsv;
    $("#photos-status").textContent = t.savedCsv;
  };
  $("#export-csv").addEventListener("click", csv);
  $("#export-csv-2").addEventListener("click", csv);
  $("#print-report").addEventListener("click", () => window.print());

  renderEmpty();
  loadSamples(SAMPLES_BUSY);
}

wire();

document.documentElement.removeAttribute("data-i18n-pending");
