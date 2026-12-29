'use strict';
// The editor is the only part of the application with editable markup.
// Send only plain text and three style bits. Received runs are always escaped.
function formattedRuns(root) {
  const runs = [];
  const add = (text, marks) => {
    if (!text) return;
    const last = runs[runs.length - 1];
    if (last?.marks === marks) last.text += text;
    else runs.push({ text, marks });
  };
  function walk(node, marks) {
    if (node.nodeType === Node.TEXT_NODE) return add(node.textContent, marks);
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const tag = node.tagName;
    if (tag === 'BR') {
      if (node.parentElement.childNodes.length > 1) add('\n', marks);
      return;
    }
    if (['B','STRONG'].includes(tag) || node.style.fontWeight==='bold') marks |= 1;
    if (['I','EM'].includes(tag) || node.style.fontStyle==='italic') marks |= 2;
    if (tag==='U' || node.style.textDecoration.includes('underline')) marks |= 4;
    for (const child of node.childNodes) {
      if (['DIV','P','LI'].includes(child.nodeName) && child.previousSibling) add('\n',0);
      walk(child, marks);
    }
  }
  walk(root,0);
  return runs;
}
const formatOptions = [['bold','Bold','<b>B</b>'],['italic','Italic','<i>I</i>'],['underline','Underline','<u>U</u>']];
function formatState() {
  if (!editor || !$('editor')) return;
  for (const [cmd] of formatOptions) {
    const active = document.activeElement === $('editor') && document.queryCommandState(cmd);
    $('format-'+cmd).setAttribute('aria-pressed',String(active));
  }
}
document.addEventListener('selectionchange',formatState);
document.addEventListener('mousedown',e=>{ if (e.target.closest('[data-act="format"]')) e.preventDefault(); });
document.addEventListener('paste',e=>{
  if (e.target.id !== 'editor') return;
  e.preventDefault();
  document.execCommand('insertText',false,e.clipboardData.getData('text/plain'));
});
document.addEventListener('drop',e=>{
  if (!e.target.closest('#compose-form')) return;
  e.preventDefault();
  if (e.dataTransfer.files.length) attach([...e.dataTransfer.files]);
  else if (e.target.id==='editor') document.execCommand('insertText',false,e.dataTransfer.getData('text/plain'));
});
function localKey(id, owner = user) { return 'draft.' + owner + '.' + id; }
function remember(e) {
  return cache.set(localKey(e.draft.id,e.owner),{draft:e.draft,dirty:e.dirty});
}
function draftStatus(e, message) {
  if (e===editor && $('kept')) $('kept').textContent = message;
}
async function openEditor(current) {
  let d, local;
  if (!route.id) {
    d = await api('/new',{ reply:route.reply || '' });
    if (current!==stamp) return;
    if (!d.ok) return loadFailed(d);
    history.replaceState(null,'','#' + address('write',{id:d.draft.id,back:route.back}));
    route = readRoute();
  } else {
    local = cache.get(localKey(route.id));
    if (local && (local.dirty || !local.draft.version)) d = { ok:true, draft:local.draft };
    else d = await api('/draft?id='+encodeURIComponent(route.id));
    if (current!==stamp) return;
    if (!d.ok) return loadFailed(d);
  }
  sync(d);
  const e = editor = { draft:d.draft, owner:user, dirty:!!local?.dirty, revision:0, timer:null, saving:null, sending:false };
  const draft = e.draft;
  if (!draft.version) remember(e);
  html('content', `<form id="compose-form" novalidate>
    <div class="tools compose-tools">${iconButton('close-write','back','Save and close')}<h1>${draft.reply?'Reply':'Write'}</h1>
      <button type="submit" id="send" class="primary">Send ${icon('sent',18)}</button></div>
    <div class="compose-pad">
    <div class="draft-line"><small id="kept" role="status">${e.dirty?'Restored on this device':draft.version?'Draft saved':'New message'}</small>
      ${iconButton('discard','trash','Discard draft')}</div>
    <label class="line"><span>To</span><input id="to" type="email" maxlength="180" autocomplete="off" placeholder="name@place.test" value="${esc(draft.to)}"></label>
    <label class="line"><span>Subject</span><input id="subject" maxlength="180" autocomplete="off" value="${esc(draft.subject)}"></label>
    <div class="format-bar" role="group" aria-label="Format text">
      ${formatOptions.map(([cmd,label,mark])=>`<button type="button" data-act="format" data-command="${cmd}" id="format-${cmd}" aria-label="${label}" aria-pressed="false">${mark}</button>`).join('')}
      <button type="button" data-act="attach" id="attach">${icon('clip',19)}Attach</button>
      <input id="files" type="file" hidden multiple accept=".pdf,.jpg,.jpeg,.png,.webp,.ics,.txt"></div>
    <div id="write-error" role="alert"></div>
    <div id="editor" role="textbox" aria-label="Message" aria-multiline="true" contenteditable="true" spellcheck="true" data-placeholder="Write your message…">${rich(draft.runs)}</div>
    <div id="attached"></div>
    <div class="write-help"><small>Up to 4 files · 300 KB total<br>PDF, PNG, JPEG, WebP, text or calendar</small>
    <button type="button" class="outline" data-act="close-write">Save &amp; close</button></div>
    <p class="fiction">Use made-up details and files. Mail stays in Dakiya.</p>
    </div></form>`);
  drawFiles();
  if (e.dirty) schedule(e);
}
function drawFiles() {
  html('attached', editor.draft.files.map((f,i)=>`<div class="file-info"><span class="file-type ${fileGlyph(f.name)}">${icon(fileGlyph(f.name),19)}</span>
    <div><strong>${esc(f.name)}</strong><small>${Math.ceil(f.size/1000)} KB</small></div>${iconButton('remove-file','close','Remove '+f.name,'data-index="'+i+'"')}</div>`).join(''));
}
function writeError(message, action='', label='Try again') {
  html('write-error',message ? `<div class="notice bad"><span>${esc(message)}</span>${action?`<button type="button" class="text" data-act="${action}">${esc(label)}</button>`:''}</div>` : '');
}
function edited() {
  const e = editor;
  if (!e || e.sending) return;
  if (!e.conflict) writeError('');
  e.draft.to = $('to').value;
  e.draft.subject = $('subject').value;
  e.draft.runs = formattedRuns($('editor'));
  e.dirty = true;
  e.revision++;
  const saved = remember(e);
  draftStatus(e, saved?'Saving draft…':'Saving online…');
  if (!e.conflict) schedule(e);
}
function schedule(e) {
  clearTimeout(e.timer);
  e.timer = setTimeout(()=>save(e),480);
}
async function save(e) {
  clearTimeout(e.timer);
  if (e.saving && !await e.saving) return false;
  if (!e.dirty) return true;
  if (e.conflict || e.owner!==user) return false;
  const revision = e.revision;
  e.saving = (async()=>{
    const d = await api('/save',{ draft:e.draft });
    e.saving = null;
    if (!d.ok) {
      if (editor===e && user) {
        e.conflict = d.conflict;
        draftStatus(e,'Draft not synced');
        writeError(d.error, d.conflict?'copy':d.status===400?'':'save',d.conflict?'Save a copy':'Try again');
      }
      return false;
    }
    if (e.owner !== user) return false;
    e.draft.version = d.version;
    e.dirty = revision !== e.revision;
    if (!e.dirty) {
      cache.clear(localKey(e.draft.id,e.owner));
      draftStatus(e,'Draft saved');
    } else remember(e);
    if (e === editor) sync(d);
    return true;
  })();
  return e.saving;
}
async function closeWrite() {
  const e = editor;
  if (!e || e.sending || e.reading) return;
  if (e.conflict) return writeError('Save your edits as a copy before closing.','copy','Save a copy');
  writeError('');
  if (!await save(e) || e !== editor) return;
  if (!e.draft.version) cache.clear(localKey(e.draft.id));
  editor = null;
  back();
}
const mime = {pdf:'application/pdf',jpg:'image/jpeg',jpeg:'image/jpeg',png:'image/png',webp:'image/webp',txt:'text/plain',ics:'text/calendar'};
function fileData(file) {
  return new Promise((resolve,reject)=>{
    const reader = new FileReader();
    reader.onload = ()=>resolve(reader.result.split(',')[1]);
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}
async function attach(files) {
  const e = editor;
  if (!e || e.sending || e.reading || !files.length) return;
  $('files').value = '';
  if (e.draft.files.length + files.length > 4) return writeError('Choose up to four files.');
  if ([...e.draft.files,...files].reduce((n,f)=>n+f.size,0)>300000) return writeError('The files exceed 300 KB. Choose smaller files.');
  e.reading = true;
  $('send').disabled = $('attach').disabled = true;
  try {
    const chosen = [];
    for (const file of files) {
      const type = mime[file.name.split('.').pop().toLowerCase()];
      if (typeof type !== 'string' || !file.size || file.name.length>120) return writeError('Choose a non-empty PDF, PNG, JPEG, WebP, text or calendar file with a short name.');
      chosen.push({ name:file.name, size:file.size, type, data:await fileData(file) });
    }
    if (editor!==e) return;
    e.draft.files.push(...chosen);
    drawFiles();
    edited();
  } catch { if (editor===e) writeError('Could not read that file. Choose it again.'); }
  finally {
    e.reading = false;
    if (editor===e) $('send').disabled = $('attach').disabled = false;
  }
}
function sending(value) {
  $('compose-form').querySelectorAll('button, input').forEach(b=>b.disabled=value);
  $('editor').contentEditable = String(!value);
  html('send',value?'<span class="spinner"></span>Sending…':'Send '+icon('sent',18));
}
async function send() {
  const e = editor;
  if (!e || e.sending || e.reading) return;
  if (e.conflict) return writeError('This draft changed elsewhere. Keep your edits as a copy.','copy','Save a copy');
  clearTimeout(e.timer);
  writeError('');
  e.sending = true;
  sending(true);
  draftStatus(e,'Sending…');
  if (!await save(e) || user!==e.owner) {
    e.sending = false;
    if (e===editor) sending(false);
    return;
  }
  draftStatus(e,'Sending…');
  const d = await api('/send',{draft:e.draft});
  if (user!==e.owner) return;
  if (!d.ok) {
    e.sending = false;
    if (editor !== e) return problem(d,()=>go(address('write',{id:e.draft.id})));
    sending(false);
    e.conflict = d.conflict;
    draftStatus(e, e.draft.version?'Draft saved':'New message');
    writeError('Not sent. ' + d.error, d.conflict?'copy':d.field?'':'send-again',d.conflict?'Save a copy':'Try again');
    if (d.field) $(d.field).focus();
    return;
  }
  cache.clear(localKey(e.draft.id));
  sync(d);
  if (e===editor) {
    editor = null;
    go(route.back || 'inbox',true);
  }
  const remaining = d.until - d.now;
  if (remaining>0) toast('Message sent',()=>undoSend(d.id),remaining,d.id);
  else toast('Message sent');
}
async function undoSend(id) {
  const d = await api('/undo',{id});
  if (!d.ok) return problem(d,d.status===409?null:()=>undoSend(id));
  sync(d);
  toast('Send undone. Draft restored.');
  go(address('write',{id,back:route.raw}));
}
async function discard(b) {
  const e = editor;
  if (!e || e.sending) return;
  if (!b.dataset.confirm) {
    writeError('Remove this draft?','discard-now','Discard');
    $('write-error').querySelector('button').dataset.confirm='1';
    $('write-error').querySelector('.notice').insertAdjacentHTML('beforeend','<button class="text" type="button" data-act="cancel-discard">Keep</button>');
    return;
  }
  clearTimeout(e.timer);
  if (e.saving) await e.saving;
  if (!user || e!==editor) return;
  const d = await api('/discard',{id:e.draft.id,version:e.draft.version});
  if (!d.ok) return writeError(d.error,'discard','Try again');
  cache.clear(localKey(e.draft.id));
  sync(d);
  editor = null;
  toast('Draft discarded');
  back();
}
async function copyDraft() {
  const e = editor;
  const d = await api('/new',{});
  if (e!==editor) return;
  if (!d.ok) return writeError(d.error,'copy');
  cache.clear(localKey(e.draft.id));
  e.draft.id = d.draft.id;
  e.draft.version = 0;
  e.conflict = false;
  history.replaceState(null,'','#'+address('write',{id:e.draft.id,back:route.back}));
  route = readRoute();
  edited();
  if (await save(e)) toast('Saved a separate copy');
}
function editorAction(action,b) {
  if (!editor) return;
  switch(action) {
    case 'close-write': return closeWrite();
    case 'format':
      $('editor').focus();
      document.execCommand(b.dataset.command,false,null);
      formatState();
      return;
    case 'attach': return $('files').click();
    case 'remove-file': editor.draft.files.splice(Number(b.dataset.index),1); drawFiles(); edited(); return;
    case 'save': writeError(''); return save(editor);
    case 'send-again': return send();
    case 'copy': return copyDraft();
    case 'discard': case 'discard-now': return discard(b);
    case 'cancel-discard': return writeError('');
  }
}

