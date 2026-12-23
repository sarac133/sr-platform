// Eclipse Today: iPhone widget for the Scriptable app. Small = the eclipse, medium = the list.
// Read only. The secret key is asked for once and kept in the iPhone Keychain, never in this file.
const APP = 'https://saracramsay-os.netlify.app/';
const API = 'https://nufzfyifftrgypphrnlo.supabase.co/rest/v1/rpc/widget_today';
const ANON = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Im51ZnpmeWlmZnRyZ3lwcGhybmxvIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTMwMjA4NzMsImV4cCI6MjEwODU5Njg3M30.zMx1Q1eGOXD7rjll6DU2l6qrafid3f-9AVUpUzzjOV8'; // public by design, same as in public/index.html
const KEY = 'eclipse_widget_key';

const two = (light, dark) => Color.dynamic(new Color(light), new Color(dark));
const C = {
  bg: two('#FFFFFF', '#1C1C1E'), text: two('#000000', '#FFFFFF'), soft: two('#6C6C70', '#A1A1A8'),
  red: two('#D70015', '#FF6961'), blue: two('#007AFF', '#0A84FF'), sun: new Color('#FF9F0A'), moon: new Color('#8E8E93', 0.28)
};

const pad = (n) => (n < 10 ? '0' : '') + n;
const iso = (d) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = iso(new Date());
const files = FileManager.local();
const cache = files.joinPath(files.documentsDirectory(), 'eclipse-today.json');

/* gives { data, old } or { error }. Without internet it shows the last answer from today. */
async function load() {
  if (!Keychain.contains(KEY)) return { error: 'Open Scriptable and run this script to add your key.' };
  try {
    const r = new Request(API);
    r.method = 'POST';
    r.timeoutInterval = 12;
    r.headers = { apikey: ANON, Authorization: 'Bearer ' + ANON, 'Content-Type': 'application/json' };
    r.body = JSON.stringify({ k: Keychain.get(KEY), today: today });
    const text = await r.loadString();
    if (r.response.statusCode !== 200) throw new Error('status ' + r.response.statusCode);
    const data = JSON.parse(text);
    if (!data) {
      if (files.fileExists(cache)) files.remove(cache);
      return { error: 'Key not accepted. Run the script in Scriptable to change it.' };
    }
    files.writeString(cache, JSON.stringify(data));
    return { data: data };
  } catch (e) {
    try {
      const data = JSON.parse(files.readString(cache));
      if (data.day === today) return { data: data, old: true };
    } catch (x) {}
    return { error: 'No connection. Tap to open Eclipse.' };
  }
}

function text(box, value, font, color) {
  const t = box.addText(String(value));
  t.font = font; t.textColor = color; t.lineLimit = 1;
  return t;
}

/* the sun, and the moon moving over it from the right: p goes from 0 (nothing done) to 1 (all done) */
function eclipse(p) {
  const S = 116, r = 52, x = S / 2, y = S / 2, gap = 2 * r * (1 - p);
  const c = new DrawContext();
  c.size = new Size(S, S); c.opaque = false; c.respectScreenScale = true;
  const fill = (pts, color) => {
    const path = new Path();
    path.move(new Point(pts[0][0], pts[0][1]));
    pts.slice(1).forEach((q) => path.addLine(new Point(q[0], q[1])));
    path.closeSubpath(); c.addPath(path); c.setFillColor(color); c.fillPath();
  };
  const arc = (cx, from, to) => {
    const out = [], n = 90;
    for (let i = 0; i <= n; i++) { const a = from + (to - from) * i / n; out.push([cx + r * Math.cos(a), y + r * Math.sin(a)]); }
    return out;
  };
  const circle = new Rect(x - r, y - r, 2 * r, 2 * r);
  if (p >= 1) {
    c.setFillColor(C.moon); c.fillEllipse(circle);
    c.setStrokeColor(C.sun); c.setLineWidth(5); c.strokeEllipse(circle);
  } else if (p <= 0) {
    c.setFillColor(C.sun); c.fillEllipse(circle);
  } else {
    const a = Math.acos(gap / 2 / r), moonEdge = arc(x + gap, Math.PI + a, Math.PI - a); // the moon's edge, top to bottom
    fill(arc(x, a, 2 * Math.PI - a).concat(moonEdge), C.sun);
    fill(arc(x, -a, a).concat(moonEdge.slice().reverse()), C.moon);
  }
  return c.getImage();
}

const emptyLine = (d) => (d.done ? 'All done' : 'Nothing due');

function small(w, d, old) {
  const total = d.open + d.done;
  const img = w.addImage(eclipse(total ? d.done / total : 1));
  img.imageSize = new Size(64, 64);
  w.addSpacer();
  text(w, d.open ? d.open + ' left' : emptyLine(d), Font.semiboldSystemFont(20), C.text).minimumScaleFactor = 0.7;
  const late = d.late > 0;
  text(w, old ? 'Offline, may be old' : late ? d.late + ' overdue' : total ? d.done + ' of ' + total + ' done today' : 'today', Font.systemFont(12), late && !old ? C.red : C.soft).minimumScaleFactor = 0.8;
}

function due(t) {
  if (!t.late) return t.client || '';
  const day = new Date(t.date + 'T12:00:00'), y = new Date(); y.setDate(y.getDate() - 1);
  if (t.date === iso(y)) return 'Yesterday';
  return day.getDate() + ' ' + ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'][day.getMonth()];
}

function medium(w, d, old) {
  const head = w.addStack();
  head.centerAlignContent();
  text(head, 'Today', Font.semiboldSystemFont(15), C.blue);
  head.addSpacer();
  if (old) { text(head, 'Offline', Font.systemFont(12), C.soft); head.addSpacer(8); }
  text(head, d.open, Font.semiboldSystemFont(17), C.text);
  if (!d.tasks.length) {
    w.addSpacer();
    text(w, emptyLine(d), Font.semiboldSystemFont(17), C.text);
    text(w, d.done ? d.done + ' done today' : 'Your day is clear', Font.systemFont(13), C.soft);
    w.addSpacer();
    return;
  }
  d.tasks.slice(0, 4).forEach((t, i) => {
    w.addSpacer(i ? 8 : 7);
    const row = w.addStack();
    row.centerAlignContent();
    const o = row.addImage(SFSymbol.named('circle').image);
    o.imageSize = new Size(15, 15); o.tintColor = C.soft;
    row.addSpacer(8);
    text(row, t.name || 'Task', Font.systemFont(13), C.text);
    row.addSpacer();
    const side = due(t);
    if (side) { row.addSpacer(8); text(row, side.length > 18 ? side.slice(0, 17) + '…' : side, Font.systemFont(12), t.late ? C.red : C.soft); }
  });
  w.addSpacer();
}

async function build(family) {
  const w = new ListWidget(), s = await load();
  w.backgroundColor = C.bg;
  w.url = APP;
  w.setPadding(16, 16, 16, 16);
  const next = new Date(Date.now() + 15 * 60000), midnight = new Date(); midnight.setHours(24, 0, 30, 0);
  w.refreshAfterDate = next < midnight ? next : midnight; // the iPhone decides the real moment
  if (s.error) {
    text(w, 'Eclipse', Font.semiboldSystemFont(15), C.text);
    w.addSpacer(6);
    text(w, s.error, Font.systemFont(12), C.soft).lineLimit = 5;
    w.addSpacer();
  } else if (family === 'small') small(w, s.data, s.old);
  else medium(w, s.data, s.old);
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

if (config.runsInWidget) Script.setWidget(await build(config.widgetFamily));
else {
  if (!Keychain.contains(KEY)) await askKey();
  const m = new Alert();
  m.title = 'Eclipse Today';
  m.addAction('Preview small'); m.addAction('Preview medium'); m.addAction('Change key'); m.addCancelAction('Close');
  const n = await m.presentSheet();
  if (n === 0) await (await build('small')).presentSmall();
  if (n === 1) await (await build('medium')).presentMedium();
  if (n === 2) await askKey();
}
Script.complete();
