import { plus, pretty, station, stations, bill, price, nameError, seatType, hhmm } from './rail.js';
import { esc, icon, message, step, pair, trip, coach, changes, availability, countLabel, assigned, waitingLabel,
  namesTable, breakdown, policy, receipt, status, refundLabel } from './ui.js';
import { searchForm, wireSearch, calendar, trainList, filtered } from './search.js';
import { downloadTicket } from './pdf.js';

const $ = id => document.getElementById(id);
const $$ = s => [...document.querySelectorAll(s)];
const main = $('main'), dialog = $('modal');
const storage = 'safar.trip.v1';
let draft = {};
try { draft = JSON.parse(sessionStorage.getItem(storage)) || {}; } catch {}
function save() {
  try { sessionStorage.setItem(storage, JSON.stringify(draft)); } catch {}
}
const current = () => location.hash.slice(1) || 'home';
const query = obj => '?' + new URLSearchParams(obj);
const form = () => draft.form;
const search = () => draft.search;
let today, last, syncTime, localTime, actionId = 0, queueTimer, holdTimer, loadTimer;
const now = () => syncTime + (performance.now() - localTime);
function clock(d) {
  if (!d.now) return;
  syncTime = d.now;
  localTime = performance.now();
  today = d.today;
  last = d.last;
  if (!draft.form) {
    draft.form = { from: stations[0].name, to: stations[1].name, count: 1, date: plus(today, 1) };
    draft.search = { from: stations[0].code, to: stations[1].code, count: 1, date: plus(today, 1) };
    save();
  }
}
function display(html, title) {
  clearInterval(holdTimer);
  document.title = title + ' · Safar';
  main.innerHTML = html;
  document.body.dataset.route = current();
}
function go(to, replace = false) {
  if (current() === to) navigate();
  else if (replace) { history.replaceState(null, '', '#' + to); navigate(); }
  else location.hash = to;
}
const button = (id, title, sym = 'arrow', cl = 'primary wide') => '<button id="' + id + '" class="' + cl + '">' + title + (sym ? icon(sym) : '') + '</button>';
function modal(body) {
  dialog.innerHTML = '<button type="button" id="dismiss" aria-label="Close" class="round">' + icon('close', 18) + '</button>' +
    body + '<div id="modal-error" role="alert" hidden></div><div id="modal-progress" role="status"></div>';
  if (!dialog.open) dialog.showModal();
  $('dismiss').onclick = () => dialog.close();
}
function clearError() {
  for (const box of [$('alert'), $('modal-error')]) if (box) { box.hidden = true; box.innerHTML = ''; }
}
function error(words, retry) {
  const box = dialog.open ? $('modal-error') : $('alert');
  box.innerHTML = '<span>' + esc(words) + '</span>' + (retry ? '<button class="plain" id="retry">Try again</button>' : '');
  box.hidden = false;
  if (retry) $('retry').onclick = retry;
  if (!dialog.open) box.scrollIntoView({ block: 'nearest' });
}
function ready() {
  clearTimeout(loadTimer);
  $('loading').hidden = true;
  if ($('modal-progress')) $('modal-progress').textContent = '';
  document.body.dataset.ready = 'true';
  main.setAttribute('aria-busy', 'false');
}
function loading(text) {
  document.body.dataset.ready = 'false';
  main.setAttribute('aria-busy', 'true');
  clearTimeout(loadTimer);
  const show = () => {
    if (dialog.open) $('modal-progress').textContent = text;
    else { $('progress').textContent = text; $('loading').hidden = false; }
  };
  if (!main.children.length) show();
  else loadTimer = setTimeout(show, 160);
}

// Repeating a request reuses its reviewed data. An old reply cannot replace the new route.
async function run(label, work, success, fail) {
  const id = ++actionId;
  const retry = () => run(label, work, success, fail);
  clearError();
  clearTimeout(queueTimer);
  loading(label);
  const d = await work();
  if (id !== actionId) return;
  ready();
  clock(d);
  if (d.before) {
    display('<section id="queue" class="wrap"><img src="valley.svg" alt=""><div class="panel"><span class="eyebrow">Booking queue</span>' +
      '<h1 aria-live="polite">' + d.before.toLocaleString('en-IN') + ' before you</h1>' +
      '<progress value="' + (d.size - d.before) + '" max="' + d.size + '"></progress>' +
      '<p>Keep this page open. We’ll let you in automatically when it’s your turn.</p></div></section>', 'Booking queue');
    queueTimer = setTimeout(retry, 1050);
    return;
  }
  if (d.needSignIn) {
    if (!main.children.length) locked(d.over);
    signIn(retry, d.over);
    return;
  }
  if (!d.ok) {
    if (d.expired || d.cancelled) { if (dialog.open) dialog.close(); ended(d.error, d.cancelled); return; }
    if (d.badDate) {
      form().date = plus(today, 1); save(); home();
      error('That travel date has passed or is out of range. Pick another date.');
      return;
    }
    if (fail && fail(d)) return;
    if (!main.children.length && d.status >= 400 && d.status < 500) {
      display(message('Unable to open this trip', d.error), 'Trip unavailable');
      return;
    }
    error(d.error || 'We could not reach Safar.', retry);
    return;
  }
  success(d);
}
function account(me = town.me) {
  $('account').innerHTML = icon('person', 17) + '<span>' + (me ? esc(me.name.split(' ')[0]) : 'Sign in') + '</span>';
  $('account').setAttribute('aria-label', me ? 'Account for ' + me.name : 'Sign in');
  $('journeys-link').innerHTML = icon('ticket', 18) + 'My journeys';
}
function locked(over) {
  display('<section class="wrap empty"><div class="stamp">' + icon('person', 34) + '</div><h1>' +
    (over ? 'You were signed out' : 'Sign in to continue') + '</h1><p>Return to this page with a made-up name and the code from the postbox.</p>' +
    button('resume', 'Sign in') + '</section>', 'Sign in');
  $('resume').onclick = () => signIn(navigate);
}
function signIn(done = navigate, over = false) {
  const ask = (name = '') => {
    modal('<h2 id="dialog-title">' + (over ? 'Sign in again' : 'Sign in to Safar') + '</h2>' +
      '<p>' + (over ? 'You were signed out. Your entries are still here.' : 'Use a made-up name. We’ll send a code to its postbox.') + '</p>' +
      '<form id="name-form" novalidate><label>Made-up name<input autocomplete="username" id="account-name" value="' + esc(name) +
      '" placeholder="e.g. monsoon" maxlength="24"></label>' + button('send-code', 'Send code') + '</form>');
    $('account-name').focus();
    $('name-form').onsubmit = e => {
      e.preventDefault();
      const name = $('account-name').value;
      run('Sending your code…', () => town.askCode(name), d => {
        modal('<h2 id="dialog-title">Check the postbox</h2><p>Enter the six-digit code for <strong>' + esc(d.name) +
          '</strong>. It works for five minutes.</p><a class="postbox" target="_blank" rel="noopener" href="' +
          esc(town.postbox(d.name)) + '">Open postbox ' + icon('arrow', 17) + '</a>' +
          '<form id="code-form" novalidate><label>Sign-in code<input id="digits" autocomplete="one-time-code" inputmode="numeric" maxlength="6"></label>' +
          button('confirm-code', 'Sign in') + '</form><button class="plain" id="another">Ask for another code</button>');
        $('digits').focus();
        $('another').onclick = () => ask(d.name);
        $('code-form').onsubmit = e => {
          e.preventDefault();
          const digits = $('digits').value;
          run('Checking your code…', () => town.giveCode(digits), () => { dialog.close(); done(); },
            d => d.status === 403 && (error(d.error), true));
        };
      }, d => d.status === 400 && (error(d.error), true));
    };
  };
  ask();
}
$('account').onclick = () => {
  if (!town.me) { signIn(); return; }
  modal('<h2 id="dialog-title">Your account</h2><p>Signed in as <b>' + esc(town.me.name) + '</b></p>' +
    '<a class="primary wide" href="#journeys" id="my-link">My journeys</a>' + button('signout', 'Sign out', '', 'plain'));
  $('my-link').onclick = () => dialog.close();
  $('signout').onclick = () => run('Signing out…', () => town.signOut(), () => {
    dialog.close();
    if (/^(travellers|summary|journeys|ticket)/.test(current())) locked(true);
    else navigate();
  });
};
account();
town.on(me => account(me));
document.querySelector('.skip').onclick = e => { e.preventDefault(); main.focus(); };
function chooseDate(onPick) {
  const selected = form().date;
  const show = month => {
    modal(calendar(selected, month, today, last));
    const first = month.slice(0, 7) + '-01';
    $('prev-month').onclick = () => show(plus(first, -1));
    $('next-month').onclick = () => show(plus(first, 32));
    for (const b of $$('[data-date]')) b.onclick = () => { dialog.close(); onPick(b.dataset.date); };
  };
  show(selected);
}
function home() {
  const d = form();
  if (d.date < today || d.date > last) d.date = plus(today, 1);
  display(searchForm(d), 'Train tickets');
  wireSearch(d, save, (from, to) => {
    d.from = station(from).name; d.to = station(to).name;
    draft.search = { from, to, date: d.date, count: d.count };
    draft.filter = 'all'; draft.sort = 'depart';
    save(); go('trains');
  }, () => chooseDate(date => { d.date = date; save(); home(); $('date').focus(); }));
}
function results() {
  const q = search();
  run('Finding trains…', () => town.get('/trains' + query(q)), ({ trains }) => {
    display(trainList(q, today, last), 'Choose a train');
    const move = date => { q.date = form().date = date; save(); results(); };
    $('earlier').onclick = () => move(plus(q.date, -1));
    $('later').onclick = () => move(plus(q.date, 1));
    $('date').onclick = () => chooseDate(move);
    $('controls').hidden = trains.length === 0;
    $('filter').value = draft.filter || 'all';
    $('sort').value = draft.sort || 'depart';
    const redraw = () => {
      draft.filter = $('filter').value;
      draft.sort = $('sort').value;
      save();
      const { subtitle, html } = filtered(trains, draft.filter, draft.sort, q.count);
      $('result-count').textContent = subtitle;
      $('results').innerHTML = html || '<section class="panel no-results"><div class="stamp">' + icon('train', 30) + '</div>' +
        (trains.length ? '<h2>No matching trains</h2><p>Try changing the filter.</p>' + button('reset', 'Clear filter', '', 'outline small') :
          '<h2>No trains that day</h2><p>This hill route runs on Saturdays and Sundays. Pick a weekend or try another route.</p>' +
          button('pick-again', 'Change date', 'date', 'outline small')) + '</section>';
      if ($('reset')) $('reset').onclick = () => { $('filter').value = 'all'; redraw(); };
      if ($('pick-again')) $('pick-again').onclick = () => chooseDate(move);
    };
    $('filter').onchange = $('sort').onchange = redraw;
    redraw();
  });
}

function seatsPage(t, note = '') {
  const { count } = search(), a = availability(t, count);
  if (a.disabled) {
    display(message('Seats unavailable', a.text + '. Pick another train or change the number of travellers.', '#trains', 'View other trains'), 'Seats unavailable');
    return;
  }
  const key = t.date + '/' + t.id + '/' + count;
  if (draft.seatKey !== key) { draft.seatKey = key; draft.seats = []; }
  const old = draft.seats;
  draft.seats = old.filter(s => t.free.includes(s));
  if (old.length > draft.seats.length && !note) note = 'Some of your seats were just taken. Choose again.';
  save();
  const chosen = draft.seats, waiting = !!t.first;
  display('<section id="seats" class="wrap">' + step(2, '#trains', 'Trains') +
    '<h1>' + (waiting ? 'Waiting list' : 'Choose ' + count + (count === 1 ? ' seat' : ' seats')) + '</h1>' +
    '<div class="split"><div>' + trip(t) + '</div><div class="panel choose">' +
    '<p id="plan-note" role="alert"' + (note ? '' : ' hidden') + '>' + esc(note) + '</p>' +
    (waiting ? '<div id="waiting"><span class="wait">' + waitingLabel(t.first, count) + '</span><h2>No seats left</h2>' +
      '<p>You can join the waiting list. This gives you a number, without a confirmed seat. You can cancel for a full refund before departure.</p></div>' :
      coach(t, chosen)) +
    '<div id="selection" aria-live="polite"></div><div class="spread estimate"><b>' + price(bill(t.fare, count).total) +
    '</b><span class="sub">Includes ' + price(bill(t.fare, count).fee) + ' booking fee</span></div>' +
    button('hold', waiting ? 'Hold my place' : 'Hold ' + (count === 1 ? 'seat' : 'seats')) +
    '<p class="sub centre">' + (town.me ? 'Your hold begins on the next step.' : 'Sign in to start your hold.') +
    '</p></div></div></section>', waiting ? 'Waiting list' : 'Choose seats');
  const update = () => {
    for (const b of $$('[data-seat]')) {
      const yes = chosen.includes(b.dataset.seat);
      b.classList.toggle('selected', yes);
      b.setAttribute('aria-pressed', String(yes));
    }
    $('selection').textContent = waiting ? countLabel(count) : chosen.length ?
      chosen.map(s => s + '\u00a0·\u00a0' + seatType(s)).join(' / ') : 'Select ' + count + (count === 1 ? ' seat' : ' seats') + ' on the plan.';
    $('hold').disabled = !waiting && chosen.length !== count;
    save();
  };
  update();
  for (const b of $$('[data-seat]')) b.onclick = () => {
    clearError();
    const seat = b.dataset.seat;
    $('plan-note').hidden = true;
    if (chosen.includes(seat)) chosen.splice(chosen.indexOf(seat), 1);
    else if (chosen.length < count) chosen.push(seat);
    else {
      // For a single traveller the new seat simply replaces the old one.
      if (count === 1) chosen[0] = seat;
      else {
        $('plan-note').textContent = 'Tap a selected seat to free it before choosing another.';
        $('plan-note').hidden = false;
      }
    }
    update();
  };
  $('hold').onclick = () => {
    const request = { ...search(), id: t.id, seats: [...chosen], waiting, first: t.first };
    const make = () => run('Holding your place…', () => town.post('/hold', request), d => {
      remember(d.hold);
      go('travellers/' + d.hold.id);
    }, d => {
      if (!d.train) return false;
      seatsPage(d.train, d.error);
      $('plan-note')?.scrollIntoView({ block: 'center' });
      return true;
    });
    if (town.me) make(); else signIn(make);
  };
}
function remember(h) {
  if (draft.owner !== town.me?.name) draft.names = [];
  draft.owner = town.me?.name;
  draft.current = h.id;
  draft.service = h.trip.id;
  draft.search = { from: h.trip.from, to: h.trip.to, count: h.count, date: h.trip.date };
  draft.form = { from: station(h.trip.from).name, to: station(h.trip.to).name, count: h.count, date: h.trip.date };
  draft.names = Array.from({ length: h.count }, (_, i) => draft.names?.[i] || '');
  save();
}
function ended(reason, cancelled = false) {
  const retry = !cancelled && draft.service;
  display(message(cancelled ? 'Train unavailable' : 'Time is up', reason + (draft.names?.some(Boolean) ? ' Your names are saved in this tab.' : ''),
    retry ? '#seats/' + draft.service : '#trains', retry ? 'Choose again' : 'See trains', 'clock'), 'Hold ended');
  window.scrollTo(0, 0);
}
function countdown(h) {
  const tick = () => {
    const sec = Math.max(0, Math.ceil((h.until - now()) / 1000));
    const clock = $('countdown');
    if (!clock) return;
    clock.textContent = Math.floor(sec / 60) + ':' + String(sec % 60).padStart(2, '0');
    $('timer').classList.toggle('urgent', sec < 60);
    if (!sec && document.body.dataset.ready === 'true') {
      ended('Your hold ended and the places were released.');
    }
  };
  holdTimer = setInterval(tick, 250);
  tick();
}
function holdPage(h, summary) {
  remember(h);
  const names = draft.names;
  if (summary && names.some(nameError)) { go('travellers/' + h.id, true); return; }
  const n = summary ? 4 : 3;
  const detail = summary ?
    '<div class="spread"><h2>Travellers</h2><a class="plain" href="#travellers/' + h.id + '">Edit</a></div>' +
    namesTable({ ...h, names }) + breakdown(h.bill) + '<p class="sub">' + policy(h) + '</p>' +
    button('book', h.first ? 'Join waiting list' : 'Book ticket', 'ticket') + '<p class="sub centre">Made-up booking. No payment needed.</p>' :
    '<form novalidate id="traveller-form"><p>Use made-up names only.</p>' + names.map((name, i) =>
      '<label for="person-' + i + '"><span class="spread">Traveller ' + (i + 1) + '<b>' + (h.first ? '' : 'C1 · ') + assigned(h, i) +
      '</b></span><input id="person-' + i + '" data-person="' + i + '" value="' + esc(name) +
      '" placeholder="e.g. ' + ['Neel Tara','Usha Ray','Kavi Das','Leela Vann'][i] + '" autocomplete="off" maxlength="36" aria-describedby="hint-' +
      i + '"><small class="error" id="hint-' + i + '"></small></label>').join('') +
      button('review', 'Review journey') + '</form>';
  display('<section class="wrap" id="' + (summary ? 'summary' : 'travellers') + '">' +
    step(n, summary ? '#travellers/' + h.id : '#seats/' + h.trip.id, summary ? 'Travellers' : h.first ? 'Waiting list' : 'Change seats') +
    '<h1>' + (summary ? 'Journey summary' : 'Travellers') + '</h1>' +
    '<div id="timer">' + icon('clock') + (h.first ? 'Place held for' : h.count > 1 ? 'Seats held for' : 'Seat held for') +
    ' <strong id="countdown" role="timer"></strong></div><div class="split"><div>' + trip(h.train) +
    '</div><div class="panel details">' + detail + '</div></div>' +
    button('release', 'Release hold', '', 'plain release') + '</section>', summary ? 'Journey summary' : 'Travellers');
  $('release').onclick = () => run('Releasing your hold…', () => town.post('/release', { id: h.id }), () => go('trains'));
  if (!summary) {
    const fields = $$('[data-person]');
    function hint(i, text) {
      $('hint-' + i).textContent = text;
      fields[i].setAttribute('aria-invalid', String(!!text));
    }
    fields.forEach((input, i) => input.oninput = () => { names[i] = input.value; hint(i, ''); save(); });
    $('traveller-form').onsubmit = e => {
      e.preventDefault();
      const errors = names.map(nameError);
      errors.forEach((msg, i) => hint(i, msg));
      if (errors.some(Boolean)) { fields[errors.findIndex(Boolean)].focus(); return; }
      const sent = [...names];
      run('Checking your journey…', () => town.post('/review', { id: h.id, names: sent }), d => {
        if (sent.some((s, i) => s !== names[i])) { error('Names changed. Review the latest entries again.'); return; }
        draft.names = d.names;
        save(); go('summary/' + h.id);
      }, d => {
        if (!d.errors) return false;
        d.errors.forEach((msg, i) => hint(i, msg));
        return true;
      });
    };
  } else {
    $('book').onclick = () => {
      const order = { id: h.id, names: [...names], total: h.bill.total };
      run('Booking your journey…', () => town.post('/book', order), d => {
        draft.names = []; draft.seats = []; delete draft.current; save();
        go('ticket/' + d.ticket.ref, true);
      });
    };
  }
  countdown(h);
}
function ticketPage(t) {
  display('<section class="wrap narrow" id="ticket-page"><div class="step"><a href="#journeys">' + icon('back') +
    'My journeys</a>' + button('refresh', 'Refresh', 'refresh', 'plain') + '</div><h1>' +
    (t.cancelled ? 'Cancelled ticket' : t.first ? 'Waiting list ticket' : 'Your ticket') + '</h1>' +
    receipt(t) + '<div class="actions">' + button('print', 'Print', 'print', 'outline') +
    button('download', 'Save PDF', 'pdf', 'primary') + '</div>' +
    (t.canCancel ? button('cancel', 'Cancel journey', '', 'plain release') : '') + '</section>', t.ref);
  $('refresh').onclick = navigate;
  $('print').onclick = () => window.print();
  $('download').onclick = () => downloadTicket(t);
  if ($('cancel')) $('cancel').onclick = () => {
    modal('<h2 id="dialog-title">Cancel this journey?</h2><p>' + esc(t.train.name) + ' · ' + pretty(t.train.date, true) + '</p>' +
      '<div class="notice">You would get <b>' + price(t.refund) + '</b> back.</div><p>' + policy(t) + ' This cancels the whole ticket.</p>' +
      button('confirm-cancel', 'Cancel journey', '', 'primary destructive wide') + button('keep', 'Keep ticket', '', 'plain'));
    $('keep').onclick = () => dialog.close();
    $('confirm-cancel').onclick = () => run('Cancelling your journey…',
      () => town.post('/cancel', { ref: t.ref, refund: t.refund }), d => { dialog.close(); ticketPage(d.ticket); window.scrollTo(0, 0); });
  };
}
function journeys(d) {
  const held = d.hold;
  display('<section class="wrap" id="journeys"><div class="step"><a href="#home">' + icon('back') + 'Train search</a>' +
    button('refresh', 'Refresh', 'refresh', 'plain') + '</div><h1>My journeys</h1>' +
    (held ? '<a href="#travellers/' + held.id + '" class="notice continue">Finish booking ' + pair(held.trip) + icon('right') + '</a>' : '') +
    '<div class="journey-list">' + (d.tickets.length ? d.tickets.map(t => '<a class="panel journey" href="#ticket/' + t.ref + '">' +
      '<div class="spread"><span class="ref">' + t.ref + '</span>' + status(t) + '</div><h2>' + pair(t.train) + '</h2>' +
      '<p>' + pretty(t.train.date, true) + ' · ' + hhmm(t.train.depart) + '</p><div class="spread"><b>' + t.train.name +
      '</b>' + icon('right') + '</div>' + (t.cancelled ? '<p class="refund">' + refundLabel(t) + '</p>' : changes(t.train)) +
      '</a>').join('') : '<div class="panel no-results"><div class="stamp">' + icon('ticket', 30) +
      '</div><h2>No journeys yet</h2><p>Tickets you book will appear here.</p><a href="#home" class="primary">Find trains</a></div>') +
    '</div></section>', 'My journeys');
  $('refresh').onclick = navigate;
}
function navigate() {
  ++actionId;
  clearTimeout(queueTimer);
  clearInterval(holdTimer);
  if (dialog.open) dialog.close();
  clearError();
  ready();
  const route = current(), [page, id] = route.split('/');
  if (document.body.dataset.route !== route) main.replaceChildren();
  window.scrollTo(0, 0);
  if (page === 'home') { run('Loading train search…', () => town.get('/home'), home); return; }
  if (page === 'journeys') { run('Loading your journeys…', () => town.get('/journeys'), journeys); return; }
  if (page === 'ticket' && id) {
    run('Loading your ticket…', () => town.get('/ticket' + query({ ref: id })), d => ticketPage(d.ticket)); return;
  }
  if (['travellers', 'summary'].includes(page) && id) {
    run('Checking your hold…', () => town.get('/hold' + query({ id })), d => holdPage(d.hold, page === 'summary')); return;
  }
  if (!search()) { run('Loading the timetable…', () => town.get('/home'), navigate); return; }
  if (page === 'trains') { results(); return; }
  if (page === 'seats' && id) {
    run('Checking seats…', () => town.get('/plan' + query({ ...search(), id })), d => seatsPage(d.train)); return;
  }
  display(message('Page unavailable', 'Check the address or start a new search.'), 'Page unavailable');
}
window.addEventListener('hashchange', navigate);
window.addEventListener('pageshow', event => { if (event.persisted) navigate(); });
navigate();
