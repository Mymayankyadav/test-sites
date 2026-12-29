import { station, stations, forText, pretty, startOf, plus, monthLabel, weekday, DAY, OFFSET } from './rail.js';
import { icon, esc, pair, result, step, countLabel } from './ui.js';

const recommendations = [
  ['GMR', 'NLP', 'Harbour line', 'harbour'],
  ['CDL', 'PNC', 'Hill line', 'ridge'],
  ['AMW', 'KSB', 'Sunset line', 'dunes']
];
function field(which, txt) {
  const id = which.toLowerCase();
  return '<div class="place" id="box-' + id + '">' + icon(id === 'from' ? 'dot' : 'pin', 23) +
    '<label for="' + id + '">' + which + '<input id="' + id + '" autocomplete="off" autocorrect="off" spellcheck="false" role="combobox" ' +
      'aria-controls="list-' + id + '" aria-autocomplete="list" aria-expanded="false" placeholder="Station or code" maxlength="40" value="' + esc(txt) + '"></label>' +
    '<span class="code">' + (forText(txt)?.code ?? '') + '</span><div class="suggest panel" role="listbox" id="list-' + id + '" hidden></div></div>';
}
export function searchForm(d) {
  return '<section id="home"><div class="hero"><h1>Where next?</h1></div><div class="wrap home-body">' +
    '<form id="search" class="panel" novalidate><div class="stations">' + field('From', d.from) +
    '<button id="swap" class="round" type="button" aria-label="Swap stations">' + icon('swap', 22) + '</button>' + field('To', d.to) + '</div>' +
    '<div class="options"><button type="button" id="date">' + icon('date', 22) + '<span><span class="label">Departure</span><b>' +
    pretty(d.date) + '</b></span>' + icon('down', 16) + '</button>' +
    '<div class="counter"><span class="label">Travellers</span><div><button type="button" id="less" aria-label="One fewer traveller">' + icon('minus', 17) + '</button>' +
    '<output id="count">' + d.count + '</output><button type="button" id="more" aria-label="One more traveller">' + icon('plus', 17) +
    '</button></div></div></div><p class="error" id="route-error" role="alert"></p>' +
    '<button class="primary wide" id="find">' + icon('train', 21) + 'Find trains</button></form>' +
    '<section class="ideas"><h2>Popular routes</h2><div class="suggested">' + recommendations.map(([from,to,line,img]) =>
      '<button data-route="' + from + '/' + to + '"><img src="' + img + '.svg" alt="" width="55" height="49"><span><strong>' +
      pair({from,to}) + '</strong><small>' + line + '</small></span>' + icon('right', 17) + '</button>').join('') +
    '</div></section></div></section>';
}

export function wireSearch(d, save, find, openCalendar) {
  const $ = id => document.getElementById(id);
  const updateCount = delta => {
    d.count = Math.min(4, Math.max(1, d.count + delta));
    $('count').textContent = d.count;
    $('less').disabled = d.count === 1;
    $('more').disabled = d.count === 4;
    save();
  };
  updateCount(0);
  $('less').onclick = () => updateCount(-1);
  $('more').onclick = () => updateCount(1);
  $('date').onclick = openCalendar;
  const update = id => {
    d[id] = $(id).value;
    $('box-' + id).querySelector('.code').textContent = forText(d[id])?.code ?? '';
    $('route-error').textContent = '';
    save();
  };
  for (const id of ['from', 'to']) {
    const input = $(id), list = $('list-' + id);
    let matches, idx;
    const close = () => {
      list.hidden = true;
      input.setAttribute('aria-expanded', 'false');
      input.removeAttribute('aria-activedescendant');
    };
    const select = n => {
      if (!matches[n]) return;
      input.value = matches[n].name;
      update(id);
      close();
    };
    const suggest = (all = false) => {
      const needle = all ? '' : input.value.trim().toLowerCase();
      matches = stations.filter(s => [s.name, s.code, s.area].some(w => w.toLowerCase().includes(needle)));
      idx = -1;
      list.innerHTML = matches.map((s, i) => '<button id="choice-' + id + i + '" data-choice="' + i +
        '" type="button" role="option" aria-selected="false" tabindex="-1">' + icon('train') + '<span>' + s.name +
        '<small>' + s.area + '</small></span><b>' + s.code + '</b></button>').join('') ||
        '<p>No station found. Try a name or code.</p>';
      list.hidden = false;
      input.setAttribute('aria-expanded', 'true');
    };
    input.onfocus = () => { input.select(); suggest(!!forText(input.value)); };
    input.onclick = () => { if (list.hidden) suggest(!!forText(input.value)); };
    input.oninput = () => { update(id); suggest(); };
    input.onblur = close;
    input.onkeydown = e => {
      if (e.key === 'Escape') close();
      if (e.key === 'Enter' && !list.hidden && matches.length && (idx >= 0 || matches.length === 1)) {
        e.preventDefault(); select(Math.max(0, idx));
      }
      if (/^Arrow(Up|Down)$/.test(e.key)) {
        e.preventDefault();
        if (list.hidden) suggest(true);
        if (!matches.length) return;
        idx = e.key === 'ArrowDown' ? (idx + 1) % matches.length : (idx <= 0 ? matches.length - 1 : idx - 1);
        [...list.children].forEach((option, i) => option.setAttribute('aria-selected', String(i === idx)));
        input.setAttribute('aria-activedescendant', list.children[idx].id);
        list.children[idx].scrollIntoView({ block: 'nearest' });
      }
    };
    list.onmousedown = e => e.preventDefault();
    list.onclick = e => {
      const option = e.target.closest('[data-choice]');
      if (option) select(Number(option.dataset.choice));
    };
  }
  $('swap').onclick = () => {
    [$('from').value, $('to').value] = [$('to').value, $('from').value];
    update('from'); update('to');
  };
  $('search').onsubmit = e => {
    e.preventDefault();
    const from = forText(d.from), to = forText(d.to);
    if (!from || !to) { $('route-error').textContent = 'Choose both stations from the suggestions.'; return; }
    if (from === to) { $('route-error').textContent = 'Choose two different stations.'; return; }
    find(from.code, to.code);
  };
  for (const b of document.querySelectorAll('.suggested [data-route]')) b.onclick = () => find(...b.dataset.route.split('/'));
}

export function calendar(selected, month, today, last) {
  const first = month.slice(0, 7) + '-01', next = plus(first, 32).slice(0, 7) + '-01';
  const cells = Array.from({ length: (startOf(next) - startOf(first)) / DAY }, (_, i) => {
    const date = plus(first, i), label = pretty(date, true);
    const unavailable = date < today || date > last;
    return '<button data-date="' + date + '" aria-label="' + label + '" ' + (unavailable ? 'disabled ' : '') +
      (date === today ? 'aria-current="date" ' : '') + 'aria-pressed="' + (selected === date) + '">' + (i + 1) + '</button>';
  }).join('');
  return '<div id="calendar"><h2 id="dialog-title">Pick a departure date</h2><div class="cal-title">' +
    '<button id="prev-month" class="round" aria-label="Previous month"' + (first <= today ? ' disabled' : '') + '>' + icon('left') +
    '</button><strong aria-live="polite">' + monthLabel(first) + '</strong><button id="next-month" class="round" aria-label="Next month"' +
    (next > last ? ' disabled' : '') + '>' + icon('right') + '</button></div><div class="days">' +
    ['Mo','Tu','We','Th','Fr','Sa','Su'].map(s => '<b>' + s + '</b>').join('') +
    '<i></i>'.repeat((weekday(first) + 6) % 7) + cells + '</div><div class="shortcuts"><button data-date="' + today + '">Today</button>' +
    '<button data-date="' + plus(today, 1) + '">Tomorrow</button></div></div>';
}
export function trainList(q, today, last) {
  return '<section class="wrap" id="trains">' + step(1, '#home', 'Edit search') + '<h1 class="pair">' + pair(q) +
    '</h1><div class="dates panel"><button id="earlier" aria-label="Previous day"' + (q.date <= today ? ' disabled' : '') + '>' +
    icon('left') + '</button><button id="date">' + icon('date') + pretty(q.date, true) + icon('down', 15) +
    '</button><button id="later" aria-label="Next day"' + (q.date >= last ? ' disabled' : '') + '>' + icon('right') + '</button></div>' +
    '<div id="controls"><label>' + icon('filter') + '<select id="filter" aria-label="Filter trains"><option value="all">All trains</option>' +
    '<option value="open">Open seats</option><option value="am">Morning</option><option value="pm">Afternoon</option><option value="eve">Evening</option><option value="wait">Waiting list</option></select></label>' +
    '<label>' + icon('sort') + '<select id="sort" aria-label="Sort trains"><option value="depart">Departure</option><option value="arrive">Arrival</option>' +
    '<option value="mins">Fastest first</option><option value="fare">Lowest fare</option></select></label></div>' +
    '<p id="result-count" role="status"></p><div id="results"></div></section>';
}
export function filtered(trains, filter, sort, count) {
  const list = trains.filter(t => {
    const hour = new Date(t.depart + OFFSET).getUTCHours();
    if (filter === 'am') return hour < 12;
    if (filter === 'pm') return hour >= 12 && hour < 17;
    if (filter === 'eve') return hour >= 17;
    if (filter === 'open') return !t.off && !t.departed && t.free.length >= count;
    if (filter === 'wait') return !t.off && !t.departed && !t.free.length;
    return true;
  }).sort((a,b) => a[sort] - b[sort]);
  const subtitle = list.length + (list.length === 1 ? ' train' : ' trains') + ' · ' + countLabel(count) + ' · Times in IST';
  return { subtitle, html: list.map(t => result(t, count)).join('') };
}
