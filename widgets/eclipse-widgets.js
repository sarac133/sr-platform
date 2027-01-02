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
  const paidIn = (m, pays, r) => {
    const ok = (d) => !r || inR(d10(d), r);
    const bill = pays.filter((B) => B.d.slice(0, 7) === m), used = {}; let sum = 0;
    (D.income || []).forEach((x) => { if (!x.date || x.date.slice(0, 7) !== m) return; if (ok(x.date)) sum += +x.amt || 0; for (let i = 0; i < bill.length; i++) { const B = bill[i]; if (!used[i] && B.q.paid && B.c.id === x.client && Math.abs((+B.q.amount || 0) - (+x.amt || 0)) < 1) { used[i] = 1; break; } } });
    bill.forEach((B, i) => { if (!used[i] && B.q.paid && ok(B.d)) sum += +B.q.amount || 0; }); return sum;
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
    if (k === 'revenue') { const P = billing(); let s = 0, d = r[0].slice(0, 7) + '-01'; for (let i = 0; d <= r[1] && i < 120; i++) { s += paidIn(d.slice(0, 7), P, r); d = addM(d, 1); } return s; }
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
  if (name === 'fronts') kinds.forEach((k) => { const x = KINDS[k]; if (x && x !== 'none') out[x] = 1; if (k === 'revenue') out.income = 1; });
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
/* always dark glass, day and night. Red only means late or behind, green only means a habit is done */
const C = {
  text: new Color('#F0F0EE'), soft: new Color('#B9B9BE'), line: new Color('#57575D'), fill: new Color('#E6E6E4'), red: new Color('#FF8079'), green: new Color('#5DB98B'), white: new Color('#FFFFFF')
};
/* the grey sheen: a bright top left corner that gets darker towards the bottom */
function glass() {
  const g = new LinearGradient();
  g.colors = ['#5C5C62', '#48484D', '#2C2C30', '#202023'].map((x) => new Color(x));
  g.locations = [0, 0.06, 0.48, 1];
  g.startPoint = new Point(0.2, 0); g.endPoint = new Point(0.8, 1);
  return g;
}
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
/* a coloured block */
function block(box, w, h, color, r) { const s = box.addStack(); s.size = new Size(w, h); s.backgroundColor = color; s.cornerRadius = r; s.addSpacer(); return s; }
function icon(box, name, size, color) { const i = box.addImage(SFSymbol.named(name).image); i.imageSize = new Size(size, size); i.tintColor = color; return i; }
/* a quiet label with 1 big number under it */
function stat(w, label, value, old) { text(w, old ? label + ', offline' : label, F.s(12), C.soft).minimumScaleFactor = 0.8; w.addSpacer(3); big(w, value); }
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
/* ===== OBJECTS: small 3D things, drawn from the numbers ===== */
function canvas(w, h) { const c = new DrawContext(); c.size = new Size(w, h); c.opaque = false; c.respectScreenScale = true; return c; }
function mix(a, b, t) { const n = (h, i) => parseInt(h.slice(i, i + 2), 16); return '#' + [1, 3, 5].map((i) => Math.round(n(a, i) + (n(b, i) - n(a, i)) * t).toString(16).padStart(2, '0')).join(''); }
function put(box, img, w, h, r) { const i = box.addImage(img); i.imageSize = new Size(w, h); if (r) i.cornerRadius = r; return i; }
function rounded(c, x, y, w, h, r, color, edge) {
  const p = new Path(); p.addRoundedRect(new Rect(x, y, w, h), r, r); c.addPath(p);
  if (edge) { c.setStrokeColor(color); c.setLineWidth(edge); c.strokePath(); } else { c.setFillColor(color); c.fillPath(); }
}
/* a raised plate, lighter at the top. Scriptable cannot draw a gradient, so it is made of 1 point lines */
function slab(c, x, y, w, h, r, top, low, edge) {
  rounded(c, x, y, w, h, r, new Color(mix(top, low, 0.5)));
  for (let i = 0; i < h - 1; i++) {
    const k = Math.min(i, h - 1 - i), d = k < r ? r - Math.sqrt(r * r - (r - k) * (r - k)) + 0.6 : 0.4;
    if (w > 2 * d) { c.setFillColor(new Color(mix(top, low, i / h))); c.fillRect(new Rect(x + d, y + i, w - 2 * d, Math.min(1.5, h - 1 - i))); }
  }
  if (edge) rounded(c, x + 0.5, y + 0.5, w - 1, h - 1, r, new Color('#FFFFFF', edge), 1);
}
/* a stack with a plate behind it, and up to 2 more plates showing at the top */
function plate(box, w, h, behind, pad) {
  const c = canvas(w, h), up = 9 * behind, p = pad || 14, s = box.addStack();
  if (behind > 1) slab(c, 18, 0, w - 36, 40, 12, '#46464B', '#333337', 0.1);
  if (behind) slab(c, 9, up - 9, w - 18, 40, 13, '#58585E', '#3C3C41', 0.13);
  slab(c, 0, up, w, h - up, 14, '#6A6A71', '#3A3A3E', 0.18);
  s.layoutVertically(); s.size = new Size(w, h); s.backgroundImage = c.getImage(); s.setPadding(up + (pad || 11), p, pad || 11, p);
  return s;
}
/* a plate with a value and its label */
function key(box, w, h, label, value) {
  const s = plate(box, w, h, 0, 7); s.setPadding(7, 3, 7, 3); s.addSpacer();
  let r = row(s); r.addSpacer(); text(r, value, F.n(h > 60 ? 24 : 19)).minimumScaleFactor = 0.5; r.addSpacer();
  r = row(s); r.addSpacer(); text(r, label, F.s(11), C.soft).minimumScaleFactor = 0.7; r.addSpacer(); s.addSpacer();
}
const BEAD = { green: ['#D2F6E3', '#5DB98B', '#28684A'], grey: ['#A0A0A8', '#606067', '#38383C'], red: ['#FFD6D2', '#F0746B', '#8A322C'] };
function bead(size, kind, shadow) {
  const c = canvas(size, size + (shadow ? 6 : 0)), R = size / 2 - 0.5, K = BEAD[kind];
  if (shadow) { c.setFillColor(new Color('#000000', 0.32)); c.fillEllipse(new Rect(size * 0.1, size - 1, size * 0.8, 6)); }
  for (let i = 0; i < 16; i++) {
    const t = i / 15, r = R * (1 - 0.92 * t), x = size / 2 - R * 0.3 * t, y = size / 2 - R * 0.4 * t;
    c.setFillColor(new Color(t < 0.5 ? mix(K[2], K[1], t * 2) : mix(K[1], K[0], t * 2 - 1))); c.fillEllipse(new Rect(x - r, y - r, 2 * r, 2 * r));
  }
  c.setFillColor(new Color('#FFFFFF', kind === 'grey' ? 0.25 : 0.7)); c.fillEllipse(new Rect(size * 0.24, size * 0.13, size * 0.32, size * 0.19));
  return c.getImage();
}
/* a glossy bar in a dark track */
function tube(box, w, h, share, green) {
  const c = canvas(w, h), p = Math.min(1, Math.max(0, share || 0)), g = h > 20 ? 4 : 2, r = h > 20 ? 11 : h / 2, len = Math.max(h - 2 * g, (w - 2 * g) * p);
  slab(c, 0, 0, w, h, r, '#161618', '#232326', 0.12);
  if (p > 0) { slab(c, g, g, len, h - 2 * g, r - g, green ? '#8FDDB6' : '#FFFFFF', green ? '#3C8A64' : '#B9B9BF'); if (h > 20) rounded(c, g + 4, g + 2.5, len - 8, 6, 3, new Color('#FFFFFF', 0.6)); }
  put(box, c.getImage(), w, h);
}
/* number wheels: the digit in the middle, the ones before and after at the edges */
function wheels(box, value, w, h) {
  const S = String(value).split(''), gap = 7, t = Math.min(56, Math.floor((w - gap * (S.length - 1)) / S.length)), f = Math.min(h * 0.55, t * 0.85), r = row(box, gap);
  S.forEach((d) => {
    const c = canvas(t, h), n = +d, small = f * 0.66;
    slab(c, 0, 0, t, h / 2 + 1, 0.1, '#1F1F22', '#505056'); slab(c, 0, h / 2, t, h / 2, 0.1, '#505056', '#1F1F22');
    c.setTextAlignedCenter(); c.setFont(F.n(small)); c.setTextColor(new Color('#FFFFFF', 0.2));
    c.drawTextInRect(String((n + 9) % 10), new Rect(0, -small * 0.72, t, small * 1.3)); c.drawTextInRect(String((n + 1) % 10), new Rect(0, h - small * 0.52, t, small * 1.3));
    c.setFont(F.n(f)); c.setTextColor(C.text); c.drawTextInRect(d, new Rect(0, h / 2 - f * 0.6, t, f * 1.25));
    put(r, c.getImage(), t, h, 13);
  });
}
/* the pipeline as see-through layers, on = the white one */
function layers(box, w, n, on, gap) {
  const a = w / 2 - 1, b = a * 0.48, H = 2 * b + (n - 1) * gap + 8, c = canvas(w, H);
  const shape = (pts, color, line) => { const p = new Path(); pts.forEach((q, i) => (i ? p.addLine(new Point(q[0], q[1])) : p.move(new Point(q[0], q[1])))); p.closeSubpath(); c.addPath(p); if (line) { c.setStrokeColor(color); c.setLineWidth(1); c.strokePath(); } else { c.setFillColor(color); c.fillPath(); } };
  for (let i = n - 1; i >= 0; i--) {
    const x = w / 2, y = b + 1 + i * gap, me = i === on, top = [[x, y - b], [x + a, y], [x, y + b], [x - a, y]];
    shape([[x - a, y], [x, y + b], [x + a, y], [x + a, y + 5], [x, y + b + 5], [x - a, y + 5]], me ? new Color('#A9A9AE') : new Color('#7C7C83', 0.55));
    shape(top, me ? new Color('#F4F4F2') : new Color('#66666D', 0.42)); shape(top, new Color('#FFFFFF', me ? 0.9 : 0.35), true);
  }
  put(box, c.getImage(), w, H);
}
/* months as panels turned to the side, this month in front, with a reflection */
function panels(box, v, w, h, labels) {
  const c = canvas(w, h), foot = labels ? 20 : 0, low = Math.round((h - foot) * 0.84), top = Math.max.apply(null, v.concat(1)), gap = w > 200 ? 8 : 4, u = (w - gap * 5) / 7.1, REF = ['#4C4C52', '#56565C', '#626268', '#6F6F76', '#7E7E85'];
  let x = 0;
  v.forEach((m, i) => {
    const last = i === 5, bw = u * (last ? 1.6 : 0.9 + i * 0.1), bh = Math.max(4, Math.max(0, m) / top * (low - 2)), y = low - bh;
    if (last) {
      slab(c, x, y, bw, bh, Math.min(5, bh / 2), '#FFFFFF', '#C6C6CC');
      for (let k = 0; k < h - foot - low - 3; k++) { c.setFillColor(new Color('#FFFFFF', 0.26 * (1 - k / (h - foot - low - 3)))); c.fillRect(new Rect(x, low + 3 + k, bw, 1)); }
    } else {
      const quad = (a, b, d, e, color, line) => { const p = new Path(); p.move(new Point(x, a)); p.addLine(new Point(x + bw, b)); p.addLine(new Point(x + bw, d)); p.addLine(new Point(x, e)); p.closeSubpath(); c.addPath(p); if (line) { c.setStrokeColor(color); c.setLineWidth(0.8); c.strokePath(); } else { c.setFillColor(color); c.fillPath(); } };
      quad(y + bh * 0.12, y, low - 1, low - 3, new Color(REF[i])); quad(y + bh * 0.12, y, low - 1, low - 3, new Color('#FFFFFF', 0.2), true);
      quad(low, low + 2, Math.min(h - foot, low + 2 + bh * 0.16), Math.min(h - foot, low + bh * 0.13), new Color(REF[i], 0.3));
    }
    if (labels) { c.setTextAlignedCenter(); c.setFont(F.s(12)); c.setTextColor(last ? C.text : C.soft); c.drawTextInRect(labels[i], new Rect(x - 6, h - 16, bw + 12, 16)); }
    x += bw + gap;
  });
  put(box, c.getImage(), w, h);
}
/* a page from a desk calendar */
function page(box, w) {
  const h = Math.round(w * 1.08), c = canvas(w, h), t = Math.round(h * 0.29);
  slab(c, 4, 6, w - 8, h - 6, 12, '#8A8A91', '#6A6A70'); slab(c, 0, 3, w, 40, 12, '#4A4A50', '#3A3A3F');
  slab(c, 0, t + 3, w, h - 7 - t, 12, '#FFFFFF', '#CDCDD2'); c.setFillColor(C.white); c.fillRect(new Rect(0, t + 3, w, 12));
  [0.28, 0.72].forEach((k) => rounded(c, w * k - 2, 0, 4, 9, 2, new Color('#D8D8DC')));
  c.setTextAlignedCenter(); c.setFont(F.b(11)); c.setTextColor(C.text); c.drawTextInRect(WEEK[NOW.getDay()].slice(0, 3), new Rect(0, t - 13, w, 14));
  c.setFont(F.n(w * 0.46)); c.setTextColor(new Color('#1C1C1E')); c.drawTextInRect(String(NOW.getDate()), new Rect(0, t + (h - 4 - t) / 2 - w * 0.27, w, w * 0.58));
  put(box, c.getImage(), w, h);
}

const lateDay = (d) => { const y = new Date(NOW); y.setDate(y.getDate() - 1); return d === iso(y) ? 'Yesterday' : shortDay(d); };
function taskRows(w, list, n, small) { list.slice(0, n).forEach((t) => { w.addSpacer(small || n > 4 ? 10 : 12); line(w, t.name || 'Task', t.late && !small ? lateDay(t.date) : '', C.red, 'circle', t.late ? C.red : C.soft); }); }
function taskCard(box, L, cw, h, small, alone) {
  const t = L[0], s = plate(box, cw, h, Math.min(2, L.length - 1)); if (small) s.setPadding(9 * Math.min(2, L.length - 1) + 8, 12, 8, 12);
  text(s, t.late ? lateDay(t.date) : 'First', F.s(12), t.late ? C.red : C.soft); s.addSpacer(2);
  const n = text(s, t.name || 'Task', F.b(small ? 14 : 16)); n.lineLimit = 2; n.minimumScaleFactor = 0.85;
  s.addSpacer(); if (!small && !alone && L[1]) text(s, 'Next: ' + (L[1].name || 'Task'), F.s(12), C.soft);
}
const habitLine = (box, h) => { const r = row(box); put(r, bead(15, h.done ? 'green' : 'grey'), 15, 15); r.addSpacer(8); text(r, h.name, F.s(13)); r.addSpacer(); if (!h.done && h.side) { r.addSpacer(8); text(r, h.side, F.s(12), C.soft); } };
const mName = (m) => MON[+m.slice(5, 7) - 1];

const DRAW = {
  tasks(w, d, f, W, old) {
    const L = d.list, H = room('small');
    if (!L.length || f !== 'medium') head(w, 'Today', C.text, d.open, old);
    if (!L.length) return empty(w, d.done ? 'All done' : 'Nothing due', d.done ? d.done + ' done today' : 'Your day is clear');
    if (f === 'small') { w.addSpacer(); return taskCard(w, L, W, H - 27, true); }
    if (f === 'large') { w.addSpacer(12); taskCard(w, L, W, 104, false, true); w.addSpacer(4); taskRows(w, L.slice(1), 6); return w.addSpacer(); }
    const r = w.addStack(), a = col(r, 96, H); text(a, old ? 'Offline' : 'Today', F.s(12), C.soft); big(a, d.open, 42); a.addSpacer(); text(a, d.open === 1 ? 'task left' : 'tasks left', F.s(12), C.soft);
    r.addSpacer(); taskCard(r, L, W - 100, H);
  },
  habits(w, d, f, W, old) {
    if (f === 'small') {
      stat(w, 'Habits', d.due ? d.done + ' of ' + d.due : 'None', old); w.addSpacer();
      if (d.due > 5) tube(w, W, 34, d.done / d.due, true);
      else if (d.due) { const g = 4, s = Math.min(30, Math.floor((W - g * (d.due - 1)) / d.due)), r = row(w), on = bead(s, 'green', true), off = bead(s, 'grey', true); for (let i = 0; i < d.due; i++) { if (i) r.addSpacer(g); put(r, i < d.done ? on : off, s, s + 6); } r.addSpacer(); }
      else text(w, 'Nothing today', F.s(12), C.soft);
      return;
    }
    const cell = 18, gap = 8, name = W - 7 * (cell + gap), top = row(w), L = d.week.slice(0, f === 'large' ? 11 : 4), on = bead(cell, 'green'), off = bead(cell, 'grey');
    const n = row(top); n.size = new Size(name, 18); text(n, old ? 'Offline' : 'Habits', F.b(15), old ? C.soft : C.text); n.addSpacer();
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach((x, i) => { top.addSpacer(gap); const c = row(top); c.size = new Size(cell, 18); c.addSpacer(); text(c, x, i === d.dow ? F.b(11) : F.s(11), i === d.dow ? C.text : C.soft); c.addSpacer(); });
    if (!L.length) return empty(w, 'No habits yet', 'Add one in Eclipse');
    L.forEach((h) => {
      w.addSpacer(room('small') < 120 ? 6 : 8);
      const r = row(w), a = row(r); a.size = new Size(name, 18); text(a, h.name, F.s(13)); a.addSpacer();
      h.week.forEach((x) => { r.addSpacer(gap); if (x) put(r, x === 'y' ? on : off, cell, cell); else { const c = row(r); c.size = new Size(cell, 18); c.addSpacer(); } });
    });
    w.addSpacer();
  },
  meeting(w, d, f, W, old) {
    const L = d.list, when = (e) => (e.start ? e.start + (e.end ? ' to ' + e.end : '') : 'All day');
    const event = (b, e) => { const r = row(b, 9); block(r, 3, 32, C.fill, 1.5); const c = col(r); text(c, e.name, F.b(13)); text(c, when(e), F.s(12), C.soft); r.addSpacer(); };
    const none = d.had ? 'No more today' : 'No events today';
    if (f === 'small') {
      const r = w.addStack(); page(r, 62); r.addSpacer(); if (old) text(r, 'Offline', F.s(12), C.soft);
      w.addSpacer();
      if (L.length) event(w, L[0]); else text(w, none, F.s(13), C.soft);
      return;
    }
    const r = w.addStack(), a = col(r, 84); page(a, 84); a.addSpacer(8); if (old) text(a, 'Offline', F.s(12), C.soft);
    r.addSpacer(18);
    const b = col(r); if (!L.length) text(b, none, F.s(13), C.soft);
    L.slice(0, f === 'large' ? 7 : 3).forEach((e, i) => { if (i) b.addSpacer(room('small') < 120 ? 8 : 11); event(b, e); });
    r.addSpacer(); w.addSpacer();
  },
  pipeline(w, d, f, W, old) {
    const g = d.g, all = [['Intro call booked', g.intro, 'intro'], ['No-show or cancelled', g.lost, ''], ['Booking proposal call', g.booking, ''], ['Proposal call booked', g.prop, 'proposal'], ['In negotiation', g.neg, 'negotiation']];
    const L = f === 'large' ? all : [all[0], all[3], all[4]], top = Math.max.apply(null, L.map((s) => s[1][0])), on = top ? L.findIndex((s) => s[1][0] === top) : -1;
    if (f === 'small') {
      stat(w, 'Pipeline', money(d.value), old); w.addSpacer();
      const r = w.addStack(); r.bottomAlignContent(); const a = col(r); text(a, on < 0 ? many(d.deals, 'deal') : top + ' in', F.s(12), C.soft); if (on >= 0) text(a, L[on][2], F.s(12), C.soft).minimumScaleFactor = 0.8;
      r.addSpacer(); return layers(r, Math.min(72, W * 0.56), 3, on, 14);
    }
    head(w, 'Pipeline', C.text, money(d.value), old); w.addSpacer();
    const r = row(w), n = L.length, big5 = f === 'large', lw = big5 ? 136 : 96; layers(r, lw, n, on, big5 ? 34 : 19); r.addSpacer(18);
    const b = r.addStack(); b.layoutVertically(); b.size = new Size(W - lw - 18, 0); L.forEach((s, i) => { if (i) b.addSpacer(f === 'large' ? 20 : 11); const q = row(b); text(q, s[0], i === on ? F.b(13) : F.s(13), i === on ? C.text : C.soft).minimumScaleFactor = 0.8; q.addSpacer(); q.addSpacer(6); text(q, num(s[1][0]), F.b(13), i === on ? C.text : C.soft); });
    w.addSpacer();
  },
  sales(w, d, f, W, old) {
    const Q = [['Dials', d.dials], ['Booked', d.booked], ['Proposals', d.prop], ['Won', d.won]], H = room('small');
    const keys = (list, h) => { const r = w.addStack(), cw = Math.floor((W - 8 * (list.length - 1)) / list.length); list.forEach((q, i) => { if (i) r.addSpacer(8); key(r, cw, h, q[0], num(q[1])); }); };
    const when = d.next && ((d.next.date === today ? '' : shortDay(d.next.date) + (d.next.time ? ', ' : '')) + (d.next.time || (d.next.date === today ? 'Today' : '')));
    if (f === 'small') { const h = Math.floor((H - 8 - (old ? 20 : 0)) / 2); keys(Q.slice(0, 2), h); w.addSpacer(8); keys(Q.slice(2), h); if (old) { w.addSpacer(); text(w, 'Offline', F.s(12), C.soft); } return; }
    head(w, 'Sales', C.text, MONTHS[+d.month.slice(5, 7) - 1], old, true);
    if (f === 'medium') { w.addSpacer(); keys(Q, 56); w.addSpacer(); if (d.next) line(w, 'Next: ' + d.next.name, when); else text(w, 'No calls coming up', F.s(13), C.soft); return; }
    w.addSpacer(12); keys(Q.slice(0, 2), 76); w.addSpacer(8); keys(Q.slice(2), 76); w.addSpacer();
    const s = plate(w, W, 78, 0); text(s, d.next ? 'Next call' : 'Calls', F.s(12), C.soft); s.addSpacer(); text(s, d.next ? d.next.name : 'No calls coming up', F.b(16)); if (d.next) text(s, when, F.s(12), C.soft);
  },
  calls(w, d, f, W, old) {
    const label = 'Calls today' + (old ? ', offline' : ''), goal = d.goal ? 'of ' + num(d.goal) : '', due = d.due ? many(d.due, 'follow-up') + ' due' : 'No follow-ups due', H = room('small');
    if (f === 'small') { text(w, label, F.s(12), C.soft).minimumScaleFactor = 0.8; w.addSpacer(); const r = row(w); r.addSpacer(); wheels(r, Math.round(d.made), W, H - 46); r.addSpacer(); w.addSpacer(); if (goal) text(w, goal, F.s(12), C.soft); return; }
    if (f === 'large') { head(w, label, C.text, goal, false, true); w.addSpacer(); const r = row(w); r.addSpacer(); wheels(r, Math.round(d.made), W, 130); r.addSpacer(); w.addSpacer(); text(w, due, F.s(12), C.soft); if (d.goal) { w.addSpacer(8); tube(w, W, 40, d.made / d.goal); } return; }
    const r = w.addStack(); r.centerAlignContent(); wheels(r, Math.round(d.made), W * 0.45, 92); r.addSpacer(18);
    const b = col(r); text(b, label, F.s(12), C.soft); b.addSpacer(3); text(b, goal || num(d.made) + ' made', F.b(17)); b.addSpacer(3); text(b, due, F.s(12), C.soft); r.addSpacer();
    if (d.goal) { w.addSpacer(); tube(w, W, 14, d.made / d.goal); }
  },
  revenue(w, d, f, W, old) {
    const M = d.months, a = M[5], v = M.map((x) => x.cur), H = room('small'), month = MONTHS[+a.m.slice(5, 7) - 1];
    if (f === 'small') { stat(w, 'Revenue, ' + mName(a.m), money(a.cur), old); w.addSpacer(); return panels(w, v, W, H - 56); }
    if (f === 'large') { stat(w, 'Revenue in ' + month, money(a.cur), old); w.addSpacer(); return panels(w, v, W, 226, M.map((x) => mName(x.m))); }
    const r = w.addStack(), b = col(r, Math.floor(W * 0.44), H); stat(b, 'Revenue', money(a.cur), old); b.addSpacer(); text(b, month, F.s(12), C.soft); r.addSpacer(); panels(r, v, Math.floor(W * 0.53), H);
  },
  invoices(w, d, f, W, old) {
    const L = d.list, x = L[0], H = room('small'), side = x && (x.late ? many(x.late, 'day') + ' late' : shortDay(x.date)), tone = x && x.late ? C.red : C.soft;
    if (f === 'small') { stat(w, 'To come', money(d.soon), old); w.addSpacer(); if (!x) return text(w, 'Nothing unpaid', F.s(12), C.soft); const s = plate(w, W, H - 58, Math.min(1, L.length - 1), 10); s.addSpacer(); text(s, x.name, F.b(13)); text(s, side, F.s(12), tone); s.addSpacer(); return; }
    if (f === 'large' || !x) head(w, 'Invoices', C.text, x ? money(d.soon) : '', old);
    if (!x) return empty(w, 'Nothing unpaid');
    const card = (box, cw, h) => { const s = plate(box, cw, h, Math.min(2, L.length - 1)); text(s, side, F.s(12), tone); s.addSpacer(2); text(s, x.name, F.b(16)); s.addSpacer(); text(s, money(x.amt), F.b(16)); };
    if (f === 'medium') { const r = w.addStack(), a = col(r, 116, H); stat(a, 'To come', money(d.soon), old); a.addSpacer(); text(a, d.late ? d.late + ' late' : many(L.length, 'invoice'), F.s(12), d.late ? C.red : C.soft); r.addSpacer(); return card(r, W - 126, H); }
    w.addSpacer(12); card(w, W, 116); w.addSpacer(4);
    L.slice(1, H < 120 ? 6 : 7).forEach((q) => { w.addSpacer(12); const r = line(w, cut(q.name, 22), q.late ? many(q.late, 'day') + ' late' : shortDay(q.date), q.late ? C.red : C.soft); r.addSpacer(10); text(r, money(q.amt), F.s(13)); });
    w.addSpacer();
  },
  mrr(w, d, f, W, old) { stat(w, 'Monthly recurring', money(d.now), old); text(w, 'of ' + money(d.goal), F.s(12), C.soft); w.addSpacer(); tube(w, W, f === 'small' ? 40 : 46, d.goal ? d.now / d.goal : 0); },
  clients(w, d, f, W, old) {
    const small = f === 'small', late = (c) => / late$/.test(c.why);
    head(w, 'Clients', C.text, d.list.length || '', old && !small);
    if (!d.list.length) return empty(w, 'All on track', many(d.ok, 'client'));
    d.list.slice(0, small ? 2 : f === 'large' ? 9 : 3).forEach((c) => {
      w.addSpacer(small ? null : 12); const r = row(w), s = small ? 22 : 18; put(r, bead(s, late(c) ? 'red' : 'grey'), s, s); r.addSpacer(9);
      if (small) { const b = col(r); text(b, c.name, F.s(13)); text(b, c.why, F.s(12), late(c) ? C.red : C.soft); r.addSpacer(); } else { text(r, c.name, F.s(13)); r.addSpacer(); r.addSpacer(8); text(r, c.why, F.s(12), late(c) ? C.red : C.soft); }
    });
    if (!small) w.addSpacer();
  },
  fronts(w, d, f, W, old) {
    head(w, 'Battlefronts', C.text, '', old && f !== 'small');
    if (!d.list.length) return empty(w, 'No targets yet', 'Add one in Eclipse');
    d.list.slice(0, f === 'large' ? 6 : 3).forEach((x) => { w.addSpacer(f === 'large' ? 13 : null); line(w, x.name, x.pc == null ? 'Open app' : x.pc + '%', x.st === 'bad' ? C.red : C.soft); w.addSpacer(3); tube(w, W, f === 'large' ? 14 : 11, (x.pc || 0) / 100); });
    if (f === 'large') w.addSpacer();
  },
  day(w, d, f, W, old) {
    const N = [], tight = room('small') < 120; if (d.rev != null) N.push(['Revenue', money(d.rev)]); if (d.pipe != null) N.push(['Pipeline', money(d.pipe)]); if (d.calls) N.push(['Calls', num(d.calls.made)]);
    if (f === 'small') { text(w, old ? 'Offline' : WEEK[NOW.getDay()] + ' ' + NOW.getDate(), F.b(15)); w.addSpacer(); [['Tasks', d.tasks.open], ['Habits', d.habits.done + ' of ' + d.habits.due]].concat(N.slice(-1)).forEach((q, i) => { if (i) w.addSpacer(5); const s = plate(w, W, tight ? 27 : 30, 0, 5); s.setPadding(0, 10, 0, 10); s.addSpacer(); const r = row(s); text(r, q[0], F.s(13), C.soft); r.addSpacer(); text(r, q[1], F.b(13)); s.addSpacer(); }); return; }
    head(w, WEEK[NOW.getDay()] + ' ' + NOW.getDate() + ' ' + MON[NOW.getMonth()], C.text, '', old);
    if (N.length) { w.addSpacer(9); const r = w.addStack(), cw = Math.floor((W - 8 * (N.length - 1)) / N.length); N.forEach((q, i) => { if (i) r.addSpacer(8); key(r, cw, f === 'large' ? 58 : 46, q[0], q[1]); }); }
    if (f !== 'large') { if (d.tasks.list.length) taskRows(w, d.tasks.list, N.length ? (tight ? 1 : 2) : 3, true); else { w.addSpacer(12); text(w, d.tasks.done ? 'All tasks done' : 'No tasks today', F.s(13), C.soft); } return w.addSpacer(); }
    const title = (t, side) => { w.addSpacer(16); const r = row(w); text(r, t, F.b(13)); r.addSpacer(); text(r, side, F.s(12), C.soft); };
    title('Tasks', d.tasks.open ? d.tasks.open + ' left' : d.tasks.done ? 'All done' : 'Nothing due');
    taskRows(w, d.tasks.list, 3);
    title('Habits', d.habits.due ? d.habits.done + ' of ' + d.habits.due : 'None today');
    const H = d.habits.today.slice(0, 4);
    for (let i = 0; i < H.length; i += 2) { w.addSpacer(10); const r = w.addStack(); [H[i], H[i + 1]].forEach((h, j) => { if (j) r.addSpacer(12); const c = row(r); c.size = new Size((W - 12) / 2, 17); if (h) habitLine(c, h); else c.addSpacer(); }); }
    w.addSpacer();
  }
};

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
  if (!onLock) { w.backgroundGradient = glass(); w.setPadding(PADDING, PADDING, PADDING, PADDING); }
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
