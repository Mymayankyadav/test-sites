import { $, esc, query, link, course, dayName, date, stamp, range, heading, tag, empty, crumbs, read, write } from './ui.js';

const steps = ['Subjects', 'Sittings', 'Review', 'Receipt'];
const locationOf = n => 'exams.html?step=' + n;
const receiptPage = ref => 'receipt.html?ref=' + encodeURIComponent(ref);
const when = p => dayName(p.start) + ', ' + date(p.start, true) + ' · ' + range(p);
function tracker(n) {
  return '<ol class="tracker" aria-label="Registration steps">' + steps.map((s,i) =>
    '<li ' + (n === i + 1 ? 'aria-current="step"' : i < n ? 'class="complete"' : '') + '><span>' + (i + 1) + '</span>' + s + '</li>').join('') + '</ol>';
}
function schedule(data, list) {
  return '<table class="paper exam-list"><caption class="sr">Selected exam dates and rooms</caption><thead><tr><th>Exam</th><th>When</th><th>Room</th></tr></thead><tbody>' +
    list.map(p => '<tr><th scope="row">' + course(data,p.course).name + '</th><td>' + date(p.start,true) +
      '<small>' + range(p) + '</small></td><td>' + p.room + '</td></tr>').join('') + '</tbody></table>';
}
function past(receipts) {
  return receipts.length ? '<section class="past"><h2>Earlier receipts</h2><ul class="plain">' +
    receipts.map(r => '<li>' + link(receiptPage(r.ref),r.ref) + ' · ' + date(r.at,true) + ' ' + tag(r.withdrawn ? 'Taken back' : 'Past') + '</li>').join('') + '</ul></section>' : '';
}
export function exams({ data, content, request, clearError }) {
  const step = Number(query.get('step')) || 1;
  const cycle = data.papers[0].start;
  const current = data.receipts.find(r => r.cycle === cycle && !r.withdrawn);
  const key = data.me.name + '.exams';
  const saved = read(key, {});
  const draft = saved.cycle === cycle && saved.revision === data.revision ? saved :
    { cycle, revision:data.revision, courses:[], algebra:'alg', reviewed:false, confirmed:false };
  const save = () => write(key,draft);
  const selected = () => data.papers.filter(p => draft.courses.includes(p.course) && (p.course !== 'algebra' || p.id === draft.algebra));
  const body = () => ({ revision:draft.revision, cycle, papers:selected().map(p => p.id) });
  const title = heading('Examinations', 'Exam registration');
  const archive = past(data.receipts.filter(r => r !== current));
  if (current) {
    content.innerHTML = title + '<div class="details">' + tag('Registered') + '<span>' + esc(current.ref) + '</span></div>' +
      schedule(data,current.papers) + '<div class="actions">' + link(receiptPage(current.ref),'View receipt','class="button"') + '</div>' +
      (data.closed ? '<p>Registration is closed for changes.</p>' : '<p class="hint">To change subjects, open your receipt and take back this registration first.</p>') + archive;
    return;
  }
  if (data.closed) {
    content.innerHTML = title + '<div class="paper panel" id="registration-closed">' + tag('Closed') +
      '<h2>Registration is closed</h2><p>No new registrations or changes are possible at the moment.</p>' +
      link('timetable.html?view=exams','Check exam times') + '</div>' + archive;
    return;
  }
  if (![1,2,3].includes(step) || (step > 1 && !draft.courses.length) || (step === 3 && !draft.reviewed)) {
    content.innerHTML = title + empty('Choose your subjects and sittings before reviewing the registration.', 'exams.html', 'Start registration');
    return;
  }
  function choice(id, name, text, detail, checked, radio = false) {
    return '<label class="choice"><input type="' + (radio ? 'radio' : 'checkbox') + '" id="' + id + '" name="' + name +
      '" value="' + id + '"' + (checked ? ' checked' : '') + '><span><b>' + esc(text) + '</b><small>' + esc(detail) + '</small></span></label>';
  }
  let fields;
  if (step === 1) {
    fields = '<fieldset><legend>Choose your subjects</legend><p>Pick one or more exams. Registration is open.</p>' +
      data.courses.map(c => choice(c.id, 'subject', c.name + ' · ' + c.code,
        date(data.papers.find(p => p.course === c.id).start,true) + ' · ' + (c.id === 'algebra' ? 'Two sittings' : c.id === 'german' ? '90 minutes' : '2 hours'),
        draft.courses.includes(c.id))).join('') + '</fieldset>';
  } else if (step === 2) {
    fields = '<fieldset><legend>Check your sittings</legend><p>Choose times that do not overlap.</p>' +
      data.courses.filter(c => draft.courses.includes(c.id)).map(c =>
        '<h3>' + c.name + '</h3>' + data.papers.filter(p => p.course === c.id).map(p =>
          c.id === 'algebra' ? choice(p.id, 'sitting', when(p), p.room, p.id === draft.algebra, true) :
          '<p class="fixed">' + when(p) + '<small>' + p.room + '</small></p>').join('')).join('') + '</fieldset>';
  } else {
    fields = '<h2>Registration summary</h2><p>Check each room and time for <strong>' + esc(data.me.name) + '</strong>.</p>' +
      schedule(data,selected().sort((a,b) => a.start - b.start)) +
      choice('confirm','confirm','I confirm these exam choices','All times are in IST. Arrive 15 minutes early.',draft.confirmed);
  }
  content.innerHTML = title + tracker(step) + '<form id="registration" class="paper panel">' + fields +
    '<div id="form-error" role="alert" hidden></div><div class="actions"><button id="next">' +
    ['','Choose sittings','Review choices','Confirm registration'][step] + '</button>' +
    (step > 1 ? link(locationOf(step - 1), 'Back') : link('timetable.html?view=exams','Exam times')) + '</div></form>' +
    (step === 1 ? archive : '');
  const form = $('registration');
  function message(text) {
    $('form-error').hidden = !text;
    $('form-error').textContent = text;
    if (text) $('form-error').scrollIntoView({ block:'nearest' });
  }
  form.onchange = () => {
    clearError();
    message('');
    if (step === 1) draft.courses = [...form.querySelectorAll('[name="subject"]:checked')].map(el => el.value);
    if (step === 2) draft.algebra = form.querySelector('[name="sitting"]:checked')?.value || 'alg';
    draft.reviewed = step === 3;
    draft.confirmed = step === 3 && $('confirm').checked;
    save();
  };
  async function submit() {
    if (step === 1) {
      if (!draft.courses.length) return message('Select at least one subject.');
      draft.reviewed = draft.confirmed = false;
      save();
      location.assign(locationOf(2));
      return;
    }
    if (step === 3 && !draft.confirmed) return message('Confirm the dates and rooms to register.');
    const btn = $('next'), label = btn.textContent;
    btn.disabled = true;
    btn.textContent = step === 2 ? 'Checking…' : 'Registering…';
    const payload = { ...body(), confirm: draft.confirmed };
    for (const input of form.querySelectorAll('input')) input.disabled = true;
    const result = await request(step === 2 ? '/review' : '/register', payload, submit, d => {
      if (!d.clash) return false;
      message(d.error);
      return true;
    });
    if (!form.isConnected) return;
    btn.disabled = false;
    btn.textContent = label;
    for (const input of form.querySelectorAll('input')) input.disabled = false;
    if (!result) return;
    if (step === 2) { draft.reviewed = true; save(); location.assign(locationOf(3)); }
    else { write(key, null); location.assign(receiptPage(result.receipt.ref)); }
  }
  form.onsubmit = e => { e.preventDefault(); submit(); };
}
export function receipt(ctx) {
  const { data, content, request } = ctx;
  const receipt = data.receipts.find(r => r.ref === query.get('ref'));
  if (!receipt) { content.innerHTML = empty('No matching exam receipt on your account.', 'exams.html', 'Go to exams'); return; }
  const valid = !receipt.withdrawn;
  const active = receipt.cycle === data.papers[0].start;
  content.innerHTML = crumbs('exams.html', 'Exam registration') + (valid ? tracker(4) : '') +
    '<section class="paper panel receipt">' + tag(valid ? 'Registered' : 'Taken back') +
    heading('Meridian University',valid ? 'Exam receipt' : 'Registration taken back') +
    '<p><b id="reference">' + esc(receipt.ref) + '</b> · ' + esc(data.me.name) + '</p><p>Registered ' + stamp(receipt.at) + '</p>' +
    (!valid ? '<p class="late">Taken back ' + stamp(receipt.withdrawn) + '. This receipt is no longer valid.</p>' : '') +
    schedule(data,receipt.papers) + (valid ? '<p>Arrive 15 minutes early with this receipt and your campus card.</p>' : '') +
    '</section><div class="actions">' +
    (valid ? '<button id="print">Print receipt</button>' +
      (!data.closed && active ? '<button class="secondary" id="take-back">Take back registration</button>' : '') :
      link('exams.html','Return to exams','class="button"')) + '</div>' +
    '<dialog id="withdraw-dialog" aria-labelledby="withdraw-title"><h2 id="withdraw-title">Take back this registration?</h2>' +
    '<p>All the exams on receipt ' + esc(receipt.ref) + ' will be removed. You can register again while registration is open.</p>' +
    '<div class="actions"><button id="withdraw" class="danger">Yes, take it back</button><button id="keep" class="secondary">Keep registration</button></div></dialog>';
  if ($('print')) $('print').onclick = () => window.print();
  if ($('take-back')) {
    const modal = $('withdraw-dialog');
    $('take-back').onclick = () => modal.showModal();
    $('keep').onclick = () => modal.close();
    $('withdraw').onclick = async function withdraw() {
      modal.close();
      const d = await request('/withdraw',{ ref:receipt.ref },withdraw);
      if (d) await ctx.refresh();
    };
  }
}
