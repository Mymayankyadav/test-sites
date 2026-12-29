import { dayOf, startOf, plus, maxDays, MINUTE, station, seats, services, bill, cancellationFee, normalName, nameError } from './pages/rail.js';

// A run is one service on one date. The fixed seat map never enters shared storage.
const layout = ['1A','1B','3D','5C','2A','4B','6D','2D','3A','5D','1D','6A','2B','3C','4C','5A'];
const runOf = t => t.date + '/' + t.id;
const positive = (value, limit) => Math.min(limit, Math.max(0, Math.floor(Number(value) || 0)));
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const validCount = n => Number.isInteger(n) && n >= 1 && n <= 4;
const listed = (list, id) => Array.isArray(list) && list.some(x => String(x) === id);

export default {
  name: 'safar', title: 'Safar', words: 'train tickets, seat plans and live journey updates', keep: 'local',
  rules: { queue: 0, hold: 300, taken: [], late: {}, off: [], platform: {} },
  start: () => ({ next: 31000, holds: [], booked: {}, waiting: {} }),
  call({ method, path, body, query, now, rules, who, browser, person, shared, need, refuse, mail }) {
    const today = dayOf(now), last = plus(today, maxDays), action = method + ' ' + path;
    const reply = payload => ({ now, today, last, ...payload });
    const off = id => listed(rules.off, id);
    const stop = (status, words, extra) => refuse(status, words, reply(extra));
    const guardSize = () => {
      // Only restricted ASCII identifiers, date keys and integers are stored here.
      if (JSON.stringify(shared).length > 280000) stop(503, 'The reservation desk is full. Please try again later.');
    };
    // A temporary rush blocks new searches, never an existing hold, ticket or refund.
    if (['GET /home', 'GET /trains', 'GET /plan', 'POST /hold'].includes(action)) {
      const size = positive(rules.queue, 100000);
      if (!size) delete browser.line;
      else {
        if (browser.line?.size !== size) browser.line = { size, joined: now };
        const elapsed = Math.max(0, Math.floor((now - browser.line.joined) / 1000));
        const before = Math.max(0, size - elapsed * Math.ceil(size / 12));
        if (before) return reply({ before, size });
      }
    }
    if (action === 'GET /home') return reply({});
    const trainsFor = opts => {
      const { from, to, date } = opts;
      if (!station(from) || !station(to) || from === to) stop(400, 'Pick two different stations.');
      if (typeof date !== 'string' || !/^\d{4}-\d\d-\d\d$/.test(date) || !Number.isFinite(startOf(date)) ||
          dayOf(startOf(date)) !== date || date < today || date > last)
        stop(400, 'Pick a date from today through the next 60 days.', { badDate: true });
      return services(from, to, date);
    };
    const trainFor = opts => {
      const t = trainsFor(opts).find(t => t.id === opts.id);
      if (!t) stop(404, 'That train does not run on this route and date.');
      return t;
    };
    const timetable = t => {
      const delay = positive(rules.late?.[t.id], 1440), depart = t.planned + delay * MINUTE;
      const change = String(rules.platform?.[t.id] ?? '');
      const platform = /^[1-9]\d?[A-Za-z]?$/.test(change) ? change.toUpperCase() : t.platform;
      const arrive = depart + t.mins * MINUTE;
      return { id: t.id, name: t.name, from: t.from, to: t.to, date: t.date, planned: t.planned,
        depart, arrive, delay, mins: t.mins, fare: t.fare, platform, original: t.platform,
        off: off(t.id) && now < depart, departed: now >= depart, arrived: now >= arrive };
    };
    // Seats are kept until the end of the next calendar day to cover overnight delays.
    const cut = plus(today, -1);
    for (const set of [shared.booked, shared.waiting])
      for (const key of Object.keys(set)) if (key.slice(0, 10) < cut) delete set[key];
    shared.holds = shared.holds.filter(h => h.until > now && !off(h.run.split('/')[1]));
    const mine = () => shared.holds.find(h => h.id === person?.hold?.id);
    const plan = t => {
      const run = runOf(t), others = shared.holds.filter(h => h.run === run && h.id !== person?.hold?.id);
      const busy = new Set([...(shared.booked[run] || []), ...others.flatMap(h => h.seats)]);
      const free = layout.slice(0, t.open).filter(seat =>
        !busy.has(seat) && !listed(rules.taken, seat) && !listed(rules.taken, t.id + ':' + seat));
      const first = Math.max(shared.waiting[run] || 7, ...others.filter(h => h.first).map(h => h.first + h.count));
      return { ...timetable(t), free, first: free.length ? 0 : first };
    };
    if (action === 'GET /trains') return reply({ trains: trainsFor(query).map(plan) });
    if (action === 'GET /plan') return reply({ train: plan(trainFor(query)) });
    need();

    // A delayed departure can move across midnight after the search was made.
    // Stored trips were validated at hold time and outlive the search window.
    const storedTrain = trip => timetable(services(trip.from, trip.to, trip.date).find(t => t.id === trip.id));
    const active = id => {
      const h = person.hold;
      if (h?.id !== id || !h || !mine() || h.until <= now) {
        if (h && h.id === id && off(h.trip.id)) stop(409, 'This train has been cancelled. Choose another train.', { cancelled: true });
        stop(410, 'Your hold has ended. Choose seats again to continue.', { expired: true });
      }
      const train = storedTrain(h.trip);
      if (train.departed) stop(410, 'This train has already left. Choose another train.', { cancelled: true });
      return { ...h, train, bill: bill(train.fare, h.count) };
    };
    const readNames = count => {
      if (!Array.isArray(body.names) || body.names.length !== count) stop(400, 'Add one made-up name per traveller.');
      const errors = body.names.map(nameError);
      if (errors.some(Boolean)) stop(400, 'Check the highlighted names.', { errors });
      return body.names.map(normalName);
    };
    const removeHold = () => {
      shared.holds = shared.holds.filter(h => h.id !== person.hold?.id);
      delete person.hold;
    };
    if (action === 'POST /hold') {
      const t = trainFor(body), train = plan(t), { count, seats: choice } = body;
      if (train.off || train.departed) stop(409, train.off ? 'This train has been cancelled.' : 'This train has left.', { train, cancelled: true });
      if (!validCount(count) || !Array.isArray(choice) || new Set(choice).size !== choice.length ||
          choice.some(s => !seats.includes(s)) || (body.waiting === true ? choice.length !== 0 : choice.length !== count))
        stop(400, 'Choose one different seat per traveller, for up to four people.');
      const previous = person.hold;
      if (mine() && runOf(previous.trip) === runOf(t) && same(previous.seats, choice) && previous.count === count)
        return reply({ hold: active(previous.id) });
      if (body.waiting === true) {
        if (train.free.length) stop(409, 'Seats have opened up. Pick your seats instead.', { train });
        if (body.first !== train.first) stop(409, 'The waiting list moved. Check your new number.', { train });
      } else {
        const lost = choice.filter(s => !train.free.includes(s));
        if (lost.length) stop(409, lost.join(', ') + (lost.length === 1 ? ' was' : ' were') + ' just taken. Check the updated plan.', { train, lost });
      }
      const until = Math.min(now + positive(rules.hold, 86400) * 1000, train.depart);
      if (until <= now) stop(410, 'Holds are unavailable right now. Try another train.', { expired: true });
      removeHold();
      const id = 'H' + (++shared.next), trip = { id: t.id, date: t.date, from: t.from, to: t.to };
      const slot = { id, seats: choice, first: train.first, count, until };
      shared.holds.push({ ...slot, run: runOf(t) });
      person.hold = { ...slot, trip };
      guardSize();
      return reply({ hold: active(id) });
    }
    if (action === 'GET /hold') return reply({ hold: active(query.id) });
    if (action === 'POST /release') {
      if (person.hold?.id === body.id) removeHold();
      return reply({});
    }
    if (action === 'POST /review') {
      const hold = active(body.id);
      return reply({ hold, names: readNames(hold.count) });
    }

    const tickets = person.tickets || [];
    function cancel(ticket, cause) {
      const run = runOf(ticket.trip);
      const refund = ticket.bill.total - (cause === 'traveller' && !ticket.first ? cancellationFee * ticket.count : 0);
      ticket.cancelled = { at: now, cause, refund };
      ticket.finalTrain = storedTrain(ticket.trip);
      if (shared.booked[run]) {
        shared.booked[run] = shared.booked[run].filter(s => !ticket.seats.includes(s));
        if (!shared.booked[run].length) delete shared.booked[run];
      }
      mail(who, ticket.ref + ' was cancelled. The made-up refund is INR ' + (refund / 100).toFixed(2) + '.');
    }
    function view(ticket) {
      const train = ticket.finalTrain || storedTrain(ticket.trip);
      if (train.off && !train.departed && !ticket.cancelled) cancel(ticket, 'service');
      const canCancel = !train.departed && !ticket.cancelled;
      const refund = canCancel ? ticket.bill.total - (ticket.first ? 0 : cancellationFee * ticket.count) : 0;
      return { ...ticket, train, canCancel, refund };
    }
    if (action === 'POST /book') {
      // The hold ID doubles as a receipt key when a successful response is lost.
      const prior = tickets.find(t => t.holdId === body.id);
      if (prior) {
        if (!same(prior.names, readNames(prior.count)) || prior.bill.total !== body.total)
          stop(409, 'This hold was already booked. Find your ticket in My journeys.');
        return reply({ ticket: view(prior), duplicate: true });
      }
      const h = active(body.id), names = readNames(h.count);
      if (body.total !== h.bill.total) stop(409, 'The fare does not match. Check the summary again.');
      const run = runOf(h.trip);
      if (h.first) shared.waiting[run] = Math.max(shared.waiting[run] || 7, h.first + h.count);
      else shared.booked[run] = [...(shared.booked[run] || []), ...h.seats];
      const ticket = { ref: 'SF-' + h.id.slice(1), holdId: h.id, booked: now, trip: h.trip, count: h.count, seats: h.seats,
        first: h.first, names, bill: h.bill };
      // Keep history bounded without ever discarding a live booking.
      if (tickets.length >= 100) {
        const old = tickets.findLastIndex(t => t.cancelled || t.trip.date < cut);
        if (old < 0) stop(409, 'This account already has 100 current bookings. Cancel a trip before adding another.');
        tickets.splice(old, 1);
      }
      person.tickets = [ticket, ...tickets];
      removeHold();
      guardSize();
      mail(who, ticket.ref + ' · ' + h.train.name + ' on ' + h.trip.date + '. ' +
        (h.first ? 'Waiting list from ' + h.first + '.' : 'Coach C1, ' + h.seats.join(', ') + '.') +
        ' See My journeys on Safar. Made-up ticket only.');
      return reply({ ticket: view(ticket) });
    }
    if (action === 'GET /journeys') return reply({ tickets: tickets.map(view), hold: mine() ? person.hold : null });
    if (action === 'GET /ticket' || action === 'POST /cancel') {
      const ticket = tickets.find(t => t.ref === (method === 'GET' ? query.ref : body.ref));
      if (!ticket) stop(404, 'There is no ticket with that reference in this account.');
      const current = view(ticket);
      if (action === 'POST /cancel' && !current.cancelled) {
        if (!current.canCancel) stop(409, 'This train has left. It is too late to cancel.');
        if (body.refund !== current.refund) stop(409, 'The refund has changed. Check the amount again.');
        cancel(ticket, 'traveller');
      }
      return reply({ ticket: view(ticket) });
    }
    stop(404, 'That reservation service is unavailable.');
  }
};
