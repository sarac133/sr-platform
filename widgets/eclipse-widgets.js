// Eclipse widgets for the iPhone, run by the Scriptable app. Read only.
// Pick a widget by typing its name in Edit Widget > Parameter:
//   tasks, habits, meeting, pipeline, sales, calls, revenue, invoices, mrr, clients, fronts, day
// Every name works in small, medium and large. Lock Screen: tasks, habits, calls, meeting (never money).
// The secret key is asked for once and kept in the iPhone Keychain, never in this file.
const APP = 'https://saracramsay-os.netlify.app/';
const API = 'https://nufzfyifftrgypphrnlo.supabase.co/rest/v1/rpc/widget_data';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im51ZnpmeWlmZnRyZ3lwcGhybmxvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMwMjA4NzMsImV4cCI6MjEwODU5Njg3M30.zMx1Q1eGOXD7rjll6DU2l6qrafid3f-9AVUpUzzjOV8'; // public by design, same as in public/index.html
const KEY = 'eclipse_widget_key';

/* ===== NUMBERS: the same rules as the app. When a rule changes there, change it here. ===== */
/* MODEL START */
function model(D, T, now, tz) {
  const arr = (x) => (Array.isArray(x) ? x : Object.keys(x || {}).map((k) => x[k]));
  const pad = (n) => (n < 10 ? '0' : '') + n;
  const add = (d, n) => new Date(new Date(d + 'T00:00:00Z').getTime() + n * 864e5).toISOString().slice(0, 10);
  const wd = (d) => new Date(d + 'T00:00:00Z').getUTCDay();
  const mon = (d) => add(d, -((wd(d) + 6) % 7));
  const days = (a, b) => Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 864e5);
  const addM = (d, n) => { const t = new Date(Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1 + n, 1)), last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); t.setUTCDate(Math.min(+d.slice(8, 10), last)); return t.toISOString().slice(0, 10); };
  const inR = (d, r) => !!d && d >= r[0] && d <= r[1];
  const d10 = (x) => String(x || '').slice(0, 10);
  const me = D.me, ui = D.ui || {}, clients = D.clients || [], acct = D.acct || {}, team = D.team || [];
  const month = [T.slice(0, 7) + '-01', add(addM(T.slice(0, 7) + '-01', 1), -1)];
  const MM = {};

  /* ---- tasks ---- */
  const isRec = (t) => !!(t.repeat && t.repeat !== 'Does not repeat' && !t.milestone);
  const back = (t) => (t.done && t.next && t.next <= T ? Object.assign({}, t, { done: false, doneDay: '', date: t.next, deadline: '', next: '' }) : t);
  const due = (t) => (t.date && !t.done && isRec(t) && t.date < T ? T : t.date);
  const isLate = (t) => !isRec(t) && !t.done && ((t.deadline && t.deadline < T) || (t.date && t.date < T) || (t.rolled || 0) >= 2);
  const client = (id) => clients.filter((c) => c.id === id)[0];
  const FRONTS = { agency: 'Agency / Admin', sales: 'Sales', marketing: 'Marketing' };
  const frontName = (id) => ((ui.frontEdits || {})[id] || {}).name || FRONTS[id];
  const nameOf = (id) => { const c = client(id); if (c) return c.name || ''; if (FRONTS[id]) return frontName(id); const f = (ui.fronts || {})[id]; return (f && f.name) || ''; };
  const paused = (t) => { if (!isRec(t)) return false; const c = client(t.clientId); if (!c) return false; const pt = t.proj || c.type; return !!(ui.routPause || {})[pt === c.type ? c.id : c.id + ':' + pt]; };
  const allMine = () => {
    const ix = {}; (D.order || []).forEach((id, i) => { ix[id] = i; });
    return (D.mine || []).map(back).sort((a, b) => (ix[a.id] == null ? 1e9 : ix[a.id]) - (ix[b.id] == null ? 1e9 : ix[b.id]));
  };
  const today = () => allMine().filter((t) => { const c = client(t.clientId); return t.owner === me && !(c && c.ended && !t.winback) && (t.done || !paused(t)) && (due(t) || '9999') <= T && (!t.done || t.doneDay === T); });
  MM.tasks = () => {
    const list = today(), open = list.filter((t) => !t.done), late = (t) => !isRec(t) && t.date < T;
    const L = open.map((t, i) => ({ t, i, l: late(t) })).sort((a, b) => b.l - a.l || (a.l && a.t.date !== b.t.date ? (a.t.date < b.t.date ? -1 : 1) : a.i - b.i));
    return { open: open.length, done: list.length - open.length, late: open.filter(late).length, list: L.slice(0, 12).map((x) => ({ name: x.t.name, client: nameOf(x.t.clientId), late: x.l, date: x.t.date })) };
  };

  /* ---- sales ---- */
  const crm = D.crm || [], regions = (Array.isArray(D.regions) ? D.regions : [{ id: 'asia' }, { id: 'europe' }, { id: 'dubai' }]).map((r) => String(r.id));
  const stage = (l) => l.pipelineStage || l.dealStage || '';
  const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const callSum = (r, key) => { let n = 0; (D.calls || []).forEach((x) => { const wk = String(x.w).split('_')[1]; if (!/^\d{4}-\d{2}-\d{2}$/.test(wk || '')) return; DAYS.forEach((dn, i) => { const v = (x.v || {})[dn]; if (v && inR(add(wk, i), r)) n += +v[key] || 0; }); }); return n; };
  const nk = (l) => String(l.name || '').replace(/[\u200e\s]+/g, ' ').trim().toLowerCase();
  const att = (l) => { if (Array.isArray(l.attendance)) return l.attendance; const out = [], dts = l.cancelledDates || [], lc = l.rescheduleCount != null ? l.rescheduleCount || 0 : dts.length; for (let i = 0; i < lc; i++) out.push({ stage: 'discovery', outcome: 'cancelled', date: dts[i] || '' }); for (let i = 0; i < (l.noShowCount || 0); i++) out.push({ stage: 'discovery', outcome: 'noShow', date: '' }); return out; };
  /* page = as the Sales page counts it. Battlefronts leave out the 2 rules about proposal calls */
  const callRes = (l, page) => {
    const d = d10(l.pipelineDate), ev = att(l), disc = d10(l.discDate), st = stage(l), dd = disc || d;
    if (!(disc > T) && ((l.callOutcome === 'noShow' && !(page && l.outcomeStage === 'Sales Call Booked')) || ev.some((e) => e.stage !== 'sales' && e.outcome === 'noShow'))) return 'noShow';
    if (page && !(disc > T) && (l.outcomeStage === 'Sales Call Booked' || ev.some((e) => e.stage === 'sales'))) return 'held';
    if (disc && disc > T) return 'upcoming';
    if (st === 'Disc Call Booked' && d && d > T) return 'upcoming';
    if (st === 'Sales Call Booked' && dd && dd > T && l.callOutcome !== 'held') return 'upcoming';
    if (l.callOutcome === 'held') return 'held';
    if (l.callOutcome === 'cancelled') return 'pending';
    if (st === 'Disc Call Booked' || st === 'Cancelled / Re-book') return 'pending';
    if (['Sales Call Being Booked', 'Sales Call Booked', 'In Negotiation', 'Closed Won'].indexOf(st) > -1) return 'held';
    if (ev.some((e) => e.stage !== 'sales' && e.outcome === 'cancelled' && e.rebooked !== true)) return 'noShow';
    return st === 'Closed Lost' ? 'held' : 'pending';
  };
  const cards = () => { const seen = {}; return crm.filter((x) => { const l = x.l; if (x.g !== 'pipeline' && x.g !== 'recycle') return false; if (x.g === 'recycle' && !l.recycledFrom && !l.pipelineDate) return false; const id = nk(l) || l.id; if (id && seen[id]) return false; if (id) seen[id] = 1; return true; }).map((x) => x.l); };
  const LATE = ['Sales Call Booked', 'In Negotiation', 'Closed Won'];
  /* a sales month is whole weeks, Monday to Sunday: a week belongs to the month its Wednesday is in */
  const sMonth = (d) => add(mon(d), 2).slice(0, 7), sKey = sMonth(T);
  const sRange = [[-7, 0, 7].map((n) => mon(add(sKey + '-01', n))).filter((m) => sMonth(m) === sKey)[0], [-7, 0, 7].map((n) => add(mon(add(addM(sKey + '-01', 1), n)), 6)).filter((m) => sMonth(m) === sKey).pop()];
  /* the same 4 numbers as Sales > Overview for this month (cold calls and email together) */
  const overview = () => {
    let booked = 0, prop = 0, wins = 0; const r = [sKey + '-01', add(addM(sKey + '-01', 1), -1)];
    cards().forEach((l) => {
      const st = stage(l), intro = d10(l.discDate || l.pipelineDate), on = d10(l.discBookedOn);
      if (on || intro ? sMonth(on || intro) === sKey : (l.discMonth || l.pipelineMonth || '') === sKey) booked++;
      if (!inR(intro, r) || callRes(l, true) !== 'held') return;
      if (l.salesBookedOn || LATE.indexOf(st) > -1 || LATE.indexOf(l.lostStage || '') > -1 || att(l).some((e) => e.stage === 'sales') || l.outcomeStage === 'Sales Call Booked') prop++;
    });
    crm.forEach((x) => { const l = x.l; if ((x.g === 'pipeline' || x.g === 'recycle') && stage(l) === 'Closed Won' && (l.closedWonDate ? sMonth(d10(l.closedWonDate)) : l.pipelineDate ? sMonth(d10(l.pipelineDate)) : l.pipelineMonth || '') === sKey) wins++; });
    return { month: sKey, dials: callSum(sRange, 'callsMade'), booked, prop, won: wins };
  };
  const won = (r, money) => { let n = 0; const seen = {}; crm.forEach((x) => { const l = x.l; if (x.g !== 'pipeline' || stage(l) !== 'Closed Won' || !inR(d10(l.closedWonDate), r)) return; const id = String(l.name || l.id || '').toLowerCase().trim(); if (id && seen[id]) return; if (id) seen[id] = 1; n += money ? +l.value || 0 : 1; }); return n; };
  const held = (r) => { let h = 0, no = 0; cards().forEach((l) => { if (!inR(d10(l.discDate || l.pipelineDate), r)) return; const x = callRes(l); if (x === 'held') h++; else if (x === 'noShow') no++; }); return { h, no }; };
  const propCx = (l) => {
    if (stage(l) !== 'Cancelled / Re-book') return false;
    const s = (st) => st === 'Sales Call Booked' || st === 'Sales Call Being Booked' || st === 'In Negotiation';
    if (l.callOutcome === 'unknown' && l.outcomeStage) return s(l.outcomeStage);
    const ev = (Array.isArray(l.attendance) ? l.attendance : []).filter((e) => e.outcome === 'cancelled' || e.outcome === 'noShow'), last = ev[ev.length - 1];
    return last ? last.stage === 'sales' : s(l.outcomeStage);
  };
  const spOf = (n) => { const x = String(n || '').toLowerCase(); return x.charAt(0) === 'j' ? 'josh' : x; };
  const followUps = (n) => crm.filter((x) => {
    const l = x.l; if (String(l.person || 'Josh').toLowerCase() !== spOf(n) || l.notFit || l.calloutClosed || l.pb) return false;
    if (x.g === 'pipeline' && /^Closed (Won|Lost)$/.test(stage(l))) return false;
    const nx = d10(l[x.g === 'recycle' ? 'nextContactDate' : 'nextStepDate']); return !!nx && nx <= T;
  }).length;
  /* every open deal, like the board with All months */
  MM.pipeline = () => {
    const g = { intro: [0, 0], lost: [0, 0], booking: [0, 0], prop: [0, 0], neg: [0, 0] }, K = { 'Cancelled / Re-book': 'lost', 'Sales Call Being Booked': 'booking', 'Sales Call Booked': 'prop', 'In Negotiation': 'neg' };
    crm.forEach((x) => {
      const l = x.l, st = stage(l); if (x.g !== 'pipeline' || regions.indexOf(decodeURIComponent(x.r)) < 0 || st === 'Closed Won' || st === 'Closed Lost') return;
      const b = g[K[st] || 'intro']; b[0]++; if (K[st] === 'prop' || K[st] === 'neg' || propCx(l)) b[1] += +l.value || 0;
    });
    const s = (i) => Object.keys(g).reduce((a, k) => a + g[k][i], 0);
    return { g, deals: s(0), value: s(1) };
  };
  const nextCall = () => crm.filter((x) => x.g === 'pipeline' && ['Disc Call Booked', 'Sales Call Booked'].indexOf(stage(x.l)) > -1 && (d10(x.l.pipelineDate) > T || (d10(x.l.pipelineDate) === T && (!x.l.pipelineTime || x.l.pipelineTime >= now))))
    .map((x) => ({ name: x.l.name || 'Call', date: d10(x.l.pipelineDate), time: x.l.pipelineTime || '' })).sort((a, b) => (a.date + (a.time || '99') < b.date + (b.time || '99') ? -1 : 1))[0] || null;
  MM.sales = () => Object.assign(overview(), { next: nextCall() });
  MM.calls = () => {
    const all = D.plan || {}, ks = Object.keys(all).sort(), key = sKey, prior = ks.filter((k) => k <= key).pop() || ks[0], c = Object.assign({ vol: 60, per: 'day' }, (((all[key] || all[prior]) || {}).cold) || {});
    const work = wd(T) > 0 && wd(T) < 6;
    return { made: callSum([T, T], 'callsMade'), goal: work ? Math.round((+c.vol || 0) / (c.per === 'day' ? 1 : 5)) : 0, due: followUps(me) };
  };

  /* ---- habits ---- */
  const AUTO = { dials: 'callsMade', pickups: 'pickUps', owners: 'owners', booked: 'booked', cblog: 0, cbclear: 0, tasks: 0, report: 0, acc85: 0 }, CHECK = { cbclear: 1, tasks: 1, report: 1, acc85: 1 };
  const people = (h) => (h.who === 'me' ? [h.owner] : team);
  const start = (h) => { if (h.start) return h.start; const ms = /^h[0-9a-z]+$/.test(h.id || '') ? parseInt(h.id.slice(1), 36) : 0; return ms > 1.5e12 && ms < 4e12 ? new Date(ms).toISOString().slice(0, 10) : T; };
  const cad = (h) => (h.cad && h.cad.t ? h.cad : { t: 'days', days: h.days && h.days.length ? h.days : [1, 2, 3, 4, 5] });
  const hPaused = (h, d) => (h.pauses || []).some((p) => p[0] <= d && (!p[1] || d <= p[1]));
  const off = (d, n) => { const o = D.habitOff || {}, P = o.people || {}; return (o.team || []).indexOf(d) > -1 || (n !== '__team' ? (P[n] || []).indexOf(d) > -1 : Object.keys(P).some((k) => (P[k] || []).indexOf(d) > -1)); };
  const autoVal = (n, h, d) => {
    if (!(h.src in AUTO)) return null;
    if (h.src === 'tasks') { const L = D.tasks ? D.tasks.map(back).filter((t) => t.owner === n) : n === me && D.mine ? allMine() : null; if (d !== T || !L) return null; return L.filter((t) => due(t) && due(t) <= T && (!t.done || t.doneDay === T)).every((t) => t.done) ? 1 : 0; }
    if (h.src === 'report' || h.src === 'acc85') { const v = ((D.mreport || {})[n] || {})[d]; return v == null ? 0 : h.src === 'report' ? 1 : +v >= 85 ? 1 : 0; }
    if (h.src === 'cblog' || (h.src === 'cbclear' && d !== T)) { if (!D.cb) return null; const c = D.cb.filter((e) => e.person === spOf(n) && e.date === d).length; return h.src === 'cblog' ? c : c ? 1 : 0; }
    if (h.src === 'cbclear') return D.crm ? (followUps(n) ? 0 : 1) : null;
    const w = wd(d); if (!D.calls || w < 1 || w > 5) return null;
    const M = mon(d), keys = [spOf(n) + '_' + M, spOf(n) + '_' + add(M, -1)]; let v = 0;
    D.calls.forEach((x) => { if (keys.indexOf(x.w) > -1 && (x.v || {})[DAYS[w - 1]]) v += +x.v[DAYS[w - 1]][AUTO[h.src]] || 0; }); return v;
  };
  const val = (n, h, d) => { if (n === '__team') return team.reduce((s, x) => s + val(x, h, d), 0); if (h.kind === 'auto') { const a = autoVal(n, h, d); if (a != null) return a; } const m = ((D.ticks || {})[n] || {})[h.id]; return m && m[d] ? +m[d] || 0 : 0; };
  const goal = (h) => (h.kind === 'count' || (h.kind === 'auto' && !(h.src in AUTO && CHECK[h.src])) ? Math.max(1, +h.goal || 1) : 1);
  const slot = (h) => {
    const c = cad(h), st = start(h);
    if (c.t === 'week') { const d = mon(T); return { from: d < st ? st : d, to: add(d, 6), need: Math.max(1, +c.n || 1) }; }
    if (c.t === 'month') { const d = T.slice(0, 8) + '01'; return { from: d < st ? st : d, to: add(addM(d, 1), -1), need: Math.max(1, +c.n || 1) }; }
    const N = Math.max(1, +c.n || 1), nx = (x) => (c.u === 'm' ? addM(x, N) : add(x, c.u === 'w' ? 7 * N : N));
    let d = st; for (let i = 0; i < 4000 && nx(d) <= T; i++) d = nx(d); return { from: d, to: add(nx(d), -1), need: 1 };
  };
  MM.habits = () => {
    const wk = [0, 1, 2, 3, 4, 5, 6].map((i) => add(mon(T), i));
    const L = (D.habits || []).filter((h) => people(h).indexOf(me) > -1).map((h) => {
      const n = h.who === 'team' ? '__team' : me, c = cad(h), st = start(h), g = goal(h), did = (d) => val(n, h, d) >= g;
      const sched = (d) => c.t === 'days' && d >= st && (c.days || []).indexOf(wd(d)) > -1 && !hPaused(h, d) && !off(d, n);
      const isDue = !hPaused(h, T) && T >= st && (c.t !== 'days' || sched(T));
      let done = did(T), side = '';
      if (g > 1) side = val(n, h, T) + '/' + g;
      if (c.t !== 'days' && isDue) { const s = slot(h); let got = 0; for (let d = s.from; d <= s.to && d <= T; d = add(d, 1)) if (did(d)) got++; done = got >= s.need; if (s.need > 1) side = got + '/' + s.need; }
      return { name: h.name, due: isDue, done, side, week: wk.map((d) => (d <= T && (c.t !== 'days' || sched(d)) && did(d) ? 'y' : sched(d) ? (d < T ? 'n' : 'o') : '')) };
    });
    const D0 = L.filter((h) => h.due);
    return { due: D0.length, done: D0.filter((h) => h.done).length, today: D0.sort((a, b) => a.done - b.done), week: L.filter((h) => h.due || h.week.join('')), dow: (wd(T) + 6) % 7 };
  };

  /* ---- calendar ---- */
  const offMin = (z, ms) => { const P = {}; new Intl.DateTimeFormat('en-US', { timeZone: z, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' }).formatToParts(new Date(ms)).forEach((x) => { P[x.type] = x.value; }); return Math.round((Date.UTC(+P.year, +P.month - 1, +P.day, +P.hour, +P.minute, +P.second) - Math.floor(ms / 1000) * 1000) / 60000); };
  const conv = (date, time, z) => { try { if (!z || !tz || z === tz) return { date, time }; const g = Date.parse(date + 'T' + time + ':00Z'), t = g - offMin(z, g) * 60000, ms = g - offMin(z, t) * 60000, s = new Date(ms + offMin(tz, ms) * 60000).toISOString(); return { date: s.slice(0, 10), time: s.slice(11, 16) }; } catch (e) { return { date, time }; } };
  MM.meeting = () => {
    const L = (D.events || []).map((e) => { if (e.allDay || !e.start) return { name: e.title || 'Event', date: e.date, start: '', end: '' }; const s = conv(e.date, e.start, e.tz), f = e.end ? conv(e.date, e.end, e.tz) : null; return { name: e.title || 'Event', date: s.date, start: s.time, end: f ? (f.date === s.date ? f.time : '23:59') : '' }; }).filter((e) => e.date === T);
    const timed = L.filter((e) => e.start && (e.end || pad(Math.min(23, +e.start.slice(0, 2) + 1)) + e.start.slice(2)) > now).sort((a, b) => (a.start < b.start ? -1 : 1));
    return { list: timed.concat(L.filter((e) => !e.start)), had: L.length };
  };

  /* ---- money ---- */
  const billing = () => {
    const out = [];
    clients.forEach((c) => { const A = acct[c.id]; if (!A || !Array.isArray(A.payments)) return; const su = A.plan === 'setup'; let L = A.payments.filter((q) => (su ? q.setup : !q.setup)); if (su && !L.length && +A.setup > 0 && A.start) L = [{ id: 'su', date: A.start, amount: +A.setup, paid: !!A.setupPaid }]; L.forEach((q) => { const d = d10(q.date); if (+q.amount > 0 && d) out.push({ c, q, d }); }); });
    return out;
  };
  const paidIn = (m, pays) => {
    const bill = pays.filter((B) => B.d.slice(0, 7) === m), used = {}; let sum = 0;
    (D.income || []).forEach((x) => { if (!x.date || x.date.slice(0, 7) !== m) return; sum += +x.amt || 0; for (let i = 0; i < bill.length; i++) { const B = bill[i]; if (!used[i] && B.q.paid && B.c.id === x.client && Math.abs((+B.q.amount || 0) - (+x.amt || 0)) < 1) { used[i] = 1; break; } } });
    bill.forEach((B, i) => { if (!used[i] && B.q.paid) sum += +B.q.amount || 0; }); return sum;
  };
  MM.revenue = () => { const P = billing(), out = []; for (let i = 5; i >= 0; i--) { const m = addM(T.slice(0, 7) + '-01', -i).slice(0, 7), p = addM(m + '-01', -12).slice(0, 7); out.push({ m, cur: paidIn(m, P), prev: paidIn(p, P) }); } return { months: out }; };
  MM.invoices = () => { const L = billing().filter((B) => !B.q.paid).sort((a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0)).map((B) => ({ name: B.c.name, date: B.d, amt: +B.q.amount || 0, late: B.d < T ? days(B.d, T) : 0 })), soon = L.filter((x) => x.date <= add(T, 30)); return { list: L.slice(0, 10), soon: soon.reduce((a, x) => a + x.amt, 0), late: L.filter((x) => x.late).length }; };
  const ends = (c) => { const A = acct[c.id]; if ((A ? A.plan : c.plan) === 'setup') return ''; if (A && A.renewal) return A.renewal; if (c.renewTo) return c.renewTo; const st = (A && A.start) || c.start || ''; if (!st) return ''; const d = new Date(st + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + (parseInt((A && A.term) || c.term) || 3)); return d.toISOString().slice(0, 10); };
  const fee = (c) => (acct[c.id] ? +acct[c.id].retainer || 0 : +c.retainer || 0);
  /* as on Sales > Revenue: retainers of running clients (or this month's log), plus the average commission */
  MM.mrr = () => {
    const S = D.rev || {}, m = T.slice(0, 7), sn = arr(S.snaps).filter((x) => x && x.m).sort((a, b) => a.m.localeCompare(b.m)), log = sn.find((x) => x.m === m);
    const comm = sn.length ? sn.slice(-3).reduce((a, x) => a + (+x.comm || 0), 0) / Math.min(3, sn.length) : 0; let v = 0;
    if (log) v = +log.ret || 0; else clients.forEach((c) => { const f = c.ended ? 0 : fee(c); if (!f) return; const e = ends(c); if (e && e < T && !(c.life && c.life.stage === 'talks')) return; v += f; });
    return { now: Math.round(v + comm), goal: +S.goal || 50000 };
  };

  /* ---- clients ---- */
  MM.clients = () => {
    const ts = (D.tasks || []).map(back), live = clients.filter((c) => !c.ended), L = [];
    live.forEach((c) => {
      const over = ts.filter((x) => x.clientId === c.id && !x.done && !x.milestone && x.date && due(x) < T).length, A = acct[c.id];
      const pay = A && A.plan !== 'setup' ? (A.payments || []).filter((q) => !q.paid && q.date < T).length : 0, e = ends(c), dl = e ? days(T, e) : null, soon = dl != null && dl <= 45 && dl >= -3;
      if (pay || over || soon) L.push({ name: c.name, risk: !!(pay || over >= 3), why: pay ? (pay > 1 ? pay + ' payments late' : 'Payment late') : over ? over + (over > 1 ? ' tasks late' : ' task late') : dl < 0 ? 'Contract ended' : dl === 0 ? 'Ends today' : 'Ends in ' + dl + (dl === 1 ? ' day' : ' days') });
    });
    return { list: L.sort((a, b) => b.risk - a.risk), ok: live.length - L.length };
  };

  /* ---- battlefronts ---- */
  const seoNum = (c) => {
    const id = String(c.seoId || c.id || 'client').toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 40), B = (D.seo || {})[id + ':baseline'] || {}, K = (D.seo || {})[id + ':keywords'] || {};
    const num = (v) => { const t = String(v == null ? '' : v).replace(/[, ]/g, '').replace(/%$/, ''); return /^-?\d+(\.\d+)?$/.test(t) ? parseFloat(t) : null; }, blank = (v) => v == null || String(v).trim() === '';
    const bv = (k) => { const r = (B.rows || {})[k] || {}, v = ['m1', 'm2', 'm3', 'm6'].map((x) => r[x]).filter((x) => !blank(x)); return num(v.length ? v[v.length - 1] : r.v0); };
    const kr = (K.order || []).map((i) => (K.rows || {})[i]).filter((r) => r && !blank(r.keyword)), maps = kr.map((r) => num(r.gmb)).filter((v) => v !== null), L = ['m34', 'm35', 'm36'].map(bv).filter((v) => v !== null);
    return { sgbp: bv('m9'), stop3: bv('m6'), srev: bv('m22'), sleads: L.length ? L.reduce((a, b) => a + b, 0) : null, sgmb: maps.length ? maps.reduce((a, b) => a + b, 0) / maps.length : null,
      skw: kr.length ? kr.filter((r) => { const l = r.checks && r.checks.length ? r.checks[r.checks.length - 1] : null, x = num(r.pos != null ? r.pos : l && l.pos); return x !== null && x <= 3; }).length : null };
  };
  /* null = this widget cannot work it out */
  const tval = (t, F, M, ts) => {
    const k = t.kind, S = D.crm, r1 = (x) => Math.round((+x || 0) * 10) / 10;
    let r = month; const m = t.rm || 'month';
    if (m === 'week') r = [mon(T), add(mon(T), 6)]; else if (m === 'last') r = [add(T, -(Math.max(1, +t.rn || 30) - 1)), T]; else if (m === 'mission') r = [M.start || T, M.due || T]; else if (m === 'custom') r = [t.rf || T, t.rt || T];
    const F1 = { dials: 'callsMade', pickups: 'pickUps', owners: 'owners', booked: 'booked' }, paid = (A) => arr(A && A.payments).filter((x) => x.paid && inR(d10(x.date), r)).reduce((b, x) => b + (+x.amount || 0), 0), mineT = () => ts.filter((x) => x.clientId === F.id);
    if (!KINDS[k]) return +t.cur || 0;
    if (KINDS[k] === 'none') return null;
    if (F1[k]) return D.calls ? callSum(r, F1[k]) : null;
    if (k === 'won' || k === 'wonval') return S ? won(r, k === 'wonval') : null;
    if (k === 'held' || k === 'showrate') { if (!S) return null; const h = held(r); return k === 'held' ? h.h : h.h + h.no ? Math.round(h.h / (h.h + h.no) * 100) : 0; }
    if (k === 'proposals') return D.proposals ? D.proposals.filter((d) => inR(d10(d), r)).length : null;
    if (k === 'clients') return clients.length;
    if (KINDS[k] === 'acct' && !D.acct) return null;
    if (k === 'mrr') return clients.reduce((a, c) => a + fee(c), 0);
    if (k === 'revenue') return clients.reduce((a, c) => a + paid(acct[c.id]), 0);
    if (k === 'cpaid') return paid(acct[F.id]);
    if (k === 'cfee') return fee(F);
    if (k === 'tasksdone') return mineT().filter((x) => x.done && inR(x.doneDay, r)).length;
    if (k === 'copen') return mineT().filter((x) => !x.done).length;
    if (k === 'coverdue') return mineT().filter(isLate).length;
    if (KINDS[k] === 'seo') return r1(seoNum(F)[k]);
    const P = (D.periods || {})[F.id], O = (D.orgP || {})[F.id], o = O && O.length ? O[O.length - 1] : null; let L = null;
    if (P && P.length) { const i = P[P.length - 1], conv = i.clicks * i.cr / 100, rev = conv * i.close / 100 * i.avg; L = { conv, spend: i.spend, cpa: conv ? i.spend / conv : 0, clicks: i.clicks, roas: i.spend ? rev / i.spend : 0 }; }
    if (k === 'cleads') return L ? r1(L.conv) : o ? r1(o.leads) : 0;
    if (k === 'cai') return o ? r1(o.ai) : 0;
    if (!L) return 0;
    return k === 'croas' ? r1(L.roas) : Math.round({ cspend: L.spend, ccpl: L.cpa, cclicks: L.clicks }[k]);
  };
  const fronts = () => {
    const live = clients.filter((c) => !c.ended), hid = ui.frontsHidden || {}, G = D.goals || {}, BF = G.bf || {}, ms = arr(G.missions);
    const F0 = Object.keys(FRONTS).filter((k) => !hid[k]).map((k) => ({ id: k, name: frontName(k) })).concat(arr(ui.fronts)).filter((f) => !live.some((c) => c.id === f.id)).concat(live);
    return F0.map((F) => { let t = (BF[F.id] || {}).target; if (!BF[F.id]) { const m = ms.filter((x) => x.front === F.id && (x.targets || []).length)[0]; if (m) t = Object.assign({}, m.targets[0], { start: m.start || '', due: m.due || '' }); } return { F, t }; }).filter((x) => x.t);
  };
  MM.kinds = () => fronts().map((x) => x.t.kind);
  MM.fronts = () => {
    const ts = (D.tasks || []).map(back), pct = (a, b) => (b > 0 ? Math.max(0, Math.min(100, Math.round(a / b * 100))) : 0), rank = { bad: 0, warn: 1, ok: 2, none: 3 };
    return { list: fronts().map((x) => {
      const t = x.t, v0 = tval(t, x.F, t, ts); if (v0 == null) return { name: x.F.name, pc: null, st: 'none' };
      const v = +v0 || 0, g = +t.goal || 0, low = LOWER[t.kind] || (!KINDS[t.kind] && t.lower), pc = low ? (v <= 0 ? (g > 0 ? 100 : 0) : pct(g, v)) : pct(v, g);
      const d = t.due ? days(T, t.due) : null, el = t.start && t.due && t.due > t.start ? Math.max(0, Math.min(100, Math.round(days(t.start, T) / days(t.start, t.due) * 100))) : null;
      return { name: x.F.name, pc, st: pc >= 100 ? 'ok' : d != null && d < 0 ? 'bad' : el == null || pc + 10 >= el ? 'ok' : pc + 25 >= el ? 'warn' : 'bad' };
    }).sort((a, b) => rank[a.st] - rank[b.st]) };
  };
  return MM;
}
/* what a battlefront target counts -> the data it needs */
const KINDS = { dials: 'calls', pickups: 'calls', owners: 'calls', booked: 'calls', won: 'crm', wonval: 'crm', held: 'crm', showrate: 'crm', proposals: 'proposals', clients: 'clients', mrr: 'acct', revenue: 'acct', cpaid: 'acct', cfee: 'acct',
  tasksdone: 'tasks', copen: 'tasks', coverdue: 'tasks', cleads: 'results', cspend: 'results', ccpl: 'results', cclicks: 'results', croas: 'results', cai: 'results', sgbp: 'seo', stop3: 'seo', sgmb: 'seo', srev: 'seo', sleads: 'seo', skw: 'seo', replies: 'none', pos: 'none' };
const LOWER = { ccpl: 1, copen: 1, coverdue: 1, sgmb: 1 };
/* first request, then what the answer shows is still needed (automatic habits, battlefront targets) */
const NEEDS = { tasks: ['mine', 'clients'], habits: ['habits'], meeting: ['events'], pipeline: ['crm'], sales: ['crm', 'calls'], calls: ['calls', 'crm', 'plan'], revenue: ['clients', 'acct', 'income'], invoices: ['clients', 'acct'], mrr: ['clients', 'acct', 'rev'], clients: ['clients', 'acct', 'tasks'], fronts: ['goals', 'clients'], day: ['mine', 'clients', 'habits', 'crm', 'calls', 'plan', 'acct', 'income'] };
const PAGE = { pipeline: 'sales', sales: 'sales', calls: 'sales', mrr: 'sales', revenue: 'finance', invoices: 'finance', clients: 'clients' };
function more(name, D, kinds) {
  const out = {};
  if (name === 'habits' || name === 'day') (D.habits || []).forEach((h) => { if (h.kind === 'auto') ({ dials: ['calls'], pickups: ['calls'], owners: ['calls'], booked: ['calls'], cblog: ['cb'], cbclear: ['cb', 'crm'], tasks: [h.who === 'team' ? 'tasks' : 'mine'] }[h.src] || []).forEach((x) => { out[x] = 1; }); });
  if (name === 'fronts') kinds.forEach((k) => { const x = KINDS[k]; if (x && x !== 'none') out[x] = 1; });
  return Object.keys(out).filter((x) => NEEDS[name].indexOf(x) < 0);
}
/* what each widget keeps: only finished numbers, never the raw data */
function numbers(name, D, T, now, tz) {
  const M = model(D, T, now, tz), can = D.can || {};
  if (PAGE[name] && can[PAGE[name]] === false) return { no: 1 };
  if (name === 'mrr' && !D.acct) return { no: 1 };
  if (name !== 'day') return M[name]();
  return { tasks: M.tasks(), habits: M.habits(), rev: can.finance === false ? null : M.revenue().months[5].cur, pipe: can.sales === false ? null : M.pipeline().value, calls: can.sales === false ? null : M.calls() };
}
/* MODEL END */

/* ===== DATA ===== */
const pad = (n) => (n < 10 ? '0' : '') + n;
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const NOW = new Date(), today = iso(NOW), clock = pad(NOW.getHours()) + ':' + pad(NOW.getMinutes());
const files = FileManager.local();
const cacheOf = (name) => files.joinPath(files.documentsDirectory(), 'eclipse-' + name + '.json');

async function ask(want) {
  const r = new Request(API);
  r.method = 'POST';
  r.timeoutInterval = 12;
  r.headers = { apikey: ANON, Authorization: 'Bearer ' + ANON, 'Content-Type': 'application/json' };
  r.body = JSON.stringify({ k: Keychain.get(KEY), want: want });
  const t = await r.loadString();
  if (r.response.statusCode !== 200) throw new Error('status ' + r.response.statusCode);
  return JSON.parse(t);
}

/* gives { data, old } or { error }. Without internet it shows the last numbers from today. */
async function load(name) {
  if (!Keychain.contains(KEY)) return { error: 'Open Scriptable and run this script to add your key.' };
  let D;
  try {
    D = await ask(NEEDS[name]);
    if (D) {
      const tz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      const extra = more(name, D, name === 'fronts' ? model(D, today, clock, tz).kinds() : []);
      if (extra.length) Object.assign(D, await ask(extra));
      const data = numbers(name, D, today, clock, tz);
      files.writeString(cacheOf(name), JSON.stringify({ day: today, data: data }));
      return { data: data };
    }
  } catch (e) {
    try {
      const c = JSON.parse(files.readString(cacheOf(name)));
      if (c.day === today) return { data: c.data, old: true };
    } catch (x) {}
    return { error: D ? 'Could not work out the numbers. Tap to open Eclipse.' : 'No connection. Tap to open Eclipse.' };
  }
  Object.keys(NEEDS).forEach((n) => { if (files.fileExists(cacheOf(n))) files.remove(cacheOf(n)); });
  return { error: 'Key not accepted. Run the script in Scriptable to change it.' };
}

/* ===== DRAWING ===== */
const two = (light, dark) => Color.dynamic(new Color(light), new Color(dark));
const C = {
  bg: two('#FFFFFF', '#1C1C1E'), text: two('#000000', '#FFFFFF'), soft: two('#6C6C70', '#A1A1A8'), line: two('#E5E5EA', '#3A3A3C'), red: two('#D70015', '#FF6961'),
  blue: two('#007AFF', '#0A84FF'), green: two('#248A3D', '#30D158'), fill: two('#34C759', '#30D158'), orange: two('#FF9500', '#FF9F0A'), white: new Color('#FFFFFF')
};
const F = { s: (n) => Font.systemFont(n), b: (n) => Font.semiboldSystemFont(n), n: (n) => Font.boldSystemFont(n) };
const MON = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEK = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
const num = (v) => String(Math.round(+v || 0)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
const money = (v) => ((+v || 0) < 0 ? '-$' : '$') + num(Math.abs(+v || 0));
const many = (n, one, more) => num(n) + ' ' + (n === 1 ? one : more || one + 's');
const shortDay = (d) => +d.slice(8, 10) + ' ' + MON[+d.slice(5, 7) - 1];
const cut = (s, n) => (String(s).length > n ? String(s).slice(0, n - 1).trim() + '…' : String(s));
const PADDING = 16;
/* room inside the widget, from the size of this iPhone */
function room(family) {
  const s = Device.screenSize(), w = Math.min(s.width, s.height), i = w >= 428 ? 0 : w >= 414 ? 1 : w >= 390 ? 2 : 3;
  return (family === 'small' ? [170, 159, 158, 148][i] : [364, 348, 338, 321][i]) - 2 * PADDING;
}

function text(box, value, font, color) {
  const t = box.addText(String(value));
  t.font = font; t.textColor = color || C.text; t.lineLimit = 1;
  return t;
}
function big(box, value, size) { const t = text(box, value, F.n(size || 27)); t.minimumScaleFactor = 0.5; return t; }
function row(box, gap) { const s = box.addStack(); s.centerAlignContent(); if (gap) s.spacing = gap; return s; }
function col(box, w, h) { const s = box.addStack(); s.layoutVertically(); if (w) s.size = new Size(w, h || 0); return s; }
/* a coloured block. Blocks, not pictures, so they follow light and dark by themselves */
function block(box, w, h, color, r) { const s = box.addStack(); s.size = new Size(w, h); s.backgroundColor = color; s.cornerRadius = r; s.addSpacer(); return s; }
/* parts = [[share 0 to 1, colour]] */
function bar(box, w, parts) {
  const t = box.addStack(); t.size = new Size(w, 6); t.backgroundColor = C.line; t.cornerRadius = 3; t.spacing = 2;
  parts.filter((p) => p[0] > 0).forEach((p) => block(t, Math.max(3, Math.min(w, Math.round(w * p[0]) - (parts.length > 1 ? 1 : 0))), 6, p[1], 3));
  t.addSpacer();
}
function icon(box, name, size, color) { const i = box.addImage(SFSymbol.named(name).image); i.imageSize = new Size(size, size); i.tintColor = color; return i; }
function head(w, title, color, side, old, soft) {
  const h = row(w);
  text(h, title, F.b(15), color);
  h.addSpacer();
  if (old) { text(h, 'Offline', F.s(12), C.soft); if (side !== '') h.addSpacer(8); }
  if (side !== '') text(h, side, soft ? F.s(12) : F.b(15), soft ? C.soft : C.text);
}
function line(box, left, right, rightColor, icn, icnColor) {
  const r = row(box);
  if (icn) { icon(r, icn, 15, icnColor || C.soft); r.addSpacer(8); }
  text(r, left, F.s(13));
  r.addSpacer();
  if (right) { r.addSpacer(8); text(r, right, F.s(12), rightColor || C.soft); }
  return r;
}
function empty(w, title, sub) { w.addSpacer(); text(w, title, F.b(17)).minimumScaleFactor = 0.7; if (sub) text(w, sub, F.s(13), C.soft).minimumScaleFactor = 0.8; w.addSpacer(); }
const rows = (family, n) => (family === 'large' ? n : 4);
const dueText = (t) => { if (!t.late) return cut(t.client || '', 18); const y = new Date(NOW); y.setDate(y.getDate() - 1); return t.date === iso(y) ? 'Yesterday' : shortDay(t.date); };
function taskRows(w, list, n, small) { list.slice(0, n).forEach((t, i) => { w.addSpacer(i ? 8 : 7); line(w, t.name || 'Task', small ? '' : dueText(t), t.late ? C.red : C.soft, 'circle', small && t.late ? C.red : C.soft); }); }
const habitLine = (box, h) => line(box, h.name, h.done ? '' : h.side, C.soft, h.done ? 'checkmark.circle.fill' : 'circle', h.done ? C.fill : C.soft);
const change = (a, b, m) => { if (!b) return ['', C.soft]; const p = Math.round((a - b) / Math.abs(b) * 100); return [(p > 0 ? '+' : '') + p + '% vs ' + m, p < 0 ? C.red : p ? C.green : C.soft]; };
const mName = (m) => MON[+m.slice(5, 7) - 1];

const DRAW = {
  tasks(w, d, f, W, old) {
    head(w, 'Today', C.blue, d.open, old);
    if (!d.list.length) return empty(w, d.done ? 'All done' : 'Nothing due', d.done ? d.done + ' done today' : 'Your day is clear');
    taskRows(w, d.list, rows(f, 11), f === 'small'); w.addSpacer();
  },
  habits(w, d, f, W, old) {
    if (f === 'small') {
      head(w, 'Habits', C.green, old ? '' : d.done + '/' + d.due, old);
      if (!d.due) return empty(w, 'None today');
      d.today.slice(0, 4).forEach((h, i) => { w.addSpacer(i ? 8 : 7); habitLine(w, h); });
      return w.addSpacer();
    }
    const cell = 18, gap = 8, name = W - 7 * (cell + gap), top = row(w), L = d.week.slice(0, f === 'large' ? 11 : 4);
    const n = row(top); n.size = new Size(name, 18); text(n, old ? 'Offline' : 'Habits', F.b(15), old ? C.soft : C.green); n.addSpacer();
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((x, i) => { top.addSpacer(gap); const c = row(top); c.size = new Size(cell, 18); c.addSpacer(); text(c, x, i === d.dow ? F.b(11) : F.s(11), i === d.dow ? C.text : C.soft); c.addSpacer(); });
    if (!L.length) return empty(w, 'No habits yet', 'Add one in Eclipse');
    L.forEach((h) => {
      w.addSpacer(8);
      const r = row(w), a = row(r); a.size = new Size(name, 18); text(a, h.name, F.s(13)); a.addSpacer();
      h.week.forEach((x) => { r.addSpacer(gap); const c = row(r); c.size = new Size(cell, 18); c.addSpacer(); if (x) { block(c, 16, 16, x === 'y' ? C.fill : C.line, 8); c.addSpacer(); } });
    });
    w.addSpacer();
  },
  meeting(w, d, f, W, old) {
    const L = d.list, when = (e) => (e.start ? e.start + (e.end ? ' to ' + e.end : '') : 'All day');
    const date = (b) => { text(b, WEEK[NOW.getDay()], F.b(12), C.red); text(b, NOW.getDate(), F.s(34)); };
    const event = (b, e) => { const r = row(b, 8); block(r, 3, 32, C.blue, 1.5); const c = col(r); text(c, e.name, F.b(13)); text(c, when(e), F.s(12), C.soft); r.addSpacer(); };
    const none = d.had ? 'No more today' : 'No events today';
    if (f === 'small') {
      date(w); w.addSpacer();
      if (L.length) event(w, L[0]); else text(w, none, F.s(13), C.soft);
      if (L.length > 1 || old) { w.addSpacer(7); text(w, old ? 'Offline, may be old' : L.length - 1 + ' more today', F.s(12), C.soft); }
      return;
    }
    const r = w.addStack(), a = col(r, 96); date(a); a.addSpacer(); if (old) text(a, 'Offline', F.s(12), C.soft);
    r.addSpacer(8);
    const b = col(r); if (!L.length) text(b, none, F.s(13), C.soft);
    L.slice(0, f === 'large' ? 7 : 3).forEach((e, i) => { if (i) b.addSpacer(11); event(b, e); });
    r.addSpacer(); w.addSpacer();
  },
  pipeline(w, d, f, W, old) {
    const g = d.g;
    if (f === 'small') {
      text(w, old ? 'Pipeline, offline' : 'Pipeline value', F.s(12), C.soft); w.addSpacer(3);
      big(w, money(d.value)); text(w, many(d.deals, 'deal'), F.s(12), C.soft); w.addSpacer();
      const rest = d.value - g.neg[1];
      bar(w, W, d.value ? [[rest / d.value, C.blue], [g.neg[1] / d.value, C.orange]] : []); w.addSpacer(6);
      return text(w, g.neg[0] + ' in negotiation', F.s(12), C.soft);
    }
    head(w, 'Pipeline', C.text, money(d.value), old);
    const all = [['Intro call booked', g.intro, C.soft], ['No-show or cancelled', g.lost, C.soft], ['Booking proposal call', g.booking, C.soft], ['Proposal call booked', g.prop, C.blue], ['In negotiation', g.neg, C.orange]];
    (f === 'large' ? all : [all[0], all[3], all[4]]).forEach((s) => {
      w.addSpacer(); line(w, s[0], many(s[1][0], 'deal') + (s[1][1] ? ', ' + money(s[1][1]) : '')); w.addSpacer(3);
      bar(w, W, [[d.deals ? s[1][0] / d.deals : 0, s[2]]]);
    });
    if (f === 'large') w.addSpacer();
  },
  sales(w, d, f, W, old) {
    const Q = [['Dials', d.dials], ['Booked', d.booked], ['Proposals', d.prop], ['Won', d.won]], small = f === 'small';
    head(w, small ? 'Sales, ' + mName(d.month) : 'Sales this month', C.text, small ? '' : MONTHS[+d.month.slice(5, 7) - 1], old && !small, true);
    const four = (list, cw) => { const r = w.addStack(); list.forEach((q) => { const c = col(r, cw, 44); const t = text(c, num(q[1]), F.n(22), q[0] === 'Won' && q[1] ? C.green : C.text); t.minimumScaleFactor = 0.6; text(c, q[0], F.s(12), C.soft); c.addSpacer(); }); r.addSpacer(); };
    if (small) { w.addSpacer(); four(Q.slice(0, 2), W / 2); w.addSpacer(6); four(Q.slice(2), W / 2); return; }
    w.addSpacer(10); four(Q, W / 4); w.addSpacer(f === 'large' ? 14 : null);
    if (d.next) line(w, 'Next: ' + d.next.name, (d.next.date === today ? '' : shortDay(d.next.date) + (d.next.time ? ', ' : '')) + (d.next.time || (d.next.date === today ? 'Today' : '')), C.soft, 'phone.fill', C.fill);
    else text(w, 'No calls coming up', F.s(13), C.soft);
    if (f === 'large') w.addSpacer();
  },
  calls(w, d, f, W, old) {
    const h = row(w); text(h, 'Calls today', F.b(15)); h.addSpacer(); icon(h, 'phone.fill', 16, C.fill); w.addSpacer(6);
    const r = w.addStack(); r.bottomAlignContent(); big(r, num(d.made)); if (d.goal) { r.addSpacer(4); text(r, 'of ' + num(d.goal), F.s(15), C.soft); }
    w.addSpacer(7); if (d.goal) bar(w, W, [[Math.min(1, d.made / d.goal), C.fill]]); w.addSpacer();
    text(w, old ? 'Offline, may be old' : d.due ? many(d.due, 'follow-up') + ' due' : 'No follow-ups due', F.s(12), C.soft);
  },
  revenue(w, d, f, W, old) {
    const M = d.months, a = M[5], b = M[4], ch = change(a.cur, b.cur, mName(b.m));
    if (f === 'small') {
      text(w, 'Revenue, ' + mName(a.m), F.s(12), C.soft); w.addSpacer(3); big(w, money(a.cur));
      if (old || ch[0]) text(w, old ? 'Offline, may be old' : ch[0], old ? F.s(12) : F.b(12), old ? C.soft : ch[1]);
      w.addSpacer(); const i = w.addImage(spark(M.map((x) => x.cur), W, 44)); i.imageSize = new Size(W, 44); return;
    }
    const h = row(w); text(h, 'Revenue in ' + MONTHS[+a.m.slice(5, 7) - 1], F.s(12), C.soft); h.addSpacer(); text(h, old ? 'Offline' : ch[0], F.b(12), old ? C.soft : ch[1]);
    big(w, money(a.cur)); w.addSpacer();
    const tall = f === 'large' ? 210 : 52, top = Math.max.apply(null, M.map((x) => Math.max(x.cur, x.prev)).concat(1)), r = w.addStack(), px = (v) => Math.max(2, Math.round(Math.max(0, v) / top * tall));
    M.forEach((x, i) => {
      if (i) r.addSpacer();
      const c = col(r, 31, tall + 18), p = c.addStack(); p.size = new Size(31, tall); p.bottomAlignContent();
      p.addSpacer(); block(p, 12, px(x.prev), C.line, 3); p.addSpacer(3); block(p, 12, px(x.cur), C.fill, 3); p.addSpacer();
      c.addSpacer(3); const l = row(c); l.addSpacer(); text(l, mName(x.m), F.s(11), C.soft); l.addSpacer();
    });
  },
  invoices(w, d, f, W, old) {
    if (f === 'small') {
      text(w, 'To come, 30 days', F.s(12), C.soft); w.addSpacer(3); big(w, money(d.soon)); w.addSpacer();
      if (d.list[0]) { text(w, d.list[0].name, F.b(13)); text(w, d.list[0].late ? many(d.list[0].late, 'day') + ' late' : shortDay(d.list[0].date), F.s(12), d.list[0].late ? C.red : C.soft); } else text(w, 'Nothing unpaid', F.s(12), C.soft);
      return;
    }
    head(w, 'Invoices', C.text, d.list.length ? money(d.soon) + ' in 30 days' : '', old, true);
    if (!d.list.length) return empty(w, 'Nothing unpaid');
    d.list.slice(0, f === 'large' ? 10 : 3).forEach((x, i) => { w.addSpacer(i ? 11 : 10); const r = line(w, cut(x.name, 22), x.late ? many(x.late, 'day') + ' late' : shortDay(x.date), x.late ? C.red : C.soft); r.addSpacer(8); text(r, money(x.amt), F.b(13)); });
    w.addSpacer();
  },
  mrr(w, d, f, W, old) {
    const p = d.goal ? d.now / d.goal : 0;
    text(w, old ? 'Recurring, offline' : 'Monthly recurring', F.s(12), C.soft); w.addSpacer(3); big(w, money(d.now)); w.addSpacer();
    bar(w, W, [[Math.min(1, p), C.fill]]); w.addSpacer(6);
    const r = row(w); text(r, Math.round(p * 100) + '%', F.s(12), C.soft); r.addSpacer(); text(r, 'Goal ' + money(d.goal), F.s(12), C.soft).minimumScaleFactor = 0.7;
  },
  clients(w, d, f, W, old) {
    head(w, 'Clients', C.text, '', old);
    if (!d.list.length) return empty(w, 'All on track', many(d.ok, 'client'));
    const small = f === 'small', n = small ? 2 : f === 'large' ? 10 : 3;
    d.list.slice(0, n).forEach((c) => { w.addSpacer(f === 'large' ? 12 : null); if (small) { text(w, c.name, F.b(13)); text(w, c.why, F.s(12), c.risk ? C.red : C.soft); } else line(w, c.name, c.why, c.risk ? C.red : C.soft); });
    w.addSpacer(); text(w, (d.list.length > n ? d.list.length - n + ' more, ' : '') + d.ok + ' on track', F.s(12), C.soft);
  },
  fronts(w, d, f, W, old) {
    head(w, 'Battlefronts', C.text, '', old && f !== 'small');
    if (!d.list.length) return empty(w, 'No targets yet', 'Add one in Eclipse');
    d.list.slice(0, f === 'large' ? 8 : 3).forEach((x) => { w.addSpacer(f === 'large' ? 13 : null); line(w, x.name, x.pc == null ? 'Open app' : x.pc + '%', x.st === 'bad' ? C.red : C.soft); w.addSpacer(3); bar(w, W, [[(x.pc || 0) / 100, x.st === 'bad' ? C.red : x.st === 'warn' ? C.orange : x.pc >= 100 ? C.fill : C.blue]]); });
    if (f === 'large') w.addSpacer();
  },
  day(w, d, f, W, old) {
    const N = []; if (d.rev != null) N.push(['Revenue', money(d.rev)]); if (d.pipe != null) N.push(['Pipeline', money(d.pipe)]); if (d.calls) N.push(['Calls', d.calls.made + (d.calls.goal ? '/' + d.calls.goal : '')]);
    const left = d.tasks.open ? many(d.tasks.open, 'task') + ' left' : 'No tasks left';
    if (f === 'small') { text(w, WEEK[NOW.getDay()] + ' ' + NOW.getDate(), F.b(15)); w.addSpacer(2); text(w, old ? 'Offline, may be old' : left, F.s(12), C.soft); N.concat([['Habits', d.habits.done + '/' + d.habits.due]]).slice(-4).forEach((q) => { w.addSpacer(); const r = row(w); text(r, q[0], F.s(12), C.soft); r.addSpacer(); text(r, q[1], F.b(13)); }); return; }
    head(w, WEEK[NOW.getDay()] + ' ' + NOW.getDate() + ' ' + MON[NOW.getMonth()], C.text, old ? 'Offline' : left, false, true);
    if (N.length) { w.addSpacer(10); const r = w.addStack(); N.forEach((q) => { const c = col(r, W / 3, 40); text(c, q[1], F.n(19)).minimumScaleFactor = 0.6; text(c, q[0], F.s(12), C.soft); c.addSpacer(); }); r.addSpacer(); }
    if (f !== 'large') { taskRows(w, d.tasks.list, N.length ? 2 : 4); return w.addSpacer(); }
    w.addSpacer(12); text(w, 'Tasks', F.b(13), C.blue);
    if (d.tasks.list.length) taskRows(w, d.tasks.list, N.length ? 4 : 5); else { w.addSpacer(7); text(w, d.tasks.done ? 'All done' : 'Nothing due', F.s(13), C.soft); }
    w.addSpacer(12); text(w, d.habits.due ? 'Habits, ' + d.habits.done + ' of ' + d.habits.due : 'No habits today', F.b(13), C.green);
    const H = d.habits.today.slice(0, 6);
    for (let i = 0; i < H.length; i += 2) { w.addSpacer(8); const r = w.addStack(); [H[i], H[i + 1]].forEach((h, j) => { if (j) r.addSpacer(12); const c = row(r); c.size = new Size((W - 12) / 2, 17); if (h) habitLine(c, h); else c.addSpacer(); }); }
    w.addSpacer();
  }
};

/* the small revenue line */
function spark(v, W, H) {
  const c = new DrawContext(), top = Math.max.apply(null, v), low = Math.min.apply(null, v), at = (x, i) => new Point(4 + i * (W - 8) / (v.length - 1), top === low ? H / 2 : 5 + (top - x) / (top - low) * (H - 10));
  c.size = new Size(W, H); c.opaque = false; c.respectScreenScale = true;
  const p = new Path(), e = at(v[v.length - 1], v.length - 1), green = new Color('#34C759');
  v.forEach((x, i) => (i ? p.addLine(at(x, i)) : p.move(at(x, i))));
  c.addPath(p); c.setStrokeColor(green); c.setLineWidth(2.5); c.strokePath();
  c.setFillColor(green); c.fillEllipse(new Rect(e.x - 3.5, e.y - 3.5, 7, 7));
  return c.getImage();
}

/* Lock Screen: 1 colour, the iPhone tints it */
function ring(p, value, label) {
  const S = 66, c = new DrawContext(), arc = (to, a) => { const path = new Path(); for (let i = 0; i <= 90; i++) { const t = -Math.PI / 2 + 2 * Math.PI * to * i / 90, q = new Point(S / 2 + 29 * Math.cos(t), S / 2 + 29 * Math.sin(t)); if (i) path.addLine(q); else path.move(q); } c.addPath(path); c.setStrokeColor(new Color('#FFFFFF', a)); c.setLineWidth(6); c.strokePath(); };
  c.size = new Size(S, S); c.opaque = false; c.respectScreenScale = true;
  arc(1, 0.3); if (p > 0) arc(Math.min(1, p), 1);
  c.setTextAlignedCenter(); c.setTextColor(C.white);
  c.setFont(F.b(String(value).length > 3 ? 15 : 20)); c.drawTextInRect(String(value), new Rect(6, String(value).length > 3 ? 19 : 15, S - 12, 25));
  c.setFont(F.s(11)); c.drawTextInRect(label, new Rect(6, 37, S - 12, 15));
  return c.getImage();
}
function lock(w, name, d, family) {
  const e = name === 'meeting' ? d.list[0] : null;
  const L = {
    tasks: () => ({ p: d.open + d.done ? d.done / (d.open + d.done) : 1, v: d.open, u: d.open === 1 ? 'task' : 'tasks', t: d.open ? d.open + ' left today' : d.done ? 'All done' : 'Nothing due', l: d.list.slice(0, 2).map((x) => x.name) }),
    habits: () => { const left = d.today.filter((h) => !h.done); return { p: d.due ? d.done / d.due : 1, v: d.done + '/' + d.due, u: 'habits', t: 'Habits', l: d.due ? [d.done + ' of ' + d.due + ' done'].concat(left.length ? [left[0].name + ' left'] : []) : ['None today'] }; },
    calls: () => ({ p: d.goal ? d.made / d.goal : 0, v: d.made, u: 'calls', t: d.made + (d.goal ? ' of ' + d.goal : '') + ' calls', l: [d.due ? many(d.due, 'follow-up') + ' due' : 'No follow-ups due'] }),
    meeting: () => ({ p: 0, v: e ? e.start || 'Day' : '–', u: 'next', t: e ? e.name : 'No more events', l: e ? [e.start ? e.start + (e.end ? ' to ' + e.end : '') : 'All day'] : [] })
  }[name]();
  if (family === 'accessoryInline') return text(w, name === 'habits' ? L.v + ' habits' : name === 'meeting' && e && e.start ? e.start + ' ' + e.name : L.t, F.s(13), C.white);
  if (family === 'accessoryCircular') { const i = w.addImage(ring(L.p, L.v, L.u)); i.centerAlignImage(); return; }
  text(w, L.t, F.b(14), C.white); L.l.forEach((x) => text(w, x, F.s(13), C.white));
}

const LOCK = ['tasks', 'habits', 'calls', 'meeting'];
const NAMES = { tasks: 'Tasks', habits: 'Habits', meeting: 'Next meeting', pipeline: 'Pipeline', sales: 'Sales numbers', calls: 'Calls today', revenue: 'Revenue', invoices: 'Unpaid invoices', mrr: 'MRR goal', clients: 'Clients', fronts: 'Battlefronts', day: 'My day' };

async function build(name, family) {
  const w = new ListWidget(), onLock = /^accessory/.test(family), next = new Date(Date.now() + 15 * 60000), midnight = new Date();
  midnight.setHours(24, 0, 30, 0);
  w.refreshAfterDate = next < midnight ? next : midnight; // the iPhone decides the real moment
  w.url = APP + (PAGE[name] === 'sales' ? '?screen=sales' : '');
  if (!onLock) { w.backgroundColor = C.bg; w.setPadding(PADDING, PADDING, PADDING, PADDING); }
  const say = (t) => { if (family === 'accessoryCircular' || family === 'accessoryInline') { text(w, 'Eclipse', F.s(11), C.white).minimumScaleFactor = 0.6; return w; } text(w, 'Eclipse', F.b(onLock ? 13 : 15), onLock ? C.white : C.text); if (!onLock) w.addSpacer(6); text(w, t, F.s(12), onLock ? C.white : C.soft).lineLimit = onLock ? 2 : 6; if (!onLock) w.addSpacer(); return w; };
  if (!NEEDS[name]) return say('No widget called "' + cut(name, 20) + '". Use: ' + Object.keys(NEEDS).join(', '));
  if (onLock && LOCK.indexOf(name) < 0) return say('Lock Screen: ' + LOCK.join(', '));
  const s = await load(name);
  if (s.error) return say(s.error);
  if (s.data.no) return say('Your role cannot see this page.');
  if (onLock) lock(w, name, s.data, family); else DRAW[name](w, s.data, family || 'medium', room(family), s.old);
  return w;
}

async function askKey() {
  const a = new Alert();
  a.title = 'Eclipse key';
  a.message = 'Paste the key from Supabase. It stays on this iPhone.';
  a.addSecureTextField('Key', '');
  a.addAction('Save'); a.addCancelAction('Cancel');
  if ((await a.presentAlert()) !== 0) return;
  const v = a.textFieldValue(0).trim();
  if (v) Keychain.set(KEY, v);
}

if (config.runsInWidget || config.runsInAccessoryWidget) Script.setWidget(await build(String(args.widgetParameter || 'tasks').trim().toLowerCase(), config.widgetFamily));
else {
  if (!Keychain.contains(KEY)) await askKey();
  const m = new Alert(), names = Object.keys(NAMES);
  m.title = 'Eclipse widgets';
  m.message = 'See one here. On the Home Screen, type its name in Parameter.';
  names.forEach((n) => m.addAction(NAMES[n] + ' (' + n + ')'));
  m.addAction('Change key'); m.addCancelAction('Close');
  const n = await m.presentSheet();
  if (n === names.length) await askKey();
  else if (n >= 0) {
    const z = new Alert(); z.title = NAMES[names[n]];
    ['Small', 'Medium', 'Large'].forEach((x) => z.addAction(x)); z.addCancelAction('Close');
    const i = await z.presentSheet();
    if (i >= 0) { const w = await build(names[n], ['small', 'medium', 'large'][i]); await w[['presentSmall', 'presentMedium', 'presentLarge'][i]](); }
  }
}
Script.complete();
