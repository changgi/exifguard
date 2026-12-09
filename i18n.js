/*!
 * i18n.template.js v2.1 — KO/EN bilingual overlay, zero network requests.
 *
 *   <script src="./i18n.js" data-base="ko" data-slot=".topbar__inner" data-theme="light" defer></script>
 *
 * Language resolution, highest priority first:
 *   1. URL            ?lang=ko | ?lang=en      (explicit; remembered for this browser)
 *   2. localStorage   i18n-lang                (the visitor pressed KO | EN)
 *   3. automatic      timezone Asia/Seoul or navigator.language "ko*" → ko, else en
 * Search/preview bots are left on the base language so the Korean original stays indexed.
 *
 * The KO/EN control sits in the header (data-slot); on ≤640px, or inside a header that
 * has backdrop-filter/transform, it moves to <body> as a fixed 44×44 pill (a fixed child
 * of a filtered element would be positioned by that element, not the viewport).
 * <html lang> and data-lang are set synchronously so hub-nav.js (which watches them)
 * follows without extra wiring.
 *
 * Dictionary keys are Korean strings exactly as rendered; values are the English edition.
 * Inline markup (<em>, <b>, <a>) is allowed in values.
 */
(function () {
  'use strict';

  var DICT = {
"01 — 사진": "01 — Photos",
"02 — 판정": "02 — Verdict",
"03 — 사진별": "03 — Per photo",
"04 — 남은 값": "04 — Remaining values",
"05 — 할 일": "05 — To do",
"06 — 보고서": "06 — Report",
"07 — 규칙": "07 — Rules",
"1장": "1 photo",
"3장": "3 photos",
"4장 · 67 KB": "4 photos · 67 KB",
"CSV 저장": "Save CSV",
"Exifguard 홈": "Exifguard home",
"GitHub 저장소": "GitHub repository",
"JPEG·PNG·WebP·TIFF를 읽습니다. 아이폰의 HEIC는 아직 읽지 못하므로, 그때는 사진 앱에서 JPEG로 내보낸 뒤 넣어 주세요. 여러 장을 한 번에 넣으면 장별로 나눠 세고, 목록 전체의 위험을 점수 하나로 묶습니다.": "It reads JPEG, PNG, WebP and TIFF. iPhone HEIC is not read yet — export to JPEG in Photos and add that. Several photos at once are counted one by one, and the whole set is folded into a single score.",
"JPEG은 Exif·XMP·IPTC·주석 구간만 덜어 내고 다시 압축하지 않습니다. PNG는 텍스트·eXIf 조각만 뺍니다. 그래서 해상도와 화질이 그대로이고, 색 프로필(ICC)도 남깁니다. TIFF는 원본을 직접 고치지 않고 정리본을 만들지 않습니다.": "For JPEG, only the Exif, XMP, IPTC and comment segments are removed; the file is not re-compressed. For PNG, only text and eXIf chunks go. Resolution and quality stay as they were, and the ICC profile remains. TIFF is not rewritten or copied.",
"MIT 라이선스": "MIT licence",
"Markdown 저장": "Save Markdown",
"© 2026 송창기 · MIT License · 개인정보 처리 없음(no server)": "© 2026 Song Chang-gi · MIT License · no personal data (no server)",
"· 외부 CDN 0 · 정적 페이지": "· no external CDN · static page",
"값 가리기": "Hide values",
"게시용": "For posting",
"공개할 사진 파일에 남은 위치·촬영시각·기기·작성자를 읽어 위험을 가리고, 메타데이터를 지운 사본을 만드는 정적 페이지입니다. 사진을 저장하거나 어디로 보내지 않습니다.": "A static page that reads the location, capture time, device and author left in a photo before publication, marks the risk, and makes a copy with the metadata stripped. It neither stores nor sends the photos.",
"공개할 사진을 그대로 끌어다 놓으세요": "Drag the photos you mean to publish",
"공개할 사진을 그대로 넣으면 파일 안에 남은 위치 좌표, 촬영시각, 기기 제조사·모델과 일련번호, 작성자·저작권, 편집 프로그램, 내장 미리보기를 읽습니다. 위치 한 점이면 그 사람이 어디 있었는지가 드러나고, 일련번호는 다른 사진과 이어 붙일 수 있습니다. 위험한 항목을 가려 주고, 메타데이터를 지운 사본까지 만들어 줍니다. 사진은 저장되지도 전송되지도 않습니다.": "Drop in a photo you mean to publish and Exifguard reads what the file still carries: GPS coordinates, capture time, camera make and model, body serial, author and copyright, editing software, and an embedded preview. One coordinate shows where a person was; a serial ties this photo to others. It marks what is risky and gives you a copy with the metadata removed. The photo is neither stored nor sent.",
"규칙": "Rules",
"기기": "Device",
"기기 일련번호와 소유자 이름은 다른 사진·다른 문서와 이 사진을 같은 사람에게 묶습니다. 한 장에서는 이름이 지워졌어도 일련번호로 다시 이어집니다. 작성자·저작권 표기는 남겨야 할 때도 있으므로, 지우기 전에 무엇을 잃는지 함께 봅니다.": "A body serial and an owner name tie this photo to other photos and documents of the same person. Even with the name gone from one file, the serial joins them again. Credit and copyright sometimes must stay, so what is lost is shown before you strip.",
"깨끗함": "Clean",
"남은 값": "Remaining values",
"낮음": "Low",
"내 사진 넣기": "Try my own photos",
"네 축": "Four axes",
"높음": "High",
"답사 01": "Survey 01",
"답사 02": "Survey 02",
"만든 사람": "Made by",
"무엇을 읽고, 무엇은 읽지 않는가": "What is read, and what is not",
"문장 복사": "Copy sentences",
"문장마다 그 숫자가 나온 조건(사진 수, 형식, 남은 항목)을 함께 적습니다. 이 보고서는 공개 심의를 대신하지 않고, 심의에 올릴 근거만 남깁니다.": "Every sentence carries the conditions that produced the number — photo count, formats, fields left. This report does not replace a disclosure review; it leaves the evidence to bring to one.",
"바닥글 링크": "Footer links",
"바로 판정하기": "Try the sample",
"발견한 것": "What was found",
"버전": "Version",
"보고서": "Report",
"보통": "Medium",
"브라우저 안": "in the browser",
"비우기": "Clear",
"사용 안내": "User guide",
"사진": "Photos",
"사진 CSV": "Photos CSV",
"사진 넣기로 바로 가기": "Skip to the photo input",
"사진 메타데이터 판정": "Photo metadata check",
"사진 메타데이터 판정 요약": "Photo metadata check summary",
"사진 목록": "Photo list",
"사진 파일 고르기": "Choose photo files",
"사진별": "Per photo",
"사진별 판정": "Verdict per photo",
"사진에 적힌 위도·경도는 소수 여섯 자리까지 남습니다. 그 좌표는 집 주소만큼 좁고, 같은 자리에서 찍은 다른 사진과 겹치면 시간표가 됩니다. 촬영시각이 함께 있으면 “누가 언제 어디에 있었는지”가 완성됩니다. 이 도구는 좌표를 지도로 열지 않고 숫자로만 적습니다.": "A photo keeps latitude and longitude to six decimals. That point is as narrow as a home address, and when it meets other photos from the same spot it becomes a timetable. With the capture time it completes who was where, when. This tool writes coordinates as numbers and never opens them on a map.",
"숫자에 조건을 붙여": "Put the conditions next to the numbers",
"시각": "Time",
"신원": "Identity",
"심각도 필터": "Filter by severity",
"어느 사진이 무엇을 말하는가": "Which photo tells what",
"어디까지 말하는가": "this photo tell",
"여기에 사진을 놓거나": "Drop photos here",
"올리기 전에 지울 세 가지": "Three things to strip before posting",
"용량": "Size",
"위에서 파일을 고르세요. 파일은 이 브라우저 안에서만 읽습니다.": "or choose files above. They are read in this browser only.",
"위치": "Location",
"위치 1장 · 신원 2장 · 깨끗 1장": "1 location · 2 identity · 1 clean",
"위치 좌표": "GPS coordinates",
"위치는 한 점이면 충분하다": "One point of location is enough",
"이 도구는 브라우저에서 사진의 메타데이터를 읽습니다. JavaScript를 켜 주세요.": "This tool reads photo metadata in your browser. Please turn on JavaScript.",
"이 도구는 파일 안에 적힌 값만 읽습니다. 화면에 보이는 배경·간판·얼굴에서 장소와 사람을 알아보는 일, 촬영 뒤에 서비스가 붙인 값, 아이폰 HEIC·AVIF의 메타데이터, TIFF 안의 여러 장은 다루지 못합니다. 메타데이터를 지워도 사진에 찍힌 것은 지워지지 않습니다. 얼굴·차량번호·주소가 화면에 보이면 그것은 따로 가려야 합니다.": "This tool reads only values written in the file. It cannot recognise places or people from the background, signs or faces in the picture, values added by a service after capture, iPhone HEIC or AVIF metadata, or multiple pages inside a TIFF. Stripping metadata does not remove what was photographed: faces, plates and addresses in the frame still need covering.",
"이 사진,": "How much does",
"이 사진들을 그대로 올려도 되는가": "Can these photos go up as they are",
"인쇄 · PDF": "Print · PDF",
"일련번호": "Serial",
"일련번호·작성자": "Serial or author",
"일련번호는 사진을 잇는 실이다": "A serial is the thread between photos",
"전송": "sent",
"전체": "All",
"점수는 네 축의 합입니다. 한 축이라도 0에 가까우면 그 사진은 올리지 않는 것이 좋습니다. 점수와 별도로, 파일에 남은 값을 항목별로 적습니다.": "The score is the sum of four axes. If any axis nears zero, do not post that photo. Apart from the score, every value left in the file is listed item by item.",
"정리": "Cleanliness",
"정리본 모두 내려받기": "Download all clean copies",
"정리본은 화소를 건드리지 않는다": "A clean copy leaves the pixels alone",
"주요 섹션": "Main sections",
"지우는 순서는 위험한 것부터입니다. 정리본은 화소를 다시 압축하지 않고 메타데이터 구간만 덜어 내므로, 사진 자체는 달라지지 않습니다.": "Strip the riskiest first. A clean copy removes the metadata blocks without re-compressing the pixels, so the picture itself does not change.",
"지울 수 있음": "Strippable",
"촬영": "Taken",
"촬영시각": "Capture time",
"파일": "File",
"파일이 들고 있는 것": "What the file is carrying",
"판정": "Verdict",
"판정 · 표본 사진 4장": "Check · 4 sample photos",
"판정 규칙": "Verdict rules",
"판정 점수": "Verdict score",
"표본 — 위치까지 남은 사진": "Sample — photos with the location left in",
"표본 — 지운 사진": "Sample — a stripped photo",
"표본 사진": "sample photos",
"표본은 모두 가상의 사진입니다 — 좌표는 서울시청, 기기 일련번호·작성자는 한결출판의 가상 값입니다.": "Every sample is an invented photo — the coordinate is Seoul City Hall; the serial and author are invented for Han-gyeol Press.",
"할 일": "To do",
"형식": "Format",
"형식과 화소, 남은 값을 한 줄씩 적습니다. 위치는 좌표를 그대로 옮기지 않고 소수 넷째 자리에서 끊어 적습니다.": "Format, pixels and remaining values, one line each. Coordinates are cut at the fourth decimal rather than copied whole.",
"화면을 다른 사람에게 보여 줄 때를 위해 값을 가릴 수 있습니다. 가리기는 화면에서만 하고, 파일은 그대로 둡니다.": "Values can be hidden for showing the screen to someone. Hiding happens on screen only; the file is untouched.",
"화소": "Pixels",
"확인 목록": "Checklist"
};
  var RULES = [];
  var TITLE_EN = "Exifguard — how much does this photo tell";
  var META_EN = {"og:locale": "en_US", "og:title": "How much does this photo tell", "og:description": "Read the location, capture time, device serial and author left inside a photo, see the risk, and download a copy with the metadata stripped. The photo never leaves the browser.", "twitter:title": "Exifguard — how much does this photo tell", "twitter:description": "GPS, serial numbers and capture times, read and stripped on one screen. In the browser only.", "description": "Read the location, capture time, device and author left inside a photo before publishing it, and download a copy with the metadata stripped. The photo stays in the browser."};
  var SITE_CSS = "";

  var KO = /[\uac00-\ud7af]/;
  var KO_G = /[\uac00-\ud7af]/g;
  var LS_KEY = 'i18n-lang';
  var BOT = /bot|crawl|spider|slurp|bingpreview|facebookexternalhit|embedly|pinterest|kakaotalk|telegrambot|whatsapp|discordbot/i;

  var script = document.currentScript || document.querySelector('script[src*="i18n.js"]');
  var ds = (script && script.dataset) || {};
  var slotSel = ds.slot || '';
  var baseLang = (ds.base || 'ko').toLowerCase().slice(0, 2) === 'en' ? 'en' : 'ko';
  if (ds.key) LS_KEY = ds.key;

  var params = null;
  try { params = new URLSearchParams(location.search); } catch (e) { params = null; }

  function paramLang() {
    try {
      var v = String((params && params.get('lang')) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function storedLang() {
    try {
      var v = String(localStorage.getItem(LS_KEY) || '').toLowerCase();
      return v === 'en' || v === 'ko' ? v : '';
    } catch (e) { return ''; }
  }

  function remember(lang) {
    try { localStorage.setItem(LS_KEY, lang); } catch (e) { /* private mode */ }
  }

  function autoLang() {
    try {
      if (BOT.test(navigator.userAgent || '')) return baseLang;
      var tz = '';
      try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ''; } catch (e) { tz = ''; }
      var nav = String(navigator.language || navigator.userLanguage || '').toLowerCase();
      if (tz === 'Asia/Seoul' || nav.indexOf('ko') === 0) return 'ko';
      return 'en';
    } catch (e) { return baseLang; }
  }

  var qLang = paramLang();
  var lang, source;
  if (qLang) {
    lang = qLang;
    source = 'url';
    remember(lang);          // a shared ?lang=en link keeps its language on later pages
  } else {
    var s = storedLang();
    if (s) { lang = s; source = 'stored'; }
    else { lang = autoLang(); source = 'auto'; }
  }
  var isEN = lang === 'en';

  /* 계열 내비(hub-nav.js)가 실행 순서와 무관하게 같은 언어를 보도록 즉시 동기화한다. */
  try {
    document.documentElement.lang = lang;
    document.documentElement.setAttribute('data-lang', lang);
    document.documentElement.setAttribute('data-i18n-source', source);
  } catch (e) { /* noop */ }

  function norm(s) { return String(s == null ? '' : s).replace(/\s+/g, ' ').trim(); }

  function lookup(s) {
    var k = norm(s);
    if (!k || !KO.test(k)) return null;
    return Object.prototype.hasOwnProperty.call(DICT, k) ? DICT[k] : null;
  }

  /* Dynamic strings (counts, dates, numbers) — an ordered rule list per site. */
  /* 억원 → KRW with a readable magnitude (437억원 → KRW 43.7bn, 74,000억원 → KRW 7.4tn). */
  function eok(n) {
    if (!isFinite(n)) return null;
    var v, u;
    if (n >= 10000) { v = n / 10000; u = 'tn'; }
    else if (n >= 10) { v = n / 10; u = 'bn'; }
    else { v = n * 100; u = 'm'; }
    var d = v >= 100 ? 0 : 1;
    return 'KRW ' + v.toFixed(d).replace(/\.0$/, '') + u;
  }

  function ruleify(s) {
    if (!KO.test(s)) return null;
    var out = s;
    for (var i = 0; i < RULES.length; i++) {
      var r = RULES[i], fmt = r[3] || '';
      try {
        if (fmt === 'eok') {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), function (m, g1) {
            var t = eok(parseFloat(String(g1).replace(/,/g, '')));
            return t == null ? m : t;
          });
        } else {
          out = out.replace(new RegExp(r[0], r[1] || 'g'), r[2]);
        }
      } catch (e) { /* noop */ }
    }
    /* Accept a partial rule pass when most of the Korean is gone — the echo of a
       user's own query (?q=진료기록부) legitimately stays in Korean. */
    if (out === s) return null;
    var before = (s.match(KO_G) || []).length, after = (out.match(KO_G) || []).length;
    return !after || after <= before * 0.4 ? out : null;
  }

  var ATTRS = ['placeholder', 'aria-label', 'title', 'alt', 'aria-description'];

  function applyAttrs(root) {
    var els = root.querySelectorAll('[placeholder],[aria-label],[title],[alt],[aria-description]');
    for (var i = 0; i < els.length; i++) {
      var el = els[i], tag = (el.tagName || '').toLowerCase();
      if (tag === 'script' || tag === 'style') continue;
      for (var j = 0; j < ATTRS.length; j++) {
        var a = ATTRS[j], v = el.getAttribute(a);
        if (!v || !KO.test(v)) continue;
        var t = lookup(v) || ruleify(v);
        if (t != null) el.setAttribute(a, t);
      }
    }
  }

  /* A text node inside <pre>/<code> can hold several lines; translate line by line so the
     terminal layout and its indentation survive. */
  function applyLines(n) {
    var raw = n.nodeValue;
    if (raw.indexOf('\n') < 0) return null;
    var lines = raw.split('\n'), hit = false;
    for (var i = 0; i < lines.length; i++) {
      var m = lines[i].match(/^(\s*)([\s\S]*?)(\s*)$/);
      if (!m || !KO.test(m[2])) continue;
      var t = lookup(m[2]) || ruleify(m[2]);
      if (t != null) { lines[i] = m[1] + t + m[3]; hit = true; }
    }
    return hit ? lines.join('\n') : null;
  }

  function applyTextNodes(root) {
    var walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, null);
    var jobs = [], n, t, r;
    while ((n = walker.nextNode())) {
      if (!n.nodeValue || !KO.test(n.nodeValue)) continue;
      var parent = (n.parentNode && n.parentNode.nodeName || '').toLowerCase();
      if (parent === 'script' || parent === 'style') continue;   /* JS/CSS 문자열은 건드리지 않는다 */
      t = lookup(n.nodeValue);
      if (t != null) { jobs.push([n, t, 1]); continue; }
      var pl = applyLines(n);
      if (pl != null) { jobs.push([n, pl, 0]); continue; }
      r = ruleify(n.nodeValue);
      if (r != null) jobs.push([n, r, 0]);
    }
    for (var i = 0; i < jobs.length; i++) {
      if (!jobs[i][2]) { jobs[i][0].nodeValue = jobs[i][1]; continue; }
      var raw = jobs[i][0].nodeValue;
      var lead = (raw.match(/^\s*/) || [''])[0];
      var trail = (raw.match(/\s*$/) || [''])[0];
      jobs[i][0].nodeValue = lead + jobs[i][1] + trail;
    }
  }

  /* Block pass: a sentence split by inline markup (<b>, <br>, <em>) is matched whole.
     Only an element that holds Korean in its *own* text nodes qualifies — a decorative
     container (<div class="ph"><span class="dots">…</span><b>실측 규모</b></div>) whose
     Korean sits inside styled children keeps its structure; the child is translated by
     the text-node pass instead. Interactive or media descendants are never replaced
     unless the EN edition carries its own <a>/<button> markup. */
  var BLOCK_SEL = 'h1,h2,h3,h4,h5,h6,p,li,td,th,summary,figcaption,dt,dd,blockquote,caption,label,div,strong,em,b,small';
  var GUARD = 'a,button,input,select,textarea,img,svg,video,iframe,audio,[role="button"],[onclick]';

  function ownText(el) {
    var s = '';
    for (var n = el.firstChild; n; n = n.nextSibling) {
      if (n.nodeType === 3) s += n.nodeValue;
    }
    return s;
  }

  function applyBlocks(root) {
    var els = root.querySelectorAll(BLOCK_SEL);
    for (var i = 0; i < els.length; i++) {
      var el = els[i];
      if (!el.children.length) continue;
      if (!KO.test(ownText(el))) continue;
      if (!KO.test(el.textContent)) continue;
      var t = lookup(el.innerText) || lookup(el.textContent);
      if (t == null) continue;
      if (el.querySelector(GUARD) && t.indexOf('<a ') === -1 && t.indexOf('<button') === -1) continue;
      el.innerHTML = t;
    }
  }

  function setMeta() {
    if (!isEN) return;
    if (TITLE_EN && document.title !== TITLE_EN) document.title = TITLE_EN;
    for (var k in META_EN) {
      if (!Object.prototype.hasOwnProperty.call(META_EN, k)) continue;
      var el = document.querySelector('meta[name="' + k + '"],meta[property="' + k + '"]');
      if (el) el.setAttribute('content', META_EN[k]);
    }
  }

  var applying = false;
  function applyAll() {
    if (applying) return;
    applying = true;
    try {
      if (document.body) {
        applyBlocks(document.body);
        applyTextNodes(document.body);
        applyAttrs(document.body);
      }
      setMeta();
    } finally { applying = false; }
  }

  /* ── KO/EN control — header slot, fixed pill as fallback ─────────────────── */
  var CSS = '' +
    '.ls{--ls-line:rgba(127,127,127,.42);--ls-hover:rgba(127,127,127,.14);--ls-on:rgba(127,127,127,.20);' +
    '--ls-ink:#0f172a;color:var(--ls-ink);' +
    'display:inline-flex;align-items:center;gap:0;flex:0 0 auto;padding:2px;border:1px solid var(--ls-line);' +
    'border-radius:999px;font:800 12px/1 ui-sans-serif,system-ui,-apple-system,"Segoe UI",Roboto,"Apple SD Gothic Neo","Malgun Gothic",sans-serif;' +
    'letter-spacing:.04em;vertical-align:middle}' +
    '.ls[data-ink="light"]{--ls-ink:#f5f7fa;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24)}' +
    '.ls a{display:inline-flex;align-items:center;justify-content:center;min-width:44px;min-height:44px;padding:0 10px;' +
    'border-radius:999px;color:var(--ls-ink);text-decoration:none;transition:background-color .18s,color .18s}' +
    '.ls a:hover{background:var(--ls-hover)}' +
    '.ls a:focus-visible{outline:2px solid currentColor;outline-offset:2px}' +
    '.ls a[aria-current="true"]{background:var(--ls-on);text-decoration:underline;text-underline-offset:3px;text-decoration-thickness:2px}' +
    '.ls-sep{width:1px;height:14px;background:var(--ls-line)}' +
    '.ls .ls-d{display:contents}' +
    '.ls .ls-m{display:none}' +
    '@media (max-width:640px){.ls .ls-d{display:none}.ls .ls-m{display:inline-flex}}' +
    /* 떠 있는 필: backdrop-filter/transform 이 걸린 헤더 안에서는 position:fixed 의 기준이
       그 헤더가 되므로 body 로 옮겨 단다. 어두운 판 위에서도 4.5:1 이 넘는 밝은 잉크. */
    '.ls[data-placed="float"]{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    '--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    'background:rgba(18,22,30,.92);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);' +
    'box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '.ls[data-placed="float"] a{min-width:44px;min-height:44px}' +
    '#ls-fixed{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom));z-index:2147483000;' +
    'background:rgba(18,22,30,.92);color:#f8fafc;--ls-ink:#f8fafc;--ls-line:rgba(255,255,255,.46);' +
    '--ls-hover:rgba(255,255,255,.16);--ls-on:rgba(255,255,255,.24);' +
    '-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);box-shadow:0 6px 22px rgba(0,0,0,.28)}' +
    '#ls-fixed a{min-width:44px;min-height:44px}' +
    '#ls-fixed[data-inv="1"]{background:rgba(255,255,255,.94);color:#0f172a;--ls-ink:#0f172a;' +
    '--ls-line:rgba(15,23,42,.20);--ls-hover:rgba(15,23,42,.06);--ls-on:rgba(15,23,42,.12)}' +
    '@media print{.ls,#ls-fixed{display:none}}';

  function hrefFor(target) {
    var u;
    try { u = new URL(location.href); } catch (e) {
      return target === 'en' ? '?lang=en' : '?lang=ko';
    }
    u.searchParams.set('lang', target);   /* KO 쪽도 lang=ko 로 못 박아 공유·재방문에 같은 언어가 뜨게 */
    return u.pathname + (u.search || '') + u.hash;
  }

  function esc(s) { return String(s).replace(/"/g, '%22').replace(/</g, '%3C'); }

  function buildSwitch() {
    if (document.getElementById('ls-fixed') || document.querySelector('.ls')) return;
    var st = document.createElement('style');
    st.textContent = CSS + SITE_CSS;
    document.head.appendChild(st);

    var box = document.createElement('div');
    box.className = 'ls';
    box.setAttribute('data-ink', ds.ink || 'dark');
    box.setAttribute('role', 'group');
    box.setAttribute('aria-label', isEN ? 'Language' : 'Language / 언어');
    box.innerHTML =
      '<span class="ls-d">' +
      '<a href="' + esc(hrefFor('ko')) + '" lang="ko" hreflang="ko" data-set="ko"' + (isEN ? '' : ' aria-current="true"') + '>KO</a>' +
      '<span class="ls-sep" aria-hidden="true"></span>' +
      '<a href="' + esc(hrefFor('en')) + '" lang="en" hreflang="en" data-set="en"' + (isEN ? ' aria-current="true"' : '') + '>EN</a>' +
      '</span>' +
      '<a class="ls-m" href="' + esc(hrefFor(isEN ? 'ko' : 'en')) + '" lang="' + (isEN ? 'ko' : 'en') + '"' +
      ' data-set="' + (isEN ? 'ko' : 'en') + '" hreflang="' + (isEN ? 'ko' : 'en') + '"' +
      ' aria-label="' + (isEN ? 'View in Korean' : 'View in English') + '">' +
      (isEN ? 'KO' : 'EN') + '</a>';

    /* 토글 클릭 = 수동 선택 → localStorage 에 남겨 다음 페이지·재방문에도 유지. */
    box.addEventListener('click', function (e) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      var a = e.target;
      while (a && a !== box && !(a.getAttribute && a.getAttribute('data-set'))) a = a.parentNode;
      if (a && a !== box) remember(a.getAttribute('data-set'));
    });

    var host = null;
    if (slotSel) {
      try { host = document.querySelector(slotSel); } catch (e) { host = null; }
    }

    function narrow() {
      try { return window.matchMedia('(max-width:640px)').matches; } catch (e) { return false; }
    }
    /* 헤더에 backdrop-filter 가 있으면 fixed 자식이 뷰포트가 아니라 그 헤더 기준으로
       놓인다 → body 로 옮긴다(transform 은 애니메이션 중인 헤더까지 끌어내지 않도록 보지 않는다). */
    function filtered(el) {
      try {
        var cs = window.getComputedStyle(el);
        var v = cs.backdropFilter || cs.webkitBackdropFilter || '';
        return !!v && v !== 'none';
      } catch (e) { return false; }
    }
    function place() {
      if (!host) {
        box.id = 'ls-fixed';
        box.setAttribute('data-placed', 'float');
        if (box.parentNode !== document.body) document.body.appendChild(box);
        return;
      }
      var float = narrow() || filtered(host);
      var target = float ? document.body : host;
      if (box.parentNode !== target) target.appendChild(box);
      box.setAttribute('data-placed', float ? 'float' : 'header');
    }
    place();
    if (window.matchMedia) {
      try {
        var mq = window.matchMedia('(max-width:640px)');
        if (mq.addEventListener) mq.addEventListener('change', place);
        else if (mq.addListener) mq.addListener(place);
      } catch (e) { /* noop */ }
    }
    window.addEventListener('resize', place, { passive: true });
  }

  function start() {
    if (isEN) applyAll();
    buildSwitch();
    if (!isEN) return;
    // dynamic content (React views, hub-nav, tab panels) — re-apply as it appears
    var pending = false;
    var obs = new MutationObserver(function () {
      if (pending) return;
      pending = true;
      setTimeout(function () { pending = false; applyAll(); }, 60);
    });
    obs.observe(document.body, { childList: true, subtree: true, characterData: true });
  }

  function boot() {
    var delay = Number(ds.delay || 0);
    if (ds.when === 'load') setTimeout(start, delay || 150);
    else start();
  }
  if (document.readyState === 'complete') boot();
  else if (ds.when === 'load') window.addEventListener('load', boot);
  else if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot);
  else boot();
})();
