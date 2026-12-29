import { courses, tasks, notices } from './catalog.js';

const hour = 3600000, day = 24 * hour, shift = 5.5 * hour;
const midnight = t => Math.floor((t + shift) / day) * day - shift;
const maxBytes = 262144, maxChunk = 16384; // A chunk is measured in base64 characters.
const previewFile = f => f ? { filename: f.filename, size: f.size, mime: f.mime, id: f.id, sent: f.bytes.length, complete: f.complete } : null;
const own = (a, k) => Object.prototype.hasOwnProperty.call(a || {}, k);
const fileError = 'Choose a PDF or a plain text file (.txt).';
const closedError = 'Exam registration is closed. You can still read an existing receipt.';
const typeFor = name => /\.pdf$/i.test(name) ? 'application/pdf' : /\.txt$/i.test(name) ? 'text/plain' : '';

function verify(file, refuse) {
  let raw;
  try { raw = atob(file.bytes); } catch { refuse(400, 'The file could not be decoded. Choose it again.'); }
  if (raw.length !== file.size) refuse(400, 'The file size changed. Choose it again.');
  if (file.mime === 'application/pdf') {
    if (!raw.startsWith('%PDF-') || !raw.slice(-1024).includes('%%EOF')) refuse(400, 'This is not a complete PDF. Choose another file.');
  } else {
    let words;
    try { words = new TextDecoder('utf-8', { fatal: true }).decode(Uint8Array.from(raw, s => s.charCodeAt(0))); }
    catch { refuse(400, 'Save the text as UTF-8, then try again.'); }
    if (/[\u0000-\u0008\u000b\u000e-\u001f]/.test(words) || raw.startsWith('%PDF-')) refuse(400, 'This file does not contain plain text.');
  }
}

// One examination period every four weeks. Keep both papers in the same cycle through Wednesday.
function sittings(now) {
  const start = Date.parse('2027-01-18T00:00:00+05:30');
  const cycle = start + Math.max(0, Math.ceil((midnight(now) - start - 2 * day) / (28 * day))) * 28 * day;
  const paper = (id, course, from, duration, room) => ({ id, course, start: cycle + from * hour, end: cycle + (from + duration) * hour, room });
  return [
    paper('top', 'topology', 9, 2, 'Arc Hall 204'),
    paper('alg', 'algebra', 10, 2, 'North Court 12'),
    paper('alt', 'algebra', 14, 2, 'North Court 22'),
    paper('ger', 'german', 58, 1.5, 'Linden Studio 3')
  ];
}

function validatePapers(body, available, refuse) {
  const ids = body.papers;
  if (!Array.isArray(ids) || ids.length < 1 || ids.length > 3) refuse(400, 'Choose at least one exam.');
  const chosen = ids.map(id => available.find(p => p.id === id));
  if (chosen.includes(undefined) || new Set(chosen.map(p => p.course)).size !== chosen.length)
    refuse(400, 'Choose one sitting for each subject.');
  if (body.cycle !== available[0].start) refuse(409, 'The exam dates have changed. Start again to see the new dates.', { restart: true });
  chosen.sort((a, b) => a.start - b.start);
  if (chosen.some((p, i) => i > 0 && p.start < chosen[i - 1].end))
    refuse(409, 'Exam clash. Topology and morning Algebra overlap from 10:00 to 11:00. Choose afternoon Algebra or remove one exam.', { clash: true });
  return chosen;
}

function deadline(person, task, rules, now) {
  // Anchor an override the first time this account sees it. A reload never moves a deadline.
  const hours = rules.due?.[task.id];
  const overrides = person.overrides ||= {};
  if (Number.isFinite(hours) && Math.abs(hours) <= 87600) {
    if (overrides[task.id]?.hours !== hours) overrides[task.id] = { hours, at: now + hours * hour };
    return overrides[task.id].at;
  }
  delete overrides[task.id];
  return person.day + task.days * day + 18 * hour;
}

export default {
  name: 'meridian', title: 'Meridian University', words: 'Lecture notes, assignments and exam registration', keep: 'tab',
  rules: { idle: 10, due: {}, closed: false, marks: {}, night: null, edition: 4, desk: '' },
  start: () => ({ nextReceipt: 3100 }),
  arrive({ browser, person, now }) {
    browser.last = now;
    person.day ??= midnight(now);
    person.read ||= [];
    person.work ||= {};
    person.receipts ||= [];
    person.revision ||= 0;
  },
  call({ method, path, body, query, now, rules, who, browser, person, shared, refuse, need, mail }) {
    const today = midnight(now);
    const night = typeof rules.night === 'boolean' ? rules.night : now < today + 6 * hour;
    if (who && (!browser.last || now - browser.last > 30000)) browser.last = now;
    const clock = {
      now, night, reopens: today + 6 * hour + (now >= today + 6 * hour ? day : 0),
      closes: rules.night === false ? null : today + day,
      idleUntil: who && rules.idle ? browser.last + rules.idle * 60000 : null
    };
    const done = data => ({ ...clock, ...data });
    if (path === '/clock' && method === 'GET') return done({});
    if (night) {
      if (path === '/portal' && method === 'GET') return done({});
      refuse(423, 'The portal is closed until 6:00 IST.', clock);
    }
    const board = notices.slice(0, Math.max(0, Math.floor(Number(rules.edition) || 0))).reverse();
    const published = board.map(n => ({ ...n, read: !!person?.read.includes(n.id) }));
    const publicData = { notices: published, desk: String(rules.desk || '').slice(0, 180) };
    if (path === '/portal' && method === 'GET' && !who) return done(publicData);
    need();
    const papers = sittings(now);
    const closed = !!rules.closed || now >= papers[0].start;
    const active = person.receipts.find(r => !r.withdrawn && r.cycle === papers[0].start);
    const mark = t => own(rules.marks, t.id) ? String(rules.marks[t.id] ?? '').trim().slice(0, 500) : '';
    const describe = t => {
      const at = deadline(person, t, rules, now), record = person.work[t.id] || {}, grade = mark(t);
      const late = now >= at;
      const timing = late ? 'Late' : midnight(at) === today + day ? 'Due tomorrow' : midnight(at) === today ? 'Due today' : 'Open';
      const state = grade ? 'Marked' : record.draft || record.stage ? 'Draft kept' :
        record.last ? record.last.version > 1 ? 'Handed in again' : 'Handed in' : timing;
      return {
        ...t, at, grade, timing, state, draft: record.draft || null, staged: previewFile(record.stage),
        last: record.last ? { ...record.last, file: previewFile(record.last.file) } : null,
        version: record.last?.version || 0, history: record.history || []
      };
    };
    if (path === '/portal' && method === 'GET') return done({
      ...publicData, courses, tasks: tasks.map(describe), maxBytes, papers, closed, revision: person.revision, receipts: person.receipts
    });
    if (path === '/file' && method === 'GET') {
      const f = tasks.some(t => t.id === query.id) && person.work[query.id]?.last?.file;
      if (!f) refuse(404, 'No submission is available for this assignment.');
      return done({ file: f });
    }
    if (method !== 'POST') refuse(405, 'Use the form to make this change.');
    if (path === '/read') {
      if (body.all === true) person.read = [...new Set([...person.read, ...board.map(n => n.id)])];
      else {
        if (!board.some(n => n.id === body.id)) refuse(404, 'This notice is not on the board.');
        person.read = person.read.filter(id => id !== body.id);
        if (body.read !== false) person.read.push(body.id);
      }
      return done({ read: person.read });
    }
    if (path === '/withdraw') {
      const receipt = person.receipts.find(r => r.ref === body.ref);
      if (!receipt) refuse(404, 'There is no such registration on your account.');
      if (receipt.withdrawn) return done({ receipt });
      if (closed || receipt !== active) refuse(409, 'Changes are closed for this exam period.', { restart: true });
      receipt.withdrawn = now;
      person.revision++;
      mail(who, 'You took back registration ' + receipt.ref + '. Its receipt is no longer valid.');
      return done({ receipt });
    }
    if (path === '/review' || path === '/register') {
      if (path === '/register' && active && active.revision === body.revision &&
          active.cycle === body.cycle && JSON.stringify(active.papers.map(p => p.id).sort()) ===
          JSON.stringify(Array.isArray(body.papers) ? [...body.papers].sort() : []) && body.confirm === true)
        return done({ receipt: active, duplicate: true });
      if (closed) refuse(409, closedError, { restart: true });
      if (active || body.revision !== person.revision) refuse(409, 'Your registration has changed. Check the current receipt before continuing.', { restart: true });
      const chosen = validatePapers(body, papers, refuse);
      if (path === '/review') return done({ papers: chosen });
      if (body.confirm !== true) refuse(400, 'Confirm the dates and rooms before registering.');
      const receipt = { ref: 'MU-' + (++shared.nextReceipt), at: now, cycle: papers[0].start, papers: chosen, revision: person.revision++ };
      person.receipts.unshift(receipt);
      person.receipts.length = Math.min(person.receipts.length, 12);
      mail(who, 'Exam registration ' + receipt.ref + ' is confirmed. Your rooms and times are on the receipt under Exams.');
      return done({ receipt });
    }
    if (!['/draft', '/upload/begin', '/upload/part', '/submit'].includes(path)) refuse(404, 'This service does not exist.');
    const task = tasks.find(t => t.id === body.id);
    if (!task) refuse(404, 'This assignment does not exist.');
    const record = person.work[task.id] ||= {};
    if (path === '/submit' && record.last && body.upload === record.last.file.id && body.version === record.last.version - 1)
      return done({ task: describe(task), duplicate: true });
    if (mark(task)) refuse(409, 'This assignment has been marked. Further uploads are closed.', { restart: true });
    if (body.version !== (record.last?.version || 0)) refuse(409, 'A newer submission is available. Reload to check it before sending another.', { restart: true });
    const comment = typeof body.comment === 'string' ? body.comment : '';
    if (comment.length > 1200) refuse(400, 'Use at most 1,200 characters in the comment.');
    if (path === '/draft') {
      if (!record.stage && !comment.trim()) refuse(400, 'Choose a file or write a comment to save a draft.');
      record.draft = { comment, at: now };
      return done({ task: describe(task) });
    }
    if (path === '/upload/begin') {
      const { filename, mime, size } = body;
      if (!Number.isSafeInteger(size) || size < 1) refuse(400, 'Choose a file with some content.');
      if (size > maxBytes) refuse(413, 'The file is too large. The limit is 256 KiB.');
      if (typeof filename !== 'string' || filename.length > 180 || /[\\/\x00-\x1f]/.test(filename) ||
          !typeFor(filename) || mime !== typeFor(filename)) refuse(415, fileError);
      person.serial = (person.serial || 0) + 1;
      record.stage = { id: person.serial, filename, mime, size, bytes: '', complete: false };
      record.draft = { comment, at: now };
      return done({ staged: previewFile(record.stage) });
    }
    const f = record.stage;
    if (!f || body.upload !== f.id) refuse(409, 'This draft has changed. Reload before continuing.', { restart: true });
    if (path === '/upload/part') {
      const { offset, chunk } = body;
      const length = Math.ceil(f.size / 3) * 4;
      if (!Number.isSafeInteger(offset) || offset < 0 || offset % 4 || typeof chunk !== 'string' || !chunk ||
          chunk.length > maxChunk || chunk.length % 4 || !/^[a-zA-Z0-9+/]+={0,2}$/.test(chunk) ||
          offset + chunk.length > length || (chunk.includes('=') && offset + chunk.length !== length))
        refuse(400, 'That part of the file is not valid. Choose the file again.');
      if (offset === f.bytes.length) {
        f.bytes += chunk;
        if (f.bytes.length === length) { verify(f, refuse); f.complete = true; }
      } else if (f.bytes.slice(offset, offset + chunk.length) !== chunk) {
        refuse(409, 'The upload position has changed. Reload to pick up where you left off.', { restart: true });
      }
      return done({ staged: previewFile(f) });
    }
    if (!f.complete) refuse(409, 'Finish sending the file before handing it in.');
    const due = deadline(person, task, rules, now);
    if (record.last) {
      record.history ||= [];
      const { at, version, file, late } = record.last;
      record.history.unshift({ at, version, filename: file.filename, late });
      record.history.length = Math.min(5, record.history.length);
    }
    record.last = { at: now, late: now >= due, version: body.version + 1, comment, file: f };
    delete record.draft;
    delete record.stage;
    mail(who, task.title + ' was handed in. Version ' + record.last.version + ' is on file' + (record.last.late ? ' and was received late.' : '.'));
    return done({ task: describe(task) });
  }
};
