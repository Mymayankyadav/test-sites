'use strict';
const $ = id => document.getElementById(id);
const html = (id, value) => { $(id).innerHTML = value; };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' })[c]);
const initials = name => esc((name || '?').split(/[\s.]+/).filter(Boolean).slice(0,2).map(p=>p[0]).join('').toUpperCase());
const labels = { inbox:'Inbox', starred:'Starred', sent:'Sent', drafts:'Drafts', archive:'Archive', trash:'Trash', all:'All mail' };
const folders = ['inbox','starred','sent','drafts','archive','trash','all'];
const navIcon = { starred:'star', drafts:'draft', all:'mail' };
const iconButton = (act, glyph, title, extra='') => `<button type="button" class="round" data-act="${act}" aria-label="${esc(title)}" title="${esc(title)}" ${extra}>${icon(glyph)}</button>`;
const brand = '<span class="brand"><img src="art/swift.svg" width="43" alt="">Dakiya</span>';
const title = s => { document.title = s + ' · Dakiya'; };
const cache = {
  set(k,v) { try { sessionStorage.setItem('dakiya.' + k, JSON.stringify(v)); return true; } catch { return false; } },
  get(k) { try { return JSON.parse(sessionStorage.getItem('dakiya.' + k)); } catch { return null; } },
  clear(k) { try { sessionStorage.removeItem('dakiya.' + k); } catch {} }
};
let user = '', box = {}, route = {}, stamp = 0, editor = null, retry = null, pane = null, listWatcher;
let seen = -1, noticeTimer, pollBusy = false, requestCount = 0, lastUser = cache.get('last') || '';
const pageSizes = new Map(), positions = new Map();
function readRoute() {
  const raw = location.hash.slice(1) || 'inbox';
  const [page, query] = raw.split('?');
  return { raw, page, ...Object.fromEntries(new URLSearchParams(query)), folder: folders.includes(page) ? page : '' };
}
function address(page, params = {}) {
  const query = new URLSearchParams(Object.entries(params).filter(([,v]) => !!v)).toString();
  return page + (query ? '?' + query : '');
}
function go(path, replace = false) {
  if ($('drawer').open) $('drawer').close();
  if ($('preview').open) $('preview').close();
  if (route.raw) positions.set(route.raw, scrollY);
  if (replace) history.replaceState(null, '', '#' + path);
  if (!replace && location.hash !== '#' + path) location.hash = path;
  else draw();
}
function back() { go(route.back || 'inbox', true); }
function clock(at, detailed = false) {
  const time = new Date(at);
  const format = opts => time.toLocaleString('en-GB', { timeZone:'Asia/Kolkata', ...opts });
  const short = format({hour:'2-digit', minute:'2-digit', hour12:false});
  const date = format({ day:'numeric', month:'short' });
  if (detailed) return date + ' · ' + short;
  const day = v => Math.floor((v + 19800000) / 86400000);
  return day(box.now) === day(at) ? short : date;
}
function problem(d, again) {
  if (!user) return;
  retry = again;
  html('problem', `<div class="notice bad">${icon('alert')}<span>${esc(d.error || 'Could not open your mail.')}</span>${again ? '<button class="text" data-act="retry">Try again</button>' : ''}</div>`);
}
function clearError() { retry = null; html('problem', ''); }
let undoAction;
function toast(words = '', undo, ms = 3600, id = '') {
  clearInterval(noticeTimer);
  undoAction = undo;
  if (!words) { html('toast',''); return; }
  const end = performance.now() + ms;
  html('toast', `<div class="toast-inner" data-id="${esc(id)}">${icon(undo ? 'mail':'done',20)}<span>${esc(words)}</span>${undo ? '<button data-act="undo">'+icon('undo',17)+'Undo <span id="seconds"></span></button>' : ''}</div>`);
  const tick = () => {
    const left = end - performance.now();
    if (left <= 0) { toast(); return; }
    if ($('seconds')) $('seconds').textContent = Math.ceil(left / 1000) + 's';
  };
  tick();
  noticeTimer = setInterval(tick, 120);
}
function api(path, data) {
  requestCount++;
  const promise = data === undefined ? town.get(path) : town.post(path, { ...data, owner:user });
  return promise.finally(() => requestCount--);
}
function showAuth(expired, error = '') {
  stamp++;
  if ($('drawer').open) $('drawer').close();
  if ($('preview').open) $('preview').close();
  if (editor) { clearTimeout(editor.timer); editor = null; }
  if (listWatcher) listWatcher.disconnect();
  toast();
  $('splash').hidden = $('mail').hidden = true;
  $('door').hidden = false;
  $('greeting').textContent = expired ? 'Sign in again' : 'Welcome to your mail';
  $('intro').textContent = expired ? 'Your session ended. Use the same name to return to your mail and unfinished work.' :
    'Use a made-up name. We’ll send a sign-in code to your postbox.';
  $('name').value = expired ? lastUser : '';
  $('digits').value = '';
  $('verify').hidden = true;
  $('ask').hidden = false;
  user = ''; box = {}; seen = -1; pane = null;
  ['auth-state','content','top','rail','drawer','preview','quota','new-mail','problem'].forEach(id=>html(id,''));
  if (error) html('auth-state', esc(error) + ' <button class="text" data-act="boot">Try again</button>');
  title('Sign in');
  window.scrollTo(0,0);
}
async function boot() {
  $('splash').hidden = false;
  $('door').hidden = true;
  const d = await town.get('/me');
  if (!d.me) showAuth(!!d.over || !!(lastUser && location.hash), d.error);
}
town.on((me, over) => {
  if (!me) return showAuth(over || !!user);
  if (user === me.name) return;
  const changed = lastUser && me.name !== lastUser;
  user = lastUser = me.name;
  cache.set('last', user);
  if (changed) {
    history.replaceState(null,'','#inbox');
    positions.clear(); pageSizes.clear();
  }
  $('splash').hidden = $('door').hidden = true;
  $('mail').hidden = false;
  box = { account: user, address:user.replace(/\s+/g,'.') + '@dakiya.test', settings:{}, unread:0, drafts:0, full:0 };
  draw();
});
async function signIn(form) {
  const request = form.id === 'ask';
  const submit = form.querySelector('button[type=submit]');
  submit.disabled = true;
  $('auth-state').textContent = request ? 'Sending your code…' : 'Checking your code…';
  const d = request ? await town.askCode($('name').value) : await town.giveCode($('digits').value);
  submit.disabled = false;
  if (d.error) {
    if (d.again) { $('verify').hidden = true; $('ask').hidden = false; }
    html('auth-state', esc(d.error) + (d.status === 0 || d.status >= 500 ? ' <button class="text" data-act="auth-retry">Try again</button>' : ''));
    return;
  }
  if (request) {
    $('greeting').textContent = 'Check your postbox';
    $('intro').textContent = (d.wait ? 'Use the last code for ' : 'We sent a code to ') + d.name + '. It works for five minutes.';
    $('postbox').href = town.postbox(d.name);
    html('postbox','Open postbox ' + icon('external',17));
    $('verify').hidden = false;
    $('ask').hidden = true;
    $('digits').value = '';
    $('digits').focus();
  }
  html('auth-state','');
}
async function signOut(everywhere) {
  const d = await town.signOut(everywhere);
  if (!d.ok) return problem(d, () => signOut(everywhere));
  lastUser = ''; cache.clear('last');
  history.replaceState(null,'','#inbox');
  positions.clear(); pageSizes.clear(); route = {};
  showAuth(false);
}
function rail(mobile = false) {
  const here = (route.folder || route.back || route.page).split('?')[0];
  return `<div class="side-head"><a href="#inbox" aria-label="Dakiya inbox">${brand}</a>
    ${mobile ? iconButton('close-folders','close','Close folders') : ''}</div>
    <button type="button" class="primary compose" data-act="write">${icon('write')}Write</button>
    <nav aria-label="Mail folders">${folders.map(folder => `<a href="#${folder}" ${here === folder ? 'aria-current="page"':''}>${icon(navIcon[folder] || folder,20)}
      <span>${labels[folder]}</span>${folder === 'inbox' && box.unread || folder === 'drafts' && box.drafts ? `<b>${folder === 'inbox' ? box.unread : box.drafts}</b>`:''}</a>`).join('')}
      <a class="gear" href="#settings" ${route.page==='settings'?'aria-current="page"':''}>${icon('settings',20)}Settings</a>
    </nav>
    <div class="side-tail">
      <a href="#settings" class="meter"><span>${box.full}% of storage used</span><progress value="${box.full}" max="100"></progress></a>
      <a href="#settings" class="account"><span class="me">${initials(user)}</span><span>${esc(user)}<small>${esc(box.address)}</small></span></a>
      <small>Made-up mail · Dakiya</small>
    </div>`;
}
function quota() {
  html('quota', box.full >= 90 && route.page !== 'settings' ? `<div class="notice warning">${icon('alert',20)}<span><strong>Mailbox ${box.full===100?'full':'nearly full'}</strong> · ${box.full}% used</span><a href="#settings">Storage</a></div>` : '');
  html('rail',rail());
}
function sync(d) {
  if (!user || d.account !== user) return;
  for (const key of ['account','address','settings','full','muted','unread','count','drafts','now','rev']) if (key in d) box[key] = d[key];
  if (seen === -1 || route.folder === 'inbox' && d.rows && !route.filter) seen = d.serial;
  announce(d.serial);
  quota();
}
function announce(serial) {
  const n = serial - seen;
  html('new-mail', n > 0 && seen !== -1 ? `<button class="arrived" data-act="arrived">${icon('unread',18)}${n} new ${n===1?'message':'messages'} · View inbox ${icon('right',17)}</button>` : '');
}
async function poll() {
  if (!user || requestCount || pollBusy || document.hidden) return;
  const owner = user;
  pollBusy = true;
  const d = await api('/changes');
  pollBusy = false;
  if (!user || owner !== user) return;
  if (!d.ok) {
    if (!retry && !editor) problem(d, () => { clearError(); poll(); });
    return;
  }
  if (d.full !== box.full) {
    box.full = d.full;
    quota();
    if (route.page==='settings' && pane?.lists) drawSettings(pane);
  }
  announce(d.serial);
}
function searchForm() {
  const value = cache.get('search.' + user) ?? route.q ?? '';
  return `<form id="search-form" role="search"><label>${icon('search',19)}<input type="search" id="query" placeholder="Search all mail" aria-label="Search all mail" maxlength="180" value="${esc(value)}"></label>
    <button class="round" type="submit" aria-label="Search">${icon('right',19)}</button></form>`;
}
function topBar() {
  const search = route.page === 'search';
  if (search) return `<div class="topline">${iconButton('close-search','back','Close search')}${searchForm()}</div>`;
  if (!route.folder) return '';
  return `<div class="topline">
    <div class="small-head">${iconButton('folders','menu','Folders')}<a href="#inbox" aria-label="Dakiya inbox">${brand}</a></div>
    <div class="wide-search">${searchForm()}</div>
    <div class="compact-actions">${iconButton('search','search','Search mail')}<a href="#settings" class="me" aria-label="My account and settings">${initials(user)}</a></div>
    <div class="wide-actions">${iconButton('refresh','refresh','Refresh mailbox')}</div>
  </div>`;
}
function floating() {
  return `<button type="button" class="primary compose fab" data-act="write">${icon('write')}Write</button>`;
}
function loading(words) {
  return `<div class="loading" role="status"><span class="spinner"></span>${esc(words)}</div>`;
}
function empty(heading, body, control) {
  return `<section class="empty"><img width="145" src="art/empty.svg" alt=""><h2>${esc(heading)}</h2><p>${esc(body)}</p>${control}</section>`;
}
function starButton(m) {
  return `<button type="button" class="round star ${m.starred ? 'lit':''}" data-act="star" data-id="${esc(m.id)}" aria-label="${m.starred?'Remove star':'Star message'}" aria-pressed="${!!m.starred}">${icon('star',20, m.starred)}</button>`;
}
function fileGlyph(name) {
  return /\.(?:png|jpg|jpeg|webp|svg)$/i.test(name) ? 'photo' : /\.ics$/i.test(name) ? 'calendar' : 'draft';
}
function item(m) {
  const draft = m.folder === 'drafts';
  const name = draft || m.sender === 'me' ? ('To: ' + (m.to || 'No recipient')) :
    (m.count > 1 ? m.names.join(', ') : m.senderName);
  const link = address(draft?'write':'read',{id:m.id,back:route.raw});
  const f = m.files[0];
  return `<article class="item${m.unread?' unread':''}" id="row-${m.id}" data-id="${m.id}">
    <a href="#${esc(link)}" class="row-link">
      <span class="face">${avatar(m)}${m.unread?'<i aria-label="Unread"></i>':''}</span>
      <span class="row-copy"><span class="byline"><strong>${esc(name)}</strong>${m.count > 1 ? `<span class="thread-count">${m.count}</span>`:''}</span>
      <span class="subject">${esc(m.subject || '(No subject)')}</span>
      <span class="snippet">${esc(m.snippet || (m.files.length?'Attachment':'Empty draft'))}</span>
      ${f ? `<span class="file-pill ${fileGlyph(f)}">${icon(fileGlyph(f),14)}<span>${esc(f)}</span>${m.files.length>1?' +'+(m.files.length-1):''}</span>` : ''}
      </span><time>${clock(m.at)}</time>
    </a>${draft?'':starButton(m)}</article>`;
}
function listPath(limit) {
  return '/box?' + new URLSearchParams({folder:route.folder || 'all', q:route.q || '', filter:route.filter || '',limit});
}
function drawList(d) {
  const searching = route.page === 'search';
  const name = searching ? 'Search results' : labels[route.folder];
  const controls = [['','All'],['unread','Unread'],['files','With files']];
  const filter = f => address(route.page, { q:route.q, filter:f });
  const blank = route.filter || searching ?
    empty(searching?'Nothing found':'No matching mail', searching?'Try another name, subject or file name.':'Try a different filter or show all messages.',
    searching?'<button class="text" data-act="clear-search">Clear search</button>':`<a href="#${route.folder}" class="text">Show all</a>`) :
    empty('No mail here yet', ({starred:'Star a message to find it here.', drafts:'Unfinished messages are saved here.', sent:'Your sent messages will appear here.', trash:'Deleted mail appears here until you restore it.', archive:'Archived mail will appear here.'})[route.folder] || 'New letters will appear here.',
      '<a class="text" href="#inbox">Back to inbox</a>');
  html('content', `<section class="list ${box.settings.compact?'compact':''}">
    <div class="list-head"><div class="heading"><h1>${name}</h1>
    ${route.folder === 'inbox' ? `<span class="badge" id="unread">${box.unread} unread</span>` : `<span class="badge">${d.total}</span>`}
    ${!searching?'<span class="refresh">'+iconButton('refresh','refresh','Refresh mailbox')+'</span>':''}</div>
    ${searching?`<p class="results">${d.total} ${d.total===1?'match':'matches'} for <b>“${esc(route.q)}”</b></p>`:''}
    <nav aria-label="Filter mail" class="filters">${controls.map(([key, text])=>`<a href="#${esc(filter(key))}" ${(route.filter||'')===key?'aria-current="true"':''}>${key === 'files'?icon('clip',15):''}${text}</a>`).join('')}</nav></div>
    <div id="rows">${d.rows.map(item).join('') || blank}</div>
    <div id="end"></div></section>${floating()}`);
  tail(d);
}
function tail(d) {
  if (d.total <= d.rows.length) {
    html('end', d.rows.length ? `That’s all · ${d.rows.length} ${d.rows.length===1?'conversation':'conversations'}` : '');
    return;
  }
  html('end','<button type="button" class="text" data-act="more">Load more mail</button>');
  if ('IntersectionObserver' in window) {
    listWatcher = new IntersectionObserver(entries => {
      if (entries[entries.length - 1].isIntersecting) nearEnd();
    }, { rootMargin:'280px' });
    listWatcher.observe($('end'));
  }
  requestAnimationFrame(nearEnd);
}
// A fast second scroll can cross the sentinel between observer callbacks.
function nearEnd() {
  const end = $('end');
  if (end && end.querySelector('[data-act="more"]') && !pane?.loadError &&
      end.getBoundingClientRect().top <= innerHeight + 280) more();
}
window.addEventListener('scroll',nearEnd,{passive:true});
async function more() {
  if (!pane || !$('end') || pane.busy || pane.rows.length >= pane.total) return;
  listWatcher?.disconnect();
  const current = stamp;
  pane.busy = true;
  html('end',loading('Loading more mail…'));
  const limit = pane.rows.length + 16;
  const d = await api(listPath(limit));
  if (stamp !== current) return;
  pane.busy = false;
  if (!d.ok) {
    pane.loadError = true;
    html('end', `${esc(d.error)} <button class="text" data-act="more">Try again</button>`);
    return;
  }
  pageSizes.set(route.raw,limit);
  const existing = new Set(pane.rows.map(m=>m.id));
  const extra = d.rows.filter(m=>!existing.has(m.id));
  $('rows').insertAdjacentHTML('beforeend', extra.map(item).join(''));
  pane = { ...d, rows:[...pane.rows,...extra] };
  tail(pane);
}
function searchHelp() {
  const samples = [['has:attachment','With files'],['is:starred','Starred'],['is:unread','Unread'],['from:tara','From Tara']];
  html('content', `<div class="section-pad"><h1>Search mail</h1><p>Search senders, subjects, messages and files. Trash is separate.</p><div class="search-samples">
    ${samples.map(([q, label])=>`<button data-act="sample" data-q="${q}">${icon('search',17)}<span>${label}</span><small>${q}</small></button>`).join('')}</div></div>`);
  $('query').focus();
}

function rich(runs) {
  return runs.map(run => {
    let t = esc(run.text);
    if (run.marks & 1) t = '<strong>' + t + '</strong>';
    if (run.marks & 2) t = '<em>' + t + '</em>';
    if (run.marks & 4) t = '<u>' + t + '</u>';
    return t;
  }).join('');
}
function attachment(file, index, m) {
  const glyph = fileGlyph(file.name);
  const detail = file.asset === 'sketch.ics' ? '16 Jan 2027 · 08:00–09:30 IST' :
    file.asset === 'seminar.pdf' ? 'PDF · 1 page' : file.asset ? 'Picture · SVG' :
    file.name.split('.').pop().toUpperCase() + ' · ' + Math.ceil(file.size / 1000) + ' KB';
  return `<div class="file" data-kind="${glyph}">
    ${file.asset==='lake.svg'?'<button class="art-button" data-act="preview" aria-label="Open lake picture"><img src="art/lake.svg" alt="A red boat on a mountain lake at sunset"></button>':''}
    <div class="file-info"><span class="file-type ${glyph}">${icon(glyph,20)}</span>
    <div><strong>${esc(file.name)}</strong><small>${detail}</small></div>
    ${file.asset ? `<a class="round" href="art/${file.asset}" download="${esc(file.name)}" aria-label="Download ${esc(file.name)}">${icon('download')}</a>` :
      `<button class="round" data-act="download" data-index="${index}" data-id="${m.id}" aria-label="Download ${esc(file.name)}">${icon('download')}</button>`}</div></div>`;
}
function letter(m, expanded) {
  const muted = box.muted.includes(m.sender);
  const remote = box.settings.pictures || m.shown;
  const to = m.sender === 'me' ? esc(m.to) : 'me';
  const head = `<div class="envelope">${avatar(m)}<div class="sender">
    <strong>${esc(m.senderName)}</strong>
    <small>${esc(m.address)}</small></div><time>${clock(m.at,true)}</time></div>`;
  return `<article class="letter" id="letter-${m.id}">
    ${expanded ? head : `<details><summary>${head}<span class="excerpt">${esc(m.words)}</span></summary>`}
    <div class="recipient">To ${to}${m.newsletter ? `<button class="text" data-act="mute" data-sender="${m.sender}" aria-pressed="${muted}">${muted?'Unsubscribed · Undo':'Unsubscribe'}</button>` : ''}</div>
    ${m.remote && !remote ? `<div class="blocked">${icon('eyeoff',19)}<span>Remote picture hidden for your privacy.</span><button class="text" data-act="show-picture" data-id="${m.id}">Show picture</button></div>` : ''}
    ${m.remote && remote ? '<img class="poster" src="art/indigo.svg" alt="Two-colour print of sunlit rooftops by The Indigo Post">':''}
    <div class="words">${m.runs ? rich(m.runs) : esc(m.words)}</div>
    ${m.files.map((f,i)=>attachment(f,i,m)).join('')}
    ${expanded?'':'</details>'}
  </article>`;
}
function drawRead(d) {
  const first = d.thread.find(m => m.id === d.selected) || d.thread[0];
  const selected = { ...first, starred:d.thread.some(m=>m.starred) };
  const trash = first.folder === 'trash', archived = first.folder === 'archive';
  title(first.subject);
  const others = d.thread.filter(m=>m!==first);
  html('content', `<div class="reader">
    <div class="tools">${iconButton('back','back','Back to mail')}
      <div class="actions">${starButton(selected)}
      ${trash ? '<button class="text" data-act="restore">'+icon('undo',18)+'Restore</button>' :
        iconButton('unread','unread','Mark unread') +
        (first.folder==='sent'?'':iconButton(archived?'inbox':'archive',archived?'inbox':'archive',archived?'Move to inbox':'Archive')) +
        iconButton('trash','trash','Delete')}</div></div>
    <div class="paper"><div class="subject-line"><h1>${esc(first.subject)}</h1>
    ${others.length ? `<button class="text thread-toggle" data-act="expand" aria-expanded="false">${icon('mail',16)}${d.thread.length} messages · Show all</button>` : ''}</div>
    ${letter(first,true)}
    ${trash ? '' : `<button class="outline reply" data-act="reply" data-id="${first.id}">${icon('reply',19)}Reply</button>`}
    ${others.length ? `<div class="history"><h2>More in this conversation</h2>${others.map(m=>letter(m,false)).join('')}</div>` : ''}
    </div></div>`);
}
async function download(id, index, button) {
  button.disabled = true;
  const d = await api('/file?id=' + encodeURIComponent(id) + '&index=' + index);
  button.disabled = false;
  if (!button.isConnected || !user) return;
  if (!d.ok) return problem(d, ()=>download(id,index,button));
  const a = document.createElement('a');
  const f = d.file;
  a.download = f.name;
  const bytes = Uint8Array.from(atob(f.data), c=>c.charCodeAt(0));
  a.href = URL.createObjectURL(new Blob([bytes], {type:f.type}));
  a.click();
  setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
function drawSettings(d) {
  const option = (key, name, help) => `<label class="setting"><span><strong>${name}</strong><small>${help}</small></span>
    <input type="checkbox" id="${key}" data-key="${key}" role="switch" ${box.settings[key]?'checked':''}></label>`;
  html('content', `<div class="tools">${iconButton('back','back','Back to mail')}<h1>Settings</h1></div>
    <div class="settings">
    <div class="profile"><span class="me">${initials(user)}</span><div><h2>${esc(user)}</h2><small>${esc(box.address)}</small></div></div>
    <div class="storage"><div><strong>Storage</strong><b>${box.full}% used</b></div><progress value="${box.full}" max="100"></progress>
    <small>${box.full===100?'Sending is paused. Your drafts are safe.':box.full>=90?'Nearly full. You can still send mail.':'Your mailbox has room for more mail.'}</small></div>
    <h2>Reading</h2>
    ${option('compact','Compact list','Hide message previews in folders.')}
    ${option('pictures','Show remote pictures','Off by default for your privacy.')}
    <h2>Newsletters</h2>
    <p>Unsubscribing stops new letters. Old ones stay in your mailbox.</p>
    ${d.lists.map(list=>`<div class="setting"><span><strong>${esc(list.name)}</strong><small>${box.muted.includes(list.key)?'Unsubscribed':esc(list.address)}</small></span>
      <button class="text" data-sender="${list.key}" data-act="mute" aria-pressed="${box.muted.includes(list.key)}">${box.muted.includes(list.key)?'Subscribe':'Unsubscribe'}</button></div>`).join('')}
    <h2>Account</h2>
    <div class="signout"><button class="outline" data-act="signout">${icon('exit',18)}Sign out</button>
    <button class="text" data-act="everywhere">Sign out everywhere</button></div>
    <p>Dakiya uses made-up addresses ending in .test. No messages leave this site. Times are shown in India Standard Time.</p></div>`);
}
async function preference(key, value, sender='') {
  const current = stamp;
  clearError();
  const d = await api('/settings',{ key, value, sender });
  if (current !== stamp) return;
  if (!d.ok) {
    if ($(key)) $(key).checked = box.settings[key];
    return problem(d,()=>preference(key,value,sender));
  }
  sync(d);
  if (route.page === 'settings') drawSettings(pane);
  else if (pane?.thread) {
    document.querySelectorAll('[data-act="mute"]').forEach(el=>{
      if (el.dataset.sender === sender) {
        el.textContent = value?'Unsubscribed · Undo':'Unsubscribe';
        el.setAttribute('aria-pressed',String(value));
      }
    });
  }
  toast(key==='muted' ? (value?'Unsubscribed':'Subscribed') : 'Settings saved');
}
async function change(action, id = pane?.selected, button) {
  const origin = stamp;
  clearError();
  if (button) button.disabled = true;
  const d = await api('/change', {id,action});
  if (button) button.disabled = false;
  if (origin !== stamp) return;
  if (!d.ok) return problem(d,()=>change(action,id,button));
  sync(d);
  if (action === 'star' || action === 'unstar') {
    const lit = action === 'star';
    if (route.folder==='starred' && !lit || route.q?.includes('is:starred')) return draw(true);
    if (button) button.outerHTML = starButton({id,starred:lit});
    return;
  }
  if (action==='trash') toast('Moved to Trash',()=>change('restore', id),8000);
  if (action==='restore') toast('Message restored');
  if (action==='archive') toast('Archived',()=>change('inbox',id),7000);
  if (action==='unread') toast('Marked unread');
  if (action==='inbox') toast('Moved to Inbox');
  if (route.page === 'read' && pane?.selected===id) back();
  else if (route.folder || route.page==='search') draw(true);
}
async function draw(keepPosition = false) {
  if (!user) return;
  const current = ++stamp;
  if ($('drawer').open) $('drawer').close();
  if ($('preview').open) $('preview').close();
  if (listWatcher) listWatcher.disconnect();
  const previous = route;
  route = readRoute();
  const y = keepPosition ? scrollY : (route.folder || route.page==='search') && positions.get(route.raw) || 0;
  if (editor) {
    const old = editor;
    clearTimeout(old.timer);
    if (!old.sending && (old.dirty || old.reading)) {
      if (old.reading || !await save(old)) {
        // Preserve both the unfinished editor and its address after a failed save.
        if (current===stamp || !user) {
          history.replaceState(null,'','#'+previous.raw);
          route = previous;
        }
        return;
      }
    }
    if (current!==stamp) return;
    editor = null;
  }
  pane = null;
  clearError();
  html('top',topBar());
  quota();
  html('content',loading(route.page==='write'?'Opening draft…':'Loading mail…'));
  window.scrollTo(0,0);
  title(labels[route.folder] || ({read:'Letter',write:'Write',search:'Search',settings:'Settings'})[route.page] || 'Mail');
  let d, paint;
  if (route.page === 'write') return openEditor(current);
  if (route.folder || route.page === 'search') {
    if (route.page==='search' && !route.q) return searchHelp();
    d = await api(listPath(pageSizes.get(route.raw) || 16));
    paint = drawList;
  } else if (route.page==='read') {
    d = await api('/read', { id:route.id });
    paint = drawRead;
  } else if (route.page==='settings') {
    d = await api('/settings');
    paint = drawSettings;
  } else return go('inbox',true);
  if (current !== stamp) return;
  if (!d.ok) return loadFailed(d);
  sync(d);
  pane = d;
  paint(d);
  window.scrollTo(0,y);
}
function loadFailed(d) {
  if (!user) return;
  if (d.status===404) html('content',empty('Letter unavailable',d.error,'<a class="text" href="#inbox">Back to inbox</a>'));
  else { html('content',''); problem(d,()=>draw()); }
}
function search(q) {
  cache.clear('search.'+user);
  go(address('search',{q:q.trim()}));
}
document.addEventListener('submit', e=>{
  e.preventDefault();
  if (['ask','verify'].includes(e.target.id)) signIn(e.target);
  if (e.target.id==='search-form') search($('query').value);
  if (e.target.id==='compose-form') send();
});
document.addEventListener('input', e=> {
  if (e.target.id === 'query') cache.set('search.' + user, e.target.value);
  if (e.target.closest('#compose-form') && e.target.id !== 'files') edited();
});
document.addEventListener('change', e=>{
  if (e.target.dataset.key) preference(e.target.dataset.key, e.target.checked);
  if (e.target.id==='files') attach([...e.target.files]);
});
document.addEventListener('click', event=>{
  if (event.target === $('drawer') || event.target === $('preview')) {
    const r = event.target.getBoundingClientRect();
    if (event.clientX>r.right || event.clientX<r.left || event.clientY<r.top || event.clientY>r.bottom) event.target.close();
  }
  if (!undoAction && $('toast').firstElementChild && event.target.closest('a,button')) toast();
  const link = event.target.closest('a[href^="#"]');
  if (link) {
    if (route.raw) positions.set(route.raw,scrollY);
    if ($('drawer').open) $('drawer').close();
    if (link.hash===location.hash) { event.preventDefault(); draw(); }
    return;
  }
  const b = event.target.closest('[data-act]');
  if (!b || b.disabled) return;
  const a = b.dataset.act, id = b.dataset.id;
  switch(a) {
    case 'boot': return boot();
    case 'again': $('ask').hidden = false; $('verify').hidden = true; $('greeting').textContent='Get a sign-in code'; $('intro').textContent='Use a made-up name.'; html('auth-state',''); return;
    case 'auth-retry': return signIn($('ask').hidden?$('verify'):$('ask'));
    case 'retry': return retry?.();
    case 'signout': case 'everywhere': return signOut(a==='everywhere');
    case 'back': return back();
    case 'write': return go(address('write',{back:route.page==='write'?route.back:route.raw}));
    case 'reply': return go(address('write',{reply:id,back:route.raw}));
    case 'search': return go('search');
    case 'close-search': cache.clear('search.'+user); return go('inbox');
    case 'sample': return search(b.dataset.q);
    case 'clear-search': return search('');
    case 'refresh': return draw();
    case 'arrived': positions.set('inbox',0); pageSizes.delete('inbox'); if (route.raw==='inbox') window.scrollTo(0,0); return go('inbox');
    case 'folders': html('drawer',rail(true)); return $('drawer').showModal();
    case 'close-folders': return $('drawer').close();
    case 'more': return more();
    case 'star': return change(b.getAttribute('aria-pressed') === 'true'?'unstar':'star',id,b);
    case 'archive': case 'trash': case 'unread': case 'restore': case 'inbox': return change(a,undefined,b);
    case 'mute': return preference('muted',!box.muted.includes(b.dataset.sender),b.dataset.sender);
    case 'expand': {
      const expand = b.getAttribute('aria-expanded')!=='true';
      document.querySelectorAll('.history details').forEach(details=>details.open=expand);
      b.setAttribute('aria-expanded',String(expand));
      b.innerHTML=icon('mail',16) + pane.thread.length + ' messages · ' + (expand?'Collapse':'Show all');
      return;
    }
    case 'show-picture': {
      const m = pane.thread.find(item=>item.id===id);
      m.shown = true;
      b.closest('.blocked').outerHTML='<img class="poster" src="art/indigo.svg" alt="Two-colour print of sunlit rooftops by The Indigo Post">';
      return;
    }
    case 'preview':
      html('preview', `<div class="tools"><strong>Lake postcard</strong>${iconButton('close-preview','close','Close picture')}</div><img src="art/lake.svg" alt="A red boat on a mountain lake at sunset">`);
      return $('preview').showModal();
    case 'close-preview': return $('preview').close();
    case 'download': return download(id,b.dataset.index,b);
    case 'undo': { const f = undoAction; toast(); return f?.(); }
    default: return editorAction(a,b);
  }
});
window.addEventListener('hashchange',()=>draw());
window.addEventListener('online',poll);
document.addEventListener('visibilitychange',()=>{ if (!document.hidden) poll(); });
setInterval(poll,3000);
window.addEventListener('DOMContentLoaded',boot);

