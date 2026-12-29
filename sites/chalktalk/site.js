import { fixed, names, displayName } from './board.js';
import { parse, subjects } from './pages/math.js';

const size = 8, answersPerPage = 10;
const idOf = value => /^\d+$/.test(value) ? 'q'+value : String(value || '');
const personId = who => who ? '@'+who : '';
const short = (value,max) => String(value ?? '').trim().slice(0,max);
const fields = ['title','topic','tag','words'];
const editable = post => Object.fromEntries(fields.map(key=>[key,post?.[key] || '']));
const blank = () => ({ next:40, posts:[], changes:{}, events:[], serial:0 });
const unpack = (post,shared) => ({ version:1, ...post, ...shared.changes[post.id] });
const pageOf = (query,total,perPage) => Math.max(1,Math.min(Math.ceil(total/perPage),Math.floor(Number(query.page)) || 1));
const recent = (a,b) => b.at-a.at || b.id.localeCompare(a.id,'en',{numeric:true});
const byteCount = v => new TextEncoder().encode(JSON.stringify(v)).length;

function draftShape(input,refuse) {
  const d = editable(input);
  for (const key of fields) if (typeof d[key]!=='string') refuse(400,'Use plain text for each field.');
  if (d.title.length>125 || d.tag.length>26 || d.topic.length>20 || d.words.length>3500)
    refuse(400,'Use at most 125 characters for a title, 26 for a tag and 3,500 for a post.');
  return d;
}
function validate(d,type,refuse) {
  const missing = (field,message) => refuse(400,message,{field});
  const words = d.words.trim();
  if (type==='question') {
    if (d.title.trim().length<8) missing('title','Write a clear title of at least eight characters.');
    if (d.title.includes('$')) missing('title','Keep the title in words. Put formulas in the question below.');
    if (!Object.hasOwn(subjects,d.topic)) missing('topic','Choose a subject first.');
    if (d.tag && !/^[\p{L}\p{N} -]{1,26}$/u.test(d.tag.trim())) missing('tag','Use letters, numbers, spaces or hyphens for your tag.');
  }
  if (!words) missing('words','Write your '+type+' before posting.');
  if (type==='comment' && words.length>600) missing('words','Keep your comment under 601 characters.');
  const result = parse(words);
  if (result.error) missing('words',result.error);
  return type==='question' ? { words, title:d.title.trim(), topic:d.topic, tag:d.tag.trim().toLowerCase() } : { words };
}
function applyChange(shared,post,patch) {
  shared.changes[post.id] = { ...shared.changes[post.id], ...patch };
  Object.assign(post,patch);
}
function incoming(shared, all, rules, closed, now, event) {
  const arrival = rules.arrive;
  if (!arrival || typeof arrival!=='object') return;
  const q = all.find(p=>p.id===idOf(arrival.question) && p.type==='question' && !p.deleted && !p.pending);
  const words = short(arrival.words,3500);
  if (!q || !words || closed.has(q.id) || parse(words).error ||
      shared.posts.some(p=>p.auto && p.question===q.id && p.words===words)) return;
  const answer = { id:'a'+(++shared.next+1000), owner:'p114', type:'answer', question:q.id, words, at:now, auto:true, score:0 };
  shared.posts.push(answer);
  all.push(unpack(answer,shared));
  event('answer',answer,answer.owner);
}

export default {
  name:'chalktalk', title:'Chalktalk', words:'ask, solve and discuss mathematics', keep:'local',
  rules:{ moderate:false, pause:0, closed:[], arrive:null },
  start:blank,
  call(c) {
    const { path, method, query, body, now, random, rules, who, person, shared, need, refuse } = c;
    const me = personId(who);
    if (method==='POST') {
      need();
      if (body.owner && body.owner!==me) refuse(409,'The account changed. Reopen the discussion.');
    }
    const all = [...fixed,...shared.posts].map(p=>unpack(p,shared));
    const raw = id => all.find(p=>p.id===id);
    const questionOf = p => p.type==='question'?p:raw(p.question);
    const closed = new Set((Array.isArray(rules.closed)?rules.closed:[]).map(idOf));
    const event = (kind,p,by=me)=>{
      const q = questionOf(p);
      const parent = raw(p.parent);
      shared.events.push({serial:++shared.serial,kind,post:p.id,question:q.id,owner:p.owner,by,
        other:parent?.owner || q.owner,at:now});
      if (shared.events.length>180) shared.events.shift();
    };
    if (!rules.moderate) {
      for (const p of all.filter(p=>p.pending)) {
        applyChange(shared,p,{pending:false,approved:now});
        if (!p.deleted) event('approved',p,p.owner);
      }
    }
    incoming(shared,all,rules,closed,now,event);
    const canSee = p => !!p && ((!p.deleted && !p.pending) || me===p.owner);
    const publicPost = p => !!p && !p.deleted && !p.pending;
    const published = p => publicPost(p) && publicPost(questionOf(p)) && (!p.parent || publicPost(raw(p.parent)));
    const allowed = p => canSee(p) && canSee(questionOf(p)) && (!p.parent || canSee(raw(p.parent)));
    const find = id => {
      const p = raw(id);
      if (!allowed(p)) refuse(404,'This post is unavailable. It may have been removed or be waiting for review.');
      return p;
    };
    const open = p => {
      const q = questionOf(p);
      if (!publicPost(q) || !publicPost(p)) refuse(409,'This discussion is not open for new activity.');
      if (closed.has(q.id)) refuse(409,'This question is closed. You can still read the discussion.',{closed:true});
      return q;
    };
    const waitUntil = () => Number(rules.pause)>0 && person?.lastPost ? person.lastPost+Number(rules.pause)*1000 : 0;
    const followed = id => !!person?.following?.includes(id);
    const events = () => !me ? [] : shared.events.filter(e=>{
      if (!published(raw(e.post))) return false;
      if (e.kind==='approved' && e.owner===me) return true;
      if (e.by===me) return false;
      if (['accepted','vote'].includes(e.kind)) return e.owner===me;
      return e.other===me || followed(e.question);
    }).reverse();
    const info = () => ({now,viewer:me,until:waitUntil(),moderate:!!rules.moderate,
      unread:events().filter(e=>e.serial>(person?.read || 0)).length});
    const describe = p => ({
      id:p.id,type:p.type,question:questionOf(p).id,parent:p.parent,owner:p.owner,name:displayName(p.owner),
      title:p.title,topic:p.topic,tag:p.tag,at:p.at,edited:p.edited,version:p.version,
      pending:!!p.pending,deleted:!!p.deleted,mine:p.owner===me,
      words:p.words,score:p.score || 0,voted:!!person?.votes?.[p.id],accepted:questionOf(p).accepted===p.id
    });
    const answers = q => all.filter(p=>p.type==='answer' && p.question===q.id && allowed(p))
      .sort((a,b)=>a.at-b.at || a.id.localeCompare(b.id,'en',{numeric:true}));
    const summary = (q,list=answers(q)) => ({ ...describe(q), closed:closed.has(q.id), following:followed(q.id),
      solved:list.some(a=>a.id===q.accepted && publicPost(a)),
      count:list.filter(publicPost).length });
    const withComments = p => ({ ...describe(p), comments:all.filter(a=>a.type==='comment' && a.parent===p.id && allowed(a))
      .sort((a,b)=>a.at-b.at).map(describe) });
    const context = (kind,target,editing=false)=>{
      if (kind==='ask') return {type:'question',key:'ask'};
      if (!['answer','comment','edit'].includes(kind)) refuse(400,'Choose a writing action.');
      const p = find(target);
      const q = questionOf(p);
      if (kind==='edit') {
        if (me!==p.owner || p.deleted) refuse(403,'Only the author can edit a visible post.');
        if (editing && closed.has(q.id)) refuse(409,'This question is closed. Your text is still saved.',{closed:true});
      } else {
        if (kind==='answer' && p.type!=='question' || kind==='comment' && p.type==='comment')
          refuse(400,'Choose a question or an answer first.');
        if (editing) open(p);
      }
      return { key:kind+'-'+p.id, type:kind==='edit'?p.type:kind, post:p, q };
    };
    const run = () => {
      if (method==='GET' && path==='/questions') {
        const search = short(query.q,160).toLowerCase().split(/\s+/).filter(Boolean);
        const topic = short(query.topic,24), tag = short(query.tag,26);
        const board = all.filter(p=>p.type==='question' && publicPost(p)).sort(recent);
        const counts = Object.fromEntries(Object.keys(subjects).map(t=>[t,board.filter(q=>q.topic===t).length]));
        const list = board.filter(q=>{
          if (topic && q.topic!==topic || tag && q.tag!==tag) return false;
          if (!search.length) return true;
          const content = [q.title,q.tag,subjects[q.topic],q.words,displayName(q.owner),
            ...all.filter(p=>p.question===q.id && published(p)).map(p=>p.words)].join(' ').toLowerCase();
          return search.every(word=>content.includes(word));
        });
        const page = pageOf(query,list.length,size);
        return { total:list.length,boardSize:board.length,counts,page,pages:Math.ceil(list.length/size),
          rows:list.slice((page-1)*size,page*size).map(q=>summary(q)) };
      }
      if (method==='GET' && path==='/thread') {
        const q = find(idOf(query.id));
        if (q.type!=='question') refuse(404,'Choose a question to read.');
        if (q.deleted) return { question:summary(q), answers:[], page:1, pages:1 };
        const list = answers(q);
        const focus = raw(query.focus);
        const match = list.findIndex(a=>a.id===(focus?.parent || query.focus));
        const page = match>=0?Math.floor(match/answersPerPage)+1:pageOf(query,list.length,answersPerPage);
        return { question:{...summary(q,list),comments:withComments(q).comments},
          answers:list.slice((page-1)*answersPerPage,page*answersPerPage).map(withComments),
          latest:list.filter(publicPost).at(-1)?.id || '', page,pages:Math.max(1,Math.ceil(list.length/answersPerPage)),
          perPage:answersPerPage,slots:list.length };
      }
      if (method==='GET' && path==='/pulse') {
        const q = raw(idOf(query.id));
        if (!q || q.type!=='question' || !publicPost(q)) return {};
        const list = answers(q).filter(publicPost);
        return {latest:list.at(-1)?.id || '',count:list.length,closed:closed.has(q.id)};
      }
      if (method==='GET' && path==='/person') {
        const id = query.id || me;
        if (!id) need();
        const own = all.filter(p=>p.owner===id && allowed(p) && (p.type!=='comment'||p.owner===me)).sort(recent);
        if (id!==me && !own.length && !(/^p\d+$/.test(id) && names[Number(id.slice(1))])) refuse(404,'There is no public profile for this name yet.');
        const rows = own.map(p=>({ ...describe(p),questionTitle:questionOf(p).title }));
        const drafts = id===me ? Object.values(person.drafts || {}).map(d=>({
          kind:d.kind,target:d.target,title:d.data.title || raw(d.target)?.title || d.data.words.slice(0,55),at:d.at
        })) : [];
        return { id,name:displayName(id),rows,drafts };
      }
      if (method==='GET' && path==='/history') {
        const p = find(query.id);
        return { post:describe(p), versions:[...p.history || [],{...editable(p),version:p.version,at:p.edited||p.at}].reverse() };
      }
      if (method==='GET' && path==='/compose') {
        if (query.kind==='edit') need();
        const ctx = context(query.kind,query.target);
        const existing = person?.drafts?.[ctx.key];
        return { type:ctx.type,key:ctx.key,question:ctx.q?summary(ctx.q):null,
          target:ctx.post?describe(ctx.post):null, data:existing?.data || editable(query.kind==='edit'?ctx.post:null),
          version:existing?.version || ctx.post?.version || 1,saved:existing?.at || 0,
          token:Array.from({length:3},()=>Math.floor(random()*1679616).toString(36).padStart(4,'0')).join('') };
      }
      if (method==='GET' && path==='/bell') {
        need();
        const items = events().map(e=>({ serial:e.serial,kind:e.kind,at:e.at,post:e.post,question:e.question,
          name:displayName(e.by),mine:e.owner===me,title:raw(e.question).title,unread:e.serial>(person.read||0) }));
        return {items};
      }
      if (method!=='POST') refuse(404,'That page is unavailable.');
      if (path==='/seen') {
        person.read = Math.max(person.read||0,Math.min(shared.serial,Number(body.serial)||0));
        return {};
      }
      if (path==='/draft' || path==='/post') {
        const { kind, target } = body;
        const token = short(body.token,32);
        if (!/^[a-z0-9]{12}$/.test(token)) refuse(400,'Reopen the editor to start a post.');
        const receipt = person.receipts?.find(r=>r.token===token);
        if (receipt && path==='/post') return { ...receipt, duplicate:true };
        const ctx = context(kind,target,path==='/post');
        const { key,post:p,q,type } = ctx;
        person.drafts ||= {};
        if (path==='/draft' && body.discard) { delete person.drafts[key]; return {}; }
        const draft = draftShape(body.data,refuse);
        if (path==='/draft') {
          if (receipt) return { duplicate:true };
          if (!person.drafts[key] && Object.keys(person.drafts).length>=20)
            refuse(409,'You have 20 drafts. Discard one from your profile before saving another.');
          person.drafts[key] = {kind,target:p?.id,token,version:Number(body.version)||1,data:draft,at:now};
          return { saved:now };
        }
        const clean = validate(draft,type,refuse);
        let post;
        if (kind==='edit') {
          if (p.version!==Number(body.version)) refuse(409,'This post has a newer version. Compare it with your draft before updating.',{conflict:true,current:describe(p)});
          const version = p.version+1;
          const history = [...p.history||[],{...editable(p),version:p.version,at:p.edited || p.at}];
          applyChange(shared,p,{...clean,history,version,edited:now});
          post=p;
        } else {
          if (waitUntil()>now) refuse(429,'You can post again in '+Math.ceil((waitUntil()-now)/1000)+' seconds.',{until:waitUntil(),now});
          const n = ++shared.next;
          const id = type==='question'?'q'+n:type==='answer'?'a'+(n+1000):'c'+(n+1000);
          post = { id,type,...clean,owner:me,at:now,score:0,pending:!!rules.moderate };
          if (type!=='question') post.question=q.id;
          if (type==='comment') post.parent=p.id;
          shared.posts.push(post);
          all.push(post);
          person.lastPost=now;
          if (!post.pending && type!=='question') event(type,post);
        }
        delete person.drafts[key];
        const result = {id:post.id, question:questionOf(post).id, pending:!!post.pending, token};
        person.receipts = [result,...person.receipts||[]].slice(0,30);
        return result;
      }
      const p = find(body.id), q = questionOf(p);
      if (path==='/follow' && p.type==='question') {
        if (!publicPost(p)) refuse(409,'Only public questions can be followed.');
        person.following = (person.following || []).filter(id=>id!==p.id);
        if (body.value) person.following.push(p.id);
        return {following:followed(p.id)};
      }
      if (path==='/delete') {
        if (me!==p.owner) refuse(403,'Only the author can remove this post.');
        applyChange(shared,p,{deleted:!!body.deleted});
        return {id:p.id,question:q.id,deleted:p.deleted};
      }
      if (path==='/vote') {
        if (p.type==='comment' || p.owner===me || !publicPost(p) || !publicPost(q))
          refuse(403,'Vote on a public question or answer written by someone else.');
        person.votes ||= {};
        const before = !!person.votes[p.id], after = !!body.value;
        if (before!==after) {
          if (after) person.votes[p.id]=true; else delete person.votes[p.id];
          applyChange(shared,p,{score:p.score+(after?1:-1)});
          if (after) event('vote',p);
        }
        return {score:p.score,voted:after};
      }
      if (path==='/accept' && p.type==='answer') {
        if (q.owner!==me) refuse(403,'Only the person who asked can accept an answer.');
        if (!publicPost(p) || !publicPost(q)) refuse(409,'Choose a published answer.');
        const accepted = body.value?p.id:'';
        if (q.accepted!==accepted) {
          applyChange(shared,q,{accepted});
          if (accepted) event('accepted',p);
        }
        return {accepted};
      }
      refuse(404,'This action is unavailable.');
    };
    const result = run();
    // Measure UTF-8, including changes to revisions and events, before commit.
    if (byteCount(shared)>285000) refuse(507,'The discussion board is full. Keep your draft and try again later.');
    return {...info(),...result};
  }
};

