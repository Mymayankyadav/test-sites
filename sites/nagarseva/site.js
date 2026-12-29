import { blank, normalise, validate, storageErrors, PLACES } from './pages/schema.js';

const clone = value => JSON.parse(JSON.stringify(value));
const own = (object, key) => Object.prototype.hasOwnProperty.call(object || {}, key);
const text = (value, limit) => String(value ?? '').trim().slice(0, limit);
const STAGES = ['sent', 'reading', 'question', 'granted', 'refused', 'withdrawn'];
const DEFAULT_QUESTION = 'Please describe how you will keep the entrance clear for people using mobility aids.';
const DEFAULT_REASON = 'The requested space is reserved for a safety inspection on that date. Choose a different date or place for a new application.';
const HOLIDAY_NOTICE = 'The office is on holiday. Online drafts, applications and replies are still accepted; staff will read them on the next working day.';

function practiceAttachment() {
  const stream = 'BT /F1 16 Tf 50 740 Td (Nagar Seva practice attachment) Tj 0 -30 Td /F1 11 Tf (Entirely made-up. No real permission or identity document.) Tj ET';
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>',
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
    '<< /Length ' + stream.length + ' >>\nstream\n' + stream + '\nendstream'
  ];
  let pdf = '%PDF-1.4\n'; const offsets = [0];
  objects.forEach((object, index) => { offsets.push(pdf.length); pdf += index + 1 + ' 0 obj\n' + object + '\nendobj\n'; });
  const xref = pdf.length;
  pdf += 'xref\n0 6\n0000000000 65535 f \n' + offsets.slice(1).map(offset => String(offset).padStart(10, '0') + ' 00000 n \n').join('') + 'trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n' + xref + '\n%%EOF\n';
  return { name: 'practice-plan.pdf', type: 'application/pdf', size: pdf.length, data: 'data:application/pdf;base64,' + btoa(pdf) };
}
const PRACTICE_FILE = practiceAttachment();
const PRACTICE_SIGNATURE = [{ x: 0.18, y: 0.62, move: false }, { x: 0.3, y: 0.32, move: true }, { x: 0.43, y: 0.68, move: true }, { x: 0.62, y: 0.4, move: true }, { x: 0.8, y: 0.58, move: true }];
function practiceCases() {
  const list = [
    ['NS-1041', 'Practice: a reading circle', 'gathering', 'canal-room', 18, 'reading'],
    ['NS-1042', 'Practice: an afternoon craft stall', 'stall', 'lotus-court', 30, 'question'],
    ['NS-1043', 'Practice: a garden bench repair', 'repair', 'banyan-lawn', 12, 'refused']
  ];
  return list.map(([reference, eventName, purpose, placeId, attendees, baseStage], index) => {
    const place = PLACES.find(item => item.id === placeId);
    const data = { ...blank(), applicantName: 'Practice Applicant', email: 'practice@example.test', ward: place.ward,
      address: '12 Imaginary Lane, Paper Town', purpose, eventName,
      description: 'A clearly labelled practice application for a small, entirely made-up neighbourhood activity.',
      usesSound: 'no', eventDate: '2027-01-' + (18 + index), startTime: '16:00', endTime: '18:00', attendees, noiseLevel: 2,
      placeId, placeQuery: place.name, facilities: ['access', 'water'], bannerColor: '#456b60',
      helpers: [{ name: 'Practice Helper', role: 'Coordinator' }], attachment: clone(PRACTICE_FILE),
      signature: clone(PRACTICE_SIGNATURE), declaration: true };
    return { reference, practice: true, data, baseStage, submittedAt: Date.parse('2026-12-28T10:0' + index + ':00+05:30'),
      updatedAt: Date.parse('2026-12-28T12:0' + index + ':00+05:30'), defaultQuestion: baseStage === 'question' ? DEFAULT_QUESTION : '',
      defaultReason: baseStage === 'refused' ? DEFAULT_REASON : '', answers: [], answeredQuestion: '', withdrawn: false, sourceRevision: null };
  });
}
function initialise(person) {
  if (!person.draft) person.draft = { revision: 0, data: blank(), step: 1, savedAt: null };
  if (!Array.isArray(person.applications)) person.applications = practiceCases();
  if (!Array.isArray(person.receipts)) person.receipts = [];
}

export default {
  name: 'nagarseva', title: 'Nagar Seva', words: 'A made-up town office, with room for every detail.', keep: 'local',
  rules: { stage: {}, ask: {}, holiday: false, reasons: {}, notice: '' },
  start: () => ({ nextReference: 2001 }),
  arrive({ person }) { initialise(person); },
  call({ method, path, query = {}, body = {}, now, rules, who, browser, person, shared, need, refuse, mail }) {
    const holiday = !!rules.holiday, notice = text(rules.notice, 500) || (holiday ? HOLIDAY_NOTICE : '');
    if (person) initialise(person);
    const requirePerson = () => { need(); initialise(person); };
    const invalid = errors => {
      if (Object.keys(errors).length) refuse(400, 'Check the marked fields. Your current work has not been replaced.', { fields: errors, errors });
    };
    const acceptedData = raw => {
      invalid(storageErrors(raw));
      return normalise(raw);
    };
    const draft = () => clone(person.draft);
    const revision = value => {
      if (!Number.isSafeInteger(value) || value < 0) refuse(400, 'The draft version is missing. Reload the saved draft before trying again.', { fields: { revision: 'Use the current draft version.' } });
      return value;
    };
    const conflict = () => refuse(409, 'This draft was saved on another device. Compare the saved version before choosing which one to keep.', { conflict: true, draft: draft() });
    const find = raw => {
      const reference = text(raw, 30).toUpperCase();
      const application = person.applications.find(item => item.reference === reference);
      if (!application) refuse(404, 'That reference is not in this made-up account. Check the reference or sign in to the account that sent it.');
      return application;
    };
    const view = record => {
      const requested = rules.stage && rules.stage[record.reference];
      let stage = STAGES.includes(requested) ? requested : record.baseStage;
      if (stage === 'withdrawn' && !record.withdrawn) { record.withdrawn = true; record.withdrawnAt = now; }
      if (record.withdrawn) stage = 'withdrawn';
      const hasAsk = own(rules.ask, record.reference);
      let question = hasAsk ? text(rules.ask[record.reference], 1200) : stage === 'question' ? record.defaultQuestion || DEFAULT_QUESTION : '';
      if (['granted', 'refused', 'withdrawn'].includes(stage)) question = '';
      else if (question) {
        if (question === record.answeredQuestion) { question = ''; stage = 'reading'; }
        else stage = 'question';
      } else if (stage === 'question') stage = 'reading';
      if (question && record.observedQuestion !== question) { record.observedQuestion = question; record.questionAt = now; }
      if (record.observedStage !== stage) { record.observedStage = stage; record.updatedAt = now; }
      const reason = stage === 'refused' ? text(rules.reasons && rules.reasons[record.reference], 1200) || record.defaultReason || DEFAULT_REASON : null;
      const messages = [{ id: 'received', type: 'system', words: record.practice ? 'This is a labelled practice case. It belongs only to this made-up account.' : 'Your made-up application was received. Keep this reference to follow its progress.', at: record.submittedAt }];
      (record.answers || []).forEach((answer, index) => {
        messages.push({ id: 'question-' + index, type: 'office', words: answer.question, at: answer.questionAt || answer.at });
        messages.push({ id: 'answer-' + index, type: 'applicant', words: answer.words, at: answer.at });
      });
      const stageWords = { sent: 'The application is waiting in the office’s reading queue.', reading: 'An officer is reading the application.', granted: 'The made-up application is granted. This is a practice permission, with no legal effect.', refused: reason, withdrawn: 'The application was taken back. It will not be processed further.' };
      if (question) messages.push({ id: 'current-question', type: 'office', words: question, at: record.questionAt || now });
      else messages.push({ id: 'stage-' + stage, type: 'office', words: stageWords[stage], at: record.withdrawnAt || record.updatedAt });
      return { reference: record.reference, ref: record.reference, practice: !!record.practice, data: clone(record.data), stage,
        submittedAt: record.submittedAt, updatedAt: record.updatedAt, question: question || null, reason,
        answers: clone(record.answers || []), messages, canAnswer: stage === 'question', canWithdraw: ['sent', 'reading', 'question'].includes(stage) };
    };
    const summary = record => {
      const application = view(record);
      return { reference: application.reference, ref: application.reference, practice: application.practice, eventName: application.data.eventName,
        purpose: application.data.purpose, eventDate: application.data.eventDate, stage: application.stage, question: application.question,
        reason: application.reason, submittedAt: application.submittedAt, updatedAt: application.updatedAt,
        canAnswer: application.canAnswer, canWithdraw: application.canWithdraw };
    };
    const resetDraft = sourceRevision => {
      person.draft = { revision: sourceRevision + 1, data: blank(), step: 1, savedAt: now };
    };
    const receipt = (sourceRevision, reference) => {
      person.receipts = [{ revision: sourceRevision, reference }, ...person.receipts.filter(item => item.revision !== sourceRevision)].slice(0, 64);
    };

    if (method === 'GET' && path === '/home') return {
      draft: person ? draft() : null, applications: person ? person.applications.map(summary) : [], holiday, notice, now, places: PLACES
    };
    if (method === 'GET' && path === '/draft') { requirePerson(); return { draft: draft(), holiday, notice, now }; }
    if (method === 'POST' && path === '/validate') {
      const step = body.step === undefined ? 0 : Number(body.step), errors = validate(body.data, step);
      return { valid: Object.keys(errors).length === 0, errors, now };
    }
    if (method === 'POST' && path === '/draft') {
      requirePerson();
      const expected = revision(body.revision);
      if (expected !== person.draft.revision) conflict();
      const data = acceptedData(body.data), step = Number(body.step);
      if (!Number.isInteger(step) || step < 1 || step > 7) invalid({ step: 'Choose a form step from 1 to 6, or the summary.' });
      person.draft = { revision: expected + 1, data, step, savedAt: now };
      return { draft: draft(), holiday, notice, now };
    }
    if (method === 'POST' && path === '/submit') {
      requirePerson();
      const expected = revision(body.revision), data = acceptedData(body.data), encoded = JSON.stringify(data);
      const priorReceipt = person.receipts.find(item => item.revision === expected);
      const prior = priorReceipt ? person.applications.find(item => item.reference === priorReceipt.reference) : person.applications.find(item => !item.practice && item.sourceRevision === expected);
      if (prior) {
        if (JSON.stringify(prior.data) !== encoded) conflict();
        return { application: view(prior), reference: prior.reference, duplicate: true, draft: draft(), holiday, notice, now };
      }
      if (expected !== person.draft.revision) conflict();
      invalid(validate(data, 0));
      const duplicate = person.applications.find(item => !item.practice && view(item).stage !== 'withdrawn' && JSON.stringify(item.data) === encoded);
      if (duplicate) {
        receipt(expected, duplicate.reference); resetDraft(expected);
        return { application: view(duplicate), reference: duplicate.reference, duplicate: true, draft: draft(), holiday, notice, now };
      }
      if (person.applications.filter(item => !item.practice).length >= 8) refuse(409, 'This made-up account already keeps eight submitted applications. Use an existing case or another made-up account; no saved case has been removed.');
      const reference = 'NS-' + shared.nextReference++;
      const record = { reference, practice: false, data: clone(data), baseStage: 'sent', submittedAt: now, updatedAt: now,
        sourceRevision: expected, answers: [], answeredQuestion: '', defaultQuestion: '', defaultReason: '', withdrawn: false };
      person.applications.unshift(record); receipt(expected, reference); resetDraft(expected);
      mail(who, 'Nagar Seva received your made-up application ' + reference + ' for ' + data.eventName + '. No fee or real permission is involved.');
      return { application: view(record), reference, duplicate: false, draft: draft(), holiday, notice, now };
    }
    if (method === 'GET' && path === '/track') {
      requirePerson(); return { application: view(find(query.reference)), holiday, notice, now };
    }
    if (method === 'POST' && path === '/answer') {
      requirePerson();
      const record = find(body.reference), application = view(record), answer = String(body.words ?? '').trim();
      const expectedQuestion = text(body.expectedQuestion, 1200);
      if (answer.length < 2 || answer.length > 1200) invalid({ words: 'Write an answer between 2 and 1,200 characters.' });
      const previous = record.answers[record.answers.length - 1];
      if (previous && previous.question === expectedQuestion && previous.words === answer) return { application, duplicate: true, holiday, notice, now };
      if (!application.canAnswer) refuse(409, 'There is no unanswered office question on this application.', { application });
      if (expectedQuestion !== application.question) refuse(409, 'The office changed its question while you were writing. Your answer is kept; review the current question before sending it.', {
        questionChanged: true, application, fields: { words: 'Review the changed office question before sending this answer.' }
      });
      record.answers = [...record.answers, { question: application.question, questionAt: record.questionAt || now, words: answer, at: now }].slice(-12);
      record.answeredQuestion = application.question; record.baseStage = 'reading'; record.updatedAt = now;
      mail(who, 'Your reply for made-up application ' + record.reference + ' has reached the office. The same question will stay answered.');
      return { application: view(record), duplicate: false, holiday, notice, now };
    }
    if (method === 'POST' && path === '/withdraw') {
      requirePerson();
      const record = find(body.reference), application = view(record);
      if (application.stage === 'withdrawn') return { application, duplicate: true, holiday, notice, now };
      if (!application.canWithdraw) refuse(409, 'This application already has a decision and cannot be taken back.', { application });
      record.withdrawn = true; record.withdrawnAt = now; record.baseStage = 'withdrawn'; record.updatedAt = now;
      mail(who, 'Made-up application ' + record.reference + ' was taken back. It will not be processed further.');
      return { application: view(record), duplicate: false, holiday, notice, now };
    }
    refuse(404, 'This office page is not available. Return to your application dashboard.');
  }
};
