import { $, esc, page, link, date, dayName, time, stamp, pad, query, range, course, heading, tag, empty, read, write, busy, crumbs, lecturePDF } from './ui.js';
import { assignments, handIn, marks } from './work.js';
import { exams, receipt } from './exams.js';

const content = $('content'), dialog = $('warning');
const privatePage = !['index','notice'].includes(page);
let account = '', until = null, closeAt = null, midnight = false, waking = false;
let loaded = false, authVisible = false, serverTime = 0, received = 0, lastActivityRequest = 0;
const estimate = () => serverTime + performance.now() - received;
const context = { request, refresh, error, clearError, content, get data() { return state; } };
let state;
const media = '<img class="campus" alt="" width="510" height="214" src="art/campus.svg">';
const publicTitle = () => '<div class="banner access"><div><span class="eyebrow">Meridian University</span><h1>Student portal</h1></div>' + media + '</div>';

function clearError() { $('error').hidden = true; $('error').replaceChildren(); }
function error(words, retry, label = 'Try again') {
  const panel = $('error');
  panel.innerHTML = '<span>' + esc(words) + '</span>' + (retry ? '<button class="secondary small" id="retry">' + esc(label) + '</button>' : '');
  if (retry) $('retry').onclick = () => { clearError(); retry(); };
  panel.hidden = false;
  panel.scrollIntoView({ block:'nearest' });
}
function sync(d) {
  if (d.now === undefined) return;
  serverTime = d.now;
  lastActivityRequest = received = performance.now();
  until = d.me ? Math.min(d.me.until, d.idleUntil || Infinity) : null;
  closeAt = d.night ? d.reopens : d.closes;
  midnight = d.night;
  if (!until || until - serverTime > 120000) dialog.close();
}
function identity(who = '') {
  account = who;
  $('account').innerHTML = who ?
    '<span class="user">' + esc(who) + '</span><button id="signout">Sign out</button>' :
    authVisible || midnight ? '' : '<button id="signin">Sign in</button>';
  if ($('signin')) $('signin').onclick = () => showAuth();
  if ($('signout')) $('signout').onclick = () => signOut(false);
}
async function signOut(over) {
  if (waking) return;
  waking = true;
  const who = account;
  dialog.close();
  if (over) showAuth('Your session ended. Sign in again to continue on this page.', who);
  const d = await town.signOut(false);
  waking = false;
  if (d.ok) {
    if (!over) showAuth('You have signed out.');
  } else {
    error(d.error, () => signOut(over));
  }
}
function showNight(d) {
  clearError();
  sync(d);
  authVisible = false;
  identity('');
  $('loading').hidden = true;
  dialog.close();
  content.innerHTML = publicTitle() + '<section class="paper centered" id="night"><span class="eyebrow">Overnight closure</span>' +
    '<h2>Closed until 6:00 IST</h2><p>The portal closes each night at midnight. It reopens at 6:00 on ' + date(d.reopens, true) + '.</p>' +
    '<button id="refresh">Try again</button></section>';
  $('refresh').onclick = refresh;
  document.body.dataset.ready = 'true';
}

async function request(path, body, retry, custom) {
  clearError();
  const d = await (body === undefined ? town.get(path) : town.post(path, body));
  if (d.night) { showNight(d); return null; }
  if (d.needSignIn || (account && d.me === null)) {
    showAuth('Your session ended. Sign in again to continue on this page.', account);
    return null;
  }
  if (!d.ok) {
    if (!custom?.(d)) {
      if (d.restart) error(d.error, refresh, 'Reload page');
      else error(d.error || 'No connection.', (d.status === 0 || d.status === 429 || d.status >= 500) ? retry || refresh : null);
    }
    return null;
  }
  sync(d);
  return d;
}

function showAuth(words = '', previous = '') {
  const current = document.title.split(' · ')[0];
  clearError();
  dialog.close();
  until = null;
  authVisible = true;
  identity('');
  $('loading').hidden = true;
  document.body.dataset.ready = 'true';
  content.innerHTML = publicTitle() + '<div class="auth paper"><span class="eyebrow">' + esc(current) + '</span><h2>Sign in</h2>' +
    (words ? '<p class="callout" id="signed-message">' + esc(words) + '</p>' : '') +
    '<p>Use a made-up name. We’ll send a six-digit code to its postbox.</p>' +
    '<form id="name-form"><label for="name">Made-up name</label><input id="name" autocomplete="username" placeholder="e.g. maya fern" maxlength="24" required>' +
    '<div class="actions"><button>Send code</button><a href="index.html">Back to notices</a></div></form><div id="code-form-wrap"></div></div>';
  $('name').value = previous;
  const form = $('name-form');
  async function ask() {
    clearError();
    const name = $('name').value;
    busy(form, true);
    const d = await town.askCode(name);
    busy(form, false);
    if (!form.isConnected) return;
    if (!d.ok) { error(d.error, !d.status || d.status >= 500 ? ask : null); return; }
    form.hidden = true;
    $('code-form-wrap').innerHTML = '<form id="code-form"><p>' +
      link(town.postbox(d.name), 'Open the postbox for ' + d.name + ' ↗', 'target="_blank" rel="noopener"') +
      '</p><label for="code">Six-digit code</label><input id="code" inputmode="numeric" autocomplete="one-time-code" required maxlength="6" pattern="[0-9]{6}">' +
      '<small>' + (d.wait ? 'Use the last code sent. You can ask for another in ' + d.wait + ' seconds.' : 'The code works for five minutes.') +
      '</small><div class="actions"><button>Sign in</button><button type="button" id="again" class="secondary">Start over</button></div></form>';
    $('code').focus();
    $('again').onclick = () => { clearError(); $('code-form-wrap').replaceChildren(); form.hidden = false; $('name').focus(); };
    const codes = $('code-form');
    async function give() {
      clearError();
      const value = $('code').value;
      busy(codes, true);
      const result = await town.giveCode(value);
      busy(codes, false);
      if (!result.ok) {
        if (result.again) $('again').click();
        error(result.error, !result.status || result.status >= 500 ? give : null);
        return;
      }
      await refresh();
    }
    codes.onsubmit = e => { e.preventDefault(); give(); };
  }
  form.onsubmit = e => { e.preventDefault(); ask(); };
}

// Automatic checks never touch the server during inactivity. Only real use renews the lease.
async function stay() {
  $('stay').disabled = true;
  $('warning-error').hidden = true;
  const d = await town.get('/clock');
  $('stay').disabled = false;
  if (!d.ok) {
    $('warning-error').hidden = false;
    $('warning-error').textContent = d.error;
    $('stay').textContent = 'Try again';
  } else if (d.night) showNight(d);
  else if (!d.me) showAuth('Your session ended. Sign in again to continue on this page.', account);
  else {
    sync(d);
    $('stay').textContent = 'Stay signed in';
    if (until - serverTime <= 120000 && d.me.until < d.idleUntil) {
      $('warning-error').hidden = false;
      $('warning-error').textContent = 'This sign-in has a fixed end time. Sign in again when it ends.';
    } else dialog.close();
  }
}
$('stay').onclick = stay;
$('leave').onclick = () => signOut(false);
dialog.oncancel = e => e.preventDefault();
function tick() {
  if (!loaded || waking) return;
  const now = estimate();
  if (closeAt && now >= closeAt) { closeAt = null; refresh(); return; }
  if (!account || !until) return;
  const remaining = Math.ceil((until - now) / 1000);
  if (remaining <= 0) { signOut(true); return; }
  if (remaining <= 120) {
    $('countdown').textContent = Math.floor(remaining / 60) + ':' + pad(remaining % 60);
    if (!dialog.open) { $('warning-error').hidden = true; dialog.showModal(); }
  }
}
setInterval(tick, 250);
document.addEventListener('visibilitychange', () => { if (!document.hidden) tick(); });
for (const evt of ['input', 'pointerdown', 'keydown', 'wheel', 'touchmove']) {
  document.addEventListener(evt, e => {
    if (!e.isTrusted || !account || waking || dialog.open || !until || performance.now() - lastActivityRequest < 31000) return;
    if (estimate() >= until) { tick(); return; }
    lastActivityRequest = performance.now();
    request('/clock', undefined, () => request('/clock'));
  }, { passive: true });
}
window.addEventListener('pageshow', e => { if (e.persisted) refresh(); });
// The host can also complete a code flow or end a session through the shared account helper.
town.on((me, over) => setTimeout(() => {
  if (!loaded || waking || midnight || me?.name !== town.me?.name) return;
  if (me && me.name !== account) refresh();
  else if (!me && account) showAuth(over ? 'Your session ended. Sign in again to continue on this page.' : 'You have signed out.', over ? account : '');
}, 0));

function board() {
  const { notices, desk, now } = state;
  const unread = notices.filter(n => !n.read).length;
  const filter = query.get('view') === 'new' && account;
  const term = (query.get('q') || '').trim();
  const list = notices.filter(n => (!filter || !n.read) && (n.title + ' ' + n.text + ' ' + n.group).toLowerCase().includes(term.toLowerCase()));
  const href = filter ? 'index.html' : 'index.html?view=new';
  content.innerHTML = '<div class="banner"><div><span class="eyebrow">' + dayName(now) + ' · ' + date(now, true) + '</span>' +
    '<h1>Notices</h1>' + (account ? '<p>' + unread + ' new ' + (unread === 1 ? 'notice' : 'notices') + '</p>' :
      '<p>Sign in for courses, marks and exams.</p>') + '</div>' + media + '</div>' +
    (desk ? '<div class="desk"><b>Student desk</b> ' + esc(desk) + '</div>' : '') +
    '<form role="search" class="search" action="index.html">' + (filter ? '<input type="hidden" name="view" value="new">' : '') +
    '<input type="search" placeholder="Search notices" aria-label="Search notices" id="q" name="q" value="' + esc(term) + '">' +
    '<button>Search</button></form>' +
    (account ? '<div class="toolbar"><div>' + link(href, filter ? 'Show all' : 'New only') +
      (term ? ' · ' + link('index.html','Clear search') : '') + '</div>' +
      (unread ? '<button class="text" id="read-all">Mark all as read</button>' : '') + '</div>' : '') +
    (list.length ? '<ul class="notices paper">' + list.map(n =>
      '<li><a class="notice-link" href="notice.html?id=' + n.id + '">' +
      '<time datetime="' + new Date(n.at).toISOString() + '">' + new Date(n.at + 19800000).getUTCDate() +
      '<small>' + date(n.at).split(' ')[1] + '</small></time>' +
      '<span><span class="meta">' + esc(n.group) + (account ? tag(n.read ? 'Read' : 'New') : '') +
      '</span><strong>' + esc(n.title) + '</strong></span><span aria-hidden="true" class="chev">›</span></a></li>').join('') + '</ul>' +
      (term && !account ? '<p>' + link('index.html', 'Clear search') + '</p>' : '') : empty(filter && !term ? 'You are up to date.' : 'No notices found.', 'index.html', 'Show all notices'));
  if ($('read-all')) $('read-all').onclick = async function markAll() {
    const d = await request('/read', { all: true }, markAll);
    if (d) { state.notices.forEach(n => n.read = true); board(); }
  };
  $('q').value = read('notice-search.' + location.search, term);
  $('q').oninput = () => write('notice-search.' + location.search, $('q').value);
  $('q').form.onsubmit = () => write('notice-search.' + location.search, null);
}
function notice() {
  const n = state.notices.find(n => n.id === query.get('id'));
  if (!n) { content.innerHTML = empty('This notice is not on the board.', 'index.html', 'Go to notices'); return; }
  function draw() {
    content.innerHTML = crumbs('index.html', 'Notices') + '<article class="paper reading">' +
      heading(n.group + '  ·  ' + stamp(n.at), n.title) + '<p>' + esc(n.text) + '</p>' +
      (n.link ? '<p>' + link(n.link, n.action) + '</p>' : '') +
      (account ? '<div class="toolbar separated">' + tag(n.read ? 'Read' : 'New') +
        '<button id="toggle-read" class="text">Mark as ' + (n.read ? 'unread' : 'read') + '</button></div>' : '') + '</article>';
    if ($('toggle-read')) $('toggle-read').onclick = () => change(!n.read);
  }
  async function change(read) {
    if ($('toggle-read')) $('toggle-read').disabled = true;
    const d = await request('/read', { id: n.id, read }, () => change(read));
    if ($('toggle-read')) $('toggle-read').disabled = false;
    if (d) { n.read = read; draw(); }
  }
  draw();
  if (account && !n.read) return change(true);
}

function courses() {
  content.innerHTML = heading('Learning', 'My courses', 'Three courses this term. Open a course for its lectures and reading sheets.') +
    '<ul class="course-list">' + state.courses.map(c =>
      '<li><a class="paper course-link" href="course.html?id=' + c.id + '">' +
      '<img width="180" height="120" alt="" src="art/' + c.id + '.svg"><div><small>' + c.code + '</small>' +
      '<h2>' + c.name + '</h2><span>' + c.tutor + '</span></div><span class="stat">6 lectures<br>2 assignments</span><span class="chev" aria-hidden="true">›</span></a></li>').join('') +
    '</ul><div class="actions">' + link('timetable.html','See weekly timetable') + '</div>';
}
function coursePage() {
  const c = course(state, query.get('id'));
  if (!c) { content.innerHTML = empty('This course is not in your timetable.', 'courses.html', 'My courses'); return; }
  content.innerHTML = crumbs('courses.html', 'My courses') +
    '<div class="paper course-title"><img width="180" height="120" alt="" src="art/' + c.id + '.svg">' + heading(c.code, c.name, c.tutor + ' · ' + c.room) + '</div>' +
    '<p>' + c.intro + '</p><div class="actions inline">' + link('assignments.html?course=' + c.id,'View assignments') +
    link('timetable.html?course=' + c.id,'Class times') + '</div>' +
    '<h2>Lecture notes</h2><table class="paper lectures"><caption class="sr">Downloadable lecture notes</caption>' +
    '<thead><tr><th scope="col">No.</th><th scope="col">Lecture</th><th scope="col">Download</th></tr></thead><tbody>' +
    c.lectures.map(([title, pages], i) => '<tr><td>' + pad(i + 1) + '</td><th scope="row">' + esc(title) +
      '<small>' + pages + ' pages</small></th><td>' + lecturePDF(c, i + 1, 'PDF') + '</td></tr>').join('') +
    '</tbody></table><p class="hint">Select a PDF to save it. Each file has a linked table of contents.</p>';
}

function timetable() {
  const isExam = query.get('view') === 'exams';
  const selected = course(state, query.get('course'));
  const active = state.receipts.find(r => !r.withdrawn && r.cycle === state.papers[0].start);
  const days = ['', 'Monday','Tuesday','Wednesday','Thursday','Friday'];
  const classes = state.courses.flatMap(c => c.sessions.map(([day, start, end, label]) => ({ c, day, start, end, label })))
    .filter(x => !selected || x.c === selected).sort((a,b) => a.day - b.day || a.start.localeCompare(b.start));
  content.innerHTML = heading('Academic calendar', 'Timetable', 'All times are in Indian Standard Time.') +
    '<div class="tabs">' + link('timetable.html','Weekly classes', !isExam ? 'aria-current="page"' : '') +
    link('timetable.html?view=exams','Exam sittings', isExam ? 'aria-current="page"' : '') + '</div>' +
    (isExam ? '<table class="paper"><caption class="sr">Available exam sittings</caption><thead><tr><th>Date and time</th><th>Exam</th><th>Room</th></tr></thead><tbody>' +
    state.papers.map(p => '<tr><td>' + date(p.start,true) + '<small>' + range(p) + '</small></td><th scope="row">' + course(state,p.course).name +
      (active?.papers.some(x => x.id === p.id) ? '<small>' + tag('Registered') + '</small>' : '') + '</th><td>' + p.room + '</td></tr>').join('') +
    '</tbody></table><p>' + link('exams.html', active ? 'View my registration' : 'Register for exams') + '</p>' :
    (selected ? '<p>' + selected.name + ' · ' + link('timetable.html', 'Show all courses') + '</p>' : '') +
    '<table class="paper weekly"><caption class="sr">Weekly classes</caption><thead><tr><th>Day and time</th><th>Course</th><th>Room</th></tr></thead><tbody>' +
    classes.map(x => '<tr><td>' + days[x.day] + '<small>' + x.start + '–' + x.end + '</small></td><th scope="row">' +
      link('course.html?id=' + x.c.id,x.c.name) + '<small>' + x.label + '</small></th><td>' + x.c.room + '</td></tr>').join('') +
    '</tbody></table>') + '<div class="actions"><button id="print" class="secondary">Print timetable</button></div>';
  $('print').onclick = () => window.print();
}
const renderers = { index:board, notice, courses, course:coursePage, assignments, 'hand-in':handIn, marks, timetable, exams, receipt };
async function refresh() {
  const former = account;
  loaded = false;
  document.body.dataset.ready = 'false';
  clearError();
  content.replaceChildren();
  dialog.close();
  $('loading').hidden = false;
  const d = await town.get('/portal');
  $('loading').hidden = true;
  loaded = true;
  if (!d.ok) { error(d.error, refresh); return; }
  state = d;
  sync(d);
  if (d.night) { showNight(d); return; }
  if (!d.me && (privatePage || d.over)) {
    showAuth(d.over || former ? 'Your session ended. Sign in again to continue on this page.' : '', former);
    return;
  }
  authVisible = false;
  identity(d.me?.name);
  await renderers[page](context);
  document.body.dataset.ready = 'true';
  tick();
}

refresh();
