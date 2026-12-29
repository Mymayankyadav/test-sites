import { $, esc, query, link, course, stamp, heading, tag, empty, crumbs, lecturePDF, read, write } from './ui.js';

const handInLink = a => link('hand-in.html?id=' + a.id, a.title);
const taskName = (data, a) => '<small class="subject">' + course(data, a.course).name + '</small>' + handInLink(a);
export function assignments({ data, content }) {
  const id = query.get('course') || '', view = query.get('view') || '';
  const visible = data.tasks.filter(a => (!id || a.course === id) &&
    (!view || (view === 'todo' && !a.last && !a.grade) || (view === 'sent' && a.last) || (view === 'graded' && a.grade)));
  content.innerHTML = heading('Coursework', 'Assignments', 'Open an assignment to save a draft or hand in a file.') +
    '<form class="filters" action="assignments.html"><label>Course<select name="course" id="course"><option value="">All courses</option>' +
    data.courses.map(c => '<option value="' + c.id + '">' + c.name + '</option>').join('') +
    '</select></label><label>Show<select name="view" id="view"><option value="">All work</option><option value="todo">To do</option><option value="sent">Handed in</option>' +
    '<option value="graded">Marked</option></select></label><button>Apply</button></form>' +
    (visible.length ? '<table class="paper work"><caption class="sr">Assignments and deadlines</caption><thead><tr><th>Assignment</th><th>Due date</th><th>Status</th></tr></thead><tbody>' +
    visible.map(a => '<tr data-task="' + a.id + '"><th scope="row">' + taskName(data,a) + '<small class="mobile">' + stamp(a.at) + '</small></th>' +
      '<td>' + stamp(a.at) + '</td><td>' + tag(a.state) +
      (a.state === 'Draft kept' && a.timing !== 'Open' ? '<small>' + esc(a.timing) + '</small>' : '') + '</td></tr>').join('') +
    '</tbody></table>' : empty('No assignments match these filters.', 'assignments.html', 'Show all assignments'));
  $('course').value = id;
  $('view').value = view;
}

export function marks({ data, content }) {
  const count = data.tasks.filter(t => t.grade).length;
  content.innerHTML = heading('Coursework', 'Marks', count ? 'Feedback is available for ' + count + (count === 1 ? ' assignment.' : ' assignments.') :
    'No marks released yet. Check this page after your tutor returns work.') +
    '<table class="paper marks"><caption class="sr">Assignment grades</caption><thead><tr><th>Assignment</th><th>Mark and feedback</th></tr></thead><tbody>' +
    [...data.tasks].sort((a,b) => Number(!!b.grade) - Number(!!a.grade)).map(a =>
      '<tr><th scope="row">' + taskName(data, a) + '</th><td>' + (a.grade ? '<strong>' + esc(a.grade) + '</strong>' :
      '<span class="muted">' + (a.last ? 'Awaiting a mark' : 'No submission') + '</span>') + '</td></tr>').join('') +
    '</tbody></table><div class="actions">' + link('assignments.html','Go to assignments') + '</div>';
}

const fileSize = size => size < 1024 ? size + ' bytes' : (size / 1024).toFixed(1) + ' KiB';
function download(f) {
  const raw = atob(f.bytes);
  const url = URL.createObjectURL(new Blob([Uint8Array.from(raw, c => c.charCodeAt(0))], { type:f.mime }));
  const a = document.createElement('a');
  a.href = url;
  a.download = f.filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
}

export function handIn(ctx) {
  const { data, content, request, clearError } = ctx;
  const a = data.tasks.find(t => t.id === query.get('id'));
  if (!a) { content.innerHTML = empty('Assignment not found.', 'assignments.html', 'View assignments'); return; }
  const c = course(data, a.course);
  const key = data.me.name + '.work.' + a.id;
  const local = read(key, {});
  const restore = local.version === a.version;
  let file = (restore && local.file) || a.staged;
  let running = false, paused = false, intent = (restore && local.intent) || 'submit';
  let interrupted = !!(file?.id && !file.complete);
  const original = (restore ? local.comment : a.draft?.comment) || '';
  const previous = a.last;
  const history = a.history.map(h => '<li>Version ' + h.version + ' · ' + esc(h.filename) + '<small>' + stamp(h.at) + (h.late ? ' · Late' : '') + '</small></li>').join('');
  content.innerHTML = crumbs('assignments.html', 'Assignments') +
    '<section class="assignment">' + heading(c.name + '  /  ' + c.code, a.title) +
    '<div class="details"><span id="status">' + tag(a.state) + '</span><span>Due ' + stamp(a.at) + '</span></div>' +
    '<p>' + esc(a.prompt) + '</p>' + lecturePDF(c, a.lecture, 'Lecture ' + a.lecture + ' · PDF') + '</section>' +
    (a.grade ? '<div class="callout marked"><b>Mark and feedback</b><p>' + esc(a.grade) + '</p>Further submissions are closed.</div>' : '') +
    (previous ? '<section class="paper panel" id="submitted"><h2>' + (a.version > 1 ? 'Handed in again' : 'Handed in') +
      '</h2><div class="muted">Version ' + a.version + ' · ' + stamp(previous.at) + (previous.late ? ' · Late' : '') + '</div>' +
      '<p><button class="text" id="submitted-file">' + esc(previous.file.filename) + '</button> · ' + fileSize(previous.file.size) + '</p>' +
      (previous.comment ? '<p class="comment">' + esc(previous.comment) + '</p>' : '') +
      (history ? '<details><summary>Previous versions</summary><ul>' + history + '</ul></details>' : '') + '</section>' : '') +
    (!a.grade ? '<form id="work-form" class="paper panel">' +
      '<h2>' + (previous ? 'Replace submission' : 'Hand in work') + '</h2>' +
      (a.timing === 'Late' ? '<p class="late">The deadline has passed. Late work is still accepted.</p>' : '') +
      '<div id="saved" class="success" role="status"' + (a.draft ? '' : ' hidden') + '>' +
      (a.draft ? 'Draft kept · ' + stamp(a.draft.at) : '') + '</div>' +
      '<label for="attachment">Assignment file</label><small id="limit">One PDF or UTF-8 text file. Up to 256 KiB.</small>' +
      '<div class="file-choose"><label for="attachment" class="secondary button">Choose file</label>' +
      '<input id="attachment" type="file" accept=".pdf,.txt,application/pdf,text/plain" aria-describedby="limit file-state">' +
      '<div id="file-state" role="status"></div></div>' +
      '<label for="comment">Comment <span class="muted">(optional)</span></label>' +
      '<textarea id="comment" rows="3" maxlength="1200" placeholder="A note to your tutor"></textarea>' +
      '<div id="transfer" hidden><div class="file-row"><b id="amount" role="status"></b><button type="button" id="pause" class="text">Pause</button></div>' +
      '<progress aria-label="File sent" id="progress" max="100" value="0"></progress><div id="retry-transfer" role="alert"></div>' +
      '<button type="button" id="resume" class="secondary">Resume sending</button></div>' +
      '<div id="work-error" role="alert" hidden></div><div class="actions"><button id="submit">' + (previous ? 'Hand in again' : 'Hand in') +
      '</button><button id="draft" type="button" class="secondary">Save draft</button></div>' +
      (previous ? '<small>Only the newest submission will be marked.</small>' : '') + '</form>' : '');
  if (previous) $('submitted-file').onclick = async function getFile() {
    const d = await request('/file?id=' + a.id, undefined, getFile);
    if (d) download(d.file);
  };
  if (a.grade) return;
  const form = $('work-form'), comment = $('comment'), input = $('attachment');
  comment.value = original;
  if (restore && (local.comment !== (a.draft?.comment || '') || (file && !file.id))) {
    $('saved').hidden = false;
    $('saved').textContent = 'Restored from this tab. Save a draft to keep these edits on your account.';
  }
  function cache() {
    const saved = write(key,{ comment:comment.value, file, version:a.version, intent });
    if (!saved) showFormError('This tab has no space to keep changes. Save a draft before leaving.');
  }
  function showFormError(words) {
    $('work-error').hidden = !words;
    $('work-error').textContent = words;
  }
  function fileInfo(message = '', invalid = false) {
    $('file-state').className = invalid ? 'bad' : '';
    $('file-state').textContent = message || (file ? file.filename + ' · ' + fileSize(file.size) + (file.complete ? ' · Saved' : '') : 'No file selected');
  }
  function setRunning(yes) {
    running = yes;
    for (const el of [input,comment,$('submit'),$('draft')]) el.disabled = yes;
    form.setAttribute('aria-busy', String(yes));
    if (!yes) {
      $('submit').textContent = previous ? 'Hand in again' : 'Hand in';
      $('draft').textContent = 'Save draft';
    }
  }
  function progress(message = '') {
    if (!file || !form.isConnected) return;
    const pct = Math.floor((file.sent || 0) * 100 / (Math.ceil(file.size / 3) * 4));
    $('transfer').hidden = false;
    $('progress').value = pct;
    $('progress').hidden = interrupted && file.complete;
    $('amount').textContent = interrupted && file.complete ?
      (intent === 'draft' ? 'Draft save interrupted' : 'Hand-in interrupted') :
      (interrupted ? 'Sending paused' : 'Sending') + ' · ' + pct + '%';
    $('pause').hidden = interrupted || pct === 100;
    $('resume').hidden = !interrupted || (!file.bytes && !file.complete);
    $('resume').textContent = message ? 'Try again' : 'Resume sending';
    $('retry-transfer').textContent = message || (interrupted && !file.bytes ? 'Choose the same file to send it from this device.' : '');
  }
  function changed() {
    $('saved').hidden = true;
    showFormError('');
    clearError();
    cache();
  }
  comment.oninput = changed;
  fileInfo();
  if (interrupted) progress();
  input.onchange = async () => {
    const item = input.files[0];
    if (!item) return;
    file = null;
    interrupted = false;
    $('transfer').hidden = true;
    changed();
    const problem = text => { fileInfo(text, true); input.value = ''; };
    if (item.size > data.maxBytes) { problem('File too large. Choose up to 256 KiB.'); return; }
    if (!item.size) { problem('The file is empty. Choose another file.'); return; }
    const mime = /\.pdf$/i.test(item.name) ? 'application/pdf' : /\.txt$/i.test(item.name) ? 'text/plain' : null;
    if (!mime || (item.type && item.type !== mime)) { problem('Wrong file type. Choose a PDF or a .txt file.'); return; }
    if (item.name.length > 180) { problem('Shorten the file name to 180 characters.'); return; }
    setRunning(true);
    fileInfo('Checking file…');
    try {
      const bytes = new Uint8Array(await item.arrayBuffer());
      if (!form.isConnected) return;
      let chars = '';
      for (let i = 0; i < bytes.length; i += 8192) chars += String.fromCharCode(...bytes.subarray(i, i + 8192));
      if (mime === 'application/pdf' && (!chars.startsWith('%PDF-') || !chars.slice(-1024).includes('%%EOF'))) {
        problem('This is not a complete PDF. Choose another file.'); return;
      }
      if (mime === 'text/plain') {
        const words = new TextDecoder('utf-8', { fatal:true }).decode(bytes);
        if (/[\u0000-\u0008\u000b\u000e-\u001f]/.test(words) || words.startsWith('%PDF-')) { problem('Choose a plain text file.'); return; }
      }
      file = { filename:item.name, mime, size:item.size, bytes:btoa(chars), id:null, sent:0, complete:false };
      fileInfo();
      cache();
    } catch { problem('Could not read that file. Try a PDF or UTF-8 text file.'); }
    finally { if (form.isConnected) setRunning(false); }
  };
  $('pause').onclick = () => { paused = true; $('pause').textContent = 'Pausing…'; };
  $('resume').onclick = () => send(intent);
  $('draft').onclick = () => send('draft');
  form.onsubmit = e => { e.preventDefault(); send('submit'); };

  async function send(action) {
    if (running || !form.isConnected) return;
    intent = action;
    clearError();
    showFormError('');
    const text = comment.value;
    if (!file && (action === 'submit' || !text.trim())) {
      showFormError(action === 'submit' ? 'Choose a file to hand in.' : 'Choose a file or write a comment to save a draft.');
      return;
    }
    if (file && !file.complete && !file.bytes) {
      showFormError('This upload is incomplete. Choose the file again to send it from this device.');
      return;
    }
    interrupted = false;
    paused = false;
    $('pause').textContent = 'Pause';
    setRunning(true);
    $('saved').hidden = true;
    $(action).textContent = action === 'submit' ? 'Handing in…' : 'Saving…';
    cache();
    const base = { id:a.id, version:a.version };
    const stopOnFailure = d => {
      if (!form.isConnected || !file || (d.status !== 0 && d.status < 500 && d.status !== 429)) return false;
      interrupted = true;
      progress(d.error || 'No connection. Please try again.');
      return true;
    };
    const post = (path, fields) => request(path, { ...base, ...fields }, () => send(action), stopOnFailure);
    try {
      if (file && !file.complete) {
        progress();
        if (!file.id) {
          const reply = await post('/upload/begin', { filename:file.filename, mime:file.mime, size:file.size, comment:text });
          if (!reply || !form.isConnected) return;
          Object.assign(file, reply.staged);
          cache();
        }
        const step = Math.max(4, Math.min(16384, Math.ceil(file.bytes.length / 36) * 4));
        while (file.sent < file.bytes.length) {
          await new Promise(resolve => setTimeout(resolve, 110));
          if (!form.isConnected) return;
          if (paused) { interrupted = true; progress(); return; }
          const part = await post('/upload/part',{ upload:file.id, offset:file.sent, chunk:file.bytes.slice(file.sent,file.sent + step) });
          if (!part || !form.isConnected) return;
          Object.assign(file,part.staged);
          progress();
          cache();
        }
      }
      if (file?.complete && interrupted === false) $('transfer').hidden = true;
      const result = await post('/' + action, { upload:file?.id, comment:text });
      if (!result || !form.isConnected) return;
      Object.assign(a, result.task);
      write(key,null);
      handIn(ctx);
      const outcome = $(action === 'submit' ? 'submitted' : 'saved');
      outcome.setAttribute('tabindex','-1');
      outcome.focus({ preventScroll:true });
      outcome.scrollIntoView({ block:'nearest' });
    } finally {
      if (form.isConnected) {
        setRunning(false);
        if (!interrupted && !file?.complete) $('transfer').hidden = true;
      }
    }
  }
}
