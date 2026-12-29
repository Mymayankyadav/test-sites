// Small helpers. Plain ECMAScript only: no URL, no Intl, no Date.now, no Math.random.

var IST_MS = 19800000;          // Asia/Kolkata is UTC+5:30 all year
var SLOT_MS = 600000;           // everything that varies, varies per ten minutes
var DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

function hashStr(s) {
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

/** A seeded generator: the same parts always give the same numbers. */
function rng() {
  var a = hashStr(Array.prototype.join.call(arguments, '|'));
  function next() {
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  next.int = function (lo, hi) { return lo + Math.floor(next() * (hi - lo + 1)); };
  next.pick = function (list) { return list[Math.floor(next() * list.length)]; };
  next.chance = function (p) { return next() < p; };
  return next;
}

/** One number in [0,1) from the parts. */
function roll() { return hashStr(Array.prototype.join.call(arguments, '|')) / 4294967296; }

/** The moment in shop time, cut to its ten-minute slot. */
function clock(now) {
  var n = Number(now);
  if (!isFinite(n) || n < 0 || n > 8e15) n = 0;
  var ist = n + IST_MS;
  var slot = Math.floor(ist / SLOT_MS);
  var day = Math.floor(slot / 144);
  var min = (slot - day * 144) * 10;
  var weekday = ((day + 4) % 7 + 7) % 7;
  var window = min < 660 ? 3 : min < 840 ? 0 : min < 1080 ? 1 : min < 1260 ? 2 : 3;
  // the night window (21:00 to 11:00) belongs to the day on which it began
  var windowDay = min < 660 ? day - 1 : day;
  return { now: n, ist: ist, slot: slot, day: day, min: min, weekday: weekday, window: window, windowDay: windowDay };
}

function pad2(n) { return (n < 10 ? '0' : '') + n; }
function hhmm(min) { min = ((min % 1440) + 1440) % 1440; return pad2(Math.floor(min / 60)) + ':' + pad2(Math.floor(min % 60)); }
function timeText(now) { var d = new Date(now + IST_MS); return pad2(d.getUTCHours()) + ':' + pad2(d.getUTCMinutes()); }
function dateText(now) { var d = new Date(now + IST_MS); return d.getUTCDate() + ' ' + MONTHS[d.getUTCMonth()] + ', ' + timeText(now); }
function isoText(now) {
  var d = new Date(now + IST_MS);
  return d.getUTCFullYear() + '-' + pad2(d.getUTCMonth() + 1) + '-' + pad2(d.getUTCDate()) + 'T' + timeText(now) + ':00+05:30';
}
/** ISO time to milliseconds; without a zone it is shop time. null if it is no time. */
function parseIso(text) {
  var m = /^(\d{4})-(\d\d)-(\d\d)(?:[T ](\d\d):(\d\d)(?::(\d\d)(?:\.\d+)?)?)?\s*(Z|[+ -]\d\d:?\d\d)?$/.exec(String(text || '').trim());
  if (!m) return null;
  var t = Date.UTC(+m[1], +m[2] - 1, +m[3], +(m[4] || 0), +(m[5] || 0), +(m[6] || 0));
  var off = IST_MS;
  if (m[7] === 'Z') off = 0;
  else if (m[7]) {
    var z = m[7].replace(':', '');
    off = (z[0] === '-' ? -1 : 1) * ((+z.slice(1, 3)) * 60 + (+z.slice(3))) * 60000;
  }
  return t - off;
}

/** Paise to "₹1,249" or "₹1,249.50" (Indian digit grouping). */
function rupees(paise) {
  var neg = paise < 0;
  var p = Math.abs(Math.round(paise));
  var whole = String(Math.floor(p / 100));
  if (whole.length > 3) {
    var head = whole.slice(0, -3).replace(/\B(?=(\d\d)+(?!\d))/g, ',');
    whole = head + ',' + whole.slice(-3);
  }
  return (neg ? '−₹' : '₹') + whole + (p % 100 ? '.' + pad2(p % 100) : '');
}

function esc(v) {
  return String(v === undefined || v === null ? '' : v).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}

function decodePart(s) {
  try { return decodeURIComponent(s.replace(/\+/g, ' ')); } catch (e) { return s; }
}
/** "a=1&b=x" to { a: "1", b: "x" }. A repeated name keeps all values joined by commas. */
function parseQuery(s) {
  var out = Object.create(null);
  String(s || '').split('&').forEach(function (pair) {
    if (!pair) return;
    var i = pair.indexOf('=');
    var k = decodePart(i < 0 ? pair : pair.slice(0, i));
    var v = i < 0 ? '' : decodePart(pair.slice(i + 1));
    out[k] = k in out ? out[k] + ',' + v : v;
  });
  return out;
}
function makeQuery(obj) {
  return Object.keys(obj).filter(function (k) { return obj[k] !== '' && obj[k] !== undefined && obj[k] !== null; })
    .map(function (k) { return encodeURIComponent(k) + '=' + encodeURIComponent(obj[k]); }).join('&');
}
function own(obj, key) { return Object.prototype.hasOwnProperty.call(obj, key); }
function toInt(v, fallback) { var n = parseInt(v, 10); return isFinite(n) ? n : fallback; }
