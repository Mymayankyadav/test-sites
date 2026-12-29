// The whole network is fictional. Dates are calendar dates in India, even in other browser time zones.
export const DAY = 86400000, MINUTE = 60000, OFFSET = 330 * MINUTE;
export const dayOf = ms => new Date(ms + OFFSET).toISOString().slice(0, 10);
export const startOf = date => Date.parse(date + 'T00:00:00+05:30');
export const plus = (date, n) => dayOf(startOf(date) + n * DAY);
export const weekday = date => new Date(startOf(date) + OFFSET).getUTCDay();
const dateFormat = options => new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Kolkata', ...options });
const short = dateFormat({ weekday: 'short', day: 'numeric', month: 'short' });
const long = dateFormat({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
const month = dateFormat({ month: 'long', year: 'numeric' });
export const pretty = (date, year = false) => (year ? long : short).format(startOf(date));
export const monthLabel = date => month.format(startOf(date));
export const hhmm = ms => new Date(ms + OFFSET).toISOString().slice(11, 16);
export const duration = m => Math.floor(m / 60) + 'h ' + String(m % 60).padStart(2, '0') + 'm';
export const maxDays = 60;
export const stations = [
  { code: 'GMR', name: 'Gulmohar', area: 'Old town' },
  { code: 'NLP', name: 'Neelport', area: 'Harbour' },
  { code: 'PNC', name: 'Pinecross', area: 'Hill country' },
  { code: 'AMW', name: 'Amberwadi', area: 'Fort road' },
  { code: 'CDL', name: 'Chandlake', area: 'Lakeside' },
  { code: 'KSB', name: 'Kesar Bay', area: 'South coast' }
];
export const station = code => stations.find(s => s.code === code);
export const forText = input => stations.find(s => [s.name.toLowerCase(), s.code.toLowerCase()].includes(input.trim().toLowerCase()));
export const seats = Array.from({ length: 24 }, (_, i) => (1 + Math.floor(i / 4)) + 'ABCD'[i % 4]);
export const seatType = seat => /[AD]$/.test(seat) ? 'Window' : 'Aisle';
export const trainTypes = [
  { name: 'Saffron Express', start: 395, mins: 220, fare: 54850, platform: '3', open: 16 },
  { name: 'River Mail', start: 610, mins: 265, fare: 44900, platform: '2', open: 2 },
  { name: 'Lagoon Local', start: 880, mins: 295, fare: 31900, platform: '1', open: 0 },
  { name: 'Moonrise Express', start: 1245, mins: 192, fare: 63550, platform: '4', open: 12 }
];
// Every direct service has a stable number. Only the hill branch is weekends only.
export function services(from, to, date) {
  const a = stations.indexOf(station(from)), b = stations.indexOf(station(to));
  if (a < 0 || b < 0 || a === b) return [];
  if ([a,b].sort().join() === '2,3' && ![0,6].includes(weekday(date))) return [];
  const route = a * (stations.length - 1) + b - (b > a ? 1 : 0);
  return trainTypes.map((type, i) => ({
    ...type, id: String(1201 + route * 4 + i), from, to, date,
    fare: type.fare + 1250 * (Math.abs(a - b) - 1),
    mins: type.mins + 12 * (Math.abs(a - b) - 1),
    planned: startOf(date) + (type.start + (route % 4) * 5) * MINUTE
  }));
}
export const bookingFee = 1800, cancellationFee = 2500;
export function bill(fare, count) {
  return { fare, count, subtotal: fare * count, fee: bookingFee, total: fare * count + bookingFee };
}
export function price(paise, prefix = '₹') {
  return prefix + Math.floor(paise / 100).toLocaleString('en-IN') + (paise % 100 ? '.' + String(paise % 100).padStart(2, '0') : '');
}
export const normalName = name => typeof name === 'string' ? name.normalize('NFC').trim().replace(/\s+/gu, ' ') : '';
export function nameError(value) {
  const name = normalName(value);
  if (!name) return 'Add a made-up name for this traveller.';
  if (name.length < 2 || name.length > 36 || !/^\p{L}[\p{L}\p{M} .'\u2019-]*$/u.test(name))
    return 'Use 2 to 36 characters. Start with a letter and leave out numbers.';
  return '';
}
