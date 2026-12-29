// How long handle() takes: every kind of call once cold and once more, in a fresh load. node test/measure.mjs
import { freshShops, at } from './lib.mjs';

const now = at('2026-12-30T19:00:00+05:30');
const ask = (s, host, path, body, cookie) => {
  const t = process.hrtime.bigint();
  const r = s.handle({ method: body ? 'POST' : 'GET', host, path, headers: { cookie: cookie || '', 'content-type': 'application/json' }, body: body || '', now });
  return { ms: Number(process.hrtime.bigint() - t) / 1e6, r };
};
const want = 'want=2x%20paneer%20butter%20masala,4x%20butter%20naan&rating=4.2&minutes=40';
const calls = [
  ['truth.localhost', '/api/best?area=neem&' + want], ['truth.localhost', '/api/timeline?area=neem&hours=6&' + want],
  ['truth.localhost', '/api/timeline?area=lantern&hours=24&' + want], ['truth.localhost', '/api/best?area=banyan&want=2x%20paneer%20butter%20masala,4x%20butter%20naan'],
  ['truth.localhost', '/api/timeline?area=banyan&hours=24&want=2x%20paneer%20butter%20masala,4x%20butter%20naan'],
  ['truth.localhost', '/api/best?area=neem&want=10x%20butter%20naan,8x%20paneer%20butter%20masala,6x%20dal%20makhani'],
  ['truth.localhost', '/api/timeline?area=neem&hours=24&want=10x%20butter%20naan,8x%20paneer%20butter%20masala,6x%20dal%20makhani'],
  ['thalitide.localhost', '/restaurants'], ['dabbadash.localhost', '/api/restaurants?q=paneer'], ['rasoirocket.localhost', '/graph', '{"query":"Feed","vars":{}}']
];
for (const [host, path, body] of calls) {
  const s = freshShops();
  const cold = ask(s, host, path, body), again = ask(s, host, path, body);
  console.log(cold.r.status, cold.ms.toFixed(0).padStart(6), 'ms cold', again.ms.toFixed(0).padStart(6), 'ms again ', host, decodeURIComponent(path).slice(0, 110));
}
