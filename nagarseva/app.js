import { STEPS, PLACES, blank, validate, storageErrors, FILE_LIMIT, TOTAL_FILE_LIMIT } from './schema.js';

const $ = id => document.getElementById(id);
const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const clone = value => JSON.parse(JSON.stringify(value));
const same = (a,b) => JSON.stringify(a) === JSON.stringify(b);
const subtitles = ['A few details so the office knows who to write to.','Tell us what you have in mind for the shared place.','Choose a day, a time and a comfortable number of people.','Find a place that fits your plan.','A few helping hands make a good neighbour.','Add your plan, make your mark and check the details.'];
const labels = {sent:'Sent to the office',reading:'Being read',question:'The office has a question',granted:'Granted',refused:'Refused',withdrawn:'Taken back'};
const fieldsByStep = [[],['applicantName','email','ward','address'],['purpose','eventName','description','usesSound','soundPlan'],['eventDate','startTime','endTime','attendees','noiseLevel'],['placeId','placeQuery','facilities','bannerColor'],['helpers'],['attachment','photo','signature','declaration']];
let data = blank(), step = 1, revision = 0, savedAt = null, dirty = false, owner = null;
let home = null, activeApplication = null, justSubmitted = null, currentErrors = {}, remoteDraft = null;
let busy = false, fileReads = 0, afterAuth = null, retryAction = () => loadHome(), routeSerial = 0, routeReady = false;
let storageFailed = false, drawing = false, trackedStamp = '', pendingWithdrawal = null, localReady = false;
const fileVersions = {attachment:0,photo:0};
const draftKey = who => 'nagarseva.draft.' + (who || 'guest');
const answerKey = ref => 'nagarseva.answer.' + (owner || 'guest') + '.' + ref;
const readStore = (key, fallback = null) => { try { return JSON.parse(localStorage.getItem(key) || 'null') ?? fallback; } catch { return fallback; } };
const time = at => at ? new Date(at).toLocaleString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'}) + ' IST' : 'not yet saved';
const date = value => value ? new Date(value + 'T12:00:00+05:30').toLocaleDateString('en-IN',{timeZone:'Asia/Kolkata',day:'numeric',month:'long',year:'numeric'}) : 'Not chosen';
function writeStore(key,value) { try { localStorage.setItem(key,JSON.stringify(value)); return true; } catch { return false; } }
function storeDraft() { if(!localReady) return; storageFailed = !writeStore(draftKey(owner),{data,step,revision,savedAt,dirty}); updateDraftStatus(); }
function touch() { dirty = true; setStatus(''); storeDraft(); }
function updateDraftStatus() {
  const words = storageFailed ? 'This device could not keep the draft. Save it to your account before leaving.' : dirty ? 'Changes kept on this device. Save for later to update your account.' : savedAt ? 'Saved to your account · ' + time(savedAt) : 'Your progress is kept on this device.';
  $('draft-status').textContent = words;
  const reviewStatus = $('review-draft-status'); if(reviewStatus) reviewStatus.textContent = words;
  $('draft-status').dataset.dirty = String(dirty);
  const start = $('start-application');
  const hasDraft = meaningful(data);
  start.href = hasDraft ? (step === 7 ? '#review' : '#apply/' + step) : '#apply/1';
  start.innerHTML = (hasDraft ? 'Continue your draft' : 'Start an application') + ' <span aria-hidden="true">→</span>';
}
function meaningful(value) { return !same(value,blank()); }
function setStatus(words) { $('status').textContent = words || ''; }
function clearError() { $('error').textContent = ''; }
function showError(result,action) {
  $('error').innerHTML = esc(result.error || 'This did not reach the office. Please try again.') + ' <button id="retry" class="text-button">Try again</button>' + (result.needSignIn ? ' <button id="resume-signin" class="text-button">Sign in to continue</button>' : '');
  retryAction = action || (() => renderRoute());
}
function context(result) {
  if(result.holiday !== undefined) $('holiday').hidden = !result.holiday;
  if(result.notice !== undefined) {
    const holidayMessage = result.holiday && /^The office is on holiday\./.test(result.notice || '');
    if(holidayMessage) $('holiday').textContent = result.notice;
    $('office-notice').textContent = holidayMessage ? '' : result.notice || ''; $('office-notice').hidden = holidayMessage || !result.notice;
  }
  syncAuth();
}
function setBusy(value) { busy = value; updateButtons(); }
function updateButtons() {
  for(const id of ['save-draft','next','submit-application','review-save','auth']) if($(id)) $(id).disabled = !localReady || busy || fileReads > 0;
  $('add-helper').disabled = data.helpers.length >= 6;
}
function settled() { $('loading').hidden = true; document.body.dataset.ready = 'true'; document.body.dataset.renderedRoute = location.hash || '#home'; routeReady = true; }
function loading(words = 'Opening the office…') { $('loading').textContent = words; $('loading').hidden = false; document.body.dataset.ready = 'false'; routeReady = false; }
function syncAuth() {
  $('auth').textContent = town.me ? town.me.name : 'Sign in';
  $('auth-forms').hidden = !!town.me; $('signed-tools').hidden = !town.me;
  $('signed-name').textContent = town.me ? 'You are signed in as ' + town.me.name + '.' : '';
}
town.on((me,over) => {
  syncAuth();
  if(over) { if(localReady) storeDraft(); $('session-note').innerHTML = 'Your sign-in ended. Your form and replies are kept here. <button id="resume-signin-note" class="text-button">Sign in to continue</button>'; }
});
function openSignIn(callback = null) {
  storeDraft(); afterAuth = callback; syncAuth();
  if(!town.me) { $('name-form').hidden = false; $('code-form').hidden = true; $('auth-status').textContent = ''; }
  if(!$('signin').open) $('signin').showModal();
}
function adopt(draft, keepDirty = false) {
  const d = draft || {revision:0,data:blank(),step:1,savedAt:null};
  data = {...blank(),...clone(d.data || {})}; step = Math.min(7,Math.max(1,Number(d.step) || 1));
  revision = Number(d.revision) || 0; savedAt = d.savedAt || null; dirty = keepDirty;
  currentErrors = {}; fillForm(); storeDraft();
}
function restoreLocal(record) {
  data = {...blank(),...clone(record.data || {})}; step = Math.min(7,Math.max(1,Number(record.step) || 1));
  revision = Number(record.revision) || 0; savedAt = record.savedAt || null; dirty = !!record.dirty;
  currentErrors = {}; fillForm(); updateDraftStatus();
}
function drawHelpers() {
  const roles = ['Coordinator','Access support','Set-up','Clean-up'];
  $('helpers').querySelector('tbody').innerHTML = data.helpers.map((helper,index) => '<tr data-helper="' + index + '"><td><label class="sr-only" for="helper-name-' + index + '">Helper ' + (index+1) + ' name</label><input id="helper-name-' + index + '" name="helperName" data-row="' + index + '" maxlength="60" value="' + esc(helper.name) + '" placeholder="Made-up name"><p class="field-error" data-error-for="helpers.' + index + '.name"></p></td><td><label class="sr-only" for="helper-role-' + index + '">Helper ' + (index+1) + ' role</label><select id="helper-role-' + index + '" name="helperRole" data-row="' + index + '"><option value="">Choose a role</option>' + (helper.role && !roles.includes(helper.role) ? '<option selected>' + esc(helper.role) + '</option>' : '') + roles.map(role => '<option' + (helper.role === role ? ' selected' : '') + '>' + role + '</option>').join('') + '</select><p class="field-error" data-error-for="helpers.' + index + '.role"></p></td><td><button type="button" data-remove-helper="' + index + '" aria-label="Remove helper ' + (index+1) + '">×</button></td></tr>').join('');
  updateButtons();
}
function fillForm() {
  for(const element of $('application').elements) {
    const key = element.name;
    if(!key || ['attachment','photo','helperName','helperRole'].includes(key)) continue;
    if(element.type === 'radio') element.checked = data[key] === element.value;
    else if(element.type === 'checkbox') element.checked = key === 'facilities' ? data.facilities.includes(element.value) : !!data[key];
    else if(data[key] !== undefined) element.value = data[key];
  }
  drawHelpers(); updateConditional(); renderFiles(); updatePlace(); updateRange(); drawSignature();
}
function updateConditional() { $('sound-fields').hidden = data.usesSound !== 'yes'; }
function updateRange() { $('noise-value').textContent = data.noiseLevel + ' / 5'; $('colour-value').textContent = String(data.bannerColor).toUpperCase(); }
function updatePlace() {
  const place = PLACES.find(p => p.id === data.placeId);
  $('chosen-place').hidden = !place;
  $('chosen-place').innerHTML = place ? '<strong>' + esc(place.name) + '</strong><small>' + esc(place.ward) + ' · Room for ' + place.capacity + ' people</small>' : '';
}
function showSuggestions() {
  const query = $('placeQuery').value.trim().toLowerCase();
  const list = PLACES.filter(place => !query || (place.name + ' ' + place.ward).toLowerCase().includes(query));
  $('place-options').innerHTML = list.length ? list.map(place => '<button type="button" role="option" data-place="' + place.id + '"><span>' + esc(place.name) + '</span><small>Up to ' + place.capacity + '</small></button>').join('') : '<p>No place matches. Try Peepal, Lotus, Canal or Banyan.</p>';
  $('place-options').hidden = false; $('placeQuery').setAttribute('aria-expanded','true');
}
function closeSuggestions() { $('place-options').hidden = true; $('placeQuery').setAttribute('aria-expanded','false'); }
function selectPlace(id) {
  const place = PLACES.find(item => item.id === id); if(!place) return;
  data.placeId = id; data.placeQuery = place.name; $('placeQuery').value = place.name;
  delete currentErrors.placeId; delete currentErrors.placeQuery;
  updatePlace(); paintErrors(); touch(); $('placeQuery').focus(); closeSuggestions();
}
function fieldControl(key) {
  if(key.startsWith('helpers.')) { const [,index,kind] = key.split('.'); return $(kind === 'name' ? 'helper-name-' + index : 'helper-role-' + index); }
  if(key === 'helpers') return $('add-helper');
  if(key === 'placeId') return $('placeQuery');
  if(key === 'signature') return $('signature');
  return $('application').querySelector('[name="' + key + '"]');
}
function firstErrorStep(errors) {
  const keys = Object.keys(errors).map(key => key.split('.')[0]);
  for(let n=1;n<=6;n++) if(fieldsByStep[n].some(key => keys.includes(key))) return n;
  return 1;
}
function paintErrors() {
  for(const hint of $('application').querySelectorAll('[data-error-for]')) hint.textContent = currentErrors[hint.dataset.errorFor] || (hint.dataset.errorFor === 'placeId' ? currentErrors.placeQuery || '' : '');
  for(const element of $('application').querySelectorAll('[aria-invalid]')) element.removeAttribute('aria-invalid');
  for(const key of Object.keys(currentErrors)) fieldControl(key)?.setAttribute('aria-invalid','true');
  const visible = Object.entries(currentErrors).filter(([key]) => fieldsByStep[step]?.includes(key.split('.')[0]));
  $('field-summary').hidden = visible.length === 0;
  $('field-summary').innerHTML = visible.length ? '<h2>Please check these details.</h2><ul>' + visible.map(([key,words]) => '<li><a href="#apply/' + step + '" data-error-link="' + esc(key) + '">' + esc(words) + '</a></li>').join('') + '</ul>' : '';
}
function showFields(errors,focus = true) { currentErrors = errors; paintErrors(); if(focus) { const key = Object.keys(errors).find(k => fieldsByStep[step]?.includes(k.split('.')[0])); const control = fieldControl(key || ''); control?.focus({preventScroll:true}); $('field-summary').scrollIntoView({block:'start',behavior:'instant'}); } }
function renderForm() {
  for(const panel of document.querySelectorAll('.step-panel')) panel.hidden = Number(panel.dataset.step) !== step;
  $('step-title').textContent = STEPS[step-1]; $('step-count').textContent = 'STEP ' + String(step).padStart(2,'0') + ' OF 06'; $('step-subtitle').textContent = subtitles[step-1];
  $('steps').innerHTML = STEPS.map((title,index) => '<li><button type="button" data-go-step="' + (index+1) + '" ' + (step === index+1 ? 'aria-current="step"' : '') + ' class="' + (Object.keys(validate(data,index+1)).length === 0 ? 'done' : '') + '"><span class="step-num">' + String(index+1).padStart(2,'0') + '</span><span class="step-label">' + esc(title) + '</span></button></li>').join('');
  $('back').hidden = step === 1; $('next').innerHTML = (step === 6 ? 'Review application' : 'Continue') + ' <span aria-hidden="true">→</span>';
  paintErrors(); updateDraftStatus(); updateButtons(); if(step === 6) requestAnimationFrame(drawSignature);
}
function renderFiles() {
  for(const key of ['attachment','photo']) {
    const file = data[key];
    $(key + '-status').innerHTML = file ? '<a href="' + esc(file.data) + '" download="' + esc(file.name) + '">' + esc(file.name) + '</a> · ' + Math.ceil(file.size / 1000) + ' kB kept with your draft <button type="button" class="text-button" data-remove-file="' + key + '">Remove</button>' : 'No file added yet.';
  }
  $('photo-preview').hidden = !data.photo; if(data.photo) $('photo-preview').src = data.photo.data; else $('photo-preview').removeAttribute('src');
}
async function readFile(key,input) {
  const file = input.files?.[0]; if(!file) return;
  const version = ++fileVersions[key];
  const reject = words => { currentErrors[key] = words + (data[key] ? ' Your earlier file is still kept.' : ''); input.value = ''; paintErrors(); };
  if(file.size > FILE_LIMIT) { reject('This file is too large. Choose one of 180,000 bytes or less.'); return; }
  if(file.size + (data[key === 'photo' ? 'attachment' : 'photo']?.size || 0) > TOTAL_FILE_LIMIT) { reject('The two files together must be 300,000 bytes or less.'); return; }
  fileReads++; updateButtons(); $(key + '-status').textContent = 'Reading this file…';
  try {
    const content = await new Promise((resolve,rejectRead) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => rejectRead(new Error('This file could not be read. Choose it again.')); reader.readAsDataURL(file); });
    if(version !== fileVersions[key]) return;
    const selected = {name:file.name,type:file.type,size:file.size,data:content};
    const errors = storageErrors({...data,[key]:selected});
    if(errors[key] || (key === 'attachment' && errors.photo && errors.photo.includes('together'))) { reject(errors[key] || errors.photo); renderFiles(); return; }
    data[key] = selected; delete currentErrors[key]; touch(); renderFiles(); paintErrors();
  } catch(error) { reject(error.message || 'This file could not be read. Choose it again.'); renderFiles(); }
  finally { fileReads--; updateButtons(); }
}
function drawSignature() {
  const canvas = $('signature'), rect = canvas.getBoundingClientRect(); if(!rect.width || !rect.height) return;
  const ratio = Math.min(2,devicePixelRatio || 1); canvas.width = Math.round(rect.width * ratio); canvas.height = Math.round(rect.height * ratio);
  const ctx = canvas.getContext('2d'); ctx.setTransform(ratio,0,0,ratio,0,0); ctx.lineWidth = 2.2; ctx.strokeStyle = '#173b49'; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  for(const p of data.signature) { if(p.move) ctx.lineTo(p.x * rect.width,p.y * rect.height); else ctx.moveTo(p.x * rect.width,p.y * rect.height); }
  ctx.stroke();
}
function signaturePoint(event,move) {
  if(data.signature.length >= 500) return;
  const rect = $('signature').getBoundingClientRect();
  data.signature.push({x:Math.round(Math.max(0,Math.min(1,(event.clientX-rect.left)/rect.width))*100000)/100000,y:Math.round(Math.max(0,Math.min(1,(event.clientY-rect.top)/rect.height))*100000)/100000,move});
  drawSignature();
}
$('signature').addEventListener('pointerdown',event => { if(event.button !== 0 && event.pointerType !== 'touch') return; event.preventDefault(); drawing = true; $('signature').setPointerCapture(event.pointerId); signaturePoint(event,false); });
$('signature').addEventListener('pointermove',event => { if(drawing) { event.preventDefault(); signaturePoint(event,true); } });
function finishSignature() { if(!drawing) return; drawing = false; delete currentErrors.signature; paintErrors(); touch(); }
$('signature').addEventListener('pointerup',finishSignature); $('signature').addEventListener('pointercancel',finishSignature);
new ResizeObserver(() => { if(step === 6) drawSignature(); }).observe($('signature'));

const purposeName = value => ({gathering:'A gathering',stall:'A small stall',repair:'A repair'}[value] || 'Not chosen');
const facilityNames = value => (value || []).map(item => ({water:'Drinking water',power:'Power point',access:'Access support',none:'Nothing extra'}[item] || item)).join(', ');
const rows = entries => '<dl class="summary-list">' + entries.map(([label,value]) => '<dt>' + esc(label) + '</dt><dd>' + esc(value ?? '') + '</dd>').join('') + '</dl>';
function fileLink(file) {
  if(!file) return 'Not added';
  const allowed = /^data:(application\/pdf|image\/(png|jpeg|webp));base64,[A-Za-z0-9+/=]+$/.test(file.data || '');
  return (allowed ? '<a href="' + esc(file.data) + '" download="' + esc(file.name) + '">' + esc(file.name) + '</a>' : esc(file.name)) + ' · ' + Math.ceil(file.size/1000) + ' kB';
}
function signaturePreview(points) {
  const path = (points || []).map(p => (p.move ? 'L' : 'M') + (Number(p.x)*600).toFixed(1) + ' ' + (Number(p.y)*200).toFixed(1)).join(' ');
  return '<svg class="signature-preview" viewBox="0 0 600 200" role="img" aria-label="Your drawn signature"><path d="' + path + '" fill="none" stroke="#173b49" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg>';
}
function summarySections(d,editable = false) {
  const place = PLACES.find(p => p.id === d.placeId);
  const content = [
    rows([['Name',d.applicantName],['Email',d.email],['Ward',d.ward],['Address',d.address]]),
    rows([['Purpose',purposeName(d.purpose)],['Title',d.eventName],['Plan',d.description],['Amplified sound',d.usesSound === 'yes' ? 'Yes' : 'No'],...(d.usesSound === 'yes' ? [['Sound plan',d.soundPlan]] : [])]),
    rows([['Date',date(d.eventDate)],['Time',d.startTime + '–' + d.endTime + ' IST'],['People',d.attendees],['Activity level',d.noiseLevel + ' of 5']]),
    rows([['Place',place?.name || d.placeQuery],['Capacity',place ? place.capacity + ' people' : 'Not chosen'],['Facilities',facilityNames(d.facilities)],['Sign colour',String(d.bannerColor).toUpperCase()]]),
    rows((d.helpers || []).map((p,index) => ['Person ' + (index+1),p.name + ' · ' + p.role])),
    '<ul class="file-list"><li>Plan: ' + fileLink(d.attachment) + '</li><li>Photo: ' + (d.photo ? fileLink(d.photo) : 'Not added · optional') + '</li></ul>' + signaturePreview(d.signature) + '<p class="hint">' + (d.declaration ? 'Made-up details and shared-space care confirmed.' : 'Declaration not yet confirmed.') + '</p>'
  ];
  return STEPS.map((title,index) => '<section class="review-section"><h2>' + esc(title) + (editable ? '<a data-edit-step="' + (index+1) + '" href="#apply/' + (index+1) + '">Edit</a>' : '') + '</h2>' + content[index] + '</section>').join('');
}
function drawReview() {
  $('review').innerHTML = '<header class="page-heading"><div><span class="eyebrow">ONE LAST LOOK</span><h1>Ready for the office?</h1><p>Check each detail. You can go back and change anything before you send.</p></div></header><div class="review-layout"><div>' + summarySections(data,true) + '</div><aside class="review-side"><h2>Your idea.<br>On its way.</h2><p>Sending creates a reference. You can then follow the application and reply to the office.</p><p>No fee. No payment. This is a made-up permit.</p><button id="submit-application" class="button">Send application <span aria-hidden="true">→</span></button><button id="review-save" class="text-button">Save for later</button><p id="review-draft-status" class="hint"></p></aside></div>';
  updateDraftStatus(); updateButtons();
}
function signInBox(title,words) { return '<div class="empty-box"><span class="eyebrow">YOUR ACCOUNT</span><h2>' + esc(title) + '</h2><p>' + esc(words) + '</p><button id="page-signin" class="button">Sign in with a made-up name</button></div>'; }
function drawApplications() {
  const list = home?.applications || [];
  $('applications').innerHTML = '<header class="page-heading"><div><span class="eyebrow">YOUR DESK</span><h1>My applications.</h1><p>Your own requests and three practice cases. Follow the reference to read the latest message.</p></div><a href="#apply/1" class="outline-button">Start or continue a draft</a></header>' + (!town.me ? signInBox('Keep all your papers together.','Sign in to see your saved applications. Your draft on this device will stay where you left it.') : list.length ? '<div class="application-list">' + list.map(a => '<article class="application-card"><div><span class="reference">' + esc(a.reference || a.ref) + '</span>' + (a.practice ? '<span class="practice-label">Practice case</span>' : '') + '</div><h2>' + esc(a.eventName || 'Shared-space application') + '</h2><p>' + esc(date(a.eventDate)) + ' · ' + esc(purposeName(a.purpose)) + '</p><span class="badge ' + esc(a.stage) + '">' + esc(labels[a.stage] || a.stage) + '</span><a href="#track/' + encodeURIComponent(a.reference || a.ref) + '" style="margin-top:20px">Read the application →</a></article>').join('') + '</div>' : '<div class="empty-box"><h2>A clear desk.</h2><p>Your applications will appear here after you send them.</p><a href="#apply/1" class="button">Start an application</a></div>');
}
function drawLookup() {
  $('tracking').innerHTML = '<header class="page-heading"><div><span class="eyebrow">FOLLOW ITS PROGRESS</span><h1>Where is my application?</h1><p>Your reference is on the receipt. Sign in with the same made-up account to open it.</p></div></header><form id="track-form" class="track-form"><label for="reference-input">Application reference</label><input id="reference-input" name="reference" placeholder="e.g. NS-1042" autocomplete="off" maxlength="30" required><p>The three practice references are NS-1041, NS-1042 and NS-1043.</p><button class="button">Find my application →</button></form>';
}
function applicationStamp(a) { return JSON.stringify([a.stage,a.question,a.reason,a.messages,a.answers]); }
function answerDraft(ref) { return readStore(answerKey(ref),''); }
function drawTracker(a) {
  activeApplication = a; trackedStamp = applicationStamp(a); const ref = a.reference || a.ref;
  const question = a.canAnswer && a.question;
  const stages = a.stage === 'sent' ? 1 : ['reading','question'].includes(a.stage) ? 2 : 3;
  const messages = a.messages || [];
  const focusAnswer = document.activeElement?.id === 'office-answer';
  const selection = focusAnswer ? [document.activeElement.selectionStart,document.activeElement.selectionEnd] : null;
  $('tracking').innerHTML = '<header class="page-heading"><div><span class="eyebrow">' + (a.practice ? 'PRACTICE APPLICATION' : 'YOUR APPLICATION') + '</span><h1>' + esc(a.data?.eventName || 'Shared-space request') + '</h1><p>' + esc(a.practice ? 'A prepared, made-up case. You can try replying and taking it back.' : 'A real browser journey for a made-up request. Your details are kept with this reference.') + '</p></div><button id="refresh-status" class="outline-button">Check for updates</button></header>' +
    '<div class="receipt"><img src="images/permit-stamp.svg" alt="A drawn office receipt stamp" width="440" height="340"><div><h2>' + (justSubmitted === ref ? 'Application received.' : 'Keep this reference.') + '</h2><strong id="reference" class="reference">' + esc(ref) + '</strong><p>' + (justSubmitted === ref ? 'Your application and files have reached the made-up office.' : 'Sent ' + esc(time(a.submittedAt))) + '</p></div></div>' +
    '<div class="tracker-layout"><div class="tracker-main"><section class="tracker-card"><span class="eyebrow">CURRENT STATUS</span><h2 id="tracker-status" data-stage="' + esc(a.stage) + '" class="stage-words">' + esc(labels[a.stage] || a.stage) + '</h2><div class="stage-steps" aria-hidden="true">' + [1,2,3].map(n => '<span class="' + (n<=stages ? 'done' : '') + '"></span>').join('') + '</div><p>' + esc(({sent:'The office has your application. It is waiting to be read.',reading:'Someone at the made-up office is looking through your plan.',question:'The office needs a little more detail before it can continue.',granted:'The office has granted this made-up request. Read its message before using the place.',refused:'The office could not grant this request. Its reason is below.',withdrawn:'You have taken this application back. The office will do no more work on it.'})[a.stage] || 'The office will add another update here.') + '</p>' + (a.stage === 'refused' ? '<div id="refusal-reason" class="notice error">' + esc(a.reason || 'The office could not approve the current plan. Start a revised application with a clearer access plan.') + '</div>' : '') + '</section>' +
    (question ? '<section id="office-question" class="question-box"><span class="eyebrow">A MESSAGE FOR YOU</span><h2>Could you tell us a little more?</h2><p>' + esc(a.question) + '</p><form id="office-answer-form"><label for="office-answer">Your reply</label><textarea id="office-answer" name="words" rows="4" maxlength="1200" placeholder="Write your made-up reply…" required>' + esc(answerDraft(ref)) + '</textarea><button class="button">Send reply</button></form><p id="answer-status" role="status"></p></section>' : '') +
    '<section id="messages" class="tracker-card"><span class="eyebrow">FROM THE OFFICE</span><h2>The conversation.</h2>' + (messages.length ? messages.map(m => { const yours = ['answer','reply','person','applicant'].includes(m.type); return '<article class="office-message ' + (yours ? 'yours' : '') + '"><div class="message-who"><strong>' + (yours ? 'Your reply' : 'Common Ground office') + '</strong><time>' + esc(time(m.at)) + '</time></div><p>' + esc(m.words) + '</p></article>'; }).join('') : '<p>The office has not written a message yet.</p>') + '</section></div>' +
    '<aside class="tracker-aside"><section class="tracker-card"><span class="eyebrow">YOUR PLAN</span><h2>' + esc(PLACES.find(p => p.id === a.data?.placeId)?.name || a.data?.placeQuery || 'A shared place') + '</h2><p>' + esc(date(a.data?.eventDate)) + '<br>' + esc(a.data?.startTime || '') + '–' + esc(a.data?.endTime || '') + ' IST<br>' + esc(a.data?.attendees || '') + ' people</p><p class="hint">' + esc(purposeName(a.data?.purpose)) + '</p></section><section class="tracker-card"><h2>Need a different plan?</h2><p>' + (a.canWithdraw ? 'You can take this application back. The record will stay here.' : 'This application is closed. You can start a new one with a revised plan.') + '</p>' + (a.canWithdraw ? '<button id="withdraw" class="text-button">Take back this application</button>' : '<a class="text-button" href="#apply/1">Start a new application</a>') + '</section></aside></div>' +
    '<section class="long-summary"><details><summary>Read the application and download its files</summary><div>' + summarySections(a.data || blank(),false) + '</div></details></section>';
  if(focusAnswer && $('office-answer')) { $('office-answer').focus({preventScroll:true}); $('office-answer').setSelectionRange(...selection); }
}
async function loadHome(reconcile = false) {
  const result = await town.get('/home'); context(result);
  if(!result.ok) { showError(result,async () => { if(reconcile) { if(await loadHome(true)) await renderRoute(); } else await renderRoute(); }); return false; }
  home = result;
  if(reconcile) reconcileAccount(result);
  return true;
}
function reconcileAccount(result) {
  const newOwner = town.me?.name || null, previousOwner = owner;
  const candidate = {data:clone(data),step,revision,savedAt,dirty};
  owner = newOwner;
  const remote = result.draft || {revision:0,data:blank(),step:1,savedAt:null};
  if(previousOwner === newOwner || (!previousOwner && meaningful(candidate.data))) {
    if(candidate.dirty || (!previousOwner && meaningful(candidate.data))) {
      restoreLocal(candidate); dirty = true;
      if((previousOwner === newOwner || meaningful(remote.data || blank())) && Number(remote.revision) !== revision && !same(remote.data,data)) openConflict(remote);
      else { revision = Number(remote.revision) || 0; savedAt = remote.savedAt || null; }
      storeDraft();
    } else adopt(remote);
  } else {
    const local = readStore(draftKey(newOwner));
    if(local?.dirty) { restoreLocal(local); if(Number(remote.revision) !== revision && !same(remote.data,data)) openConflict(remote); }
    else adopt(remote);
  }
}
function openConflict(remote) {
  remoteDraft = clone(remote || {revision:0,data:blank(),step:1,savedAt:null});
  $('conflict-explanation').textContent = 'The account has another version, saved ' + time(remoteDraft.savedAt) + '. Your changes on this device are still here.';
  const captions = {applicantName:'Name',email:'Email',ward:'Ward',address:'Address',purpose:'Purpose',eventName:'Title',description:'Plan',usesSound:'Amplified sound',soundPlan:'Sound plan',eventDate:'Date',startTime:'Start',endTime:'End',attendees:'People',noiseLevel:'Activity level',placeId:'Place',placeQuery:'Place name',facilities:'Facilities',bannerColor:'Sign colour',helpers:'Helpers',attachment:'Plan file',photo:'Photo',signature:'Drawn signature',declaration:'Declaration'};
  const differences = Object.keys(blank()).filter(key => !same(data[key],remoteDraft.data?.[key]));
  const fields = differences.filter(key => key !== 'placeId');
  const shortValue = (draft,key) => {
    const value = draft?.[key];
    if(key === 'attachment' || key === 'photo') return value ? value.name + ' (' + value.size + ' bytes; file contents may differ)' : 'Not added';
    if(key === 'helpers') return (value || []).map(p => p.name + ' · ' + p.role).join('; ') || 'No helpers';
    if(key === 'facilities') return facilityNames(value) || 'None chosen';
    if(key === 'signature') return (value || []).length + ' drawn points';
    if(key === 'declaration') return value ? 'Confirmed' : 'Not confirmed';
    return String(value ?? '').slice(0,160) + (String(value ?? '').length > 160 ? '…' : '') || 'Not filled in';
  };
  const comparison = draft => '<p>' + esc(draft?.eventName || 'An unfinished application') + '<br>' + esc(draft?.applicantName || 'Name not yet filled in') + '</p>' + fields.map(key => '<p><b>' + esc(captions[key] || key) + ':</b> ' + esc(shortValue(draft,key)) + (key === 'signature' && draft?.signature?.length ? signaturePreview(draft.signature) : '') + '</p>').join('');
  $('conflict-comparison').innerHTML = '<strong>On this device · version ' + revision + '</strong>' + comparison(data) + '<strong>In your account · version ' + remoteDraft.revision + '</strong>' + comparison(remoteDraft.data);
  if(!$('conflict').open) $('conflict').showModal();
}
async function saveDraft() {
  if(busy || fileReads) return false;
  if(!town.me) { openSignIn(saveDraft); return false; }
  const errors = storageErrors(data);
  if(Object.keys(errors).length) { showFields(errors,false); step = firstErrorStep(errors); location.hash = '#apply/' + step; return false; }
  clearError(); setBusy(true); const snapshot = clone(data), sentStep = step, sentOwner = owner;
  $('draft-status').textContent = 'Saving your draft to the account…';
  const result = await town.post('/draft',{revision,data:snapshot,step:sentStep}); context(result); setBusy(false);
  if(!result.ok) {
    if(result.conflict || (result.status === 409 && result.draft)) openConflict(result.draft);
    else if(result.fields || result.errors) { currentErrors = result.fields || result.errors; step = firstErrorStep(currentErrors); location.hash = '#apply/' + step; paintErrors(); }
    else showError(result,saveDraft);
    updateDraftStatus(); return false;
  }
  if(sentOwner !== owner) return false;
  revision = result.draft.revision; savedAt = result.draft.savedAt; dirty = !same(data,snapshot) || step !== sentStep;
  storeDraft(); setStatus(dirty ? 'The earlier version was saved. Your newer edits are still on this device; save again to update the account.' : 'Draft saved. You can come back on this or another device.');
  return true;
}
async function submitApplication() {
  if(busy || fileReads) return;
  const errors = validate(data,0);
  if(Object.keys(errors).length) { currentErrors = errors; step = firstErrorStep(errors); location.hash = '#apply/' + step; return; }
  if(!town.me) { openSignIn(submitApplication); return; }
  clearError(); setBusy(true); if($('submit-application')) $('submit-application').textContent = 'Sending to the office…';
  const snapshot = clone(data), sentOwner = owner, token = routeSerial;
  const result = await town.post('/submit',{revision,data:snapshot}); context(result); setBusy(false);
  if(!result.ok) {
    if($('submit-application')) $('submit-application').textContent = 'Send application →';
    if(result.conflict || (result.status === 409 && result.draft)) openConflict(result.draft);
    else if(result.fields || result.errors) { currentErrors = result.fields || result.errors; step = firstErrorStep(currentErrors); location.hash = '#apply/' + step; }
    else showError(result,submitApplication);
    return;
  }
  if(sentOwner !== owner) return;
  justSubmitted = result.reference || result.application.reference;
  const laterEdits = !same(data,snapshot), laterData = clone(data), laterStep = step;
  adopt(result.draft || {revision:revision+1,data:blank(),step:1,savedAt:null});
  if(laterEdits) {
    data = laterData; step = laterStep; dirty = true; fillForm(); storeDraft();
    setStatus('The earlier version was sent as ' + justSubmitted + '. Your later edits are kept as a new draft on this device. Save it before leaving.');
    if(location.hash.startsWith('#apply/')) renderForm();
    else if(location.hash === '#review') drawReview();
    return;
  }
  $('attachment').value = ''; $('photo').value = ''; currentErrors = {};
  setStatus(result.duplicate ? 'That application was already received. Here is the same reference.' : 'Application sent. Keep your reference for the next update.');
  if(location.hash === '#review') location.hash = '#track/' + encodeURIComponent(justSubmitted);
  else { fillForm(); updateDraftStatus(); setStatus('Application ' + justSubmitted + ' was sent. Its reference is in My applications.'); if(location.hash.startsWith('#apply/')) { step = Math.min(6,Math.max(1,Number(location.hash.split('/')[1]) || 1)); renderForm(); storeDraft(); } }
}
async function sendAnswer() {
  if(busy || !activeApplication) return;
  const ref = activeApplication.reference || activeApplication.ref, token = routeSerial, box = $('office-answer'); if(!box) return;
  const words = box.value; writeStore(answerKey(ref),words);
  if(words.trim().length < 2) { $('answer-status').textContent = 'Write a reply with at least two characters.'; box.focus(); return; }
  if(!town.me) { openSignIn(() => renderRoute()); return; }
  clearError(); setBusy(true); box.disabled = true; const button = $('office-answer-form').querySelector('button'); button.disabled = true; button.textContent = 'Sending reply…';
  const result = await town.post('/answer',{reference:ref,words,expectedQuestion:activeApplication.question}); context(result); setBusy(false);
  if(!result.ok) { if(token !== routeSerial) { setStatus('The reply for ' + ref + ' was not sent. Its draft is kept with that application.'); return; } if(result.status === 409 && result.application) { drawTracker(result.application); $('error').textContent = result.error + ' Your reply is kept. Read the current status before continuing.'; if($('answer-status')) $('answer-status').textContent = 'Your previous words are kept below the current question.'; return; } box.disabled = false; button.disabled = false; button.textContent = 'Send reply'; $('answer-status').textContent = result.fields?.words || result.error || 'The reply was not sent.'; showError(result,sendAnswer); return; }
  try { localStorage.removeItem(answerKey(ref)); } catch {}
  if(token === routeSerial) drawTracker(result.application); setStatus('Your reply for ' + ref + ' has reached the office. The application is being read again.');
}
async function withdrawApplication() {
  if(busy || !pendingWithdrawal) return;
  const ref = pendingWithdrawal, token = routeSerial;
  setBusy(true); $('confirm-withdraw').disabled = true; $('cancel-withdraw').disabled = true; $('withdraw-status').textContent = 'Taking back the application…';
  const result = await town.post('/withdraw',{reference:ref}); context(result); setBusy(false); $('confirm-withdraw').disabled = false; $('cancel-withdraw').disabled = false;
  if(!result.ok) { if(token !== routeSerial) { $('withdraw-dialog').close(); pendingWithdrawal = null; setStatus('The application ' + ref + ' could not be taken back. Check its current status.'); return; } if(result.application) { $('withdraw-dialog').close(); pendingWithdrawal = null; drawTracker(result.application); showError(result,() => renderRoute()); } else $('withdraw-status').textContent = result.error + ' Try again.'; return; }
  $('withdraw-dialog').close(); pendingWithdrawal = null; if(token === routeSerial) drawTracker(result.application); setStatus('Application ' + ref + ' taken back. Its record is kept in your account.');
}
async function fetchTracker(ref,passive = false,token = routeSerial) {
  const result = await town.get('/track?reference=' + encodeURIComponent(ref)); if(token !== routeSerial || (passive && busy)) return false; context(result);
  if(!result.ok) { if(!passive) { showError(result,() => renderRoute()); $('tracking').innerHTML = result.needSignIn ? signInBox('Your reference is kept.','Sign in with the account that sent this application. Your reply draft will be here when you return.') : '<div class="empty-box"><h2>We could not open that reference.</h2><p>' + esc(result.error) + '</p><a href="#track" class="outline-button">Try another reference</a></div>'; } return false; }
  if(!passive || trackedStamp !== applicationStamp(result.application)) drawTracker(result.application);
  return true;
}
async function renderRoute() {
  const token = ++routeSerial, route = location.hash || '#home'; loading(); clearError(); closeSuggestions();
  for(const id of ['home','apply','review','applications','tracking']) $(id).hidden = true;
  activeApplication = null;
  if(route.startsWith('#apply/')) {
    step = Math.min(6,Math.max(1,Number(route.split('/')[1]) || 1)); $('apply').hidden = false; renderForm(); storeDraft();
  } else if(route === '#review') {
    const errors = validate(data,0);
    if(Object.keys(errors).length) { currentErrors = errors; step = firstErrorStep(errors); location.hash = '#apply/' + step; return; }
    step = 7; $('review').hidden = false; drawReview(); storeDraft(); await loadHome(); if(token !== routeSerial) return;
  } else if(route === '#applications') {
    $('applications').hidden = false; await loadHome(); if(token !== routeSerial) return; drawApplications();
  } else if(route.startsWith('#track/')) {
    $('tracking').hidden = false; const ref = decodeURIComponent(route.slice(7)); await fetchTracker(ref); if(token !== routeSerial) return;
  } else if(route === '#track') { $('tracking').hidden = false; drawLookup(); }
  else { $('home').hidden = false; updateDraftStatus(); await loadHome(); if(token !== routeSerial) return; }
  document.title = (route.startsWith('#apply/') ? STEPS[step-1] : route === '#review' ? 'Review your application' : route.startsWith('#track') ? 'Where is my application?' : route === '#applications' ? 'My applications' : 'Common Ground office') + ' · Nagar Seva';
  settled();
}

document.addEventListener('input',event => {
  const element = event.target;
  if(element.id === 'office-answer' && activeApplication) { writeStore(answerKey(activeApplication.reference || activeApplication.ref),element.value); return; }
  if(!element.closest('#application') || !element.name || element.type === 'file') return;
  const key = element.name;
  if(key === 'helperName' || key === 'helperRole') {
    const index = Number(element.dataset.row), field = key === 'helperName' ? 'name' : 'role';
    if(data.helpers[index]) data.helpers[index][field] = element.value;
    delete currentErrors['helpers.' + index + '.' + field]; delete currentErrors.helpers;
  } else if(key === 'facilities') {
    if(element.checked && element.value === 'none') data.facilities = ['none'];
    else { data.facilities = [...$('application').querySelectorAll('[name=facilities]:checked')].map(el => el.value).filter(value => value !== 'none'); }
    for(const control of $('application').querySelectorAll('[name=facilities]')) control.checked = data.facilities.includes(control.value);
    delete currentErrors.facilities;
  } else if(key === 'declaration') { data.declaration = element.checked; delete currentErrors.declaration; }
  else if(key === 'attendees' || key === 'noiseLevel') { data[key] = element.value === '' ? '' : Number(element.value); delete currentErrors[key]; }
  else { data[key] = element.value; delete currentErrors[key]; }
  if(key === 'placeQuery') { data.placeId = ''; delete currentErrors.placeId; updatePlace(); showSuggestions(); }
  if(key === 'usesSound') { updateConditional(); if(data.usesSound !== 'yes') delete currentErrors.soundPlan; }
  updateRange(); paintErrors(); touch();
});
document.addEventListener('change',event => {
  const element = event.target;
  if(element.type === 'file' && ['attachment','photo'].includes(element.name)) readFile(element.name,element);
});
$('placeQuery').addEventListener('focus',showSuggestions);
$('placeQuery').addEventListener('keydown',event => {
  if(event.key === 'ArrowDown') { event.preventDefault(); showSuggestions(); $('place-options').querySelector('button')?.focus(); }
  if(event.key === 'Escape') closeSuggestions();
  if(event.key === 'Enter' && !$('place-options').hidden) { event.preventDefault(); const button = $('place-options').querySelector('button'); if(button) selectPlace(button.dataset.place); }
});
$('place-options').addEventListener('keydown',event => {
  if(event.key === 'Escape') { $('placeQuery').focus(); closeSuggestions(); }
  if(event.key === 'ArrowDown' || event.key === 'ArrowUp') { event.preventDefault(); const options = [...$('place-options').querySelectorAll('button')], index = options.indexOf(event.target); options[Math.max(0,Math.min(options.length-1,index+(event.key === 'ArrowDown' ? 1 : -1)))]?.focus(); }
});
document.addEventListener('submit',async event => {
  event.preventDefault(); const form = event.target;
  if(form.id === 'application') {
    if(busy || fileReads) return;
    const errors = validate(data,step);
    if(Object.keys(errors).length) { showFields(errors); return; }
    currentErrors = {}; dirty = true; step = Math.min(7,step+1); storeDraft(); location.hash = step === 7 ? '#review' : '#apply/' + step; return;
  }
  if(form.id === 'name-form') {
    const button = form.querySelector('button'); button.disabled = true; $('auth-status').textContent = 'Sending your code…';
    const result = await town.askCode($('made-name').value); button.disabled = false; syncAuth();
    if(!result.ok) { $('auth-status').textContent = result.error + ' Try again.'; return; }
    $('postbox').href = town.postbox(result.name); $('name-form').hidden = true; $('code-form').hidden = false; $('auth-status').textContent = 'Your code is in the postbox. Bring it back here.'; $('digits').focus(); return;
  }
  if(form.id === 'code-form') {
    const button = form.querySelector('button'); button.disabled = true; const result = await town.giveCode($('digits').value); button.disabled = false;
    if(!result.ok) { $('auth-status').textContent = result.error; return; }
    loading('Checking your saved draft…'); $('signin').close(); $('session-note').textContent = ''; clearError();
    const callback = afterAuth; afterAuth = null;
    const loaded = await loadHome(true); writeStore('nagarseva.lastOwner',owner);
    if(!loaded) { showError({error:'You are signed in, but the saved draft could not be checked. Your local work is kept.'},async () => { if(await loadHome(true)) await renderRoute(); }); settled(); return; }
    fillForm(); await renderRoute();
    if(!$('conflict').open) { setStatus('Signed in. Your place in the form is kept.'); if(callback) await callback(); }
    return;
  }
  if(form.id === 'track-form') { const ref = form.elements.reference.value.trim().toUpperCase(); location.hash = '#track/' + encodeURIComponent(ref); return; }
  if(form.id === 'office-answer-form') { await sendAnswer(); return; }
});
document.addEventListener('click',async event => {
  const target = event.target.closest('button,a');
  if(!event.target.closest('.place-field')) closeSuggestions();
  if(!target) return;
  if(target.dataset.place) { selectPlace(target.dataset.place); return; }
  if(target.dataset.errorLink) { event.preventDefault(); fieldControl(target.dataset.errorLink)?.focus(); return; }
  if(target.dataset.goStep) { currentErrors = {}; step = Number(target.dataset.goStep); storeDraft(); location.hash = '#apply/' + step; return; }
  if(target.dataset.removeHelper !== undefined) { data.helpers.splice(Number(target.dataset.removeHelper),1); currentErrors = Object.fromEntries(Object.entries(currentErrors).filter(([key]) => !key.startsWith('helpers'))); drawHelpers(); paintErrors(); touch(); return; }
  if(target.dataset.removeFile) { const key = target.dataset.removeFile; fileVersions[key]++; data[key] = null; $(key).value = ''; delete currentErrors[key]; renderFiles(); paintErrors(); touch(); return; }
  const id = target.id;
  if(id === 'auth') { openSignIn(() => renderRoute()); return; }
  if(['resume-signin','resume-signin-note','page-signin'].includes(id)) { openSignIn(() => renderRoute()); return; }
  if(id === 'close-auth') { $('signin').close(); afterAuth = null; return; }
  if(id === 'another-code') { $('name-form').hidden = false; $('code-form').hidden = true; $('auth-status').textContent = ''; return; }
  if(id === 'signout' || id === 'signout-all') {
    storeDraft(); const result = await town.signOut(id === 'signout-all');
    if(!result.ok) { $('auth-status').textContent = result.error + ' Try again.'; return; }
    $('signin').close(); owner = null; writeStore('nagarseva.lastOwner',null); const local = readStore(draftKey(null)); if(local) restoreLocal(local); else adopt(null);
    home = null; setStatus('Signed out. The account’s draft is kept for its next visit.'); await renderRoute(); return;
  }
  if(id === 'back') { currentErrors = {}; step = Math.max(1,step-1); storeDraft(); location.hash = '#apply/' + step; return; }
  if(id === 'save-draft' || id === 'review-save') { await saveDraft(); return; }
  if(id === 'submit-application') { await submitApplication(); return; }
  if(id === 'add-helper') { if(data.helpers.length < 6) { data.helpers.push({name:'',role:''}); delete currentErrors.helpers; drawHelpers(); paintErrors(); touch(); $('helper-name-' + (data.helpers.length-1)).focus(); } return; }
  if(id === 'clear-signature') { data.signature = []; drawSignature(); delete currentErrors.signature; paintErrors(); touch(); return; }
  if(id === 'reload-remote') { adopt(remoteDraft); $('conflict').close(); remoteDraft = null; setStatus('The account’s draft is now on this device.'); location.hash = step === 7 ? '#review' : '#apply/' + step; await renderRoute(); return; }
  if(id === 'keep-mine') { revision = Number(remoteDraft?.revision) || 0; savedAt = remoteDraft?.savedAt || null; dirty = true; storeDraft(); $('conflict').close(); await saveDraft(); return; }
  if(id === 'conflict-close') { $('conflict').close(); setStatus('Your local draft is still kept. Choose a version the next time you save.'); return; }
  if(id === 'retry') { await retryAction(); return; }
  if(id === 'refresh-status') { await renderRoute(); return; }
  if(id === 'withdraw') { pendingWithdrawal = activeApplication?.reference || activeApplication?.ref; $('withdraw-status').textContent = ''; $('withdraw-dialog').showModal(); return; }
  if(id === 'cancel-withdraw') { $('withdraw-dialog').close(); pendingWithdrawal = null; return; }
  if(id === 'confirm-withdraw') { await withdrawApplication(); return; }
});
window.addEventListener('hashchange',() => { if(!localReady) return; setStatus(''); storeDraft(); renderRoute().then(() => { if(!$('conflict').open) scrollTo({top:0,behavior:'instant'}); }); });
window.addEventListener('beforeunload',storeDraft);
async function boot() {
  if(localReady) storeDraft(); localReady = false; updateButtons(); for(const id of ['home','apply','review','applications','tracking']) $(id).hidden = true;
  loading(); const result = await town.get('/home'); context(result);
  owner = result.ok && !result.over ? town.me?.name || null : readStore('nagarseva.lastOwner',null);
  const local = readStore(draftKey(owner));
  if(result.ok) {
    home = result; if(!result.over) writeStore('nagarseva.lastOwner',owner);
    const remote = result.draft || {revision:0,data:blank(),step:1,savedAt:null};
    if((result.over && local) || local?.dirty || (!owner && local)) { restoreLocal(local); if(town.me && Number(remote.revision) !== revision && !same(remote.data,data)) openConflict(remote); }
    else adopt(remote);
  } else { if(local) restoreLocal(local); else { fillForm(); updateDraftStatus(); } }
  localReady = true; updateButtons(); await renderRoute();
  if(!result.ok) showError(result,boot);
}
setInterval(async () => {
  if(!routeReady || busy || fileReads || $('signin').open || $('withdraw-dialog').open || $('conflict').open) return;
  const route = location.hash || '#home';
  if(route.startsWith('#track/') && activeApplication) await fetchTracker(activeApplication.reference || activeApplication.ref,true);
},20000);
syncAuth(); boot();
