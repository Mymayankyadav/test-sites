// Shared by the browser and the server: no network, clock or random source.
export const STEPS = ['About you', 'Your plans', 'Date and time', 'Place and facilities', 'People helping', 'Files and consent'];
export const PLACES = [
  { id: 'peepal-square', name: 'Peepal Square', ward: 'Ward 1', capacity: 120 },
  { id: 'lotus-court', name: 'Lotus Courtyard', ward: 'Ward 2', capacity: 40 },
  { id: 'canal-room', name: 'Canal Reading Room', ward: 'Ward 3', capacity: 24 },
  { id: 'banyan-lawn', name: 'Banyan Lawn', ward: 'Ward 4', capacity: 80 }
];
export const FILE_LIMIT = 180000;
export const TOTAL_FILE_LIMIT = 300000;
export const MAX_HELPERS = 6;
export const MAX_SIGNATURE = 500;
export const PURPOSES = ['gathering', 'stall', 'repair'];
const TEXT_LIMITS = { applicantName: 80, email: 120, ward: 30, address: 200, purpose: 20, eventName: 100, description: 2000, usesSound: 10, soundPlan: 600, eventDate: 10, startTime: 5, endTime: 5, placeId: 40, placeQuery: 100, bannerColor: 7 };
const FIELD_STEPS = {
  applicantName: 1, email: 1, ward: 1, address: 1,
  purpose: 2, eventName: 2, description: 2, usesSound: 2, soundPlan: 2,
  eventDate: 3, startTime: 3, endTime: 3, attendees: 3, noiseLevel: 3,
  placeId: 4, placeQuery: 4, facilities: 4, bannerColor: 4,
  helpers: 5, attachment: 6, photo: 6, signature: 6, declaration: 6
};
const string = value => typeof value === 'string' ? value : '';
const plain = value => value && typeof value === 'object' && !Array.isArray(value);
const filled = value => string(value).trim();

export function blank() {
  return {
    applicantName: '', email: '', ward: '', address: '',
    purpose: '', eventName: '', description: '', usesSound: '', soundPlan: '',
    eventDate: '', startTime: '', endTime: '', attendees: '', noiseLevel: 3,
    placeId: '', placeQuery: '', facilities: [], bannerColor: '#456b60',
    helpers: [{ name: '', role: '' }], attachment: null, photo: null,
    signature: [], declaration: false
  };
}

function fileError(file, photo = false) {
  if (!file) return '';
  if (!plain(file)) return 'Choose a file from your device.';
  const allowed = photo ? ['image/png', 'image/jpeg', 'image/webp'] : ['application/pdf', 'image/png', 'image/jpeg'];
  if (!allowed.includes(file.type)) return photo ? 'Use a PNG, JPEG or WebP photo.' : 'Use a PDF, PNG or JPEG attachment.';
  if (typeof file.name !== 'string' || !/^[^/\\\x00-\x1f]{1,120}$/.test(file.name)) return 'Give this file a short, ordinary file name.';
  const extensions = { 'application/pdf': /\.pdf$/i, 'image/png': /\.png$/i, 'image/jpeg': /\.jpe?g$/i, 'image/webp': /\.webp$/i };
  if (!extensions[file.type].test(file.name)) return 'The file name must match its PDF or image type.';
  if (!Number.isInteger(file.size) || file.size < 1) return 'This file is empty or its size is missing.';
  if (file.size > FILE_LIMIT) return 'This file is too large. Choose one of 180,000 bytes or less.';
  if (typeof file.data !== 'string' || file.data.length > 250000) return 'This file is too large or its contents could not be read.';
  const match = /^data:([^;,]+);base64,([A-Za-z0-9+/]*={0,2})$/.exec(file.data);
  if (!match || match[1] !== file.type || match[2].length % 4 !== 0) return 'This file’s contents do not match its declared type.';
  let bytes;
  try { bytes = atob(match[2]); } catch { return 'This file could not be read. Choose it again.'; }
  if (bytes.length !== file.size) return 'The file size and the uploaded contents do not match. Choose it again.';
  const code = index => bytes.charCodeAt(index);
  const proper = file.type === 'application/pdf' ? bytes.startsWith('%PDF-') :
    file.type === 'image/png' ? [137, 80, 78, 71, 13, 10, 26, 10].every((byte, index) => code(index) === byte) :
    file.type === 'image/jpeg' ? code(0) === 255 && code(1) === 216 && code(2) === 255 :
    bytes.startsWith('RIFF') && bytes.slice(8, 12) === 'WEBP';
  if (!proper) return 'This file is not the PDF or image type it claims to be. Choose another file.';
  return '';
}

// Partial drafts may be incomplete. These checks still protect their types,
// bounds and actual file bytes, so saving never silently truncates a field.
export function storageErrors(raw) {
  const errors = {};
  if (!plain(raw)) return { data: 'The form could not be read. Try again.' };
  for (const [key, maximum] of Object.entries(TEXT_LIMITS)) {
    if (raw[key] !== undefined && typeof raw[key] !== 'string') errors[key] = 'Use text for this field.';
    else if (typeof raw[key] === 'string' && raw[key].length > maximum) errors[key] = 'Use no more than ' + maximum + ' characters.';
  }
  for (const key of ['attendees', 'noiseLevel']) {
    if (raw[key] !== undefined && !['string', 'number'].includes(typeof raw[key])) errors[key] = 'Use a number for this field.';
    else if (typeof raw[key] === 'string' && raw[key].length > 20) errors[key] = 'Use a shorter number.';
    else if (typeof raw[key] === 'number' && !Number.isFinite(raw[key])) errors[key] = 'Use a finite number.';
  }
  if (raw.facilities !== undefined && (!Array.isArray(raw.facilities) || raw.facilities.length > 4 || raw.facilities.some(item => typeof item !== 'string' || item.length > 20))) errors.facilities = 'Choose facilities from the list.';
  if (raw.helpers !== undefined) {
    if (!Array.isArray(raw.helpers) || raw.helpers.length > MAX_HELPERS) errors.helpers = 'Add no more than six helpers.';
    else raw.helpers.forEach((helper, index) => {
      if (!plain(helper)) { errors.helpers = 'Each helper needs a name and role.'; return; }
      for (const key of ['name', 'role']) if (typeof helper[key] !== 'string' || helper[key].length > 60) errors['helpers.' + index + '.' + key] = 'Use up to 60 characters.';
    });
  }
  for (const key of ['attachment', 'photo']) {
    const error = fileError(raw[key], key === 'photo');
    if (error) errors[key] = error;
  }
  if (!errors.attachment && !errors.photo && (raw.attachment?.size || 0) + (raw.photo?.size || 0) > TOTAL_FILE_LIMIT) errors.photo = 'The attachment and photo together must be 300,000 bytes or less.';
  if (raw.signature !== undefined && (!Array.isArray(raw.signature) || raw.signature.length > MAX_SIGNATURE || raw.signature.some(point => !plain(point) || !Number.isFinite(point.x) || !Number.isFinite(point.y) || point.x < 0 || point.x > 1 || point.y < 0 || point.y > 1 || typeof point.move !== 'boolean'))) errors.signature = 'Draw a signature with no more than 500 points inside the box.';
  if (raw.declaration !== undefined && typeof raw.declaration !== 'boolean') errors.declaration = 'Use the declaration checkbox.';
  return errors;
}

export function normalise(raw = {}) {
  if (!plain(raw)) raw = {};
  const out = blank();
  for (const key of Object.keys(TEXT_LIMITS)) if (raw[key] !== undefined) out[key] = string(raw[key]);
  for (const key of ['attendees', 'noiseLevel']) if (raw[key] !== undefined) out[key] = raw[key] === '' ? '' : Number.isFinite(Number(raw[key])) ? Number(raw[key]) : raw[key];
  if (Array.isArray(raw.facilities)) out.facilities = [...raw.facilities];
  if (Array.isArray(raw.helpers)) out.helpers = raw.helpers.map(helper => ({ name: string(helper?.name), role: string(helper?.role) }));
  for (const key of ['attachment', 'photo']) if (raw[key]) out[key] = { name: raw[key].name, type: raw[key].type, size: raw[key].size, data: raw[key].data };
  if (Array.isArray(raw.signature)) out.signature = raw.signature.map(point => ({ x: point?.x, y: point?.y, move: point?.move }));
  if (typeof raw.declaration === 'boolean') out.declaration = raw.declaration;
  return out;
}

function validDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const [year, month, day] = value.split('-').map(Number);
  const leap = year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0);
  return year >= 1 && month >= 1 && month <= 12 && day >= 1 && day <= [31, leap ? 29 : 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31][month - 1];
}

export function validate(raw, step = 0) {
  const errors = storageErrors(raw), d = normalise(plain(raw) ? raw : {});
  const requireText = (key, minimum, message) => { if (filled(d[key]).length < minimum && !errors[key]) errors[key] = message; };
  requireText('applicantName', 2, 'Write a made-up name with at least two characters.');
  if (!/^[a-z0-9.!#$%&'*+\/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]*[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]*[a-z0-9])?)*\.test$/i.test(filled(d.email))) errors.email = 'Use a made-up email ending in .test, such as reader@example.test.';
  if (!PLACES.some(place => place.ward === d.ward)) errors.ward = 'Choose Ward 1, Ward 2, Ward 3 or Ward 4.';
  requireText('address', 10, 'Write a made-up address with at least ten characters.');
  if (!PURPOSES.includes(d.purpose)) errors.purpose = 'Choose a gathering, stall or repair.';
  requireText('eventName', 4, 'Give the activity a name of at least four characters.');
  requireText('description', 20, 'Describe the activity in at least twenty characters.');
  if (!['yes', 'no'].includes(d.usesSound)) errors.usesSound = 'Choose Yes or No for amplified sound.';
  if (d.usesSound === 'yes') requireText('soundPlan', 10, 'Explain how you will keep the sound considerate, using at least ten characters.');
  if (!validDate(d.eventDate)) errors.eventDate = 'Choose a real calendar date.';
  const time = /^([01]\d|2[0-3]):[0-5]\d$/;
  if (!time.test(d.startTime)) errors.startTime = 'Choose a start time.';
  if (!time.test(d.endTime)) errors.endTime = 'Choose an end time.';
  if (time.test(d.startTime) && time.test(d.endTime) && d.endTime <= d.startTime) errors.endTime = 'The end time must be later than the start time on the same day.';
  if (d.attendees === '' || !Number.isInteger(Number(d.attendees)) || Number(d.attendees) < 1 || Number(d.attendees) > 120) errors.attendees = 'Enter a whole number of attendees from 1 to 120.';
  if (d.noiseLevel === '' || !Number.isInteger(Number(d.noiseLevel)) || Number(d.noiseLevel) < 1 || Number(d.noiseLevel) > 5) errors.noiseLevel = 'Choose a noise level from 1 to 5.';
  const place = PLACES.find(item => item.id === d.placeId);
  if (!place) errors.placeId = 'Choose a place from the suggestions.';
  if (place && filled(d.placeQuery) !== place.name) errors.placeQuery = 'Choose the matching place from the suggestions again.';
  if (!filled(d.placeQuery)) errors.placeQuery = 'Type a place name and choose a suggestion.';
  if (place && Number(d.attendees) > place.capacity) {
    errors.placeId = place.name + ' holds at most ' + place.capacity + ' people. Choose a larger place or fewer attendees.';
    errors.attendees = 'The chosen place holds at most ' + place.capacity + ' people. Reduce the number or change the place.';
  }
  if (!d.facilities.length || d.facilities.some(item => !['water', 'power', 'access', 'none'].includes(item)) || new Set(d.facilities).size !== d.facilities.length) errors.facilities = 'Choose the facilities you need, or choose None.';
  if (d.facilities.includes('none') && d.facilities.length > 1) errors.facilities = 'Choose None on its own, or choose the facilities you need.';
  if (!/^#[0-9a-f]{6}$/i.test(d.bannerColor)) errors.bannerColor = 'Choose a six-digit banner colour.';
  if (!d.helpers.length) errors.helpers = 'Add at least one helper.';
  d.helpers.forEach((helper, index) => {
    if (filled(helper.name).length < 2) errors['helpers.' + index + '.name'] = 'Give this helper a made-up name.';
    if (filled(helper.role).length < 2) errors['helpers.' + index + '.role'] = 'Choose or write this helper’s role.';
  });
  if (!d.attachment) errors.attachment = 'Add a supporting PDF, PNG or JPEG file.';
  if (!errors.signature) {
    const points = d.signature;
    const extent = points.length ? Math.max(Math.max(...points.map(p => p.x)) - Math.min(...points.map(p => p.x)), Math.max(...points.map(p => p.y)) - Math.min(...points.map(p => p.y))) : 0;
    if (points.length < 3 || points[0]?.move !== false || extent < 0.01) errors.signature = 'Draw a signature in the box, rather than a single tap.';
  }
  if (!d.declaration) errors.declaration = 'Confirm that the details and files are made up.';
  if (step === 0) return errors;
  if (!Number.isInteger(step) || step < 1 || step > STEPS.length) return { step: 'Choose one of the six form steps.' };
  return Object.fromEntries(Object.entries(errors).filter(([key]) => FIELD_STEPS[key.split('.')[0]] === step || key === 'data'));
}
