// Drawn pictures, as SVG text. The same dish gives the same picture.

function shade(hex, f) {
  var n = parseInt(hex.slice(1), 16);
  var part = function (s) { var v = (n >> s) & 255; return Math.max(0, Math.min(255, Math.round(f < 0 ? v * (1 + f) : v + (255 - v) * f))); };
  return '#' + ((1 << 24) + (part(16) << 16) + (part(8) << 8) + part(0)).toString(16).slice(1);
}

function circle(x, y, r, fill, more) { return '<circle cx="' + x + '" cy="' + y + '" r="' + r + '" fill="' + fill + '"' + (more || '') + '/>'; }
function ellipse(x, y, rx, ry, fill, more) { return '<ellipse cx="' + x + '" cy="' + y + '" rx="' + rx + '" ry="' + ry + '" fill="' + fill + '"' + (more || '') + '/>'; }
function path(d, fill, more) { return '<path d="' + d + '" fill="' + fill + '"' + (more || '') + '/>'; }

/** Small things strewn over an area: herbs, seeds, cubes. */
function scatter(r, n, cx, cy, rx, ry, draw) {
  var s = '';
  for (var i = 0; i < n; i++) {
    var a = r() * 6.283, d = Math.sqrt(r());
    s += draw(Math.round(cx + Math.cos(a) * rx * d), Math.round(cy + Math.sin(a) * ry * d), r);
  }
  return s;
}

var SHAPES = {
  curry: function (c, r) {
    return circle(50, 52, 38, '#3b3f46') + circle(50, 50, 36, '#c9ced6') + circle(50, 50, 30, c) +
      path('M30 48q10-14 24-6t18-2', 'none', ' stroke="' + shade(c, 0.55) + '" stroke-width="3" stroke-linecap="round"') +
      scatter(r, 6, 50, 53, 19, 16, function (x, y) { return '<rect x="' + (x - 5) + '" y="' + (y - 5) + '" width="10" height="10" rx="2.5" fill="' + shade(c, 0.68) + '" transform="rotate(' + Math.round(r() * 60) + ' ' + x + ' ' + y + ')"/>'; }) +
      scatter(r, 9, 50, 50, 22, 22, function (x, y) { return ellipse(x, y, 2.6, 1.4, '#3f8a3a'); });
  },
  bread: function (c, r) {
    var s = '';
    [[42, 58], [56, 44]].forEach(function (p) {
      s += path('M' + (p[0] - 28) + ' ' + p[1] + 'q4-24 30-24t28 20q-2 22-28 24t-30-20z', c, ' stroke="' + shade(c, -0.25) + '" stroke-width="1.5"') +
        scatter(r, 7, p[0], p[1] - 2, 19, 14, function (x, y) { return ellipse(x, y, 3 + r() * 2, 2 + r() * 2, shade(c, -0.35), ' opacity=".75"'); });
    });
    return s;
  },
  rice: function (c, r) {
    return path('M12 56h76q-4 30-38 30T12 56z', '#2f4858') + path('M14 57q6-34 36-34t36 34z', c) +
      scatter(r, 45, 50, 45, 27, 13, function (x, y) { return ellipse(x, y, 3, 1.1, shade(c, r() < 0.5 ? 0.5 : -0.2), ' transform="rotate(' + Math.round(r() * 180) + ' ' + x + ' ' + y + ')"'); }) +
      scatter(r, 6, 50, 42, 22, 10, function (x, y) { return circle(x, y, 2.5, r() < 0.5 ? '#3f8a3a' : '#a8461f'); });
  },
  skewer: function (c, r) {
    var s = ellipse(50, 60, 42, 26, '#d8dde3') + path('M14 78L86 26', 'none', ' stroke="#8a6a45" stroke-width="3" stroke-linecap="round"');
    var cols = [c, '#3f8a3a', c, '#b23a48', c];
    cols.forEach(function (col, i) {
      var x = 24 + i * 13, y = 71 - i * 9.4;
      s += '<rect x="' + (x - 8) + '" y="' + (y - 8) + '" width="16" height="16" rx="4" fill="' + col + '" transform="rotate(' + (-30 + Math.round(r() * 14)) + ' ' + x + ' ' + y + ')"/>' + circle(x + 2, y - 2, 2, shade(col, -0.45));
    });
    return s;
  },
  sweet: function (c, r) {
    var s = ellipse(50, 60, 40, 24, '#c9ced6') + ellipse(50, 58, 34, 19, '#e9b54c');
    [[36, 54], [62, 52], [49, 64]].forEach(function (p) { s += circle(p[0], p[1], 13, c) + circle(p[0] - 4, p[1] - 4, 3.5, shade(c, 0.5), ' opacity=".8"'); });
    return s + scatter(r, 8, 50, 54, 24, 12, function (x, y) { return ellipse(x, y, 2, 1, '#7fb069'); });
  },
  drink: function (c, r) {
    return path('M31 22h38l-5 62q-14 6-28 0z', '#eef4f8', ' stroke="#8fa3b3" stroke-width="2"') + path('M34 34h32l-4 48q-12 4-24 0z', c) +
      ellipse(50, 34, 16, 4, shade(c, 0.4)) + path('M56 30L70 8', 'none', ' stroke="#d1495b" stroke-width="4" stroke-linecap="round"') +
      scatter(r, 6, 50, 58, 10, 18, function (x, y) { return circle(x, y, 2.2, '#fff', ' opacity=".6"'); });
  },
  dosa: function (c) {
    return ellipse(50, 66, 44, 22, '#c9ced6') + path('M10 62L84 30q10 8 2 22L22 76q-12-2-12-14z', c) +
      path('M20 64L82 36', 'none', ' stroke="' + shade(c, -0.3) + '" stroke-width="2"') + circle(30, 80, 8, '#e8f0d8') + circle(70, 74, 8, '#b5462c');
  },
  dumpling: function (c) {
    var s = ellipse(50, 62, 42, 26, '#b98b52') + ellipse(50, 58, 36, 21, '#d9b277');
    [[34, 56], [54, 48], [68, 62], [46, 66]].forEach(function (p) {
      s += path('M' + (p[0] - 13) + ' ' + (p[1] + 4) + 'q2-18 13-18t13 18q-13 8-26 0z', c, ' stroke="#b9ab8c" stroke-width="1.2"') +
        path('M' + (p[0] - 5) + ' ' + (p[1] - 10) + 'q5 5 10 0', 'none', ' stroke="#b9ab8c" stroke-width="1.2"');
    });
    return s;
  },
  noodles: function (c, r) {
    var s = path('M10 50h80q-5 36-40 36T10 50z', '#8d2f4b') + ellipse(50, 50, 40, 13, '#5f1d31');
    for (var i = 0; i < 9; i++) {
      var y = 36 + Math.round(r() * 16), x = 18 + Math.round(r() * 18);
      s += path('M' + x + ' ' + y + 'q12-12 24 0t24 0', 'none', ' stroke="' + shade(c, (i % 3) * 0.2) + '" stroke-width="3.5" stroke-linecap="round"');
    }
    return s + scatter(r, 8, 50, 45, 26, 9, function (x, y) { return '<rect x="' + x + '" y="' + y + '" width="6" height="3" rx="1" fill="' + (r() < 0.5 ? '#3f8a3a' : '#c2371d') + '"/>'; });
  },
  pizza: function (c, r) {
    return circle(50, 50, 40, '#d9a05b') + circle(50, 50, 33, c) + path('M50 10v80M10 50h80M22 22l56 56M78 22L22 78', 'none', ' stroke="#d9a05b" stroke-width="1.2"') +
      scatter(r, 14, 50, 50, 26, 26, function (x, y) { return r() < 0.5 ? '<rect x="' + (x - 4) + '" y="' + (y - 4) + '" width="8" height="8" rx="2" fill="#fbf0d4"/>' : circle(x, y, 3.5, r() < 0.5 ? '#3f8a3a' : '#8d2f4b'); });
  },
  sandwich: function (c) {
    return path('M14 70L50 20l36 50z', c, ' stroke="#8a5a2b" stroke-width="3" stroke-linejoin="round"') + path('M20 70h60l-4 8H24z', '#5d9c46') +
      path('M24 78h52l-3 6H27z', '#d1495b') + path('M27 84h46l-4 6H31z', c) + path('M38 52l24 0M32 62h36', 'none', ' stroke="#8a5a2b" stroke-width="3" stroke-linecap="round"');
  },
  thali: function (c, r) {
    var s = circle(50, 50, 42, '#aab2bd') + circle(50, 50, 39, '#d5dae1');
    [[34, 32, c], [56, 26, '#4f7a2a'], [73, 44, '#d9a521']].forEach(function (p) { s += circle(p[0], p[1], 11, '#eef1f4') + circle(p[0], p[1], 8.5, p[2]); });
    return s + ellipse(40, 62, 19, 16, '#e7b95e') + ellipse(68, 70, 13, 10, '#f6f1e0') +
      scatter(r, 6, 40, 62, 13, 11, function (x, y) { return circle(x, y, 2, '#a86f2c'); });
  }
};

var BACKDROPS = ['#f3e9d8', '#e4eee6', '#e9e4f2', '#f4e3da', '#dfeaf1', '#f1edd2'];

function dishSvg(art, color, seed, w) {
  var r = rng('art', seed);
  var back = r.pick(BACKDROPS);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="' + (w || 96) + '" height="' + (w || 96) + '" role="img">' +
    '<rect width="100" height="100" fill="' + back + '"/>' + (SHAPES[art] || SHAPES.curry)(color, r) + '</svg>';
}

/** A wide cover for a restaurant: two or three of its dishes side by side. */
function coverSvg(listing) {
  var r = rng('cover', listing.shop, listing.id);
  var dishes = menuOf(listing).dishes.filter(function (d) { return d.section !== 'Drinks'; });
  var backs = ['#25404a', '#4a2d4f', '#5a3a2a', '#2d4a35', '#3a3358', '#53313b'];
  var s = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140" preserveAspectRatio="xMidYMid slice" role="img"><rect width="320" height="140" fill="' + r.pick(backs) + '"/>';
  for (var i = 0; i < 7; i++) s += circle(Math.round(r() * 320), Math.round(r() * 140), Math.round(8 + r() * 26), '#fff', ' opacity=".06"');
  [[14, 16, 1.1], [106, 6, 1.3], [220, 22, 1.05]].forEach(function (p, n) {
    var d = dishes[(r.int(0, 99) + n * 3) % dishes.length];
    s += '<g transform="translate(' + p[0] + ' ' + p[1] + ') scale(' + p[2] + ')">' + SHAPES[d.art](d.color, r) + '</g>';
  });
  return s + '</svg>';
}
