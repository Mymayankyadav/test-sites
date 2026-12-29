import { render, parse, escapeText as safe, subjects } from './math.js';

const $ = id=>document.getElementById(id);
const put = (id,html)=>{ $(id).innerHTML=html; };
const store = {
  get(key) { try {return JSON.parse(sessionStorage.getItem('chalktalk.'+key));} catch {return null;} },
  set(key,val) { try {sessionStorage.setItem('chalktalk.'+key,JSON.stringify(val)); return true;} catch {return false;} },
  drop(key) { try {sessionStorage.removeItem('chalktalk.'+key);} catch {} }
};
const icons = {
  search:'M17.5 10.5a7 7 0 1 1-14 0 7 7 0 1 1 14 0Zm-2 5 5.5 5.5',
  bell:'M5 10a7 7 0 0 1 14 0q0 6 2 7H3q2-1 2-7M9.5 20a3 3 0 0 0 5 0',
  ask:'M4 16 16 4q2-2 4 0t0 4L8 20l-5 1ZM14 6l4 4',
  up:'M5 12l7-7 7 7M12 5v15',
  mark:'M5 13l4 4L19 7',
  solved:'M7.5 12l3 3 6-6M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0',
  comment:'M6 4h12a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3h-7l-6 3v-3q-2 0-2-3V7a3 3 0 0 1 3-3Z',
  left:'M15 5l-7 7 7 7',
  right:'M9 5l7 7-7 7',
  back:'M20 12H4m7-7-7 7 7 7',
  forward:'M4 12h16m-7-7 7 7-7 7',
  arrow:'M6 18 18 6M6 6h12v12',
  plus:'M12 4v16M4 12h16',
  close:'M6 6l12 12M6 18 18 6',
  lock:'M5 10h14v11H5zM8 10V7a4 4 0 0 1 8 0v3M12 14v3',
  time:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 6v6l4 2',
  undo:'M8 5l-5 5 5 5M3 10h10q7 0 7 9',
  error:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 7v6m0 3v.1',
  watch:'M6 4h12v17l-6-4-6 4Z',
  trash:'M3 6h18M9 6V3h6v3M6 6l1 15h10l1-15M10 10v6M14 10v6',
  book:'M12 6q-4-3-10-1v14q6-2 10 1 4-3 10-1V5q-6-2-10 1Zm0 0v14',
  topology:'M2.5 12c0-9 6-8 9.5 0s9.5 9 9.5 0-6-8-9.5 0-9.5 9-9.5 0',
  algebra:'M10 4H5v16h5M14 4h5v16h-5M9 10l6 5m-6 0 6-5',
  analysis:'M4 3v17h17M7 16c6 0 4-10 12-11',
  numbers:'M10 3 7 21M17 3l-3 18M4 9h17M3 15h17',
  list:'M4 5h16M4 12h16M4 19h16',
  info:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0M12 11v6m0-10v.2'
};
const icon = (n,size=18)=>`<svg class="icon" width="${size}" height="${size}" viewBox="0 0 24 24" stroke="currentColor" fill="none" stroke-width="1.95" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${icons[n]}"/></svg>`;
let viewer='', last=store.get('last')||'', expired=store.get('expired')||'', route={}, page, generation=0, busy=0;
let writer, retry, snackbar, pulseBusy=false, signingOut=false, inheritGuest=false, booting=true;
const readable = id=>String(id||'').replace(/^@/,'');
const plural = (n,s)=>n+' '+s+(n===1?'':'s');
function href(name,props={}) {
  const q=new URLSearchParams(Object.entries(props).filter(([,v])=>v!=='' && v!=null)).toString();
  return '#'+name+(q?'?'+q:'');
}
const readLink = (id,focus='',page='')=>href('question',{id,focus,page});
function getRoute() {
  const [name,params]=location.hash.slice(1).split('?');
  const q=new URLSearchParams(params);
  return {name:name||'questions',id:q.get('id')||'',topic:q.get('topic')||'',tag:q.get('tag')||'',
    q:q.get('q')||'',page:q.get('page')||'',focus:q.get('focus')||'',hash:location.hash || '#questions'};
}
function go(link, replace=false) {
  if (replace) history.replaceState(null,'',link);
  if (location.hash===link) load();
  else location.hash=link;
}
function ago(at) {
  const mins=Math.floor(Math.max(0,(page?.now||at)-at)/60000);
  if (mins<1) return 'just now';
  if (mins<60) return mins+'m ago';
  if (mins<1440) return Math.floor(mins/60)+'h ago';
  if (mins<7*1440) return Math.floor(mins/1440)+'d ago';
  return new Date(at).toLocaleDateString('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short'});
}
const exact = at=>new Date(at).toLocaleString('en-GB',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function pic(id,name) {
  const color=Array.from(id).reduce((s,c)=>s+c.charCodeAt(0),0)%6;
  return `<span aria-hidden="true" class="face tone-${color}">${safe(name.split(/[\s.-]+/).filter(Boolean).slice(0,2).map(i=>i[0]).join('').toUpperCase())}</span>`;
}
function by(p) {
  return `<div class="by"><a href="${href('person',{id:p.owner})}">${pic(p.owner,p.name)}<span>${safe(p.name)}</span></a><time title="${exact(p.at)} IST">${ago(p.at)}</time></div>`;
}
function textBtn(action, label, glyph='',extra='',style='link') {
  return `<button type="button" class="${style}" data-action="${action}" ${extra}>${glyph?icon(glyph,16):''}${label}</button>`;
}
function head(count=0) {
  put('actions',`<a href="#search" aria-label="Search questions" class="icon-button search-link">${icon('search',21)}<span>Search</span></a>
    <a href="#bell" aria-label="Notifications" class="icon-button bell-link">${icon('bell',21)}<b id="unread" ${count?'':'hidden'}>${count}</b></a>
    ${viewer?`<a class="account" href="#person" aria-label="My profile">${pic(viewer,readable(viewer))}</a>`:textBtn('login','Sign in','','','outline')}`);
}
function status(d, action) {
  retry=action;
  put('status',`<div class="message error">${icon('error')}<span>${safe(d.error||'Something went wrong.')}</span>${action?textBtn('retry','Try again'):''}</div>`);
}
function clearStatus() { retry=null; put('status',''); }
function notice(words) {
  clearTimeout(snackbar);
  put('snack',words?`<div>${icon('solved',20)}${safe(words)}</div>`:'');
  if (words) snackbar=setTimeout(()=>put('snack',''),3200);
}
function empty(title,explain,link='') {
  return `<section class="empty"><img src="art/quiet.svg" width="141" alt=""><h2>${safe(title)}</h2><p>${safe(explain)}</p>${link}</section>`;
}
const back = (link='#questions',label='Questions')=>`<a href="${link}" class="back">${icon('back',17)}${label}</a>`;
function api(path,body) {
  busy++;
  const request=body===undefined?town.get(path):town.post(path,{...body,owner:viewer});
  return request.finally(()=>busy--);
}
function updateInfo(d) {
  if (d.unread!==undefined && $('unread')) {
    $('unread').hidden=!d.unread;
    $('unread').textContent=d.unread;
  }
}
function askLogin(over=false) {
  $('auth-title').textContent=over?'Sign in again':'Sign in to Chalktalk';
  $('auth-text').textContent=over?'Your session ended. Use the same name to return to your page and draft.':
    'Use a made-up name. We’ll send a code to your postbox.';
  $('name').value=over?readable(expired):'';
  $('digits').value='';
  $('request').hidden=false;
  $('verify').hidden=true;
  put('auth-error','');
  if (!$('door').open) $('door').showModal();
  $('name').focus();
}
async function authenticate(form) {
  const request=form.id==='request', button=form.querySelector('.primary');
  button.disabled=true;
  $('auth-error').textContent=request?'Sending your code…':'Checking the code…';
  const d=request?await town.askCode($('name').value):await town.giveCode($('digits').value);
  button.disabled=false;
  if (d.error) {
    if (d.again) { $('request').hidden=false; $('verify').hidden=true; }
    put('auth-error',safe(d.error)+(d.status===0 || d.status>=500?textBtn('retry-login','Try again'):''));
    return;
  }
  put('auth-error','');
  if (request) {
    $('auth-title').textContent='Check your postbox';
    $('auth-text').textContent=(d.wait?'Use the latest code for ':'We sent a code to ')+d.name+'. It works for five minutes.';
    $('postbox').href=town.postbox(d.name);
    put('postbox','Open the postbox '+icon('arrow',16));
    $('request').hidden=true;
    $('verify').hidden=false;
    $('digits').focus();
  }
}
function stopWriting() {
  if (writer) {clearTimeout(writer.timer);clearInterval(writer.tick);writer=null;}
}
town.on((me,over)=>{
  const previous=viewer;
  viewer=me?'@'+me.name:'';
  if (booting) return;
  if (viewer) {
    inheritGuest=!previous && !expired;
    if (expired && expired!==viewer) history.replaceState(null,'','#questions');
    last=viewer;store.set('last',viewer);
    expired='';store.drop('expired');
    $('door').close();
    head();load();
  } else if (over || previous && !signingOut) {
    expired=previous||last;
    store.set('expired',expired);
    ++generation;
    stopWriting();head();clearStatus();notice('');
    put('view',empty('Session ended','Sign in again to resume this page.',textBtn('login','Sign in','','','primary')));
    askLogin(true);
  }
});
async function signOut() {
  signingOut=true;
  const d=await town.signOut();
  signingOut=false;
  if (!d.ok) return status(d,signOut);
  viewer=last=expired=''; store.drop('last');store.drop('expired');
  head();go('#questions',true);
  notice('Signed out.');
}
function tags(p) {
  return `<div class="tags"><a class="tag ${p.topic}" href="${href('questions',{topic:p.topic})}">${icon(p.topic,15)}${subjects[p.topic]}</a>
    ${p.tag?`<a class="tag minor" href="${href('questions',{tag:p.tag})}">${safe(p.tag)}</a>`:''}</div>`;
}
function pager(at,total,link) {
  if (total<=1) return '';
  const start=Math.max(1,Math.min(total-4,at-2)),stop=Math.min(total,start+4);
  let pages='';
  for (let n=start;n<=stop;n++) pages+=`<a href="${link(n)}" aria-label="Page ${n}" ${n===at?'aria-current="page"':''}>${n}</a>`;
  return `<nav class="pager" aria-label="Pagination">${at===1?'<span>'+icon('left')+'</span>':`<a rel="prev" href="${link(at-1)}" aria-label="Previous page">${icon('left')}</a>`}
    ${pages}${at===total?'<span>'+icon('right')+'</span>':`<a rel="next" href="${link(at+1)}" aria-label="Next page">${icon('right')}</a>`}</nav>`;
}
function statusBadge(p) {
  if (p.pending) return '<span class="flag pending">'+icon('time',14)+'In review</span>';
  if (p.closed) return '<span class="flag closed">'+icon('lock',14)+'Closed</span>';
  if (p.accepted) return '<span class="flag accepted">'+icon('solved',16)+'Accepted</span>';
  return '';
}
function row(p) {
  return `<article class="row" data-id="${p.id}">
    <div class="row-top">${tags(p)}${statusBadge(p)}</div>
    <h2><a href="${readLink(p.id)}">${safe(p.title)}</a></h2>
    <div class="row-foot">${by(p)}
      <div class="metrics"><span title="Votes">${icon('up',15)}${p.score}</span>
      <span class="${p.solved?'solved':''}" title="${p.solved?'Accepted answer':'Answers'}">${icon(p.solved?'solved':'comment',15)}${p.count}<span class="metric-label">${p.count===1?'answer':'answers'}</span></span></div>
    </div>
  </article>`;
}
function filterPanel(d) {
  const filters=[['','All subjects'],...Object.entries(subjects)];
  return `<nav class="filters" aria-label="Subjects"><h2>Subjects</h2>${filters.map(([key,label])=>`<a class="${key||'all'}" data-topic="${key}" href="${href(route.name,{topic:key,q:route.q})}" ${route.topic===key && !route.tag?'aria-current="true"':''}>
    ${icon(key||'list',17)}${key?label:'<span>All<span class="long"> subjects</span></span>'}<small>${key?d.counts[key]:d.boardSize}</small></a>`).join('')}</nav>`;
}
function askLink() { return `<a class="primary" href="#ask">${icon('ask',17)}Ask a question</a>`; }
function questions(d) {
  const searching=route.name==='search';
  const title=searching?'Search':'Questions';
  document.title=title+' · Chalktalk';
  const panel=searching ? `<section class="find"><div class="between">${back()}${askLink()}</div>
    <h1>Search</h1>
    <form id="search" role="search"><label>${icon('search',20)}<input aria-label="Search questions and answers" id="query" type="search" maxlength="160" value="${safe(store.get('search.'+viewer)??route.q)}" placeholder="Try “compact sets”"></label><button class="primary">Search</button></form>
    <p>Search questions, answers, comments and tags.</p></section>` :
    `<section class="hero"><div><h1>Questions</h1><p>${d.boardSize} questions across 4 subjects</p>${askLink()}</div><img src="art/geometry.svg" alt="" width="265"></section>`;
  const heading=route.tag?`<span>Tagged <b>${safe(route.tag)}</b></span>`:route.q?`<span>${plural(d.total,'result')} for “${safe(route.q)}”</span>`:
    route.topic?safe(subjects[route.topic]||'Subject'):'Latest questions';
  const clear=route.tag || route.q || route.topic;
  put('view',panel+`<div class="board">${filterPanel(d)}
    <section class="results">
      <div class="board-heading"><h2>${heading}</h2>${clear?`<a class="link" href="#${route.name}">Clear ${icon('close',15)}</a>`:`<span>Page ${d.page} of ${d.pages}</span>`}</div>
      <div class="rows">${d.rows.map(row).join('')||empty('No questions found','Try a different word or clear the filters.','<a class="link" href="#questions">View all questions</a>')}</div>
      ${pager(d.page,d.pages,n=>href(route.name,{topic:route.topic,q:route.q,tag:route.tag,page:n}))}
    </section></div>`);
  if (searching && !route.q) $('query').focus({preventScroll:true});
}


function review(p) {
  return p.pending?`<div class="message review">${icon('time')}<span><strong>Waiting for a moderator</strong><br>Only you can see this ${p.type} until it is approved.</span></div>`:'';
}
function removed(p) {
  return `<div data-id="${p.id}" id="post-${p.id}" class="message deleted"><span>${p.type[0].toUpperCase()+p.type.slice(1)} deleted</span>${textBtn('restore','Bring back','undo')}</div>`;
}
function editLinks(p,q) {
  return `<div class="edit-links">
    ${p.version>1?`<a href="${href('history',{id:p.id})}">${icon('time',15)}Edited · v${p.version}</a>`:''}
    ${p.mine && !q.closed?`<a href="${href('edit',{id:p.id})}">${icon('ask',15)}Edit</a>`:''}
    ${p.mine?textBtn('delete','Delete','trash'):''}
    </div>`;
}
function voting(p) {
  if (p.mine || p.pending) return `<span class="score">${icon('up',16)}${plural(p.score,'vote')}</span>`;
  return `<button type="button" class="vote ${p.voted?'chosen':''}" data-action="vote" aria-pressed="${p.voted}" aria-label="${p.voted?'Remove vote':'Vote up'}">${icon('up',16)}<b>${p.score}</b>${p.voted?' Voted':' Vote'}</button>`;
}
function comments(p,q) {
  if (p.pending) return '';
  const count=p.comments.filter(c=>!c.deleted).length;
  return `<div class="comments">
    ${p.comments.length?`<h3>${plural(count,'comment')}</h3>`:''}
    ${p.comments.map(c=>c.deleted?removed(c):`<div class="comment" id="post-${c.id}" data-id="${c.id}">
      ${review(c)}<div class="prose">${render(c.words)}</div>
      <div class="comment-foot">${by(c)}${editLinks(c,q)}</div>
    </div>`).join('')}
    ${q.closed?'':`<a class="add-comment link" href="${href('comment',{id:p.id})}">${icon('comment',16)}Add a comment</a>`}
    </div>`;
}
function answer(a,q,number) {
  if (a.deleted) return removed(a);
  return `<article id="post-${a.id}" data-id="${a.id}" class="post answer ${a.accepted?'correct':''}">
    <div class="answer-head">${by(a)}${a.accepted?statusBadge(a):`<span class="answer-number">#${number}</span>`}</div>
    ${review(a)}<div class="prose">${render(a.words)}</div>
    <div class="post-tools">${voting(a)}
      ${q.mine && !a.pending?textBtn('accept',a.accepted?'Unaccept':'Accept answer','solved',`aria-pressed="${a.accepted}"`):''}
      ${editLinks(a,q)}</div>
    ${comments(a,q)}
    </article>`;
}
function answerLink(q) {
  return q.pending || q.closed?'':`<a class="primary answer-link" href="${href('answer',{id:q.id})}">${icon('ask',17)}Write an answer</a>`;
}
function thread(d) {
  const q=d.question;
  document.title=(q.deleted?'Deleted question':q.title)+' · Chalktalk';
  if (q.deleted) {
    put('view',`<div class="narrow">${back()}${removed(q)}</div>`);
    return;
  }
  const start=(d.page-1)*d.perPage;
  put('view',`<div class="narrow thread">
    <div class="between">${back()}${q.pending?'':textBtn('follow',q.following?'Following':'Follow','watch',`aria-pressed="${q.following}"`,'outline follow')}</div>
    <div id="live" aria-live="polite"></div>
    <article id="post-${q.id}" data-id="${q.id}" class="post question">
      <div class="row-top">${tags(q)}${q.closed?statusBadge(q):''}</div>
      <h1>${safe(q.title)}</h1>
      ${by(q)}${review(q)}
      ${q.closed?`<div class="message locked">${icon('lock')}<span>This question is closed. You can still read the discussion.</span></div>`:''}
      <div class="prose">${render(q.words)}</div>
      <div class="post-tools">${voting(q)}${editLinks(q,q)}</div>
      ${comments(q,q)}
    </article>
    <section id="answers">
      <div class="answer-title"><h2>${plural(q.count,'answer')}</h2>${answerLink(q)}</div>
      ${d.pages>1?`<div class="range">Answers ${start+1}–${start+d.answers.length} of ${d.slots} · Page ${d.page} of ${d.pages}</div>`:''}
      ${d.answers.map((a,i)=>answer(a,q,start+i+1)).join('') || (!q.pending && !q.closed?'<p class="hint blank">Be the first to explain a solution.</p>':'')}
      ${pager(d.page,d.pages,n=>readLink(q.id,'',n))}
    </section></div>`);
  const focus=route.focus && $('post-'+route.focus);
  if (focus) {
    focus.classList.add('focus-post');
    focus.scrollIntoView({block:'center'});
  } else if (route.page) $('answers').scrollIntoView({block:'start'});
}
function person(d) {
  const mine=d.id===viewer;
  document.title=d.name+' · Chalktalk';
  const visible=d.rows.filter(r=>!r.pending && !r.deleted);
  const questions=visible.filter(r=>r.type==='question').length;
  const answers=visible.filter(r=>r.type==='answer').length;
  const votes=visible.reduce((sum,r)=>sum+r.score,0);
  const drafts=d.drafts.length?`<section class="profile-list"><h2>Saved drafts</h2>${d.drafts.map(draft=>`<a class="record" href="${href(draft.kind,{id:draft.target})}"><span><small>${safe(draft.kind)} · ${ago(draft.at)}</small><b>${safe(draft.title||'Untitled draft')}</b></span>${icon('ask')}</a>`).join('')}</section>`:'';
  put('view',`<div class="narrow person"><div class="between">${back()}${mine?textBtn('out','Sign out','','','outline'):''}</div>
    <div class="profile"><div>${pic(d.id,d.name)}<div><h1>${safe(d.name)}</h1><p>${mine?'Your profile':'Community member'}</p></div></div>
    <dl><div><dt>Questions</dt><dd>${questions}</dd></div><div><dt>Answers</dt><dd>${answers}</dd></div><div><dt>Votes received</dt><dd>${votes}</dd></div></dl></div>
    ${drafts}<section class="profile-list"><h2>Posts</h2>
    ${d.rows.map(p=>p.deleted?removed(p):`<a class="record" href="${readLink(p.question,p.id)}"><span><small>${p.type} · ${ago(p.at)} ${p.pending?'· Waiting for a moderator':''}${p.accepted?'· Accepted':''}</small>
    <b>${safe(p.questionTitle)}</b></span>${icon('right')}</a>`).join('')||empty('No posts yet','Ask a question or share your first solution.',askLink())}</section>
    </div>`);
}
function historyPage(d) {
  document.title='Revision history · Chalktalk';
  put('view',`<div class="narrow history">${back(readLink(d.post.question,d.post.id),'Discussion')}
    <h1>Revision history</h1><p class="hint">${safe(d.post.name)} · ${plural(d.versions.length,'version')}</p>
    ${d.versions.map((v,i)=>`<article class="post revision">
      <div class="between"><b>Version ${v.version} ${i===0?'· Current':''}</b><time>${exact(v.at)} IST</time></div>
      ${v.title?`<h2>${safe(v.title)}</h2>${tags(v)}`:''}
      <div class="prose">${render(v.words)}</div></article>`).join('')}</div>`);
}
function bell(d) {
  document.title='Notifications · Chalktalk';
  const verbs={vote:'voted for your post',answer:'posted an answer',comment:'added a comment',accepted:'accepted your answer',approved:'posted in a discussion'};
  put('view',`<div class="narrow notifications">${back()}
    <div class="between"><h1>Notifications</h1>${d.unread?textBtn('seen','Mark all read','mark'):''}</div>
    <div class="feed">${d.items.map(e=>`<a class="record ${e.unread?'fresh':''}" href="${readLink(e.question,e.post)}">
      <span class="event-icon">${icon(e.kind==='accepted'?'solved':e.kind==='vote'?'up':'comment',20)}</span>
      <span><small>${e.kind==='approved' && e.mine?'Your post was approved':safe(e.name)+' '+verbs[e.kind]} · ${ago(e.at)}</small><b>${safe(e.title)}</b></span>
      ${icon('right',16)}</a>`).join('')||empty('No notifications yet','Follow a question to hear about new answers and comments.','<a class="link" href="#questions">Browse questions</a>')}</div></div>`);
}
async function change(action,id,b) {
  if (!viewer) return askLogin(!!expired);
  const value=b.getAttribute('aria-pressed')!=='true';
  const path={vote:'/vote',follow:'/follow',accept:'/accept',delete:'/delete',restore:'/delete',seen:'/seen'}[action];
  const origin=generation;
  b.disabled=true;
  const d=await api(path,{id,value,deleted:action==='delete',serial:page.items?.[0]?.serial});
  b.disabled=false;
  if (origin!==generation) return;
  if (!d.ok) return status(d,()=>change(action,id,b));
  updateInfo(d);
  if (action==='vote') {
    b.outerHTML=voting({voted:d.voted,score:d.score});
    notice(d.voted?'Vote recorded':'Vote removed');
  } else if (action==='follow') {
    b.setAttribute('aria-pressed',String(d.following));
    b.innerHTML=icon('watch',16)+(d.following?'Following':'Follow');
    notice(d.following?'New replies will appear in Notifications.':'No longer following this question.');
  } else {
    await load(true);
    if (action==='accept') notice(d.accepted?'Answer accepted':'Accepted mark removed');
    if (action==='restore') notice('Post restored');
  }
}
async function pulse() {
  if (busy || pulseBusy || document.hidden || !page || $('door').open || !viewer && !page.question) return;
  const origin=generation;
  pulseBusy=true;
  const id=page.question?.id || '';
  const d=await api('/pulse?id='+encodeURIComponent(id));
  pulseBusy=false;
  if (origin!==generation) return;
  if (!d.ok) {
    if (!writer && !retry) status(d,()=>{clearStatus();pulse();});
    return;
  }
  updateInfo(d);
  if (writer) {
    if (writer.question && d.closed!==undefined) writer.question.closed=d.closed;
    writer.deadline=performance.now()+Math.max(0,d.until-d.now);
    updatePause(writer);
  }
  if (!$('live') || !page.question) return;
  const q=page.question;
  if (d.closed!==undefined && d.closed!==q.closed)
    put('live',textBtn('refresh',d.closed?'Question closed · View':'Question reopened · View','info','','live-chip'));
  else if (d.latest && d.latest!==page.latest && d.count>q.count)
    put('live',`<a class="live-chip" href="${readLink(q.id,d.latest)}">${icon('comment',16)}${plural(d.count-q.count,'new answer')} · Show ${icon('forward',16)}</a>`);
  else if (q.pending)
    put('live',d.latest===undefined?'':textBtn('refresh','Approved · View your post','solved','','live-chip'));
  else put('live','');
}


// Editors have a tab copy for each account and action, plus a server draft
// after sign-in. Only the currently visible editor can update status text.
function draftKey(key,owner=viewer) {return 'draft.'+(owner||'guest')+'.'+key;}
function currentFields() {
  return { title:$('title')?.value || '', topic:$('topic')?.value || '', tag:$('tag')?.value || '', words:$('words').value };
}
function keepLocal(w) {
  return store.set(draftKey(w.key,w.owner),{data:w.data,token:w.token,version:w.version,dirty:w.dirty});
}
function preview(w) {
  const content=parse(w.data.words);
  put('preview',`${w.type==='question' && w.data.title?`<h2>${safe(w.data.title)}</h2>`:''}
    ${content.error?`<p class="formula-error">${safe(content.error)}</p>`:''}
    <div class="prose">${content.html||'<span class="hint">Your '+w.type+' will appear here.</span>'}</div>`);
}
function draftMessage(w,message) {
  if (w===writer && $('draft-state')) $('draft-state').textContent=message;
}
function formError(words,retryAction='',label='Try again') {
  put('form-error',words?`<div class="message error"><span>${safe(words)}</span>${retryAction?textBtn(retryAction,label):''}</div>`:'');
}
function editInput() {
  const w=writer;
  if (!w || w.posting) return;
  w.data=currentFields();
  w.dirty=true;
  w.revision++;
  if (!w.conflict) formError('');
  preview(w);
  const cached=keepLocal(w);
  clearTimeout(w.timer);
  if (w.owner) {
    draftMessage(w,'Saving draft…');
    w.timer=setTimeout(()=>saveDraft(w),480);
  } else draftMessage(w,cached?'Draft saved in this tab':'Storage is unavailable. Sign in to save.');
}
function payload(w) { return {kind:w.kind,target:w.target?.id,token:w.token,version:w.version,data:w.data}; }
async function saveDraft(w) {
  clearTimeout(w.timer);
  if (w.saving && !await w.saving) return false;
  if (!w.dirty) return true;
  if (!w.owner) return keepLocal(w);
  if (w.owner!==viewer) return false;
  const revision=w.revision;
  w.saving=(async()=>{
    const d=await api('/draft',payload(w));
    w.saving=null;
    if (!d.ok) {
      if (w===writer) {
        draftMessage(w,'Draft saved in this tab');
        formError(d.error,'save');
      }
      return false;
    }
    if (w.revision===revision) {
      w.dirty=false;
      if (w===writer) {
        store.drop(draftKey(w.key,w.owner));
        draftMessage(w,'Draft saved');
      }
    }
    return true;
  })();
  return w.saving;
}
function updatePause(w) {
  if (w!==writer || !$('post')) return;
  const closed=!!w.question?.closed;
  const wait=w.kind==='edit'?0:Math.max(0,Math.ceil((w.deadline-performance.now())/1000));
  $('post').disabled=closed || wait>0 || w.posting;
  const msg=closed?'This question is closed. Your draft is safe.':wait>0?'You can post again in '+plural(wait,'second')+'.':'';
  if ($('pause').textContent.trim()!==msg)
    put('pause',msg?`<div class="message locked">${icon(closed?'lock':'time')}<span>${msg}</span></div>`:'');
}
function compose(d) {
  const kind=route.name;
  const guest=inheritGuest?store.get(draftKey(d.key,'')):null;
  inheritGuest=false;
  const local=guest||store.get(draftKey(d.key));
  const w=writer={...d,kind,owner:viewer,token:local?.token||d.token,version:local?.version||d.version,
    data:local?.data||d.data,dirty:!!local,revision:0,posting:false,deadline:performance.now()+Math.max(0,d.until-d.now)};
  const isQ=d.type==='question';
  const title=kind==='edit'?'Edit '+d.type:kind==='ask'?'Ask a question':kind==='answer'?'Write an answer':'Add a comment';
  const cancel=d.question?readLink(d.question.id,w.target.id):'#questions';
  const button=kind==='edit'?'Save changes':'Post '+d.type;
  document.title=title+' · Chalktalk';
  put('view',`<div class="writing">
    ${back(cancel,d.question?'Discussion':'Questions')}
    <h1>${title}</h1>
    ${d.question && !isQ ? `<div class="context"><span>${d.type==='comment'?'Comment on':'Answering'}</span>
        <a href="${cancel}">${safe(d.question.title)}</a><div class="prose">${render(d.type==='comment' && d.target.type==='answer'?d.target.words:d.question.words)}</div></div>`:''}
    <div class="write-grid">
    <form id="compose" novalidate>
      ${isQ?`<label for="title">Title</label>
        <textarea id="title" rows="2" maxlength="125" placeholder="What would you like to understand?">${safe(w.data.title)}</textarea>
        <div class="pair"><label>Subject<select id="topic"><option value="">Choose</option>${Object.entries(subjects).map(([key,label])=>`<option value="${key}" ${w.data.topic===key?'selected':''}>${label}</option>`).join('')}</select></label>
        <label>Tag <small>(optional)</small><input id="tag" maxlength="26" placeholder="e.g. open sets" value="${safe(w.data.tag)}"></label></div>`:''}
      <label for="words">${isQ?'Question details':d.type==='answer'?'Your answer':'Your comment'}</label>
      <div class="editor-box">
        <div class="math-tools" role="group" aria-label="Insert a formula">
          ${[['frac(1,2)','Fraction'],['x^2','Power'],['sqrt(x)','Root'],['a_n','Index']].map(([expr,label])=>
            `<button type="button" data-action="insert" data-expr="${expr}" aria-label="Insert ${label.toLowerCase()}">${render('$'+expr+'$')}</button>`).join('')}
          <button type="button" data-action="help" class="link" aria-expanded="false">Math help</button>
        </div>
        <textarea id="words" rows="6" maxlength="${d.type==='comment'?600:3500}" placeholder="Write in plain English. Put formulas between dollar signs.">${safe(w.data.words)}</textarea>
      </div>
      <div id="math-help" hidden>
        <p>Put a dollar sign on each side of a formula. Use braces to group powers and indices.</p>
        ${['x^{n+1}','frac(a,b)','sqrt(x)','a_n','matrix(1,2;3,4)'].map(expr=>`<div><code>$${expr}$</code>${render('$'+expr+'$')}</div>`).join('')}
      </div>
      <div class="save-row"><small id="draft-state" role="status">${local?'Draft restored in this tab':d.saved?'Draft saved':viewer?'Saves as you type':'Drafts stay in this tab'}</small>${textBtn('discard','Discard','trash')}</div>
      <div id="form-error" role="alert"></div><div id="pause" role="status"></div>
      ${!viewer?'<p class="hint">You can preview a draft before signing in to post.</p>':''}
      <div class="buttons"><button id="post" class="primary">${button}${icon('forward',17)}</button>${textBtn('save','Save draft','','','outline')}</div>
    </form>
    <section class="preview-box" aria-label="Preview"><h2>${icon('book',18)}Live preview</h2><div id="preview"></div></section>
    </div></div>`);
  preview(w);
  updatePause(w);
  w.tick=setInterval(()=>updatePause(w),250);
  if (guest && keepLocal(w)) store.drop(draftKey(w.key,''));
  if (w.dirty && viewer) w.timer=setTimeout(()=>saveDraft(w),400);
}
async function discard(confirm) {
  const w=writer;
  if (!w || w.posting) return;
  if (!confirm) {
    formError('Discard this draft?','discard-now','Discard');
    $('form-error').firstElementChild.insertAdjacentHTML('beforeend',textBtn('keep','Keep'));
    return;
  }
  clearTimeout(w.timer);
  if (w.saving) await w.saving;
  if (w!==writer) return;
  if (viewer) {
    const d=await api('/draft',{...payload(w),discard:true});
    if (!d.ok) { if (w===writer) formError(d.error,'discard-now'); return; }
  }
  store.drop(draftKey(w.key,w.owner));
  stopWriting();
  go(w.question?readLink(w.question.id,w.target.id):'#questions',true);
  notice('Draft discarded');
}
async function post() {
  const w=writer;
  if (!w || w.posting) return;
  if (!viewer) return askLogin(!!expired);
  if (w.conflict) return formError('Compare the current post below first.','compare','Compare');
  w.posting=true;
  formError('');
  const button=$('post'), old=button.innerHTML;
  button.textContent='Posting…';
  $('compose').querySelectorAll('input,textarea,select,button').forEach(el=>el.disabled=true);
  const saved=await saveDraft(w);
  const d=saved && w===writer ? await api('/post',payload(w)):null;
  if (w!==writer) return;
  w.posting=false;
  $('compose').querySelectorAll('input,textarea,select,button').forEach(el=>el.disabled=false);
  button.innerHTML=old;
  if (!d) {updatePause(w);return;}
  if (!d.ok) {
    if (d.status===429) w.deadline=performance.now()+Math.max(0,d.until-d.now);
    else if (d.closed && w.question) w.question.closed=true;
    else if (d.conflict) {
      w.conflict=d.current;
      w.dirty=true;
      keepLocal(w);
      formError(d.error,'compare','Compare');
    } else {
      formError(d.error,d.status===0 || d.status>=500?'post-again':'');
      if ($(d.field)) $(d.field).focus();
    }
    updatePause(w);
    return;
  }
  store.drop(draftKey(w.key,w.owner));
  stopWriting();
  go(readLink(d.question,d.id),true);
  notice(d.pending?'Waiting for a moderator':w.kind==='edit'?'Changes saved':'Posted');
}
function compare() {
  const p=writer?.conflict;
  if (!p) return;
  put('form-error',`<div class="compare"><h3>Current version · ${p.version}</h3>
    ${p.title?`<b>${safe(p.title)}</b>`:''}<div class="prose">${render(p.words)}</div>
    <p>Your edited draft is still above. You can update this version or discard your draft.</p>${textBtn('replace','Update with my edits')}</div>`);
}


async function load(keep=false) {
  notice('');
  const turn=++generation;
  const old=writer;
  if (old) {
    clearTimeout(old.timer);
    if (old.dirty && old.owner===viewer && !old.posting) await saveDraft(old);
    if (turn!==generation) return;
    stopWriting();
  }
  const y=keep?scrollY:0;
  page=null;clearStatus();
  route=getRoute();
  put('view','<div class="loading" role="status"><span class="spinner"></span> Loading '+(
    route.name==='questions'?'questions':route.name==='question'?'discussion':route.name==='bell'?'notifications':'page')+'…</div>');
  if (!keep) window.scrollTo(0,0);
  let path,paint;
  const {name,id,q,topic,tag,focus}=route;
  if (['questions','search'].includes(name)) {
    path='/questions?'+new URLSearchParams({topic,tag,q,page:route.page});
    paint=questions;
  } else if (name==='question') {
    path='/thread?'+new URLSearchParams({id,page:route.page,focus});
    paint=thread;
  } else if (['ask','edit','answer','comment'].includes(name)) {
    path='/compose?'+new URLSearchParams({kind:name,target:id});
    paint=compose;
  } else if (name==='person') {
    path='/person?id='+encodeURIComponent(id);
    paint=person;
  } else if (name==='history') {
    path='/history?id='+encodeURIComponent(id);
    paint=historyPage;
  } else if (name==='bell') {
    path='/bell';
    paint=bell;
  } else return go('#questions',true);
  const d=await api(path);
  if (turn!==generation) return;
  if (!d.ok) {
    if (d.needSignIn) {
      put('view',empty('Sign in to continue','Your profile and notifications are private.',textBtn('login','Sign in','','','primary')));
      askLogin(!!expired);
    } else if (d.status===404 || d.status===403) {
      put('view',empty('Post unavailable',d.error,'<a class="link" href="#questions">Back to questions</a>'));
    } else {
      put('view',back());
      status(d,()=>load());
    }
    return;
  }
  page=d;
  updateInfo(d);
  paint(d);
  if (keep) window.scrollTo(0,y);
}
async function start() {
  const d=await town.get('/me');
  booting=false;
  if (!d.ok) {put('view','');status(d,start);return;}
  viewer=d.me?'@'+d.me.name:'';
  if (viewer) { last=viewer;store.set('last',viewer);expired='';store.drop('expired'); }
  head();
  if (!viewer && (d.over || expired || last)) {
    expired=expired||last;store.set('expired',expired);
    put('view',empty('Session ended','Sign in again to return to your page.',textBtn('login','Sign in','','','primary')));
    askLogin(true);
  } else load();
}
document.addEventListener('submit',event=>{
  event.preventDefault();
  const form=event.target;
  if (form.id==='request'||form.id==='verify') authenticate(form);
  if (form.id==='compose') post();
  if (form.id==='search') {
    store.drop('search.'+viewer);
    go(href('search',{q:$('query').value.trim(),topic:route.topic}));
  }
});
document.addEventListener('input',event=>{
  if (event.target.closest('#compose')) editInput();
  if (event.target.id==='query') store.set('search.'+viewer,event.target.value);
});
document.addEventListener('click',async event=>{
  const a=event.target.closest('a[href^="#"]');
  if (a) {
    notice('');
    if (route.name==='search' && a.hash==='#search') store.drop('search.'+viewer);
    if (a.hash===location.hash) {event.preventDefault();load();}
    return;
  }
  const b=event.target.closest('[data-action]');
  if (!b || b.disabled) return;
  const action=b.dataset.action, id=b.closest('[data-id]')?.dataset.id || page?.question?.id;
  if (action==='retry') {const again=retry; clearStatus();return again?.();}
  clearStatus();
  switch (action) {
    case 'login': case 'again': return askLogin(action==='login' && !!expired);
    case 'close-auth': return $('door').close();
    case 'out': return signOut();
    case 'retry-login': return authenticate($('request').hidden?$('verify'):$('request'));
    case 'vote': case 'accept': case 'follow': case 'seen': case 'delete': case 'restore': return change(action,id,b);
    case 'refresh': return load(true);
    case 'insert': {
      const t=$('words');
      t.setRangeText('$'+b.dataset.expr+'$',t.selectionStart,t.selectionEnd,'end');
      t.focus();editInput();return;
    }
    case 'help': $('math-help').hidden=!$('math-help').hidden; b.setAttribute('aria-expanded',String(!$('math-help').hidden));return;
    case 'post-again': return post();
    case 'save': {
      if (!writer) return;
      formError('');
      writer.dirty=true;
      if (await saveDraft(writer)) {
        draftMessage(writer,viewer?'Draft saved':'Draft saved in this tab');
        notice(viewer?'Draft saved':'Draft saved in this tab');
      }
      return;
    }
    case 'discard': case 'discard-now': return discard(action==='discard-now');
    case 'keep': return formError('');
    case 'compare': return compare();
    case 'replace':
      writer.version=writer.conflict.version; writer.conflict=null;
      editInput();return post();
  }
});
$('door').addEventListener('close',()=>{
  if (!viewer && expired && !page) {
    put('view',empty('Your draft is safe','Use the same made-up name to return to this page.',textBtn('login','Sign in again','','','primary')+'<p><a class="link" href="#questions">Read questions</a></p>'));
  }
});
window.addEventListener('hashchange',()=>load());
document.addEventListener('visibilitychange',()=>{ if (!document.hidden) pulse(); });
setInterval(pulse,3200);
start();

