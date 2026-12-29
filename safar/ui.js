import { station, seats, seatType, pretty, hhmm, dayOf, startOf, DAY, duration, price, cancellationFee } from './rail.js';

export function esc(str) {
  return String(str ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
}
const paths = {
  arrow: 'M4 12h16m-7-7 7 7-7 7',
  back: 'M20 12H4m7-7-7 7 7 7',
  left: 'M15 6l-6 6 6 6',
  right: 'M9 6l6 6-6 6',
  plus: 'M5 12h14m-7 7V5',
  minus: 'M5 12h14',
  swap: 'M7 20V4m-4 4 4-4 4 4m6-4v16m-4-4 4 4 4-4',
  date: 'M5 5h14q2 0 2 2v12q0 2-2 2H5q-2 0-2-2V7q0-2 2-2Zm2-3v6m10-6v6M3 11h18M7 15h2m3 0h2',
  person: 'M16 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-8 8-8t8 8',
  ticket: 'M3 5h18v5a2 2 0 0 0 0 4v5H3v-5a2 2 0 0 0 0-4V5Zm12 0v2m0 4v2m0 4v2',
  train: 'M8 3h8q4 0 4 4v9q0 2-2 2H6q-2 0-2-2V7q0-4 4-4ZM4 11h16M8 15h1m6 0h1M8 18l-3 4m11-4 3 4',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  close: 'M5 5l14 14M19 5 5 19',
  check: 'M4 12l5 5L20 6',
  down: 'M6 9l6 6 6-6',
  refresh: 'M20 10a8 8 0 1 0-1 7m1-13v6h-6',
  filter: 'M3 7h4m4 0h10M3 17h10m4 0h4M7 5h4v4H7zm6 10h4v4h-4z',
  sort: 'M4 6h16M4 12h11M4 18h6',
  print: 'M7 8V3h10v5M6 18H4q-2 0-2-2v-6q0-2 2-2h16q2 0 2 2v6q0 2-2 2h-2M6 14h12v7H6zm11-3h1',
  pdf: 'M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5',
  dot: 'M19 12a7 7 0 1 1-14 0 7 7 0 1 1 14 0M13 12a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
  pin: 'M20 10q0 5-8 12-8-7-8-12a8 8 0 1 1 16 0M15 10a3 3 0 1 1-6 0 3 3 0 1 1 6 0'
};
export const icon = (name, size = 19) => '<svg aria-hidden="true" class="icon" width="' + size + '" height="' + size + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.9"><path d="' + paths[name] + '"/></svg>';
export const pair = t => esc(station(t.from)?.name) + ' ' + icon('arrow') + ' ' + esc(station(t.to)?.name);
export const countLabel = count => count + (count === 1 ? ' traveller' : ' travellers');
export const waitingLabel = (first, count) => 'WL ' + first + (count > 1 ? '–' + (first + count - 1) : '');
export const assigned = (ticket, i) => ticket.first ? 'WL ' + (ticket.first + i) : ticket.seats[i];
export const message = (heading, detail, link = '#home', words = 'Back to search', symbol = 'train') =>
  '<section class="wrap empty"><div class="stamp">' + icon(symbol, 34) + '</div><h1>' + esc(heading) + '</h1><p>' + esc(detail) +
  '</p><a class="primary" href="' + link + '">' + esc(words) + icon('arrow') + '</a></section>';
export const step = (n, back, label) =>
  '<div class="step"><a href="' + back + '">' + icon('back', 17) + label + '</a><div class="progress" aria-label="Step ' + n +
  ' of 4">' + [1,2,3,4].map(i => '<i class="' + (i <= n ? 'done' : '') + '"></i>').join('') + 'Step ' + n + ' of 4</div></div>';

export function changes(t) {
  if (t.off) return '<p class="bad service">Train cancelled</p>';
  let info = '';
  if (t.delay) info += '<span class="warn">Delayed ' + t.delay + ' min · Was ' + hhmm(t.planned) + '</span>';
  if (t.platform !== t.original) info += '<span class="warn">Platform changed from ' + t.original + ' to ' + t.platform + '</span>';
  return info ? '<div class="changes">' + info + '</div>' : '';
}
const dayDiff = (date, ms) => (startOf(dayOf(ms)) - startOf(date)) / DAY;
export function times(t, full = false) {
  const point = (code, ms) => {
    const extra = dayDiff(t.date, ms);
    return '<div class="point"><b>' + hhmm(ms) + (extra ? '<sup title="Days after travel date">+' + extra + '</sup>' : '') +
      '</b><span>' + (full ? station(code).name : code) + '</span></div>';
  };
  return '<div class="times">' + point(t.from, t.depart) + '<div class="track"><span>' + duration(t.mins) + '</span><i></i></div>' +
    point(t.to, t.arrive) + '</div>';
}
export function trainHead(t) {
  return '<div class="train-head"><b>' + t.name + '</b><span>#' + t.id + '</span></div>';
}
export function availability(t, count) {
  if (t.off) return { kind: 'bad', text: 'Cancelled', disabled: true };
  if (t.departed) return { kind: 'muted', text: 'Departed', disabled: true };
  if (!t.free.length) return { kind: 'wait', text: 'Waiting list · ' + t.first, label: 'View list' };
  if (t.free.length < count) return { kind: 'warn', text: 'Only ' + t.free.length + ' left', disabled: true };
  if (t.free.length <= 4) return { kind: 'warn', text: 'Only ' + t.free.length + ' left', label: 'Choose seats' };
  return { kind: 'good', text: t.free.length + ' seats left', label: 'Choose seats' };
}
export function result(t, count) {
  const a = availability(t, count);
  return '<article class="panel result" data-train="' + t.id + '">' + trainHead(t) + times(t) +
    '<div class="bits"><span class="' + a.kind + '">' + a.text + '</span><span>Platform ' + t.platform + '</span></div>' +
    (t.off ? '' : changes(t)) + '<div class="result-foot"><div><strong>' + price(t.fare) + '</strong> <span class="sub">each</span></div>' +
    (a.disabled ? '<small>' + (t.off || t.departed ? 'Booking closed' : 'Try fewer travellers') + '</small>' :
      '<a class="' + (t.free.length ? 'primary' : 'outline') + ' small" href="#seats/' + t.id + '">' + a.label + icon('right', 16) + '</a>') + '</div></article>';
}
export function trip(t) {
  return '<section class="panel trip">' + trainHead(t) + '<p>' + pretty(t.date, true) + ' · Platform ' + t.platform +
    '</p>' + times(t, true) + changes(t) + '</section>';
}

export function coach(t, chosen) {
  return '<div class="legend"><span><i></i>Open</span><span><i class="selected"></i>Selected</span><span><i class="occupied"></i>Taken</span></div>' +
    '<div class="coach" role="group" aria-label="Coach C1, two seats each side of the aisle">' +
    '<div class="nose">' + icon('train', 20) + 'Coach C1</div><div class="plan">' +
    seats.map((s, i) => {
      const busy = !t.free.includes(s), yes = chosen.includes(s);
      return (i % 4 === 2 ? '<span class="aisle" aria-hidden="true">' + (i === 10 ? 'Aisle' : '') + '</span>' : '') +
        '<button data-seat="' + s + '" aria-label="' + s + ', ' + seatType(s) + (busy ? ', taken' : '') + '" aria-pressed="' +
        yes + '" class="seat' + (yes ? ' selected' : '') + (busy ? ' occupied' : '') + '"' + (busy ? ' disabled' : '') + '>' + s + '</button>';
    }).join('') + '</div><div class="coach-foot"><span>Window</span><span>Window</span></div></div>';
}

export function breakdown(b) {
  return '<dl class="fare"><div><dt>' + countLabel(b.count) + ' × ' + price(b.fare) + '</dt><dd>' + price(b.subtotal) +
    '</dd></div><div><dt>Booking fee</dt><dd>' + price(b.fee) + '</dd></div><div><dt>Total</dt><dd>' + price(b.total) + '</dd></div></dl>';
}
export function namesTable(t) {
  return '<ol class="people">' + t.names.map((n, i) => '<li><b>' + esc(n) + '</b><span>' +
    (t.first ? '' : 'C1 · ') + assigned(t, i) + '</span></li>').join('') + '</ol>';
}
export function policy(t) {
  return t.first ? 'No seat is assigned. Cancel before departure for a full refund.' :
    'Cancel before departure for a refund less ' + price(cancellationFee) + ' per traveller.';
}
export function status(t) {
  if (t.cancelled) return '<span class="bad">Cancelled</span>';
  if (t.first) return '<span class="wait">Waiting list · ' + t.first + '</span>';
  if (t.train.arrived) return '<span class="muted">Completed</span>';
  if (t.train.departed) return '<span class="good">In transit</span>';
  return '<span class="good">' + icon('check', 15) + 'Booked</span>';
}
export const refundLabel = t => (t.cancelled.cause === 'service' ? 'Safar cancelled this train.' : 'You cancelled this journey.') +
  ' ' + price(t.cancelled.refund) + ' would come back to you.';
export function receipt(t) {
  const r = t.train;
  return '<article id="ticket" class="ticket panel"><div class="stub"><div class="ticket-logo"><img src="brand.svg" width="30" height="28" alt="">Safar</div>' +
    status(t) + '</div><div class="coupon"><div class="spread"><span class="ref">' + t.ref + '</span><strong>' + pretty(r.date, true) + '</strong></div>' +
    times(r, true) + trainHead(r) + '<div class="bits"><span>Platform ' + r.platform + '</span><span>' +
    (t.first ? 'No seat assigned' : 'Coach C1') + '</span></div>' +
    (t.cancelled ? '<p class="notice refund">' + refundLabel(t) + '</p>' : changes(r)) +
    '</div><div class="perforation"></div><div class="coupon"><h2>Travellers</h2>' + namesTable(t) +
    '<div class="spread total"><strong>Ticket total</strong><strong>' + price(t.bill.total) + '</strong></div>' +
    '<small>All times are in IST. Made-up ticket, invalid for travel.</small></div></article>';
}
