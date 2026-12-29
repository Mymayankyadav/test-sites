import { people, seed } from './letters.js';
import { releases } from './arrivals.js';

const folders = ['inbox', 'starred', 'sent', 'drafts', 'archive', 'trash', 'all'];
const nowSender = (who) => who.replace(/\s+/g, '.') + '@dakiya.test';
const clip = (text, max) => String(text ?? '').trim().slice(0, max);
const owns = (obj, key) => Object.prototype.hasOwnProperty.call(obj, key);
const meeting = (m) => [m.subject, m.words, m.senderName, m.address, m.to, ...m.files.map(f => f.name)].join(' ').toLowerCase();

function identity(letter, who) {
  if (letter.sender === 'me') return { senderName: 'Me', address: nowSender(who) };
  if (owns(people, letter.sender)) {
    const [senderName, address, newsletter] = people[letter.sender];
    return { senderName, address, newsletter: !!newsletter };
  }
  return { senderName: letter.senderName || 'Dakiya', address: letter.address || 'postmaster@dakiya.test' };
}
function inbox(person, who) {
  const letters = [...seed(person.joined), ...person.incoming, ...person.sent];
  return letters.map(letter => ({ ...letter, ...identity(letter, who), ...person.flags[letter.id] }))
    .sort((a, b) => b.at - a.at || b.id.localeCompare(a.id));
}
function arrivals(person, rules, now) {
  const requested = Array.isArray(rules.arrive) ? rules.arrive.slice(-120) : [];
  for (const req of requested) {
    if (!req) continue;
    const key = typeof req === 'object' ? req : { id: req, subject: req };
    const id = clip(key.id || key.subject || key.words || key.body, 120);
    if (!id || person.delivered.includes(id)) continue;
    const fixed = owns(releases, id) && releases[id];
    // A newly created account starts with exactly the original eighty.
    // The dated plan then fills in any deliveries missed while offline.
    if (fixed && fixed.at < person.joined) continue;
    const source = fixed || key;
    let sender = clip(source.sender || source.from, 90);
    if (!owns(people, sender)) sender = Object.keys(people).find(k =>
      people[k].includes(sender) || (source.address && source.address === people[k][1])) || 'outside';
    person.delivered.push(id);
    if (person.muted.includes(sender)) continue;
    const uid = 'a' + (++person.seq);
    person.incoming.unshift({
      id: uid, thread: uid, sender,
      senderName: clip(source.from || source.sender || 'Dakiya', 90),
      address: clip(source.address || 'news@dakiya.test', 120),
      subject: clip(source.subject || 'A new letter', 180),
      words: clip(source.words || source.body || source.text || source.subject || id, 4000),
      at: fixed ? Math.min(now, fixed.at) : now, folder: 'inbox', unread: true, starred: false, files: []
    });
    person.rev++;
  }
}
function belongs(m, folder) {
  if (folder === 'all') return m.folder !== 'trash';
  if (folder === 'starred') return m.starred && m.folder !== 'trash';
  return m.folder === folder;
}
function find(m, query) {
  return query.toLowerCase().trim().split(/\s+/).every(token => {
    if (token === 'is:unread') return m.unread;
    if (token === 'is:starred') return m.starred;
    if (token === 'has:attachment') return m.files.length > 0;
    if (token.startsWith('from:')) return (m.address + ' ' + m.senderName).toLowerCase().includes(token.slice(5));
    if (token.startsWith('to:')) return (m.to || '').toLowerCase().includes(token.slice(3));
    return meeting(m).includes(token);
  });
}
function listing(letters, query, person, who) {
  const folder = folders.includes(query.folder) ? query.folder : 'inbox';
  const q = clip(query.q, 180);
  const limit = Math.max(1, Math.min(1000, Math.floor(Number(query.limit)) || 16));
  const grouped = new Map();
  for (const m of letters) {
    if (!belongs(m, folder) || !find(m, q)) continue;
    if (query.filter === 'unread' && !m.unread) continue;
    if (query.filter === 'files' && !m.files.length) continue;
    if (!grouped.has(m.thread)) grouped.set(m.thread, m);
  }
  const matching = Array.from(grouped.values());
  let rows = matching.slice(0, limit).map(m => {
    const group = letters.filter(item => item.thread === m.thread && (item.folder === 'trash') === (m.folder === 'trash'));
    const names = [...new Set(group.map(item => item.senderName.split(' ')[0]))];
    return { ...identity(m, who), id: m.id, sender: m.sender, folder: m.folder,
      to: m.to, subject: m.subject, snippet: m.words.slice(0, 160), at: m.at,
      count: group.length, names: names.slice(0, 2), files: m.files.map(f => f.name),
      unread: group.some(item => item.unread), starred: group.some(item => item.starred) };
  });
  if (folder === 'drafts' || (folder === 'all' && q)) {
    const drafts = person.drafts.filter(m => find({ ...m, ...identity(m, who) }, q) && query.filter !== 'unread' &&
        (query.filter !== 'files' || m.files.length))
      .map(m => ({ id: m.id, sender: 'me', senderName: 'Draft', folder: 'drafts', to: m.to,
        subject: m.subject, snippet: m.words.slice(0, 160), at: m.at, files: m.files.map(f => f.name) }));
    rows = [...rows, ...drafts].sort((a, b) => b.at - a.at).slice(0, limit);
    return { rows, total: matching.length + drafts.length };
  }
  return { rows, total: matching.length };
}

const allowed = {
  pdf: ['application/pdf', '%PDF-'], jpg: ['image/jpeg', '\xff\xd8\xff'], jpeg: ['image/jpeg', '\xff\xd8\xff'],
  png: ['image/png', '\x89PNG\r\n\x1a\n'], webp: ['image/webp', 'RIFF'],
  txt: ['text/plain', ''], ics: ['text/calendar', 'BEGIN:VCALENDAR']
};
function validate(input, refuse) {
  if (!input || !/^d[a-z0-9]{8,24}$/.test(input.id)) refuse(400, 'Open a new draft to start writing.');
  const to = String(input.to || ''), subject = String(input.subject || '');
  if (to.length > 180 || subject.length > 180) refuse(400, 'Use at most 180 characters in each field.');
  if (!Array.isArray(input.runs) || input.runs.length > 600) refuse(400, 'Use fewer changes of formatting.');
  const runs = input.runs.map(run => ({ text: String(run?.text || ''), marks: Number(run?.marks) & 7 }));
  const words = runs.map(r => r.text).join('');
  if (words.length > 10000) refuse(400, 'Use at most 10,000 characters in your letter.');
  if (!Array.isArray(input.files) || input.files.length > 4) refuse(400, 'Choose up to four files.');
  let bytes = 0;
  const files = input.files.map(file => {
    const name = String(file?.name || ''), type = String(file?.type || ''), data = String(file?.data || '');
    const ext = name.split('.').pop().toLowerCase();
    const check = owns(allowed, ext) && allowed[ext];
    const bad = () => refuse(400, 'Choose a valid PDF, PNG, JPEG, WebP, text or calendar file.');
    if (!check || type !== check[0] || !name.includes('.') || /[\/\\\x00-\x1f]/.test(name) || name.length > 120 ||
        !data || data.length > 400000 || data.length % 4 || !/^[A-Za-z0-9+/]+={0,2}$/.test(data)) bad();
    let str;
    try { str = atob(data); } catch { bad(); }
    if (!str.startsWith(check[1]) || (ext === 'webp' && str.slice(8,12) !== 'WEBP') ||
        (ext === 'ics' && !str.includes('END:VCALENDAR')) || (ext === 'txt' && str.includes('\x00'))) bad();
    if ((bytes += str.length) > 300000) refuse(400, 'Use at most 300 KB of files in one letter.');
    return { name, data, type, size: str.length };
  });
  return { id: input.id, sender: 'me', to, subject, words, runs, files, reply: clip(input.reply, 50) };
}
function same(a, b) {
  const equalRows = (key, fields) => a[key].length === b[key].length &&
    a[key].every((item,i) => fields.every(f => item[f] === b[key][i][f]));
  return ['to','subject','reply'].every(k => a[k] === b[k]) &&
    equalRows('runs', ['text','marks']) && equalRows('files', ['name','type','data']);
}
const withoutBytes = (m) => ({ ...m, files: m.files.map(({ data, ...f }) => f) });

export default {
  name: 'dakiya', title: 'Dakiya', words: 'a mailbox with letters, pictures and conversations', keep: 'local',
  rules: { arrive: [], failing: false, full: 52 },
  start: () => ({}),
  arrive({ fresh, person, now }) {
    if (fresh || !person.joined) Object.assign(person, { joined: now, flags: {}, incoming: [], delivered: [],
      drafts: [], sent: [], muted: [], settings: { pictures: false, compact: false }, seq: 0, rev: 0 });
  },
  call({ method, path, body, query, now, rules, who, person, random, refuse, need }) {
    need();
    if (method === 'POST' && body.owner && body.owner !== who) refuse(409, 'Your account changed. Open your mailbox again.');
    arrivals(person, rules, now);
    const full = Math.max(0, Math.min(100, Math.round(Number(rules.full) || 0)));
    const data = () => ({ now, full, serial: person.seq, rev: person.rev });
    if (method === 'GET' && path === '/changes') return data();
    const letters = inbox(person, who);
    const get = id => {
      const m = letters.find(m => m.id === id);
      if (!m) refuse(404, 'This letter is no longer here. Go back to your inbox.');
      return m;
    };
    function update(m, changes) {
      person.flags[m.id] = { ...person.flags[m.id], ...changes };
      Object.assign(m, changes);
      person.rev++;
    }
    const summary = () => ({ ...data(), address: nowSender(who), account: who,
      settings: person.settings, muted: person.muted,
      unread: letters.filter(m => m.folder === 'inbox' && m.unread).length,
      count: letters.filter(m => m.folder === 'inbox').length, drafts: person.drafts.length });
    if (method === 'GET') {
      if (path === '/box') return { ...summary(), ...listing(letters, query, person, who) };
      if (path === '/settings') return { ...summary(), lists: Object.entries(people).filter(([,p]) => p[2])
        .map(([key, [name, address]]) => ({ key, name, address })) };
      if (path === '/draft') {
        const draft = person.drafts.find(d => d.id === query.id);
        if (!draft) refuse(404, 'This draft has already been sent or removed.');
        return { ...summary(), draft };
      }
      if (path === '/file') {
        const f = get(query.id).files[Number(query.index)];
        if (!f || !f.data) refuse(404, 'This file is no longer available.');
        return { file: f };
      }
    }
    if (method !== 'POST') refuse(404, 'This mailbox action does not exist.');
    if (path === '/read') {
      const m = get(body.id);
      const thread = letters.filter(l => m.thread === l.thread && (l.folder === 'trash') === (m.folder === 'trash'));
      for (const item of thread) if (item.unread) update(item, { unread: false });
      return { ...summary(), thread: thread.map(withoutBytes), selected: m.id };
    }
    if (path === '/change') {
      const m = get(body.id);
      const group = letters.filter(l => m.thread === l.thread && (l.folder === 'trash') === (m.folder === 'trash'));
      if (body.action === 'star') update(m, { starred: true });
      else if (body.action === 'unstar') group.forEach(l => { if (l.starred) update(l, { starred: false }); });
      else if (body.action === 'unread') update(m, { unread: true });
      else if (body.action === 'trash') group.forEach(l => {
        if (l.folder !== 'trash') update(l, { previous: l.folder, folder: 'trash' });
      });
      else if (body.action === 'restore') group.forEach(l => {
        if (l.folder === 'trash') update(l, { folder: l.previous || 'inbox' });
      });
      else if (body.action === 'archive' || body.action === 'inbox') group.forEach(l => {
        if (['archive','inbox'].includes(l.folder) && l.folder !== body.action) update(l, { folder: body.action });
      });
      else refuse(400, 'Choose a mailbox action.');
      return summary();
    }
    if (path === '/settings') {
      if (body.key === 'pictures' || body.key === 'compact') person.settings[body.key] = !!body.value;
      else if (body.key === 'muted' && owns(people, body.sender) && people[body.sender][2]) {
        person.muted = person.muted.filter(s => s !== body.sender);
        if (body.value) person.muted.push(body.sender);
      } else refuse(400, 'Choose a setting or newsletter.');
      person.rev++;
      return summary();
    }
    if (path === '/new') {
      const reply = body.reply ? get(body.reply) : null;
      const id = 'd' + Array.from({ length: 3 }, () => Math.floor(random() * 1679616).toString(36).padStart(4, '0')).join('');
      return { ...summary(), draft: { id, version: 0, reply: reply?.id || '',
        to: reply ? (reply.sender === 'me' ? reply.to : reply.address) : '',
        subject: reply ? 'Re: ' + reply.subject.replace(/^Re:\s*/i, '').slice(0, 176) : '', runs: [], files: [] } };
    }
    if (path === '/discard') {
      const draft = person.drafts.find(d => d.id === body.id);
      if (draft && draft.version !== body.version) refuse(409, 'This draft changed elsewhere. Reopen it before removing it.');
      person.drafts = person.drafts.filter(d => d.id !== body.id);
      person.rev++;
      return summary();
    }
    if (path === '/save' || path === '/send') {
      const d = validate(body.draft, refuse);
      const existing = person.drafts.find(m => m.id === d.id);
      const outgoing = person.sent.find(m => m.id === d.id);
      if (outgoing) {
        if (path === '/send' && same(outgoing, d)) return { ...summary(), id: d.id, until: outgoing.at + 8000, duplicate: true };
        refuse(409, 'Another tab already sent this letter. Save your edits as a copy.', { conflict: true });
      }
      if (Number(body.draft.version) !== (existing?.version || 0) && !(existing && same(existing, d)))
        refuse(409, 'This draft changed in another window. Save your edits as a separate copy.', { conflict: true });
      const next = { ...d, at: now, version: (existing?.version || 0) + 1 };
      if (path === '/save') {
        if (existing && same(existing, d)) return { ...summary(), version: existing.version };
        if (!existing && person.drafts.length >= 12) refuse(409, 'You have 12 drafts. Remove one before saving another.');
        person.drafts = [next, ...person.drafts.filter(m => m.id !== d.id)];
        person.rev++;
        return { ...summary(), version: next.version };
      }
      if (!/^[a-z0-9][a-z0-9._+-]*@[a-z0-9-]+(?:\.[a-z0-9-]+)*\.test$/i.test(d.to.trim()))
        refuse(400, 'Use one made-up address ending in .test, like tara@pipal.test.', { field: 'to' });
      if (!d.subject.trim()) refuse(400, 'Add a subject before sending.', { field: 'subject' });
      if (!d.words.trim() && !d.files.length) refuse(400, 'Write a message or attach a file.', { field: 'editor' });
      if (rules.failing) refuse(503, 'The outbox is temporarily unavailable.');
      if (full === 100) refuse(507, 'Your mailbox is full. Sending can resume when space is available.');
      const thread = d.reply ? get(d.reply).thread : d.id;
      person.sent.unshift({ ...next, thread, folder: 'sent', unread: false, starred: false });
      person.drafts = person.drafts.filter(m => m.id !== d.id);
      person.rev++;
      return { ...summary(), id: d.id, until: now + 8000 };
    }
    if (path === '/undo') {
      const m = person.sent.find(d => d.id === body.id);
      if (!m) {
        const restored = person.drafts.find(d => d.id === body.id);
        if (restored) return { ...summary(), draft: restored };
        refuse(404, 'The sent letter was not found.');
      }
      if (now >= m.at + 8000) refuse(409, 'The eight seconds to undo have passed. Find your letter in Sent.');
      const { thread, folder, unread, starred, ...draft } = m;
      draft.version++;
      draft.at = now;
      person.sent = person.sent.filter(d => d.id !== m.id);
      delete person.flags[m.id];
      person.drafts.unshift(draft);
      person.rev++;
      return { ...summary(), draft };
    }
    refuse(404, 'This mailbox action does not exist.');
  }
};

