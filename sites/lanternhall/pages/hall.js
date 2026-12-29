import { films, sounds, files, media, groupOf, format } from './catalogue.js';
import { esc, icon, press, pad } from './marks.js';
import { Player, preference, remember } from './player.js';
import { download } from './files.js';

const $ = key => document.getElementById(key);
const hall = $('hall'), door = $('door');
let library, screen, active, slot, pendingPlay, generation = 0, searchFor = '', downloading = false;
const hash = () => location.hash.slice(1) || 'films';
const numberOf = item => groupOf(item.id).indexOf(item) + 1;
const filmLink = id => (media(id).audio ? 'sound' : slot === 'frame' ? 'frame' : 'film') + '/' + id;
const message = (event, data = {}) => $('second')?.contentWindow.postMessage({ from:'lantern-hall', event, ...data }, location.origin);
function ready() {
  $('loading').hidden = true;
  document.body.dataset.ready = 'true';
  document.body.dataset.route = hash();
}
function notice(node, words = '', retry = null) {
  node.hidden = !words;
  node.innerHTML = '<span>' + esc(words) + '</span>' + (retry ? '<button class="text">Try again</button>' : '');
  if (retry) node.querySelector('button').onclick = retry;
}
function account(me = town.me) {
  $('account').innerHTML = icon('signin', 17) + '<span>' + (me ? esc(me.name.split(' ')[0]) : 'Sign in') + '</span>';
  $('account').setAttribute('aria-label', me ? 'Account for ' + me.name : 'Sign in');
}
town.on(me => account(me));
account();

function dialog(markup) {
  door.innerHTML = press('dismiss','close','Close') + markup + '<div id="auth-status" role="status" hidden></div>';
  $('dismiss').onclick = () => door.close();
  if (!door.open) door.showModal();
}
function auth(done = navigate, name = '') {
  screen?.pause();
  message('pause');
  async function act(target, call, next) {
    const state = $('auth-status');
    notice(state, 'Please wait…');
    const reply = await call();
    if (!door.open || !state.isConnected) return;
    if (!reply.ok) {
      notice(state, reply.error, !reply.status || reply.status >= 500 ? () => act(target, call, next) : null);
      return;
    }
    notice(state);
    next(reply);
  }
  dialog('<p class="eyebrow">Lantern Hall</p><h2 id="auth-title">Sign in</h2><p>Use a made-up name to save your place and watch the full programme.</p>' +
    '<form id="name-form"><label>Made-up name<input id="name" autocomplete="username" placeholder="e.g. orbit fan" maxlength="24" value="' +
    esc(name) + '"></label><button class="pill">Send code' + icon('arrow',17) + '</button></form>');
  $('name').focus();
  $('name-form').onsubmit = event => {
    event.preventDefault();
    const chosen = $('name').value;
    act('name', () => town.askCode(chosen), d => {
      dialog('<p class="eyebrow">Lantern Hall</p><h2 id="auth-title">Check the postbox</h2><p>A six-digit code went to <b>' +
        esc(d.name) + '</b>. It works for five minutes.</p><a class="text postbox" target="_blank" rel="noopener" href="' +
        esc(town.postbox(d.name)) + '">Open postbox ' + icon('arrow',17) + '</a><form id="code-form"><label>Sign-in code' +
        '<input id="digits" inputmode="numeric" autocomplete="one-time-code" maxlength="6"></label><button class="pill">Sign in</button></form>' +
        '<button id="new-code" class="text">Ask for another code</button>');
      $('new-code').onclick = () => auth(done, d.name);
      $('digits').focus();
      $('code-form').onsubmit = event => {
        event.preventDefault();
        const code = $('digits').value;
        act('code', () => town.giveCode(code), () => {
          door.close();
          if (library && active) list();
          done();
        });
      };
    });
  };
}
$('account').onclick = () => {
  if (!town.me) { auth(); return; }
  screen?.pause(); message('pause');
  dialog('<p class="eyebrow">Your account</p><h2 id="auth-title">' + esc(town.me.name) +
    '</h2><p>Sign in on another device to continue from a saved place.</p><button class="pill" id="out">Sign out</button>');
  $('out').onclick = async () => {
    const d = await town.signOut();
    if (!d.ok) { notice($('auth-status'), d.error, () => $('out').click()); return; }
    door.close();
    await navigate();
    notice($('alert'), 'Signed out. Sign in again to use your saved places.');
  };
};

function advance(id) {
  pendingPlay = id;
  const route = filmLink(id);
  if (hash() === route) navigate(); else location.hash = route;
}
function saved(id, ms) {
  if (!library || !member(id)) return;
  if (ms) library.progress[id] = { ms }; else delete library.progress[id];
  const mini = document.querySelector('[data-progress="' + id + '"]');
  if (mini) {
    mini.style.width = ms * 100 / 16000 + '%';
    mini.hidden = !ms;
  }
}
const member = id => films.concat(sounds).some(f => f.id === id);
function gone(id) {
  library.gone = [...new Set([...library.gone, id])];
  list();
}
function list() {
  if (!$('programme')) return;
  const group = groupOf(active.id), query = searchFor.trim().toLowerCase();
  const visible = group.filter(f => f.title.toLowerCase().includes(query));
  $('programme').innerHTML = visible.map(f => {
    const here = f === active, resume = library.progress[f.id]?.ms || 0;
    const locked = !town.me && library.locked.includes(f.id), missing = library.gone.includes(f.id);
    const tag = missing ? 'Unavailable' : locked ? '5-second preview' : resume > 999 && !here ? 'Go on at ' + format(resume / 1000) : '0:16';
    const poster = f.audio ? f.id + '.svg' : 'films/' + f.id + '.jpg';
    return '<li><a data-film="' + f.id + '" href="#' + filmLink(f.id) + '" ' + (here ? 'aria-current="page"' : '') +
      (missing ? ' class="unavailable"' : '') + '><div class="thumb"><img src="' + poster + '" alt=""><i data-progress="' + f.id +
      '" style="width:' + (resume * 100 / 16000) + '%"' + (resume ? '' : ' hidden') + '></i></div><div class="list-text"><b>' + f.title +
      '</b><span>' + (locked && !missing ? icon('lock',12) : '') + tag + '</span></div>' +
      (here ? icon('music', 18) : '<span class="num">' + pad(numberOf(f)) + '</span>') + '</a></li>';
  }).join('') || '<li id="nothing"><p>Nothing found. Try another title.</p><button class="text">Clear search</button></li>';
  if ($('nothing')) $('nothing').querySelector('button').onclick = () => { $('search').value = searchFor = ''; list(); };
}
function playlist() {
  const group = groupOf(active.id);
  return '<aside aria-labelledby="programme-title"><div class="row"><h2 id="programme-title">' +
    (active.audio ? 'Sound pieces' : 'Film programme') + '</h2>' + press('show-search','search','Search programme') +
    '</div><input type="search" id="search" placeholder="Search titles" aria-label="Search titles" value="' + esc(searchFor) + '"' +
    (searchFor ? '' : ' hidden') + '><div class="row sequence"><small>' + group.length +
    (active.audio ? ' sounds' : ' films') + ' · ' + format(group.length * 16) + '</small>' +
    '<label>Play next<input id="auto" type="checkbox" role="switch"' + (preference('auto','on') === 'on' ? ' checked' : '') + '></label></div>' +
    '<ol id="programme"></ol></aside>';
}
function room(autoplay) {
  const frame = slot === 'frame', audio = active.audio;
  const destination = (frame ? '#film/' : '#frame/') + active.id;
  hall.innerHTML = '<section class="cinema"><div class="feature"><div class="intro"><div><p class="eyebrow">' +
      icon('sun', 13) + (audio ? 'Sound' : frame ? 'Second player' : 'Film') + ' ' + pad(numberOf(active)) +
      ' / ' + pad(groupOf(active.id).length) + '</p><h1>' + active.title + '</h1></div>' +
      (audio ? '' : '<a class="outline switch" href="' + destination + '" id="swap-view">' +
        icon(frame ? 'back' : 'frame',17) + (frame ? 'Main player' : 'Frame player') + '</a>') + '</div>' +
      (frame ? '<iframe id="second" title="Second player · ' + active.title + '" src="frame.html?film=' + active.id +
        (autoplay ? '&amp;play=1' : '') + '" allow="autoplay; fullscreen; picture-in-picture" allowfullscreen></iframe>' :
        '<div id="stage"></div>') +
      '<div class="blurb"><p>' + active.blurb + '</p>' + (audio ? '<span>MP3 · 16 seconds · Mono</span>' :
        '<a class="track-link" href="#sound/' + active.sound + '">' + icon('music',17) + 'Sound · ' + media(active.sound).title + '</a>') +
      '</div></div>' + playlist() + '</section>';
  $('show-search').onclick = () => {
    if ($('search').hidden) { $('search').hidden = false; $('search').focus(); }
    else { $('search').hidden = true; $('search').value = searchFor = ''; list(); }
  };
  $('search').oninput = () => { searchFor = $('search').value; list(); };
  $('auto').onchange = () => {
    remember('auto', $('auto').checked ? 'on' : 'off');
    if (!$('auto').checked) { screen?.stopCountdown(); message('stop'); }
  };
  list();
  if (frame) return;
  screen = new Player($('stage'), active.id, library, { auth, saved, gone, move: advance });
  ready();
  if (autoplay && screen.state !== 'missing') screen.start(0);
}
window.addEventListener('message', e => {
  const info = e.data;
  if (e.origin !== location.origin || e.source !== $('second')?.contentWindow || info?.from !== 'lantern-frame') return;
  if (info.event === 'height') $('second').style.height = Math.max(200, Math.min(1600, Number(info.pixels))) + 'px';
  if (info.event === 'ready') ready();
  if (info.event === 'auth') auth(() => message('signed-in'));
  if (info.event === 'next' && films.some(f => f.id === info.key)) advance(info.key);
  if (info.event === 'saved') saved(info.key, info.ms);
  if (info.event === 'gone') gone(info.key);
});

function filesPage() {
  const icons = { poster: 'picture', sheet: 'films', hindi: 'text', tracks: 'archive', archive: 'picture' };
  hall.innerHTML = '<section class="downloads"><div class="print-head"><p class="eyebrow">' + icon('sun',13) +
    'From the projection room</p><h1>Downloads</h1><p>Keep a poster or take the subtitles with you.</p></div>' +
    '<div class="file-list">' + files.map(f => {
      const expired = library.expired.includes(f.id);
      return '<div class="file" data-file="' + f.id + '"><div class="file-art">' + icon(icons[f.id], 24) +
        '</div><div><h2>' + f.title + '</h2><small>' + f.kind + ' · ' + f.size + (expired ? ' · Expired' : '') +
        '</small>' + (f.id === 'hindi' ? '<b lang="hi">' + f.name + '</b>' : '') + '</div>' +
        '<a aria-label="' + (expired ? 'Check ' : 'Download ') + f.title + '" class="get-file" href="#file/' + f.id + '">' +
        icon(expired ? 'arrow' : 'download', 21) + '</a><div class="file-result" role="status" hidden></div></div>';
    }).join('') + '</div><p class="tip">The 5 MB print is made in this browser. The ZIP includes English and Hindi subtitles and chapters for all six films.</p></section>';
  for (const a of hall.querySelectorAll('[data-file] a')) a.onclick = e => {
    e.preventDefault();
    getFile(a.closest('[data-file]').dataset.file);
  };
}
async function getFile(id) {
  if (downloading) return;
  const line = [...hall.querySelectorAll('[data-file]')].find(e => e.dataset.file === id);
  if (!line) { notice($('alert'), 'That file is missing. Choose another download.'); return; }
  const state = line.querySelector('.file-result');
  const retry = () => getFile(id);
  downloading = true;
  for (const node of hall.querySelectorAll('.file-result')) node.hidden = true;
  notice(state, 'Preparing your download…');
  try {
    const d = await town.get('/file?id=' + encodeURIComponent(id));
    if (!line.isConnected) return;
    if (d.expired) { notice(state, d.error); return; }
    if (!d.ok) { notice(state, d.error, retry); return; }
    const size = await download(d.file);
    notice(state, 'Download started · ' + size.toLocaleString('en-IN') + ' bytes');
  } catch {
    notice(state, 'The file could not be prepared. Check your connection.', retry);
  } finally { downloading = false; }
}

async function navigate() {
  const run = ++generation;
  const [page, id] = hash().split('/');
  const oldGroup = active?.audio ? 'sound' : 'films';
  if (door.open) door.close();
  screen?.destroy(); screen = null;
  active = null;
  hall.innerHTML = '';
  window.scrollTo(0, 0);
  notice($('alert'));
  document.body.dataset.ready = 'false';
  $('loading').hidden = false;
  const category = page === 'sound' ? 'sound' : page === 'file' || page === 'downloads' ? 'downloads' : 'films';
  if (category !== oldGroup) searchFor = '';
  for (const a of document.querySelectorAll('nav a')) a.setAttribute('aria-current', a.hash === '#' + category ? 'page' : 'false');
  const d = await town.get('/library');
  if (run !== generation) return;
  if (!d.ok) {
    ready();
    notice($('alert'), d.error || 'The programme could not be loaded.', navigate);
    return;
  }
  library = d;
  if (d.over) notice($('alert'), 'You were signed out. Sign in again to use your saved places.');
  if (category === 'downloads') {
    document.title = 'Downloads · Lantern Hall';
    filesPage(); ready();
    if (page === 'file' && id) getFile(id);
    return;
  }
  const group = category === 'sound' ? sounds : films;
  active = group.find(f => f.id === (id || (category === 'sound' ? 'clock' : d.featured)));
  if (!active || !['films','film','sound','frame'].includes(page)) {
    hall.innerHTML = '<section class="lost"><h1>Nothing found</h1><p>That title is missing from the programme.</p><a class="pill" href="#films">Browse films</a></section>';
    ready();
    return;
  }
  document.title = active.title + ' · Lantern Hall';
  slot = page;
  const autoplay = pendingPlay === active.id;
  pendingPlay = '';
  room(autoplay);
}
window.addEventListener('hashchange', navigate);
window.addEventListener('pageshow', event => { if (event.persisted) navigate(); });
window.addEventListener('pagehide', () => screen?.destroy());
navigate();
