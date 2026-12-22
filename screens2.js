/* Sarac Ramsay — client page (Clear Ally design) + Results tracker */
window.SR = window.SR || {};
(function (SR) {
  var html = SR.html, useState = React.useState;
  var card = 'background:var(--card);border:1px solid var(--border);border-radius:7px';


  var PIC = { research: 'search', gresearch: 'target', build: 'layers', launch: 'play', mresearch: 'target', mbuild: 'layers', mlaunch: 'play', aeosetup: 'spark', ongoing: 'repeat' };
  var PC = ['#4F46E5', '#0891B2', '#059669', '#65A30D', '#D97706', '#EA580C', '#DC2626', '#DB2777', '#7C3AED', '#475569'];
  var SEC = { kw: ['#3B6FD4', 'search'], budget: ['#C77700', 'gauge'], access: ['#7C3AED', 'key'], copy: ['#BE185D', 'pen'], lp: ['#0E7490', 'globe'], track: ['#C77700', 'chart'], camp: ['#0369A1', 'grid'], pre: ['#D9480F', 'clip'], golive: ['#8A6D1F', 'flag'], metaset: ['#3B6FD4', 'grid'] };
  var secOf = function (id, fallbackIcon, fallbackColor) { return SEC[id] || [fallbackColor || '#3B6FD4', fallbackIcon || 'list']; };

  /* count-up number */
  SR.CountUp = function (p) {
    var st = useState(p.value), shown = st[0], setShown = st[1];
    var ref = React.useRef(p.value);
    React.useEffect(function () {
      var from = ref.current, to = p.value, t0 = null, raf;
      if (from === to) return;
      var step = function (ts) { if (t0 === null) t0 = ts; var k = Math.min(1, (ts - t0) / (p.ms || 800)); var e = 1 - Math.pow(1 - k, 3); setShown(from + (to - from) * e); if (k < 1) raf = requestAnimationFrame(step); else ref.current = to; };
      raf = requestAnimationFrame(step); return function () { cancelAnimationFrame(raf); ref.current = to; };
    }, [p.value]);
    return p.fmt ? p.fmt(shown) : Math.round(shown);
  };
  /* odometer: each digit of an already formatted amount rolls to its new value; signs and commas just sit between them */
  SR.Odo = function (p) {
    var s = String(p.text), n = s.length;
    return html`<span class="odo"><span class="odo-t">${s}</span><span class="odo-v" aria-hidden="true">${s.split('').map(function (c, i) {
      var k = n - i, num = c >= '0' && c <= '9';
      return num ? html`<span key=${'n' + k} class="odo-d"><i style=${'transform:translateY(-' + c * 10 + '%);transition-delay:' + Math.min(k - 1, 6) * 30 + 'ms'}>${'0\n1\n2\n3\n4\n5\n6\n7\n8\n9'}</i></span>` : html`<span key=${'c' + k}>${c}</span>`;
    })}</span></span>`;
  };
  /* smooth line that never swings past the real points */
  SR.smooth = function (a) {
    var len = a.length, s = [], t = [], i; if (!len) return ''; if (len === 1) return 'M' + a[0] + 'h.01';
    for (i = 0; i < len - 1; i++) s.push((a[i + 1][1] - a[i][1]) / (a[i + 1][0] - a[i][0]));
    for (i = 0; i < len; i++) t.push(i === 0 ? s[0] : i === len - 1 ? s[len - 2] : s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]));
    return a.slice(1).reduce(function (o, q, j) { var b = a[j], h = (q[0] - b[0]) / 3; return o + 'C' + [b[0] + h, b[1] + t[j] * h, q[0] - h, q[1] - t[j + 1] * h, q[0], q[1]].map(function (v) { return v.toFixed(1); }).join(' '); }, 'M' + a[0]);
  };
  /* the 1 chart style of the app (Finance and Sales revenue, Habits, Race). The first line is solid with a soft area, the others are dashed.
     p.n points across, p.live points that can be read, p.series [{ id, v, col }] (null = no value), p.xl(W) = [{ i, l, on }], p.fy axis text,
     p.hi and p.setHi the point being read (-1 = none), p.ticks or p.ints for the scale, p.marks [{ i, k }] dots on line k, p.below { h, draw(X, W) } */
  SR.Lines = function (p) {
    var box = React.useRef(null), gid = React.useRef('lnG' + (SR._lnN = (SR._lnN || 0) + 1)).current, ws = useState(0), W = ws[0], setW = ws[1];
    var n = p.n, live = p.live == null ? n : p.live, H = W < 560 ? 150 : 180, pl = 42, pr = 8, pt = 8, pb = 24, bh = p.below ? p.below.h : 0, hi = p.hi, on = hi > -1 && hi < live, cur = on ? hi : live - 1;
    React.useLayoutEffect(function () {
      var el = box.current; if (!el) return; var f = function () { setW(el.clientWidth); }; f();
      if (!window.ResizeObserver) return; var ro = new ResizeObserver(f); ro.observe(el); return function () { ro.disconnect(); };
    }, []);
    var top = Math.max.apply(null, [0].concat.apply([0], p.series.map(function (s) { return s.v; }))), mag = Math.pow(10, Math.floor(Math.log10(top || 1)));
    var stp = [0.4, 0.5, 1, 1.5, 2, 2.5, 3, 4].filter(function (k) { return k * mag * 3 >= top && (!p.ints || k * mag % 1 === 0); })[0] * mag, ticks = p.ticks || [0, stp, stp * 2, stp * 3], max = ticks[ticks.length - 1];
    var gap = n > 1 ? (W - pl - pr) / (n - 1) : 0, X = function (i) { return pl + i * gap; }, Y = function (v) { return pt + (1 - v / max) * (H - pt - pb); };
    var pts = function (s) { var o = []; s.v.forEach(function (v, i) { if (v != null) o.push([X(i), Y(v)]); }); return o; };
    var at = function (e) { return gap ? Math.max(0, Math.min(live - 1, Math.round((e.clientX - box.current.getBoundingClientRect().left - pl) / gap))) : 0; };
    var key = function (e) {
      var c = on ? hi : p.start == null ? live - 1 : p.start, to = e.key === 'ArrowLeft' ? c - 1 : e.key === 'ArrowRight' ? c + 1 : e.key === 'Home' ? 0 : e.key === 'End' ? live - 1 : null;
      if (to != null) { e.preventDefault(); e.stopPropagation(); p.setHi(Math.max(0, Math.min(live - 1, to))); }
      else if (e.key === 'Enter' && on && p.onPick) { e.preventDefault(); p.onPick(hi); } else if (e.key === 'Escape' && hi > -1) { e.stopPropagation(); p.setHi(-1); }
    };
    var a0 = pts(p.series[0]), line = W ? SR.smooth(a0) : '', c0 = p.series[0].col;
    return html`<div class=${'rvc-p' + (p.onPick ? ' rvc-go' : '')} ref=${box} style=${'height:' + (H + bh) + 'px'} tabindex="0" role="group" aria-label=${p.label} onKeyDown=${key} onBlur=${function () { p.setHi(-1); }}
      onPointerMove=${function (e) { var i = at(e); if (i !== hi) p.setHi(i); }} onPointerDown=${function (e) { p.setHi(at(e)); }} onPointerLeave=${function () { p.setHi(-1); }} onClick=${function (e) { if (p.onPick) p.onPick(at(e)); }}>
      ${W ? html`<svg width=${W} height=${H + bh} aria-hidden="true"><defs><linearGradient id=${gid} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color=${c0} stop-opacity=".28"/><stop offset="1" stop-color=${c0} stop-opacity="0"/></linearGradient></defs>
        ${ticks.map(function (v) { return html`<g key=${v}><line x1=${pl} x2=${W - pr} y1=${Y(v)} y2=${Y(v)} class="hr-gl" /><text x=${pl - 8} y=${Y(v) + 4} class="hr-ax" text-anchor="end">${p.fy ? p.fy(v) : v}</text></g>`; })}
        ${p.xl(W).map(function (x) { return html`<text key=${x.i} x=${X(x.i)} y=${H - 5} class=${'hr-ax' + (x.on ? ' on' : '')} text-anchor=${n > 1 && x.i === n - 1 ? 'end' : X(x.i) < pl + 20 && x.l.length > 3 ? 'start' : 'middle'}>${x.l}</text>`; })}
        <line x1=${0} x2=${0} y1=${pt} y2=${H - pb} class="hr-cx rvc-cx" style=${'transform:translateX(' + X(cur) + 'px);opacity:' + (on ? 1 : 0)} />
        <g key=${p.k} class="rvc-in">${p.series.slice(1).map(function (s) { return html`<path key=${s.id} d=${SR.smooth(pts(s))} class="rvc-prev" style=${'stroke:' + s.col} />`; })}
          ${a0.length > 1 ? html`<path d=${line + 'L' + a0[a0.length - 1][0] + ' ' + Y(0) + 'L' + a0[0][0] + ' ' + Y(0) + 'Z'} fill=${'url(#' + gid + ')'} />` : null}<path d=${line} class="rvc-cur" style=${'stroke:' + c0} />
          ${(p.marks || []).map(function (m) { var s = p.series[m.k]; return html`<circle key=${'m' + m.i} cx=${X(m.i)} cy=${Y(s.v[m.i])} r="3.5" fill=${s.col} class="hr-dot" />`; })}</g>
        ${p.series.slice().reverse().map(function (s) { var v = s.v[cur]; return v == null || (s.quiet) ? null : html`<g key=${s.id} class="rvc-dot" style=${'fill:' + s.col + ';transform:translate(' + X(cur) + 'px,' + Y(v) + 'px)'}><circle r="8" opacity=${on ? .25 : 0} /><circle r="4" class="hr-dot" /></g>`; })}
        ${p.below ? html`<g transform=${'translate(0 ' + H + ')'}>${p.below.draw(X, W, pl, pr, gap)}</g>` : null}</svg>` : null}
    </div>`;
  };
  /* head of a chart card: label, big value, change chip, 1 line under it; anything on the right */
  SR.chartHead = function (o) {
    return html`<div class="rvc-h"><div aria-live="polite"><span class="fn-l">${o.l}</span><div class="rvc-n"><b>${o.v}</b>${o.ch != null ? html`<span class=${'fn-st ' + (o.ch < 0 ? 'r' : 'g')}>${(o.ch > 0 ? '+' : '') + o.ch + (o.u || '%')}</span>` : null}</div><em>${o.sub}</em></div>${o.right}</div>`;
  };
  /* click-to-edit value (text, number, date or select) */
  SR.Editable = function (p) {
    /* native fields: always visible, save on change */
    var shown = p.value == null ? '' : p.value;
    var save = function (v) { p.onSave(p.type === 'number' ? (parseFloat(v) || 0) : v); };
    var field;
    if (p.type === 'select') field = html`<select class="nat-in" value=${shown} onChange=${function (e) { p.onSave(e.target.value); }}>${p.options.map(function (o) { return html`<option key=${o} value=${o}>${o}</option>`; })}</select>`;
    else field = html`<input key=${String(shown)} class="nat-in" type=${p.type || 'text'} defaultValue=${shown} placeholder=${p.placeholder || 'Add'} onBlur=${function (e) { if (e.target.value !== String(shown)) save(e.target.value); }} onKeyDown=${function (e) { if (e.key === 'Enter') e.target.blur(); }} />`;
    return html`<span class=${'nat' + (p.type === 'number' ? ' num' : '')}>${p.prefix ? html`<em>${p.prefix}</em>` : null}${field}</span>`;
  };

  /* ---------- Local SEO workspace: the SEO platform, running inside the client page ---------- */
  /* Runs in a same-origin iframe. This shim stands in for the SEO platform's server: it keeps the data in this browser. */
  var SEO_CSS = '.leftcol .phase{padding:6px 10px;gap:0}.leftcol .phases{gap:1px}.leftcol{flex:0 0 280px;display:flex;flex-direction:column;gap:18px;min-width:0}.leftcol .phases{flex:none;width:auto}.rlabel{font-size:11px;font-weight:700;letter-spacing:.08em;color:var(--muted);padding:0 12px 8px}.toolrail{border-top:1px solid var(--line);padding-top:14px}.toolgrid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px}.toolb{display:flex;align-items:center;justify-content:space-between;gap:6px;padding:7px 10px;border:1px solid var(--line);border-radius:8px;background:var(--panel);color:var(--ink);font:inherit;font-size:13px;font-weight:500;cursor:pointer;min-height:36px}.toolb:hover{background:var(--soft);border-color:var(--line2)}.toolb.on{background:var(--soft);border-color:var(--accent)}.toolb .tbadge{margin-left:0;font-size:11px}.toolstrip{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin:0 0 14px}.toolstrip .rlabel{padding:0 6px 0 0}.toolstrip .toolb{min-height:32px;padding:5px 12px;border-radius:16px}.tabs.railmode .tab[data-k]:not([data-k=dash]):not([data-k=work]):not(.on){display:none}.tabs{align-items:center}.tabs .tab[data-k]:not([data-k=dash]):not([data-k=work]){font-size:13px;font-weight:500;padding:5px 10px;min-height:30px;border:0!important;background:none!important;border-radius:8px;box-shadow:none!important}.tabs .tab[data-k]:not([data-k=dash]):not([data-k=work]):hover{background:var(--soft)!important;color:var(--ink)}.tabs .tab[data-k]:not([data-k=dash]):not([data-k=work]).on{background:var(--soft)!important;color:var(--ink)}.tabs .tab[data-k=access]{margin-left:18px;position:relative}.tabs .tab[data-k=access]:before{content:"";position:absolute;left:-9px;top:7px;bottom:7px;width:1px;background:var(--line2)}.tab .tbadge{font-size:11px}.fadd{display:flex;align-items:center;gap:8px;border:1px dashed var(--line2);border-radius:10px;padding:2px 12px;margin-bottom:12px;background:var(--panel)}.fadd:focus-within{border:1px solid var(--accent);box-shadow:0 0 0 3px color-mix(in srgb,var(--accent) 18%,transparent)}.fplus{color:var(--muted);font-size:20px}.fadd .fin,.fadd .fin:focus,.fadd .fin:focus-visible{border:0!important;outline:none!important;box-shadow:none!important;background:none!important}.fin{flex:1;background:none;color:var(--ink);font:inherit;font-size:15px;padding:12px 0;min-width:0}.fhint{font-size:11px;color:var(--muted);border:1px solid var(--line);border-radius:6px;padding:1px 6px;opacity:0}.fadd:focus-within .fhint{opacity:1}.wtool{display:flex;align-items:center;gap:10px;margin:0 0 12px}.wseg{display:inline-flex;border:1px solid var(--line);border-radius:10px;overflow:hidden}.wseg button{border:0;background:none;color:var(--muted);padding:7px 14px;font:inherit;font-weight:600;cursor:pointer}.wseg button.on{background:var(--soft);color:var(--ink)}.wchip{border:1px solid var(--line);border-radius:16px;background:none;color:var(--muted);padding:6px 12px;font:inherit;font-size:13px;cursor:pointer}.wchip.on{background:var(--soft);color:var(--ink);border-color:var(--line2)}.work.hidedone .task.fin{display:none}.work.mapmode .phases{display:none}.work.mapmode .list{flex:1 1 420px}.ring{width:24px;height:24px;flex:none}.ring circle{fill:none;stroke-width:3.5;stroke-linecap:round}.ring .rb{stroke:var(--line)}.phase .l{display:flex;align-items:center;gap:8px}.phase .l>span:nth-child(2){flex:1}.task .id.yours{font-size:10px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:#B7791F;border:1px solid #E0A33A88;border-radius:8px;padding:0 6px;width:auto}.jmap{border:1px solid #6B5535;border-radius:12px;overflow:hidden;margin-bottom:14px}.jmap svg{display:block;width:100%;height:auto}.jstop{cursor:pointer;outline:0}.jstop:hover circle,.jstop:focus-visible circle{stroke:#16233B}.jl{font:700 14px Inter,system-ui,sans-serif;fill:#3B2D18;paint-order:stroke;stroke:#F1E5C9;stroke-width:4px}.jn{font:700 12px system-ui;fill:#fff}.jhere{font:700 10px system-ui;letter-spacing:.12em;fill:#6B5535}' + '.tabord,.viewbar{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:10px 0}.ordchip{display:inline-flex;align-items:center;gap:2px;border:1px solid var(--line2);border-radius:8px;padding:2px 4px;font-size:13px;background:var(--panel)}.ordchip span{padding:0 6px}.ordchip button,.blkbar button{border:0;background:transparent;cursor:pointer;color:var(--accent-ink);font-weight:700;border-radius:5px;min-width:24px;min-height:24px}.ordchip button:hover:not(:disabled),.blkbar button:hover:not(:disabled){background:var(--soft)}.ordchip button:disabled,.blkbar button:disabled{opacity:.3;cursor:default}.blkbar{display:flex;justify-content:space-between;align-items:center;margin:-4px -4px 10px;padding:4px 8px;border-radius:8px;background:var(--soft);font-size:12px}.blkgone{opacity:.45}.work.nobars .phase .bar{display:none}.work.nocnt .phase .muted{display:none}.work.noid .task .id{display:none}html,body{overflow:hidden}.embed .sheetwrap{max-height:none}.embed .px.detail{position:absolute;top:var(--vt,0px);bottom:auto;height:var(--vh,100vh)}.embed .pxbw{position:absolute;bottom:auto;top:calc(var(--vt,0px) + var(--vh,100vh) - 16px);height:auto;transform:translateY(-100%)}.embed .pxbulk{width:min(980px,100%);flex-wrap:wrap}.embed .pxbd{display:inline-flex!important;flex-direction:row!important;align-items:center;white-space:nowrap;gap:8px}.embed .pxbd span{display:inline!important;position:static!important;font-size:13px}.embed .pxbd input{width:128px;min-width:0}.embed .pxbsel{max-width:150px}#toast{position:absolute!important;bottom:auto!important;top:calc(var(--vt,0px) + var(--vh,100vh) - 70px)}.embed .wrap{max-width:none;padding:0 0 110px}.embed .tabs{border:0;gap:6px;margin:2px 0 18px}.embed .tab{border:1px solid var(--line);border-radius:6px;min-height:34px;padding:0 14px;font-size:13px}.embed .tab.on{background:var(--accent-soft);border-color:var(--accent);color:var(--accent-ink)}.embed .phase .pi{display:inline-flex;color:var(--pc)}.colchip{display:inline-flex;align-items:center;gap:4px}.editp{padding:14px;margin-bottom:12px}.erow .pxsel{align-self:flex-start;max-width:260px}.erow .eord{display:flex;flex-direction:column;gap:2px}.erow .eord .pxx[disabled]{opacity:.3;cursor:default}.editbar{display:flex;align-items:center;gap:14px;justify-content:space-between;padding:12px 16px;border:1px solid var(--accent);background:var(--accent-soft);border-radius:8px;font-size:14px;line-height:1.45;margin-bottom:12px}.editbar .btn{flex:none}.erow{display:flex;gap:10px;align-items:flex-start;padding:10px 4px;border-top:1px solid var(--line)}.erow .ebody{flex:1;min-width:0;display:flex;flex-direction:column;gap:6px}.erow .pxin{width:100%;box-sizing:border-box}.erow .ehow{font-size:13px;resize:vertical}.erow.gone{opacity:.55}.erow .edel{width:30px;height:30px}.edsec{display:flex;align-items:center;gap:10px;padding:8px 4px 2px}.edsec .pxin{max-width:420px;font-weight:600}.ddt{box-shadow:inset 0 2px 0 var(--accent,#4C7BD9)}.ddb{box-shadow:inset 0 -2px 0 var(--accent,#4C7BD9)}[data-dd]{cursor:grab}.ddgrip{color:var(--muted);padding:0 4px;user-select:none;font-size:14px;text-align:center}';
  /* 1106w: see-through page on the system background, glass cards, phases | tasks | tools */
  SEO_CSS += 'html,body,html[data-theme=dark] body{background:transparent!important}.seo-shell{display:grid!important;grid-template-columns:250px minmax(0,1fr) 240px;gap:18px;align-items:start;margin-top:2px}.seo-shell>.leftcol{flex:none;width:auto;gap:0;min-width:0}.seo-shell>.sh-main{min-width:0}.toolcol{min-width:0}.seo-shell:has(.work>.detail){grid-template-columns:250px minmax(0,1fr)}.sh-main .work>.list{padding:12px 14px;border-radius:16px;background:var(--g-surf);border:1px solid var(--g-line);box-shadow:var(--g-hi),var(--g-sh)}.seo-shell:has(.work>.detail) .toolcol{display:none}@media(max-width:1180px){.seo-shell{grid-template-columns:220px minmax(0,1fr);grid-template-rows:min-content 1fr}.seo-shell>.leftcol{grid-column:1;grid-row:1}.seo-shell>.sh-main{grid-column:2;grid-row:1/span 2}.toolcol{grid-column:1;grid-row:2}}@media(max-width:900px){.seo-shell{grid-template-columns:minmax(0,1fr);grid-template-rows:none}.seo-shell>.leftcol,.seo-shell>.sh-main,.toolcol{grid-column:auto;grid-row:auto}.seo-shell>.leftcol{order:0}.toolcol{order:1}.seo-shell>.sh-main{order:2}}'
    + '.sh-h{display:flex;align-items:center;justify-content:space-between;gap:10px;margin:0 2px 8px;min-height:26px}.sh-h h2{margin:0;font-size:17px;font-weight:700;letter-spacing:-.2px;color:var(--ink)}.sh-h span{font-size:12.5px;color:var(--muted)}.sh-h .wchip{font-size:11.5px;padding:3px 10px;border-radius:999px}.sh-card{padding:6px;border-radius:16px;background:var(--g-surf);border:1px solid var(--g-line);box-shadow:var(--g-hi),var(--g-sh)}.leftcol nav.phases.sh-card{display:flex;flex-direction:column;gap:1px}.leftcol .phase{border-radius:10px}'
    + '.toolgrid.sh-card{display:flex;flex-direction:column;gap:2px}.toolcol .toolb{display:flex;align-items:center;justify-content:flex-start;gap:10px;width:100%;text-align:left;border:0;background:transparent;border-radius:10px;padding:8px 10px;min-height:50px;transition:background .15s,transform .12s}.toolcol .toolb:hover{background:var(--g-hover)}.toolcol .toolb:active{transform:scale(.98)}.toolcol .toolb.on{background:var(--g-hover);box-shadow:inset 0 0 0 1px var(--g-line2)}.tic{width:30px;height:30px;border-radius:9px;display:grid;place-items:center;flex:none;background:var(--g-field);border:1px solid var(--g-line);color:var(--ink)}.tic svg{width:16px;height:16px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}.tbody{flex:1;min-width:0;display:flex;flex-direction:column;gap:1px}.toolcol .tname{font-size:13.5px;font-weight:600;color:var(--ink)}.tsub{font-size:12px;color:var(--muted);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.tchev{color:var(--muted);font-size:17px;line-height:1}.seo-shell.intool{grid-template-columns:minmax(0,1fr) 240px}.seo-shell.intool>.leftcol{display:none}@media(max-width:1180px){.seo-shell.intool>.sh-main{grid-column:1;grid-row:1}.seo-shell.intool>.toolcol{grid-column:2;grid-row:1}}@media(max-width:900px){.seo-shell.intool{grid-template-columns:minmax(0,1fr)}.seo-shell.intool>.sh-main,.seo-shell.intool>.toolcol{grid-column:auto;grid-row:auto}.seo-shell.intool>.toolcol{order:-1}}.tsep{height:1px;background:var(--g-line);margin:3px 8px}.tdot{width:7px;height:7px;border-radius:50%;background:var(--bad,#E5484D);flex:none}'
    + '.sh-main .card:not(.list>.card){background:var(--g-surf);border:1px solid var(--g-line);border-radius:16px;box-shadow:var(--g-hi),var(--g-sh)}.sh-main .btn,.sh-main .gbtn,.sh-main .wchip,.sh-main .pxx{background:var(--g-field);border:1px solid var(--g-line);color:var(--ink);border-radius:10px;box-shadow:var(--g-hi)}.sh-main .btn:hover,.sh-main .gbtn:hover:not(:disabled),.sh-main .wchip:hover{background:var(--g-hover)}.sh-main .btn.primary,.sh-main .btn.pri{background:var(--ink);color:var(--bg);border-color:transparent}.sh-main input:not([type=checkbox]):not([type=radio]),.sh-main select,.sh-main textarea{background:var(--g-field);border:1px solid var(--g-line);border-radius:8px;color:var(--ink)}.sh-main input:focus,.sh-main select:focus,.sh-main textarea:focus{outline:none;border-color:var(--g-line2);box-shadow:0 0 0 3px color-mix(in srgb,var(--ink) 10%,transparent)}.sh-main .fadd{background:var(--g-field);border:1px solid var(--g-line);border-radius:12px}'
    + '.sh-main table{border-collapse:separate;border-spacing:0}.sh-main th{background:transparent!important;color:var(--muted);font-weight:600;font-size:12px;border-color:var(--g-line)!important}.sh-main td{border-color:var(--g-line)!important;background:transparent}.sh-main tr:hover td{background:var(--g-hover)}.sh-main .sheetwrap,.sh-main .gridwrap{border-color:var(--g-line)!important;border-radius:14px;background:var(--g-surf)}.sh-main .task:hover{background:var(--g-hover)}.sh-main .sub{border-color:var(--g-line)}'
    + '.howpop,.px.detail,.pxbulk,.pop,.menu,.ctxm{background:var(--g-pop)!important;border:1px solid var(--g-line2)!important;-webkit-backdrop-filter:blur(22px) saturate(1.4);backdrop-filter:blur(22px) saturate(1.4);box-shadow:var(--g-shpop)!important;border-radius:14px}';
  /* 1106x: task panel lives in the page around the frame; sheets without intros and chips, compact and clean; smooth tool switch */
  SEO_CSS += '.px.detail{display:none!important}.embed.paneopen .wrap{padding-right:0!important}.embed.paneopen .pxbw,.pxbw{padding-right:16px!important}.task.sel{background:var(--g-hover)}.acccard{max-width:none!important}'
    + '.sh-main.swap{animation:shSwap .32s cubic-bezier(.2,.8,.25,1) both}@keyframes shSwap{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}.toolcol .toolb.on .tic{animation:tlOn .35s cubic-bezier(.3,1.5,.5,1) both}@keyframes tlOn{from{transform:scale(.85)}to{transform:none}}@media(prefers-reduced-motion:reduce){.sh-main.swap,.toolcol .toolb.on .tic{animation:none}}'
    + '.sh-main .sheetbar .chips,.sh-main #chips,.sh-main p.help{display:none!important}.sh-main .sheetbar{margin-bottom:10px}.sh-main .sheetbar h2{font-size:19px!important;letter-spacing:-.2px}'
    + '.sh-main .gridbar{flex-direction:row;align-items:center;gap:8px;margin:0 0 10px}.sh-main .gbtns{gap:4px;flex:none}.sh-main .gbtn{min-height:28px;padding:3px 10px;font-size:12px;border-radius:8px}.sh-main .fxrow{flex:1;min-width:220px;border-radius:10px;min-height:30px}'
    + '.sh-main .sheetwrap{border:1px solid var(--g-line)!important;border-radius:14px;background:var(--g-surf);box-shadow:var(--g-hi),var(--g-sh)}.sh-main table.sheet{font-size:13px}'
    + '.sh-main .sheet th{background:var(--bg)!important;color:var(--muted);font-size:11.5px;font-weight:600;letter-spacing:.01em;padding:7px 10px;border-bottom:1px solid var(--g-line2)!important;border-right:1px solid color-mix(in srgb,var(--g-line) 55%,transparent)!important}'
    + '.sh-main .sheet td{height:32px;background:transparent;border-bottom:1px solid var(--g-line)!important;border-right:1px solid color-mix(in srgb,var(--g-line) 55%,transparent)!important}.sh-main .sheet tr:hover td{background:transparent}.sh-main .sheet tr:hover td:not(.rn):not(.stick){background:color-mix(in srgb,var(--ink) 3%,transparent)}'
    + '.sh-main .sheet td.rn,.sh-main .sheet td.stick{background:var(--bg)!important;color:var(--muted);font-size:11px}.sh-main .sheet td.fix{padding:5px 10px;font-size:12.5px;color:var(--muted)}.sh-main .sheet td.calc{background:color-mix(in srgb,var(--ink) 4%,transparent);font-weight:600;padding:0 10px}'
    + '.sh-main .sheet tr.sec td{background:color-mix(in srgb,var(--ink) 7%,var(--bg))!important;font-size:11.5px;font-weight:700;letter-spacing:.05em;text-transform:uppercase;color:var(--muted);padding:6px 12px}'
    + '.sh-main .cell{height:32px;font-size:13px;padding:0 10px;background:transparent!important;border:0!important;box-shadow:none!important;border-radius:0!important}.sh-main .cell:hover{background:var(--g-hover)!important}.sh-main .cell:focus{outline:2px solid color-mix(in srgb,var(--ink) 40%,transparent);outline-offset:-2px;background:var(--bg)!important}.sh-main select.cell{background-position:calc(100% - 14px) 13px,calc(100% - 9px) 13px!important}'
    + '.sh-main td.bad{background:color-mix(in srgb,#E5484D 20%,transparent)!important;color:inherit}.sh-main td.warn{background:color-mix(in srgb,#E0A33A 20%,transparent)!important;color:inherit}';
  var SEO_JS = '\n;(function(){var ap=document.getElementById("app"),last=0;function post(){var h=Math.ceil(ap.getBoundingClientRect().height)+10;if(h!==last){last=h;parent.postMessage({sr:"h",h:h},"*");}}new ResizeObserver(post).observe(ap);addEventListener("load",post);addEventListener("message",function(e){var d=e.data;if(d&&d.sr==="v"){var st=document.documentElement.style;st.setProperty("--vt",d.t+"px");st.setProperty("--vh",d.h+"px");}});parent.postMessage({sr:"ready"},"*");setTimeout(post,300);})();\n;(function(){var N=["search","pin","gauge","clip","grid","spark","list","globe","radar","chart"];var r0=render;render=function(){r0();document.querySelectorAll(".phase").forEach(function(b,i){var d=b.querySelector(".dot");if(d){var s=document.createElement("span");s.className="pi";s.innerHTML=svg(N[i%N.length],16);d.replaceWith(s);}});};})();\n';
  SEO_CSS += '.numstrip{margin:0 0 12px;border:1px solid var(--line);border-radius:10px;background:var(--card,#fff)}.numstrip summary{cursor:pointer;padding:8px 12px;font-size:13px;font-weight:600;color:var(--muted);list-style:none}.numstrip summary::-webkit-details-marker{display:none}.numstrip summary:before{content:"\\25B8";display:inline-block;margin-right:6px;transition:transform .15s}.numstrip[open] summary:before{transform:rotate(90deg)}.numbody{padding:0 14px 12px;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));column-gap:28px}.numbody>.muted{grid-column:1/-1}.backwork{border:0;background:none;font:inherit;font-size:13px;font-weight:600;color:var(--accent,#4F46E5);cursor:pointer;padding:4px 8px;margin-right:6px;border-radius:6px}.backwork:hover{background:rgba(127,127,127,.12)}.howpop{position:fixed;z-index:9999;background:var(--panel);color:var(--ink);border:1px solid var(--line2);border-radius:8px;box-shadow:0 6px 24px rgba(0,0,0,.16);padding:10px 12px;font-size:13px;line-height:1.45;max-height:70vh;overflow:auto}.howpop .hpt{font-weight:600;margin-bottom:6px;color:var(--ink)}.howpop .links a{display:flex;justify-content:space-between;gap:10px;padding:4px 6px;border-radius:5px;color:var(--ink);text-decoration:none}.howpop .links a:hover{background:var(--soft)}.howpop .steps{margin:0;padding-left:18px}.howpop .steps,.howpop .steps li,.howpop a{font-size:13px!important;line-height:1.45}.howpop .steps li{margin:3px 0}.howpop .links{margin-top:8px}';
  SEO_CSS += '.tabs{display:none!important}.seo-shell{display:flex;gap:22px;align-items:flex-start;margin-top:6px}.sh-main{flex:1 1 0;min-width:0}.sh-main .work{display:flex;gap:18px;align-items:flex-start}.sh-main .work>nav.phases{display:none}.sh-main .work>.list{flex:1 1 0;min-width:0}.sh-main .work>.detail{flex:0 0 360px}.leftcol{flex:0 0 270px}.leftcol .phase .pname{cursor:text}.leftcol .phase.on{background:var(--soft)}.numcard{border-top:1px solid var(--line);padding-top:14px}.numcard .kv{font-size:13px;padding:5px 12px}.numcard .muted:last-child{font-size:12px;padding:6px 12px}.rhint{font-size:11.5px;color:var(--muted);padding:0 12px}.toolb.newt{color:var(--muted);border-style:dashed}input.inl{font:inherit;color:inherit;background:var(--panel);border:1px solid var(--accent);border-radius:5px;padding:1px 5px;outline:none;min-width:70px}.toolb[draggable=true]{cursor:grab}@media(max-width:900px){.seo-shell{flex-direction:column}.leftcol{flex:none;width:100%}.sh-main .work{flex-direction:column}.sh-main .work>.detail{flex:none;width:100%}}';
  SEO_CSS += '.leftcol .phase .rb{stroke:color-mix(in srgb,var(--pc) 30%,transparent)}.leftcol .phase{border-radius:8px}.leftcol .phase.on{background:color-mix(in srgb,var(--pc) 14%,transparent)}.leftcol .phase:hover{background:color-mix(in srgb,var(--pc) 8%,transparent)}.leftcol .phase .pnum{color:var(--pc);font-weight:700}.leftcol .phase.on .pname{font-weight:600}.pic{position:relative;width:26px;height:26px;flex:none;margin-right:8px;display:inline-block}.pic .ring{width:26px;height:26px}.pem{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font-style:normal;font-size:11px}.leftcol .rlabel .wchip{font-size:11px;padding:2px 8px;font-weight:500;letter-spacing:0;text-transform:none}';
  SEO_CSS += 'body{font-size:14px}.task{border-radius:6px;border-left:0;min-height:30px;gap:0}.task:hover{background:var(--soft)}.cb{padding:5px 4px 5px 8px}.cb span{width:16px;height:16px;border-radius:4px;border-width:1.5px;font-size:10px}.tx{padding:4px 10px 4px 4px;gap:8px}.id{font-size:11px;font-weight:500;width:26px;flex:0 0 26px}.tx .t{font-size:14px;line-height:1.35}.pill.hw{padding:1px 8px;font-size:11px;font-weight:600;margin-right:6px}.sub{margin:12px 0 2px;padding:5px 8px;border-radius:0;font-size:12px;border-left:0!important;background:transparent!important;border-bottom:1px solid var(--line);color:var(--muted)}.list>.card{border:0;background:transparent;padding:0}.list h2{font-size:20px}.leftcol .phase{padding:4px 8px;border-radius:6px}.card{border-radius:8px}.btn{border-radius:6px}.wchip,.fadd{border-radius:6px}.toolb{border-radius:6px;min-height:30px;padding:4px 9px}.sh-main .work{gap:14px}';
  var seoShim = function (cfg, DATA) {
    var P = 'srseo:', TABS = ['baseline', 'keywords', 'pages', 'citations', 'competitors', 'links', 'journal'];
    var g = function (k) { try { return JSON.parse(localStorage.getItem(P + k)); } catch (e) { return null; } };
    var put = function (k, v) { try { localStorage.setItem(P + k, JSON.stringify(v)); } catch (e) {} try { parent.postMessage({ sr: 'seo', key: k, value: v }, '*'); } catch (e) {} };
    /* every client has its own tables. They used to share one set, so the old shared data is handed to Lifestyle Insurance, where it was typed in. */
    var dk = function (t) { return 'data:' + cfg.id + ':' + t; };
    if (cfg.id === 'life') TABS.forEach(function (t) { if (g(dk(t)) == null && g('data:' + t)) put(dk(t), g('data:' + t)); });
    try { localStorage.setItem('token', 'local'); localStorage.setItem('theme', cfg.dark ? 'dark' : 'light'); } catch (e) {}
    var c = g('client:' + cfg.id);
    if (!c) { c = { id: cfg.id, name: cfg.name, domain: cfg.domain || '', service: cfg.service || '', city: cfg.city || '', start: cfg.start || new Date().toISOString().slice(0, 10), marks: {}, notes: '', updated: new Date().toISOString() }; put('client:' + cfg.id, c); }
    else if (cfg.domain && !c.domain) { c.domain = cfg.domain; put('client:' + cfg.id, c); }
    var json = function (d, st) { return Promise.resolve(new Response(JSON.stringify(d), { status: st || 200, headers: { 'content-type': 'application/json' } })); };
    var summary = function (x) { return { id: x.id, name: x.name, domain: x.domain, service: x.service, city: x.city, complete: Object.keys(x.marks).filter(function (k) { return /^\d/.test(k) && (x.marks[k].s === 'done' || x.marks[k].s === 'na'); }).length, updated: x.updated }; };
    var of = window.fetch.bind(window);
    window.fetch = function (u, o) {
      u = String(u); o = o || {}; var m = (o.method || 'GET').toUpperCase();
      if (/data\/work\.json$/.test(u)) return json(DATA.work);
      if (/data\/baseline\.json$/.test(u)) return json(DATA.baseline);
      if (u.indexOf('/api') !== 0) return of(u, o);
      var path = u.replace(/^\/api/, '').replace(/\/+$/, '') || '/', body = {}; try { body = o.body ? JSON.parse(o.body) : {}; } catch (e) {}
      c = g('client:' + cfg.id) || c;
      if (path === '/login') return json({ token: 'local' });
      if (path === '/clients' && m === 'GET') return json([summary(c)]);
      var d = path.match(/^\/clients\/([a-z0-9-]+)\/data(?:\/([a-z]+))?$/);
      if (d) {
        if (!d[2] && m === 'GET') { var out = {}; TABS.forEach(function (t) { out[t] = g(dk(t)) || { order: [], rows: {} }; }); return json(out); }
        if (d[2] && m === 'PUT') {
          var cur = g(dk(d[2])) || { order: [], rows: {} };
          Object.keys(body.puts || {}).forEach(function (rid) { cur.rows[rid] = body.puts[rid]; });
          (body.dels || []).forEach(function (rid) { delete cur.rows[rid]; });
          if (Array.isArray(body.order)) cur.order = body.order;
          cur.order = cur.order.filter(function (x) { return cur.rows[x]; });
          put(dk(d[2]), cur); return json({ ok: true });
        }
      }
      var mm = path.match(/^\/clients\/([a-z0-9-]+)(\/mark|\/notes|\/meta)?$/);
      if (mm) {
        if (!mm[2] && m === 'GET') return json(c);
        if (!mm[2] && m === 'PUT') { ['name', 'domain', 'service', 'city'].forEach(function (k) { if (body[k] !== undefined) c[k] = String(body[k]).trim(); }); c.updated = new Date().toISOString(); put('client:' + cfg.id, c); return json(c); }
        if (mm[2] === '/mark' && m === 'POST') { if (body.status === 'done' || body.status === 'na') c.marks[body.key] = { s: body.status, t: new Date().toISOString() }; else delete c.marks[body.key]; c.updated = new Date().toISOString(); put('client:' + cfg.id, c); return json({ ok: true, marks: c.marks }); }
        if (mm[2] === '/meta' && m === 'POST') { c.meta = c.meta || {}; c.meta[body.key] = Object.assign({}, c.meta[body.key], body.patch); put('client:' + cfg.id, c); return json({ ok: true }); }
        if (mm[2] === '/notes' && m === 'PUT') { c.notes = String(body.notes || ''); put('client:' + cfg.id, c); return json({ ok: true }); }
      }
      return json({ error: 'Not found' }, 404);
    };
    location.hash = '#/c/' + cfg.id;
    document.documentElement.classList.add('embed');
  };
  /* Tasks layer for the SEO Work tab. Runs inside the SEO iframe, after the app and the embed layer.
     Adds: your own tasks on any phase (one or a pasted list), a Frequency setting on any task, repeating tasks that stay done until due again (reset at midnight, viewer's timezone), and the same task options as the dashboard panel. */
  var seoTasksLayer = function () {
    var CAD = { 'Daily': 1, 'Every 3 days': 3, 'Weekly': 7, 'Fortnightly': 14, 'Monthly': 'm1', 'Every 90 days': 90, 'Quarterly': 'm3' };
    var REPS = ['Daily', 'Every 3 days', 'Weekly', 'Fortnightly', 'Monthly', 'Every 90 days'];
    var ymd = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    var meta = function (k) { return ((S.client && S.client.meta) || {})[k] || {}; };
    var dur = function (m) { m = Math.max(0, Math.round(m || 0)); return m < 60 ? m + 'm' : Math.floor(m / 60) + 'h' + (m % 60 ? ' ' + (m % 60) + 'm' : ''); };
    var cadOf = function (it) {
      var m = meta(it.id).rep; if (m !== undefined && m !== null && m !== '') return m === 'Does not repeat' ? '' : m;
      if (it.rep) return it.rep === 'Does not repeat' ? '' : it.rep;
      if (it.custom) return '';
      var x = /^(Daily|Weekly|Fortnightly|Monthly|Quarterly)\b/.exec(it.text || ''); return x ? x[1] : '';
    };
    var dueOf = function (cad, t) {
      var n = CAD[cad]; if (!n) return ''; var d = new Date(t); d = new Date(d.getFullYear(), d.getMonth(), d.getDate());
      if (typeof n === 'string') { var mo = +n.slice(1), day = d.getDate(); d = new Date(d.getFullYear(), d.getMonth() + mo, 1); var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); d.setDate(Math.min(day, last)); }
      else d.setDate(d.getDate() + n);
      return ymd(d);
    };
    var fmt = function (s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
    var tasksPhase = function () { return (S.work || []).find(function (p) { var n = p._oname || p.name; return n === 'Ongoing' || n === 'Tasks'; }); };
    var edits = function () {
      var e = meta('_edits');
      return { items: e.items || {}, gone: e.gone || {}, sec: e.sec || {}, ph: e.ph || {}, secGone: e.secGone || {}, mv: e.mv || {}, ord: e.ord || {}, newPh: e.newPh || [], phGone: e.phGone || {}, addSec: e.addSec || {}, cols: e.cols || {}, tabsRen: e.tabsRen || {}, tabsGone: e.tabsGone || {}, tabs: e.tabs || [], tabOrd: e.tabOrd || [], dash: Object.assign({ ord: [], col: {}, gone: {}, kv: {} }, e.dash), view: e.view || {},
        acc: Object.assign({ gone: {}, ren: {}, add: [] }, e.acc), base: Object.assign({ gone: {}, ren: {}, add: [], secRen: {}, addSec: [] }, e.base) };
    };
    /* 1108g: own SEO tasks are Eclipse tasks now (Home, battlefronts). The old frame list is copied over once and then only kept as a backup (moved flag). */
    var customs = function () { var cu = ((S.client || {}).meta || {})._custom || {}; return cu.moved ? [] : (cu.list || []); };
    var phN = function (c) { var t = tasksPhase(); return c.ph !== undefined ? c.ph : (t ? t.n : 0); };
    var allItems = function () { var out = []; (S.work || []).forEach(function (p) { (p._base || p.items).forEach(function (it) { if (it.kind !== 's') out.push(it); }); }); customs().forEach(function (c) { out.push({ id: c.id, text: c.text, rep: c.rep, custom: true }); }); return out; };
    var expire = function () {
      if (!S.client || !S.work) return false;
      var today = ymd(new Date()), changed = false;
      allItems().forEach(function (it) {
        var cad = cadOf(it); if (!cad) return;
        var m = S.client.marks[it.id]; if (!m || m.s !== 'done') return;
        if (!m.t) m.t = new Date().toISOString();
        var due = dueOf(cad, m.t);
        if (due && due <= today) { delete S.client.marks[it.id]; changed = true; api('/clients/' + S.client.id + '/mark', 'POST', { key: it.id, status: null }).catch(function () {}); }
      });
      return changed;
    };
    var prep = function () {
      if (!S.client || !S.work) return;
      S.work.forEach(function (p) { if (!p._orig) { p._orig = p.items.slice(); p._oname = p.name === 'Ongoing' ? 'Tasks' : p.name; } });
      var tp = tasksPhase(), ed = edits(), edit = !!S.edit;
      S.work.forEach(function (p) {
        p.name = (ed.ph[p.n] || p._oname) + (edit && ed.phGone[p.n] ? ' (hidden)' : '');
        var isT = p === tp;
        var sink = function (it) { return !edit && it.kind !== 's' && isFin(it.id) && (isT || cadOf(it)) ? 1 : 0; };
        var base = p._orig.filter(function (it) { return edit || it.kind === 's' || !ed.gone[it.id]; }).map(function (it) {
          if (it.kind === 's') return Object.assign({}, it, { text: ed.sec[it.text] || it.text, _o: it.text });
          var e = ed.items[it.id], g = ed.gone[it.id];
          return (e || g) ? Object.assign({}, it, e ? { text: e.text || it.text, how: e.how || it.how } : {}, g ? { _gone: true } : {}) : it;
        });
        p._base = base;
        var chunks = [], cur = { head: null, key: '', rows: [] };
        base.forEach(function (it) { if (it.kind === 's') { chunks.push(cur); cur = { head: it, key: it._o, rows: [] }; } else cur.rows.push(it); });
        chunks.push(cur);
        (ed.addSec[p.n] || []).forEach(function (a) { chunks.push({ head: { kind: 's', text: ed.sec[a.id] || a.text, _o: a.id, _custom: true }, key: a.id, rows: [] }); });
        var byKey = {}; chunks.forEach(function (c) { if (c.head) byKey[c.key] = c; });
        chunks.forEach(function (c) { c.rows = c.rows.filter(function (it) { var t = ed.mv[it.id]; if (t && byKey[t] && byKey[t] !== c) { byKey[t].rows.push(it); return false; } return true; }); });
        var rest = [];
        customs().filter(function (c) { return phN(c) === p.n; }).forEach(function (c) {
          var it = { kind: 't', id: c.id, text: c.text, rep: c.rep, how: c.how || [], links: [], custom: true, sec: c.sec };
          if (c.sec && byKey[c.sec]) byKey[c.sec].rows.push(it); else rest.push(it);
        });
        var ord = ed.ord[p.n] || [], oi = function (it) { var i = ord.indexOf(it.id); return i < 0 ? 1e6 : i; };
        var order = function (rows) { return rows.map(function (x, i) { return [x, i]; }).sort(function (a, b) { return sink(a[0]) - sink(b[0]) || oi(a[0]) - oi(b[0]) || a[1] - b[1]; }).map(function (x) { return x[0]; }); };
        var out = [];
        chunks.forEach(function (c) {
          var sg = c.head && ed.secGone[c.key]; if (sg && !edit) return;
          if (c.head) out.push(sg ? Object.assign({}, c.head, { _gone: true }) : c.head);
          out = out.concat(order(c.rows));
        });
        if (rest.length) out = out.concat([{ kind: 's', text: 'Your tasks', _o: '__your', _virtual: true }], order(rest));
        p.items = out;
      });
    };
    var setM = function (keys, patch) {
      S.client.meta = S.client.meta || {};
      keys.forEach(function (k) { S.client.meta[k] = Object.assign({}, S.client.meta[k], patch); });
      render();
      keys.forEach(function (k) { api('/clients/' + S.client.id + '/meta', 'POST', { key: k, patch: patch }).catch(function (e) { toast('Could not save. ' + e.message); }); });
    };
    var save = function (list) {
      if ((((S.client || {}).meta || {})._custom || {}).moved) return Promise.resolve();
      S.client.meta = S.client.meta || {}; S.client.meta._custom = { list: list };
      return api('/clients/' + S.client.id + '/meta', 'POST', { key: '_custom', patch: { list: list } }).catch(function (e) { toast('Could not save. ' + e.message); });
    };
    var repOpts = function (cur, none) { return '<option value="Does not repeat" ' + (!cur ? 'selected' : '') + '>Does not repeat</option>' + REPS.map(function (r) { return '<option ' + (r === cur ? 'selected' : '') + '>' + r + '</option>'; }).join(''); };
    var addBox = function () {
      return '<div class="fadd"><span class="fplus" aria-hidden="true">+</span><input class="fin" data-fa="line" autocomplete="off" placeholder="Add a task to this phase, or paste a list" aria-label="Add a task to this phase"><span class="fhint">Enter</span></div>';
    };
    var cleanLines = function (txt) {
      var ls = String(txt || '').split(/\r?\n/).map(function (l) { return l.replace(/^\s*(?:[-*+\u2022]\s*)?(?:\[[ xX]?\]\s*)?/, '').replace(/^\s*\d+[.)]\s+/, '').trim(); }).filter(Boolean);
      var first = ls.map(function (l) { var m = /^([A-Za-z][A-Za-z0-9 ]{1,20}?)\s[-\u2013]\s+\S/.exec(l); return m ? m[1].toLowerCase() : ''; });
      if (ls.length > 1 && first[0] && first.every(function (f) { return f === first[0]; })) ls = ls.map(function (l) { return l.replace(/^[^-\u2013]*?\s[-\u2013]\s+/, ''); });
      return ls.map(function (l) { return l.charAt(0).toUpperCase() + l.slice(1); });
    };
    var addLines = function (txt) {
      var lines = cleanLines(txt); if (!lines.length || !S.work || !S.work[S.phase]) return 0;
      parent.postMessage({ sr: 'addT', names: lines, ph: S.work[S.phase].n }, '*');
      setTimeout(function () { var el = document.querySelector('[data-fa="line"][data-ph="' + S.phase + '"]') || document.querySelector('[data-fa="line"]'); if (el) el.focus(); }, 30);
      return lines.length;
    };
    var gcal = function (t, m, c) {
      var d = m.date.replace(/-/g, ''), n = new Date(+m.date.slice(0, 4), +m.date.slice(5, 7) - 1, +m.date.slice(8, 10) + 1), e = ymd(n).replace(/-/g, '');
      return 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + encodeURIComponent(t.text + ' · ' + c.name) + '&dates=' + d + '/' + e;
    };
    var extra = function (t, m) {
      var cad = cadOf(t), spent = m.spent || 0, est = m.est || 0, subs = m.subs || [], sd = subs.filter(function (s) { return s.done; }).length;
      var chip = function (label, on, attrs) { return '<button class="' + (on ? 'on' : '') + '" ' + attrs + '>' + label + '</button>'; };
      return '<div class="pxs"><div class="pxl">Frequency</div><select class="pxsel" style="width:100%" data-cf="rep">' + repOpts(cad) + '</select><div class="pxsub">' + (cad ? 'When ticked it stays done until it is due again, then comes back at midnight.' : 'One time task.') + '</div></div>' +
        '<div class="pxs"><div class="pxl">Attack time</div><input type="time" class="pxin full" data-cf="time" value="' + esc(m.time || '') + '"><div class="pxsub">Exact time you plan to start, e.g. 09:00 or 14:30.</div></div>' +
        '<div class="pxs"><div class="pxl">Time</div><div class="pxsub">Duration, and how much is already done.</div><div class="pxchips">' + [15, 30, 60, 120, 240].map(function (x) { return chip(dur(x), est === x, 'data-ct="est" data-v="' + x + '"'); }).join('') + '</div>' +
        '<div style="height:6px;border-radius:6px;background:var(--line);overflow:hidden;margin:8px 0 4px"><i style="display:block;height:100%;width:' + (est ? Math.min(100, Math.round(spent / est * 100)) : 0) + '%;background:var(--accent)"></i></div>' +
        '<div class="pxsub"><b>' + dur(spent) + '</b> done' + (est ? ' of ' + dur(est) : '') + '</div><div class="pxchips">' + [[15, '+15m'], [30, '+30m'], [60, '+1h'], [-15, '-15m']].map(function (x) { return chip(x[1], false, 'data-ct="log" data-v="' + x[0] + '"'); }).join('') + '</div></div>' +
        (m.date ? '<div class="pxs"><a class="btn" style="text-decoration:none;display:inline-block" href="' + esc(gcal(t, m, S.client)) + '" target="_blank" rel="noopener">Add to Google Calendar ↗</a></div>' : '') +
        '<div class="pxs"><div class="pxl">Subitems <span class="pxsub" style="text-transform:none;letter-spacing:0">' + (subs.length ? sd + ' of ' + subs.length + ' done' : 'None yet') + '</span></div>' +
        subs.map(function (s, i) { return '<div class="row" style="gap:8px;padding:4px 0"><button class="cb sm ' + (s.done ? 'done' : '') + '" data-ct="subt" data-i="' + i + '" aria-label="' + esc(s.name) + '"><span>' + (s.done ? '✓' : '') + '</span></button><span style="flex:1;' + (s.done ? 'text-decoration:line-through;opacity:.6' : '') + '">' + esc(s.name) + '</span><button class="pxx" data-ct="subx" data-i="' + i + '" aria-label="Remove subitem">✕</button></div>'; }).join('') +
        '<input type="text" class="pxin full" data-cf="sub" placeholder="+ Add subitem, press Enter"></div>';
    };
    var saveEd = function (patch) {
      S.client.meta = S.client.meta || {};
      if (!S._restoring) { var us = S._edUndo = S._edUndo || []; us.push(JSON.stringify(S.client.meta._edits || {})); if (us.length > 30) us.shift(); } var ed = Object.assign({}, S.client.meta._edits, patch); S.client.meta._edits = ed;
      return api('/clients/' + S.client.id + '/meta', 'POST', { key: '_edits', patch: ed }).catch(function (e) { toast('Could not save. ' + e.message); });
    };
    var rid = function (pre) { return pre + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); };
    window.__ED = { edits: edits, saveEd: saveEd, rid: rid };
    var inp = function (attrs, val, cls, style) { return '<input class="pxin ' + (cls || '') + '" type="text" ' + attrs + ' value="' + esc(val) + '"' + (style ? ' style="' + style + '"' : '') + '>'; };
    var editCard = function (p) {
      var rows = '', secs = p.items.filter(function (i) { return i.kind === 's' && !i._virtual; });
      var sopts = function (cur) { return '<option value="">Move to section...</option>' + secs.map(function (s) { return '<option value="' + esc(s._o) + '"' + (s._o === cur ? ' selected' : '') + '>' + esc(s.text) + '</option>'; }).join(''); };
      var curSec = '';
      p.items.forEach(function (it, ix) {
        if (it.kind === 's') {
          curSec = it._o;
          if (it._virtual) { rows += '<div class="sub edsec"><span>Your tasks</span></div>'; return; }
          rows += '<div class="sub edsec">' + inp('data-ed="sec" data-o="' + esc(it._o) + '" aria-label="Section name"', it.text) +
            (it._gone ? '<button class="btn small" data-ed="secrestore" data-o="' + esc(it._o) + '">Restore section</button>' : '<button class="btn small" data-ed="secdel" data-o="' + esc(it._o) + '">Delete section</button>') + '</div>';
          return;
        }
        var prevS = p.items[ix - 1] && p.items[ix - 1].kind === 's', nextS = !p.items[ix + 1] || p.items[ix + 1].kind === 's';
        rows += '<div class="erow' + (it._gone ? ' gone' : '') + '" data-dt="task" data-id="' + esc(it.id) + '"><span class="eord"><span class="ddgrip" draggable="true" data-dd="task" data-id="' + esc(it.id) + '" title="Drag to reorder">⋮⋮</span><button class="pxx" data-ed="up" data-k="' + esc(it.id) + '" aria-label="Move up"' + (prevS ? ' disabled' : '') + '>↑</button><button class="pxx" data-ed="down" data-k="' + esc(it.id) + '" aria-label="Move down"' + (nextS ? ' disabled' : '') + '>↓</button></span>' +
          '<div class="ebody">' + inp('data-ed="text" data-k="' + esc(it.id) + '" aria-label="Task name"' + (it._gone ? ' disabled' : ''), it.text) +
          '<textarea class="pxin ehow" rows="' + Math.max(2, Math.min(7, (it.how || []).length + 1)) + '" data-ed="how" data-k="' + esc(it.id) + '" placeholder="How to do it. One step per line." aria-label="How to do it"' + (it._gone ? ' disabled' : '') + '>' + esc((it.how || []).map(function (h) { return typeof h === 'string' ? h : (h && h.text) || ''; }).join('\n')) + '</textarea>' +
          (secs.length && !it._gone ? '<select class="pxsel" data-ed="mv" data-k="' + esc(it.id) + '" aria-label="Move to section">' + sopts('') + '</select>' : '') + '</div>' +
          (it._gone ? '<button class="btn small" data-ed="restore" data-k="' + esc(it.id) + '">Restore</button>' : '<button class="pxx edel" data-ed="del" data-k="' + esc(it.id) + '" aria-label="Delete task" title="Delete task">✕</button>') + '</div>';
      });
      return '<div class="card" style="padding:10px">' + (rows || '<div class="muted" style="padding:12px">Nothing in this phase yet. Add a section or a task.</div>') + '</div>';
    };
    var spanOf = function (h, start) { var re = /<(\/?)div\b/g, d = 0, m; re.lastIndex = start; while ((m = re.exec(h))) { d += m[1] ? -1 : 1; if (d === 0) { return h.indexOf('>', m.index) + 1; } } return -1; };
    var _wv = workView;
    workView = function () {
      var p = S.work && S.work[S.phase]; if (!p || !S.client) return _wv();
      expire(); prep();
      var out = _wv(), today = ymd(new Date());
      if (S.edit) {
        var cs = out.indexOf('<div class="card" style="padding:8px">'), ce = cs < 0 ? -1 : spanOf(out, cs), edz = edits();
        var gonePh = !!edz.phGone[p.n], isCustPh = !!p.custom;
        var actions = '<div class="row" style="gap:8px;margin-bottom:10px;flex-wrap:wrap"><button class="btn" data-ed="secadd">+ Add section</button>' +
          '<button class="btn" data-ed="' + (gonePh ? 'phrestore' : 'phhide') + '">' + (gonePh ? 'Restore this phase' : 'Hide this phase') + '</button>' +
          (isCustPh ? '<button class="btn" data-ed="phdel">' + (S.confirmDel === 'ph' + p.n ? 'Click again to delete' : 'Delete this phase') + '</button>' : '') + '</div>';
        if (cs >= 0 && ce > 0) out = out.slice(0, cs) + actions + addBox() + editCard(p) + out.slice(ce);
        out = out.replace(/(<h2 style="font-size:24px">)\d+\. [^<]*(<\/h2>)/, '$1' + p.n + '. ' + inp('data-ed="ph" data-n="' + p.n + '" aria-label="Phase name"', edz.ph[p.n] || p._oname, '', 'font-size:20px;font-weight:700;max-width:420px;display:inline-block') + '$2');
        out = out.replace('</nav>', '<button class="btn" style="margin-top:8px;width:100%" data-ed="phadd">+ Add phase</button></nav>');
        return out;
      }
      out = out.replace('<button class="btn" data-ct="open">+ Add your own task</button>', '<button class="btn" data-ct="open">+ Add your own task</button> <button class="btn" data-ed="start">Edit checklist and process</button>');
      p.items.forEach(function (it) {
        if (it.kind === 's') return;
        var cad = cadOf(it), m = S.client.marks[it.id], bits = [], explicit = it.custom || meta(it.id).rep;
        if (explicit && cad) bits.push(cad);
        if (cad && m && m.s === 'done') { var due = dueOf(cad, m.t || new Date().toISOString()); if (due && due > today) bits.push('back ' + fmt(due)); }
        if (bits.length) { var tt = '<span class="tt">' + esc(it.text) + '</span>'; out = out.replace(tt, tt + '<span class="pill gray">' + esc(bits.join(' · ')) + '</span>'); }
        if (it.custom) out = out.replace('<span class="id">' + it.id + '</span>', '<span class="id">+</span>');
      });
      out = out.replace('<div class="card" style="padding:8px">', addBox() + '<div class="card" style="padding:8px">');
      var sel = S.sel && allItems().find(function (x) { return x.id === S.sel; });
      if (sel) {
        var m2 = meta(sel.id), mark = '<div class="pxs"><div class="pxl">Notes</div>';
        out = out.replace(mark, extra(sel, m2) + mark);
        if (sel.custom) out = out.replace('<div class="pxf">', '<div class="pxf"><button class="pxna" data-ct="del">Delete task</button>');
      }
      return out;
    };
    /* focus list + journey map, tools tabs kept quiet */
    var _wv3 = workView;
    var journey = function () {
      var W = 1100, H = 250, n = S.work.length, pts = S.work.map(function (p, i) { return { x: 100 + i * ((W - 200) / Math.max(1, n - 1)), y: H / 2 + Math.sin(i * 1.15) * 62 }; });
      var d = 'M' + pts[0].x + ',' + pts[0].y; for (var i = 1; i < n; i++) { var a = pts[i - 1], b = pts[i], mx = (a.x + b.x) / 2; d += ' C' + mx + ',' + a.y + ' ' + mx + ',' + b.y + ' ' + b.x + ',' + b.y; }
      var cur = S.work.findIndex(function (p) { var c = counts(p); return c.done < c.total; }); if (cur < 0) cur = n - 1;
      var hills = [0, 1, 2, 3, 4, 5].map(function (k) { return '<ellipse cx="' + (110 + k * 190) + '" cy="' + (k % 2 ? 40 : 215) + '" rx="' + (62 + k * 6) + '" ry="30" fill="none" stroke="#8B6E43" stroke-opacity=".28"/><ellipse cx="' + (110 + k * 190) + '" cy="' + (k % 2 ? 40 : 215) + '" rx="' + (34 + k * 4) + '" ry="15" fill="none" stroke="#8B6E43" stroke-opacity=".28"/>'; }).join('');
      var stops = S.work.map(function (p, i) {
        var c = counts(p), pc = c.total ? c.done / c.total : 0, r = 17 + Math.min(8, c.total / 6), pt = pts[i], on = i === S.phase, col = PC[i % PC.length], up = i % 2 === 0, nm = p.name.length > 18 ? p.name.slice(0, 17) + '…' : p.name;
        return '<g class="jstop' + (on ? ' on' : '') + '" data-a="phase" data-k="' + i + '" tabindex="0" role="button" aria-label="' + esc(p.name) + ', ' + c.done + ' of ' + c.total + ' done"><circle cx="' + pt.x + '" cy="' + pt.y + '" r="' + r + '" fill="' + col + '" fill-opacity="' + (0.35 + pc * 0.65) + '" stroke="' + (on ? '#16233B' : '#F6ECD3') + '" stroke-width="' + (on ? 4 : 3) + '"/><text class="jn" x="' + pt.x + '" y="' + (pt.y + 4) + '" text-anchor="middle">' + c.done + '/' + c.total + '</text><text class="jl" x="' + pt.x + '" y="' + (pt.y + (up ? -r - 8 : r + 17)) + '" text-anchor="middle">' + esc(nm) + '</text>' + (c.total && pc === 1 ? '<path d="M' + (pt.x + r - 4) + ',' + (pt.y - r + 2) + ' v-22 l17,5 l-17,5z" fill="#3FA56A" stroke="#16233B"/>' : '') + '</g>';
      }).join('');
      return '<div class="jmap"><svg viewBox="0 0 ' + W + ' ' + H + '" role="group" aria-label="Journey map of phases"><defs><radialGradient id="jpp" cx="50%" cy="45%" r="75%"><stop offset="0" stop-color="#F1E5C9"/><stop offset="1" stop-color="#D2BE93"/></radialGradient></defs><rect width="' + W + '" height="' + H + '" fill="url(#jpp)"/>' + hills +
        '<path d="' + d + '" fill="none" stroke="#F6ECD3" stroke-width="11" stroke-linecap="round"/><path d="' + d + '" fill="none" stroke="#16233B" stroke-width="3.2" stroke-dasharray="9 7" stroke-linecap="round"/>' + stops +
        '<circle cx="' + pts[cur].x + '" cy="' + pts[cur].y + '" r="' + (26 + Math.min(8, counts(S.work[cur]).total / 6)) + '" fill="none" stroke="#E0A33A" stroke-width="3" stroke-dasharray="4 4" pointer-events="none"/><text x="' + pts[cur].x + '" y="' + (pts[cur].y + (cur % 2 === 0 ? 56 : -50)) + '" text-anchor="middle" class="jhere" pointer-events="none">YOU ARE HERE</text><rect x="3" y="3" width="' + (W - 6) + '" height="' + (H - 6) + '" fill="none" stroke="#6B5535" stroke-width="3"/></svg></div>';
    };
    workView = function () {
      var out = _wv3();
      if (S.edit || !S.client || !S.work || !S.work[S.phase]) return out;
      var mode = S.wv || (function () { try { return localStorage.getItem('srwv') || 'list'; } catch (e) { return 'list'; } })(), hide = !!S.hideDone, C = 2 * Math.PI * 10;
      var nav = S.work.map(function (q, i) {
        var c = counts(q), pc = c.total ? c.done / c.total : 0, col = PC[i % PC.length];
        return '<button class="phase ' + (i === S.phase ? 'on' : '') + '" style="--pc:' + col + '" data-a="phase" data-k="' + i + '"><span class="l"><svg class="ring" viewBox="0 0 26 26" aria-hidden="true"><circle class="rb" cx="13" cy="13" r="10"/><circle cx="13" cy="13" r="10" stroke="' + col + '" stroke-dasharray="' + C + '" stroke-dashoffset="' + C * (1 - pc) + '" transform="rotate(-90 13 13)"/></svg><span>' + q.n + '. ' + esc(q.name) + '</span><span class="muted" style="font-size:12px;font-weight:600">' + c.done + '/' + c.total + '</span></span></button>';
      }).join('');
      out = out.replace(/<nav class="phases"[^>]*>[\s\S]*?<\/nav>/, '<nav class="phases" aria-label="Phases">' + nav + '</nav>');
      out = out.split('<span class="id">+</span>').join('<span class="id yours">yours</span>');
      out = out.replace('<div class="work">', '<div class="work' + '' + (hide ? ' hidedone' : '') + '">');
      var tool = '<div class="wtool"><button class="wchip ' + (hide ? 'on' : '') + '" data-wv="hide" aria-pressed="' + hide + '">Hide done</button></div>';
      return out;
    };
    var _r = render;
    render = function () { expire(); _r(); };
    window.addEventListener('message', function (e) { if (e.data && e.data.sr === 'edit') { S.edit = !S.edit; render(); } });
    /* ---- everything editable: tabs, columns, baseline metrics, access items, phases, sections, new tables ---- */
    var TABS0 = TABS.map(function (t) { return t.slice(); }), SH0 = SHEET_TABS.slice(), ACC0 = ACCESS.map(function (a) { return a.slice(); });
    var applyAll = function () {
      if (!S.client) return;
      var ed = edits(), edit = !!S.edit, SP = window.__SPECS;
      TABS.length = 0; SHEET_TABS.length = 0;
      TABS0.forEach(function (t) { var g = ed.tabsGone[t[0]]; if (t[0] === 'dash' || (g && !edit)) return; TABS.push([t[0], (ed.tabsRen[t[0]] || t[1]) + (g ? ' (hidden)' : '')]); });
      SH0.forEach(function (k) { if (!(ed.tabsGone[k] && !edit)) SHEET_TABS.push(k); });
      ed.tabs.forEach(function (t) { TABS.push([t.id, t.title]); SHEET_TABS.push(t.id); });
      if (ed.tabOrd.length) { var rank = function (id) { var i = ed.tabOrd.indexOf(id); return i < 0 ? 999 : i; }, keep = TABS.map(function (t, i) { return [t, i]; }); keep.sort(function (a, b) { return rank(a[0][0]) - rank(b[0][0]) || a[1] - b[1]; }); var sorted = keep.map(function (x) { return x[0]; }); TABS.length = 0; sorted.forEach(function (t) { TABS.push(t); }); }
      if (!TABS.some(function (t) { return t[0] === S.tab; })) S.tab = 'work';
      if (SP) Object.keys(SP).forEach(function (tab) {
        var sp = SP[tab]; if (!sp._c0) { sp._c0 = sp.cols.slice(); sp._t0 = sp.title; }
        var ce = ed.cols[tab] || {};
        sp.cols = sp._c0.filter(function (c) { return c.first || !(ce.gone || {})[c.k]; }).map(function (c) { return (ce.ren || {})[c.k] ? Object.assign({}, c, { label: ce.ren[c.k] }) : c; }).concat((ce.add || []).map(function (a) { return { k: a.k, label: a.label, w: 170 }; }));
        if (ce.ord && ce.ord.length) { var rk = function (c) { var i = ce.ord.indexOf(c.k); return c.first ? -1 : (i < 0 ? 9999 : i); }, ix = sp.cols.map(function (c, i) { return [c, i]; }); ix.sort(function (a, b) { return rk(a[0]) - rk(b[0]) || a[1] - b[1]; }); sp.cols = ix.map(function (x) { return x[0]; }); }
        sp.title = ed.tabsRen[tab] || sp._t0;
      });
      ACCESS.length = 0;
      ACC0.forEach(function (a) { if (ed.acc.gone[a[0]] && !edit) return; ACCESS.push([a[0], (ed.acc.ren[a[0]] || a[1]) + (ed.acc.gone[a[0]] ? ' (hidden)' : '')]); });
      (ed.acc.add || []).forEach(function (a) { ACCESS.push([a.id, a.text]); });
      ACCESS.forEach(function (a) { if (!ACC_ICON[a[0]]) ACC_ICON[a[0]] = ['#475569', 'list']; });
      if (S.baselineDef) {
        if (!S._b0) S._b0 = S.baselineDef.slice();
        var be = ed.base, secOf = null, out = [], addAt = {};
        var SEC07 = { 'Business results (client reported)': 'Baseline', 'Rankings': 'Baseline', 'GA4': 'Baseline', 'Google Business Profile': 'GMB', 'Search Console': 'On-page', 'Bing': 'Website technical', 'Content': 'Service and area pages', 'Authority and listings': 'Links' }; // 1107a: baseline grouped by phase; own metrics added under an old group move with it
        (be.add || []).forEach(function (m) { var sk = SEC07[m.sec] || m.sec || ''; (addAt[sk] = addAt[sk] || []).push(m); });
        var flush = function () { (addAt[secOf || ''] || []).forEach(function (m) { out.push({ id: m.id, label: m.label, where: m.where || '', freq: m.freq || 'Monthly' }); }); delete addAt[secOf || '']; };
        S._b0.forEach(function (m) {
          if (m.section) { flush(); secOf = m.section; out.push({ section: be.secRen[m.section] || m.section, _o: m.section }); return; }
          if (be.gone[m.id] && !edit) return;
          var r = be.ren[m.id] || {}; out.push({ id: m.id, label: r.label || m.label, where: r.where !== undefined ? r.where : m.where, freq: r.freq || m.freq, _gone: !!be.gone[m.id] });
        });
        flush(); Object.keys(addAt).forEach(function (k) { secOf = k; flush(); });
        (be.addSec || []).forEach(function (s2) { out.push({ section: s2.label, _o: s2.id }); (be.add || []).filter(function (m) { return m.sec === s2.id; }).forEach(function (m) { out.push({ id: m.id, label: m.label, where: m.where || '', freq: m.freq || 'Monthly' }); }); });
        S.baselineDef = out;
      }
      if (S.work) {
        if (!S._w0) S._w0 = S.work.slice(); S._wc = S._wc || {};
        var maxN = Math.max.apply(null, S._w0.map(function (p) { return p.n; })), list = S._w0.slice();
        ed.newPh.forEach(function (np, i) { var ex = S._wc[np.id]; if (!ex) { ex = S._wc[np.id] = { n: maxN + 1 + i, name: np.name, items: [], custom: true, _oname: np.name, _id: np.id }; } ex.n = maxN + 1 + i; list.push(ex); });
        S.work = list.filter(function (p) { return edit || !ed.phGone[p.n]; });
        if (S.phase >= S.work.length) S.phase = 0;
      }
    };
    var _cv = clientView;
    clientView = function () {
      applyAll(); _cv();
      if (!S.client) return;
      var w = document.querySelector('.wrap'), tb = document.querySelector('.tabs');
      var ed2 = edits();
      var wk = document.querySelector('.wrap .work');
      if (wk) { if (ed2.view.nobars) wk.classList.add('nobars'); if (ed2.view.nocnt) wk.classList.add('nocnt'); if (ed2.view.noid) wk.classList.add('noid'); }
      if (tb && w && S.work && !document.querySelector('.seo-shell')) {
        tb.style.display = 'none';
        var nodes = []; for (var nn = tb.nextElementSibling; nn; nn = nn.nextElementSibling) nodes.push(nn);
        var main = document.createElement('div'); main.className = 'sh-main'; nodes.forEach(function (n2) { main.appendChild(n2); });
        var inWork = S.tab === 'work', CC = 62.83;
        var PI = ['🔎', '📍', '🛠️', '📄', '🧩', '⭐', '📚', '🔗', '🤖', '✅'];
        var phh = S.work.map(function (q, i) {
          var c2 = counts(q), pc = c2.total ? c2.done / c2.total : 0, col = PC[i % PC.length];
          return '<button class="phase ' + (inWork && i === S.phase ? 'on' : '') + '" style="--pc:' + col + '" data-a="phase" data-k="' + i + '" data-ph="' + q.n + '"><span class="l"><span class="pic"><svg class="ring" viewBox="0 0 26 26" aria-hidden="true"><circle class="rb" cx="13" cy="13" r="10"/><circle cx="13" cy="13" r="10" stroke="' + col + '" stroke-dasharray="' + CC + '" stroke-dashoffset="' + CC * (1 - pc) + '" transform="rotate(-90 13 13)"/></svg></span><span><span class="pnum">' + q.n + '. </span><span class="pname">' + esc(q.name) + '</span></span><span class="muted" style="font-size:12px;font-weight:600">' + c2.done + '/' + c2.total + '</span></span></button>';
        }).join('');
        /* 1106w: tools sit in their own column on the right, like Routine on the ads projects. Only Access, Baseline, Keywords and Page audit (plus tables you made yourself). Numbers moved to the Target tab. */
        var KEEP = { access: 1, baseline: 1, keywords: 1, pages: 1 }, own = {}; ed2.tabs.forEach(function (t) { own[t.id] = 1; });
        var st0 = {}; try { st0 = Sheets.dashStats(); } catch (x) {}
        var TI = { access: '<rect x="4" y="10" width="16" height="10" rx="2.5"/><path d="M8 10V7a4 4 0 0 1 8 0v3"/>', baseline: '<path d="M4 19h16"/><path d="M7 15l4-4 3 3 5-6"/>', keywords: '<circle cx="11" cy="11" r="6.5"/><path d="m20 20-4.2-4.2"/>', pages: '<path d="M7 3.5h7l4 4V20a.5.5 0 0 1-.5.5h-10A.5.5 0 0 1 7 20z" transform="translate(-1 0)"/><path d="M13 3.5V8h4.5"/><path d="M9 13h6M9 16.5h4"/>', own: '<rect x="4" y="4.5" width="16" height="15" rx="2.5"/><path d="M4 10h16M10 10v9.5"/>' };
        var subOf = function (k) {
          if (k === 'access') return 'Logins and setup';
          if (k === 'baseline') { var d0 = st0.due || {}; return d0.overdue ? d0.overdue + ' overdue' : d0.need ? d0.need + ' to log' : 'Starting numbers'; }
          if (k === 'keywords') return st0.kwTotal ? st0.kwTotal + ' tracked · ' + (st0.top3 || 0) + ' in top 3' : 'Rankings to track';
          if (k === 'pages') return st0.fix || st0.create ? (st0.fix || 0) + ' to fix · ' + (st0.create || 0) + ' to create' : 'Pages to check';
          return 'Your table';
        };
        var tls = TABS.filter(function (t) { return KEEP[t[0]] || own[t[0]]; }).map(function (t) {
          var nb = t[0] === 'baseline' && st0.due && st0.due.overdue ? '<span class="tdot" title="Overdue items"></span>' : '';
          return '<button class="toolb' + (S.tab === t[0] ? ' on' : '') + '" draggable="true" data-a="tab" data-k="' + t[0] + '"><span class="tic"><svg viewBox="0 0 24 24" aria-hidden="true">' + (TI[t[0]] || TI.own) + '</svg></span><span class="tbody"><span class="tname">' + esc(t[1]) + '</span><span class="tsub">' + esc(subOf(t[0])) + '</span></span>' + nb + '<span class="tchev" aria-hidden="true">›</span></button>';
        }).join('');
        var lc2 = document.createElement('div'); lc2.className = 'leftcol';
        lc2.innerHTML = '<div class="sh-h"><h2>Phases</h2><button class="wchip' + (S.hideDone ? ' on' : '') + '" data-wv="hide" aria-pressed="' + !!S.hideDone + '">Hide done</button></div><nav class="phases sh-card" aria-label="Phases">' + phh + '</nav>';
        var tc = document.createElement('div'); tc.className = 'toolcol';
        var inTool = S.tab !== 'work', vkey = S.tab + ':' + (S.tab === 'work' ? S.phase : ''), swap = S._vk !== undefined && S._vk !== vkey; S._vk = vkey;
        if (swap) main.classList.add('swap');
        tc.innerHTML = '<div class="sh-h"><h2>Tools</h2></div><div class="toolgrid sh-card">' + (inTool ? '<button class="toolb tback" data-a="tab" data-k="work"><span class="tic"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14.5 6 8.5 12l6 6"/></svg></span><span class="tbody"><span class="tname">Back to tasks</span><span class="tsub">Phases and checklist</span></span></button><div class="tsep"></div>' : '') + tls + '</div>';
        var shell = document.createElement('div'); shell.className = 'seo-shell' + (inTool ? ' intool' : ''); shell.appendChild(lc2); shell.appendChild(main); shell.appendChild(tc); tb.insertAdjacentElement('afterend', shell);
      }
      var two = document.querySelector('.wrap .two');
      if (S.tab === 'dash' && two) {
        var cards = Array.prototype.slice.call(two.querySelectorAll(':scope > div > .card'));
        if (cards.length === 5) {
          var IDS = ['progress', 'focus', 'phases', 'numbers', 'links'], NAMES = { progress: 'Progress bar', focus: 'Focus', phases: 'Phases', numbers: 'Numbers', links: 'Quick links' }, byId = {};
          cards.forEach(function (c, i) { byId[IDS[i]] = c; c.setAttribute('data-blk', IDS[i]); });
          var dc = ed2.dash, colOf = function (id) { return dc.col[id] || (IDS.indexOf(id) < 3 ? 'l' : 'r'); };
          var order = dc.ord.filter(function (id) { return byId[id]; }); IDS.forEach(function (id) { if (order.indexOf(id) < 0) order.push(id); });
          var colsEl = two.querySelectorAll(':scope > div'), L = colsEl[0], R = colsEl[1];
          order.forEach(function (id) {
            var c = byId[id], gone = !!dc.gone[id];
            if (gone && !S.edit) { c.remove(); return; }
            (colOf(id) === 'l' ? L : R).appendChild(c);
            if (gone) c.classList.add('blkgone');
            if (S.edit) {
              var colIds = order.filter(function (x) { return colOf(x) === colOf(id); }), ci = colIds.indexOf(id);
              c.setAttribute('data-dt', 'blk'); c.setAttribute('data-id', id); c.insertAdjacentHTML('afterbegin', '<div class="blkbar" draggable="true" data-dd="blk" data-id="' + id + '"><b>⋮⋮ ' + NAMES[id] + (gone ? ' (hidden)' : '') + '</b><span>' +
                '<button data-ed="blkmv" data-b="' + id + '" data-d="-1"' + (ci === 0 ? ' disabled' : '') + ' aria-label="Move up">↑</button><button data-ed="blkmv" data-b="' + id + '" data-d="1"' + (ci === colIds.length - 1 ? ' disabled' : '') + ' aria-label="Move down">↓</button>' +
                '<button data-ed="blkcol" data-b="' + id + '" aria-label="Move to the other column">' + (colOf(id) === 'l' ? '→' : '←') + '</button>' +
                '<button data-ed="' + (gone ? 'blkshow' : 'blkhide') + '" data-b="' + id + '">' + (gone ? 'Show' : 'Hide') + '</button></span></div>');
            }
          });
          var nc = byId.numbers; if (nc) Array.prototype.slice.call(nc.querySelectorAll('.kv')).forEach(function (kv) {
            var lab = (kv.querySelector('.muted') || {}).textContent || '', gone = !!dc.kv[lab];
            if (gone && !S.edit) { kv.remove(); return; }
            if (gone) kv.classList.add('blkgone');
            if (S.edit) kv.insertAdjacentHTML('beforeend', '<button class="pxx" data-ed="' + (gone ? 'kvshow' : 'kvhide') + '" data-k="' + esc(lab) + '" aria-label="' + (gone ? 'Show row' : 'Hide row') + '" style="margin-left:8px">' + (gone ? '+' : '✕') + '</button>');
          });
        }
      }
    };
    /* 1108f: one Tasks card (Your tasks, then every phase folding open in place), Routine and Tools on the right. Edit checklist mode keeps the old layout. */
    var NV_CAD = ['Daily', 'Every 3 days', 'Weekly', 'Fortnightly', 'Monthly', 'Every 90 days', 'Quarterly'], NV_LBL = { Fortnightly: 'Every 2 weeks' };
    S._howIn = S._howIn || {};
    var nvFold = function () { try { return JSON.parse(localStorage.getItem('srseo:fold:' + S.client.id)); } catch (e) { return null; } };
    var nvClean = function (t) { var s = String(t || '').replace(/^(Daily|Weekly|Fortnightly|Monthly|Quarterly|Every \d+ days)\s*:\s*/i, ''); return s.charAt(0).toUpperCase() + s.slice(1); };
    var nvAv = function (o) { if (!o) return ''; var i = String(o).trim().charAt(0).toUpperCase(); return '<span class="nv-av" data-o="' + esc(i) + '" title="' + esc(o) + '">' + esc(i) + '</span>'; };
    var nvRow = function (it) {
      if (it.et) return '<div class="task nv-t' + (it.done ? ' fin' : '') + (S._etJust === it.eid ? ' just' : '') + (it.sel ? ' picked' : '') + '"><button class="cb' + (it.done ? ' done' : '') + '" data-et="' + it.eid + '" aria-label="' + (it.done ? 'Mark not done' : 'Mark done') + ': ' + esc(it.text) + '"><span>' + (it.done ? '✓' : '') + '</span></button>' +
        '<button class="tx" data-eo="' + it.eid + '"><span class="t"><span class="tt">' + esc(it.text) + '</span>' + (it.sub ? '<span class="nv-m' + (it.late ? ' due' : '') + '">' + esc(it.sub) + '</span>' : '') + '</span></button>' + nvAv(it.owner) + '<button class="nv-pick" data-es="' + it.eid + '" aria-pressed="' + !!it.sel + '" aria-label="Select task" title="Select (or Cmd/Ctrl + click the task)">✓</button></div>';
      var fin = isFin(it.id), m = meta(it.id), hw = (it.how || []).length, open = hw && S._howIn[it.id];
      var h = '<div class="task nv-t' + (fin ? ' fin' : '') + (S.just === it.id ? ' just' : '') + (S.sel === it.id ? ' sel' : '') + '">' + check(it.id, it.text) +
        '<button class="tx" data-pa="psel" data-k="' + esc(it.id) + '">' + (it.custom ? '' : '<span class="id">' + esc(it.id) + '</span>') + '<span class="t"><span class="tt">' + esc(it.text) + '</span></span></button>' +
        (status(it.id) === 'na' ? '<span class="pill gray">N/A</span>' : '') +
        (hw ? '<button class="nv-how' + (open ? ' on' : '') + '" data-nh="' + esc(it.id) + '" aria-expanded="' + !!open + '">How</button>' : '') + nvAv(m.owner) + '</div>';
      if (open) { var tl = []; try { tl = taskLinks(it, S.client) || []; } catch (x) {} h += '<div class="nv-howb"><ol>' + it.how.map(function (x) { return '<li>' + esc(typeof x === 'string' ? x : (x && x.text) || '') + '</li>'; }).join('') + '</ol>' + (tl.length ? linkList(tl) : '') + '</div>'; }
      return h;
    };
    var nvView = function () {
      var tp = tasksPhase(), tpi = Math.max(0, S.work.indexOf(tp)), routine = [], yours = [], phs = [], open = 0, first = null, today = ymd(new Date());
      var fin = function (x) { return x.et ? x.done : isFin(x.id); };
      var ET = (S._et || []).map(function (t) { var late = !t.done && t.date && t.date < today; return { et: true, eid: t.id, id: 'e' + t.id, text: t.name, done: !!t.done, owner: t.owner, ph: t.ph, rep: t.repeat, sel: !!t.sel, late: late, sub: t.repeat || t.done || !t.date || t.date === today ? '' : (late ? 'Overdue · ' : '') + fmt(t.date) }; });
      var etPh = function (n) { return ET.filter(function (x) { return !x.rep && x.ph === n && (!tp || n !== tp.n); }); };
      ET.forEach(function (x) { if (x.rep) routine.push(x); else if (!S.work.some(function (q) { return q.n === x.ph; }) || (tp && x.ph === tp.n)) yours.push(x); });
      S.work.forEach(function (p, i) {
        var secs = [], cur = null;
        (p.items || []).forEach(function (it) {
          if (it.kind === 's') { cur = { head: it, rows: [] }; secs.push(cur); return; }
          if (it._gone) return;
          if (cadOf(it)) { routine.push(it); return; }
          if (it.custom && p === tp) { yours.push(it); return; }
          if (!cur) { cur = { head: null, rows: [] }; secs.push(cur); }
          cur.rows.push(it);
        });
        var mine = etPh(p.n); if (mine.length) secs.push({ head: { text: 'Your tasks' }, rows: mine });
        var all = []; secs.forEach(function (s) { all = all.concat(s.rows); });
        if (!all.length && p === tp) return;
        var d = all.filter(fin).length; open += all.length - d;
        if (first === null && d < all.length) first = p.n;
        phs.push({ p: p, i: i, secs: secs, d: d, t: all.length });
      });
      open += yours.filter(function (x) { return !fin(x); }).length;
      var fo = nvFold(); if (!fo) { fo = {}; fo[first === null ? (phs[0] && phs[0].p.n) : first] = true; } S._nvFo = fo;
      var C = 2 * Math.PI * 7.5;
      var phHtml = phs.map(function (x) {
        var p = x.p, pc = x.t ? x.d / x.t : 0, on = !!fo[p.n];
        var h = '<div class="nv-ph' + (on ? ' open' : '') + '" style="--pc:' + PC[x.i % PC.length] + '"><button class="nv-phh" data-nf="' + p.n + '" aria-expanded="' + on + '"><svg class="nv-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="m9 6 6 6-6 6"/></svg>' +
          '<svg class="nv-ring" viewBox="0 0 20 20" aria-hidden="true"><circle class="rb" cx="10" cy="10" r="7.5"/><circle cx="10" cy="10" r="7.5" stroke-dasharray="' + C + '" stroke-dashoffset="' + C * (1 - pc) + '" transform="rotate(-90 10 10)"/></svg>' +
          '<span class="nv-pn">' + p.n + '. ' + esc(p.name) + '</span><span class="nv-bar"><i style="width:' + Math.round(pc * 100) + '%"></i></span><span class="nv-ct">' + x.d + '/' + x.t + '</span></button>';
        if (on) {
          h += '<div class="nv-phb">';
          x.secs.forEach(function (s, si) { if (!s.rows.length) return; if (s.head) h += '<div class="nv-sec" style="--sc:' + PC[(x.i + si) % PC.length] + '"><span>' + esc(s.head.text) + '</span><b>' + s.rows.filter(fin).length + '/' + s.rows.length + '</b></div>'; h += s.rows.map(nvRow).join(''); });
          h += '<div class="nv-add"><span aria-hidden="true">+</span><input data-fa="line" data-ph="' + x.i + '" autocomplete="off" placeholder="Add your own task" aria-label="Add a task to ' + esc(p.name) + '"></div></div>';
        }
        return h + '</div>';
      }).join('');
      var tasks = '<div class="sh-h"><h2>Tasks<span class="nv-n">' + open + ' open</span></h2></div><div class="sh-card nv-card"><div class="nv-addtop"><input class="nv-in" data-fa="line" data-ph="' + tpi + '" autocomplete="off" placeholder="Add a task, or paste a list" aria-label="Add a task"><button class="nv-addb" data-nadd="1">Add</button></div>' +
        (yours.length ? '<div class="nv-yl">' + yours.map(nvRow).join('') + '</div>' : '') + '<div class="nv-phs">' + phHtml + '</div></div>';
      var groups = {}, due = 0; routine.forEach(function (it) { var c = it.et ? it.rep : cadOf(it); (groups[c] = groups[c] || []).push(it); });
      var rg = NV_CAD.concat(Object.keys(groups).filter(function (c) { return NV_CAD.indexOf(c) < 0; })).filter(function (c) { return groups[c]; }).map(function (c) {
        var list = groups[c];
        var lead = '<div class="nv-rg"><div class="nv-rgh"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12a8 8 0 0 1 13.7-5.6L20 8.5"/><path d="M20 4v4.5h-4.5"/><path d="M20 12a8 8 0 0 1-13.7 5.6L4 15.5"/><path d="M4 20v-4.5h4.5"/></svg><span>' + esc(NV_LBL[c] || c) + '</span><b>' + list.filter(fin).length + '/' + list.length + '</b></div>' + list.map(function (it) {
          if (it.et) { var dt = (S._et || []).find(function (t) { return t.id === it.eid; }) || {}; if (!it.done && (!dt.date || dt.date <= today)) due++; return nvRow(Object.assign({}, it, { sub: it.done ? 'Done' : !dt.date || dt.date <= today ? 'Due today' : fmt(dt.date), late: !it.done && (!dt.date || dt.date <= today) })).replace('class="task nv-t', 'class="task nv-t nv-rt'); }
          var f = fin(it), mk = S.client.marks[it.id], mt = meta(it.id), sub, cls = '';
          if (f) sub = status(it.id) === 'na' ? 'Not needed' : 'Back ' + fmt(dueOf(c, (mk && mk.t) || new Date().toISOString()));
          else if (mt.date && mt.date > today) sub = fmt(mt.date);
          else { sub = 'Due today'; cls = ' due'; due++; }
          return '<div class="task nv-t nv-rt' + (f ? ' fin' : '') + (S.just === it.id ? ' just' : '') + (S.sel === it.id ? ' sel' : '') + '">' + check(it.id, it.text) + '<button class="tx" data-pa="psel" data-k="' + esc(it.id) + '"><span class="t"><span class="tt">' + esc(nvClean(it.text)) + '</span><span class="nv-m' + cls + '">' + esc(sub) + '</span></span></button>' + nvAv(mt.owner) + '</div>';
        }).join('') + '</div>';
        return lead;
      }).join('');
      return { tasks: tasks, routine: rg ? '<div class="nv-rcw"><div class="sh-h"><h2>Routine<span class="nv-n">' + (due ? due + ' due' : 'All done') + '</span></h2></div><div class="sh-card nv-card nv-rc">' + rg + '</div></div>' : '' };
    };
    var _cvN = clientView;
    clientView = function () {
      _cvN();
      var sh = document.querySelector('.seo-shell'); if (!sh || !S.client || !S.work || S.edit) return;
      var lc = sh.querySelector(':scope > .leftcol'); if (lc) lc.remove();
      sh.classList.add('v2');
      var wasWork = S._nvTab === 'work'; S._nvTab = S.tab;
      if (S.tab !== 'work') return;
      var main = sh.querySelector(':scope > .sh-main'), tc = sh.querySelector(':scope > .toolcol'); if (!main) return;
      if (wasWork) main.classList.remove('swap');
      var v = nvView(), bulk = main.querySelector('.pxbw');
      main.innerHTML = v.tasks; if (bulk) main.appendChild(bulk);
      if (tc) tc.insertAdjacentHTML('afterbegin', v.routine);
    };
    document.addEventListener('click', function (e) {
      var t = e.target; if (!S.client || !t || !t.closest || S.edit) return;
      var et = t.closest('[data-et]'); if (et) { e.stopPropagation(); var eid = +et.getAttribute('data-et'), x = (S._et || []).find(function (q) { return q.id === eid; }); if (x && !x.done) { try { chime(); } catch (z) {} S._etJust = eid; setTimeout(function () { S._etJust = null; }, 900); } parent.postMessage({ sr: 'etog', id: eid }, '*'); return; }
      /* 1108k: select own tasks for the Eclipse bulk bar (circle on hover, or Cmd/Ctrl/Shift + click) */
      var es = t.closest('[data-es]'); if (es) { e.stopPropagation(); parent.postMessage({ sr: 'esel', id: +es.getAttribute('data-es') }, '*'); return; }
      var eo0 = t.closest('[data-eo]'); if (eo0 && (e.metaKey || e.ctrlKey || e.shiftKey)) { e.stopPropagation(); e.preventDefault(); parent.postMessage({ sr: 'esel', id: +eo0.getAttribute('data-eo') }, '*'); return; }
      var eo = t.closest('[data-eo]'); if (eo) { e.stopPropagation(); if (S.sel) { S.sel = null; render(); } parent.postMessage({ sr: 'eopen', id: +eo.getAttribute('data-eo') }, '*'); return; }
      var f = t.closest('[data-nf]');
      if (f) {
        e.stopPropagation();
        var fo = Object.assign({}, S._nvFo), n = f.getAttribute('data-nf'), opening = !fo[n];
        if (opening) fo[n] = true; else delete fo[n];
        var keep = function () { try { localStorage.setItem('srseo:fold:' + S.client.id, JSON.stringify(fo)); } catch (x) {} };
        /* 1108j: smooth fold. Height glides open or shut; the chevron turns with it. */
        var calm = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, EZ = 'cubic-bezier(.32,.72,0,1)';
        var ph = f.closest('.nv-ph'), body = ph && ph.querySelector('.nv-phb');
        if (!opening && body && !calm && body.animate) {
          if (f._nvBusy) return; f._nvBusy = true;
          var hh = body.offsetHeight; body.style.overflow = 'hidden';
          var ch = f.querySelector('.nv-chev'); if (ch) { ch.style.transition = 'transform .3s ' + EZ; ch.style.transform = 'rotate(0deg)'; }
          var a = body.animate([{ height: hh + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: Math.min(380, 200 + hh / 6), easing: EZ });
          a.onfinish = function () { body.style.height = '0px'; keep(); render(); };
          return;
        }
        keep(); render();
        if (opening && !calm) {
          var nb = document.querySelector('.nv-ph.open [data-nf="' + n + '"]'), np = nb && nb.closest('.nv-ph'), b2 = np && np.querySelector('.nv-phb');
          if (b2 && b2.animate) {
            var h2 = b2.offsetHeight; b2.style.overflow = 'hidden';
            var a2 = b2.animate([{ height: '0px', opacity: 0 }, { height: h2 + 'px', opacity: 1 }], { duration: Math.min(460, 240 + h2 / 6), easing: EZ });
            a2.onfinish = function () { b2.style.overflow = ''; };
            var c2 = nb.querySelector('.nv-chev'); if (c2 && c2.animate) c2.animate([{ transform: 'rotate(0deg)' }, { transform: 'rotate(90deg)' }], { duration: 300, easing: EZ });
          }
        }
        return;
      }
      var h = t.closest('[data-nh]');
      if (h) { e.stopPropagation(); var k = h.getAttribute('data-nh'); S._howIn[k] = !S._howIn[k]; render(); return; }
      if (t.closest('[data-nadd]')) { e.stopPropagation(); var inp = document.querySelector('.nv-addtop [data-fa="line"]'); if (!inp) return; if (inp.value.trim()) { S.phase = +inp.getAttribute('data-ph'); var val = inp.value; inp.value = ''; addLines(val); } else inp.focus(); }
    }, true);
    document.addEventListener('focusin', function (e) { var t = e.target; if (t && t.dataset && t.dataset.fa === 'line' && t.dataset.ph) S.phase = +t.dataset.ph; }, true);
    /* 1108g: Eclipse tasks for this client's SEO project come from the app; the old frame list moves over once */
    window.addEventListener('message', function (e) {
      var d = e.data; if (e.source !== parent || !d || d.sr !== 'et') return;
      S._et = d.list || [];
      if (S.client && S.work) render();
    });
    var migT = setInterval(function () {
      if (!S.client || !S.client.meta && !S.client.marks) return;
      clearInterval(migT);
      var cu = (S.client.meta || {})._custom || {}, list = cu.list || [];
      if (cu.moved || !list.length) return;
      var out = list.map(function (c2) { var m = meta(c2.id), st = status(c2.id); return { name: c2.text, ph: c2.ph, repeat: c2.rep && c2.rep !== 'Does not repeat' ? c2.rep : '', done: st === 'done', owner: m.owner || '', date: m.date || '', deadline: m.deadline || '', subs: m.subs || [], how: (c2.how || []).map(function (h) { return typeof h === 'string' ? h : (h && h.text) || ''; }) }; });
      parent.postMessage({ sr: 'migT', list: out }, '*');
      setM(['_custom'], { moved: true });
    }, 300);
    var tabPanel = function (tab) {
      var ed = edits(), SP = window.__SPECS, cust = ed.tabs.find(function (t) { return t.id === tab; }), name = cust ? cust.title : (ed.tabsRen[tab] || (SP && SP[tab] ? SP[tab]._t0 : (TABS0.find(function (t) { return t[0] === tab; }) || [0, tab])[1]));
      var cols = cust ? cust.cols : (SP && SP[tab] ? SP[tab].cols : null), gone = !!ed.tabsGone[tab];
      var h = '<div class="card editp"><div class="row" style="gap:8px;flex-wrap:wrap;align-items:center"><b>This table</b>' + inp('data-ed="tabname" data-t="' + tab + '" aria-label="Table name"', name, '', 'max-width:280px');
      h += cust ? '<button class="btn small" data-ed="tabdel" data-t="' + tab + '">' + (S.confirmDel === tab ? 'Click again to delete the table and its data' : 'Delete table') + '</button>' : '<button class="btn small" data-ed="' + (gone ? 'tabrestore' : 'tabhide') + '" data-t="' + tab + '">' + (gone ? 'Restore table' : 'Hide table') + '</button>';
      h += '</div>';
      if (cols) {
        h += '<div class="pxl" style="margin:12px 0 6px">Columns</div><div class="row" style="gap:8px;flex-wrap:wrap">' + cols.map(function (c) { return '<span class="colchip">' + inp('data-ed="colren" data-t="' + tab + '" data-k="' + esc(c.k) + '" aria-label="Column name"', c.label, '', 'width:150px') + (c.first ? '' : '<button class="pxx" data-ed="coldel" data-t="' + tab + '" data-k="' + esc(c.k) + '" aria-label="Delete column">✕</button>') + '</span>'; }).join('') +
          '<span class="colchip"><input class="pxin" id="newcol" type="text" placeholder="New column name" style="width:150px"><button class="btn small" data-ed="coladd" data-t="' + tab + '">+ Add column</button></span></div>';
      }
      return h + '</div>';
    };
    var cxTable = function (t) {
      var head = '<tr><th class="rn" style="left:0;z-index:4"></th>' + t.cols.map(function (c) { return '<th style="min-width:170px">' + esc(c.label) + '</th>'; }).join('') + '<th style="width:34px"></th></tr>';
      var rows = (t.rows.length ? t.rows : []).map(function (r, i) { return '<tr><td class="rn">' + (i + 1) + '</td>' + t.cols.map(function (c) { return '<td><input class="cell" data-cx="' + t.id + '" data-r="' + r.id + '" data-k="' + c.k + '" value="' + esc((r.v || {})[c.k] || '') + '" autocomplete="off" aria-label="' + esc(c.label) + '"></td>'; }).join('') + '<td style="width:34px"><button class="delx" data-ed="cxdel" data-t="' + t.id + '" data-r="' + r.id + '" aria-label="Delete row">✕</button></td></tr>'; }).join('');
      return '<div class="sheetbar"><h2 style="font-size:22px">' + esc(t.title) + '</h2></div><div class="sheetwrap"><table class="sheet"><thead>' + head + '</thead><tbody>' + rows + '</tbody></table></div><div class="row addrow"><button class="btn" data-ed="cxadd" data-t="' + t.id + '">+ Add 5 rows</button></div>';
    };
    var baseEditor = function () {
      var ed = edits(), rows = '', secs = S.baselineDef.filter(function (m) { return m.section; });
      S.baselineDef.forEach(function (m) {
        if (m.section) { rows += '<div class="sub edsec">' + inp('data-ed="bsec" data-o="' + esc(m._o || m.section) + '" aria-label="Section name"', m.section) + '<button class="btn small" data-ed="bmadd" data-o="' + esc(m._o || '') + '">+ Add metric</button></div>'; return; }
        rows += '<div class="erow' + (m._gone ? ' gone' : '') + '"><div class="ebody">' + inp('data-ed="bm" data-f="label" data-k="' + m.id + '" aria-label="Metric"' + (m._gone ? ' disabled' : ''), m.label) +
          '<div class="row" style="gap:8px">' + inp('data-ed="bm" data-f="where" data-k="' + m.id + '" placeholder="Where to find it" aria-label="Where to find it"' + (m._gone ? ' disabled' : ''), m.where || '', '', 'flex:1') +
          '<select class="pxsel" data-ed="bm" data-f="freq" data-k="' + m.id + '"' + (m._gone ? ' disabled' : '') + '>' + ['Monthly', 'Weekly', 'Every 2 months', 'Quarterly', 'One-off'].map(function (f) { return '<option' + (f === m.freq ? ' selected' : '') + '>' + f + '</option>'; }).join('') + '</select></div></div>' +
          (m._gone ? '<button class="btn small" data-ed="bmrestore" data-k="' + m.id + '">Restore</button>' : '<button class="pxx edel" data-ed="bmdel" data-k="' + m.id + '" aria-label="Delete metric">✕</button>') + '</div>';
      });
      return '<div class="sheetbar"><h2 style="font-size:22px">Baseline and monthly results</h2></div><div class="card" style="padding:10px">' + rows + '<div class="row" style="padding:10px"><button class="btn" data-ed="bsecadd">+ Add section</button></div></div>';
    };
    var _sr = Sheets.render;
    Sheets.render = function (tab) {
      var ed = edits(), cust = ed.tabs.find(function (t) { return t.id === tab; });
      if (!S.edit) return cust ? cxTable(cust) : _sr(tab);
      var pnl = tab === 'journal' || cust || window.__SPECS ? tabPanel(tab) : '';
      if (cust) return pnl + cxTable(cust);
      if (tab === 'baseline') return pnl + baseEditor();
      return pnl + _sr(tab);
    };
    var _av = accessView;
    accessView = function () {
      if (!S.edit) return _av();
      var ed = edits();
      return '<div class="card acccard"><h2 style="font-size:18px;margin-bottom:8px">Access and setup</h2>' + ACCESS.map(function (a) { var added = ed.acc.add.some(function (x) { return x.id === a[0]; }), g = ed.acc.gone[a[0]], t = g ? a[1].replace(/ \(hidden\)$/, '') : a[1];
        return '<div class="erow' + (g ? ' gone' : '') + '"><div class="ebody">' + inp('data-ed="acc" data-k="' + a[0] + '" aria-label="Item"' + (g ? ' disabled' : ''), t) + '</div>' + (g ? '<button class="btn small" data-ed="accrestore" data-k="' + a[0] + '">Restore</button>' : '<button class="pxx edel" data-ed="accdel" data-k="' + a[0] + '" aria-label="Delete item">✕</button>') + '</div>'; }).join('') +
        '<div class="row" style="padding:10px 0"><button class="btn" data-ed="accadd">+ Add item</button></div></div>';
    };
    var wph = function () { return S.work && S.work[S.phase]; };
    var phItems = function () { var p = wph(); return p ? p.items : []; };
    var act = {
      start: function () { S.edit = true; },
      done: function () { S.edit = false; },
      del: function (d, ed) { var k = d.k; if (customs().some(function (c) { return c.id === k; })) { if (S.sel === k) S.sel = null; save(customs().filter(function (c) { return c.id !== k; })); } else { var g = Object.assign({}, ed.gone); g[k] = true; saveEd({ gone: g }); } },
      restore: function (d, ed) { var g = Object.assign({}, ed.gone); delete g[d.k]; saveEd({ gone: g }); },
      up: function (d, ed) { mvOrd(d.k, -1, ed); }, down: function (d, ed) { mvOrd(d.k, 1, ed); },
      secadd: function (d, ed) { var p = wph(), a = Object.assign({}, ed.addSec); a[p.n] = (a[p.n] || []).concat([{ id: rid('s'), text: 'New section' }]); saveEd({ addSec: a }); },
      secdel: function (d, ed) {
        var p = wph(), o = d.o, a = Object.assign({}, ed.addSec);
        if ((a[p.n] || []).some(function (x) { return x.id === o; })) { a[p.n] = a[p.n].filter(function (x) { return x.id !== o; }); save(customs().filter(function (c) { return c.sec !== o; })); saveEd({ addSec: a }); }
        else { var g = Object.assign({}, ed.secGone); g[o] = true; saveEd({ secGone: g }); }
      },
      secrestore: function (d, ed) { var g = Object.assign({}, ed.secGone); delete g[d.o]; saveEd({ secGone: g }); },
      phadd: function (d, ed) { saveEd({ newPh: ed.newPh.concat([{ id: rid('p'), name: 'New phase' }]) }); S.phase = (S.work ? S.work.length : 0); S._goLast = true; },
      phhide: function (d, ed) { var p = wph(), g = Object.assign({}, ed.phGone); g[p.n] = true; saveEd({ phGone: g }); },
      phrestore: function (d, ed) { var p = wph(), g = Object.assign({}, ed.phGone); delete g[p.n]; saveEd({ phGone: g }); },
      phdel: function (d, ed) { var p = wph(); if (S.confirmDel !== 'ph' + p.n) { S.confirmDel = 'ph' + p.n; return; } S.confirmDel = ''; saveEd({ newPh: ed.newPh.filter(function (x) { return x.id !== p._id; }) }); save(customs().filter(function (c) { return phN(c) !== p.n; })); delete S._wc[p._id]; S.phase = 0; },
      newtab: function (d, ed) { var id = 't' + Math.random().toString(36).replace(/[^a-z]/g, '').slice(0, 8) + 'x'; saveEd({ tabs: ed.tabs.concat([{ id: id, title: 'New table', cols: [{ k: 'a', label: 'Column 1' }, { k: 'b', label: 'Column 2' }, { k: 'c', label: 'Column 3' }], rows: [1, 2, 3, 4, 5].map(function () { return { id: rid('r'), v: {} }; }) }]) }); S.tab = id; },
      tabhide: function (d, ed) { var g = Object.assign({}, ed.tabsGone); g[d.t] = true; saveEd({ tabsGone: g }); S.tab = 'work'; },
      tabrestore: function (d, ed) { var g = Object.assign({}, ed.tabsGone); delete g[d.t]; saveEd({ tabsGone: g }); },
      tabdel: function (d, ed) { if (S.confirmDel !== d.t) { S.confirmDel = d.t; return; } S.confirmDel = ''; saveEd({ tabs: ed.tabs.filter(function (t) { return t.id !== d.t; }) }); S.tab = 'work'; },
      coladd: function (d, ed) {
        var v = (document.getElementById('newcol') || {}).value || ''; v = v.trim(); if (!v) { toast('Type a column name first'); return; }
        var cust = ed.tabs.find(function (t) { return t.id === d.t; });
        if (cust) saveEd({ tabs: ed.tabs.map(function (t) { return t.id === d.t ? Object.assign({}, t, { cols: t.cols.concat([{ k: rid('k'), label: v }]) }) : t; }) });
        else { var c = Object.assign({}, ed.cols), ce = Object.assign({ gone: {}, ren: {}, add: [] }, c[d.t]); ce.add = ce.add.concat([{ k: rid('x'), label: v }]); c[d.t] = ce; saveEd({ cols: c }); }
      },
      coldel: function (d, ed) {
        var cust = ed.tabs.find(function (t) { return t.id === d.t; });
        if (cust) saveEd({ tabs: ed.tabs.map(function (t) { return t.id === d.t ? Object.assign({}, t, { cols: t.cols.filter(function (c) { return c.k !== d.k; }) }) : t; }) });
        else { var c = Object.assign({}, ed.cols), ce = Object.assign({ gone: {}, ren: {}, add: [] }, c[d.t]); if (ce.add.some(function (a) { return a.k === d.k; })) ce.add = ce.add.filter(function (a) { return a.k !== d.k; }); else { ce.gone = Object.assign({}, ce.gone); ce.gone[d.k] = true; } c[d.t] = ce; saveEd({ cols: c }); }
      },
      cxadd: function (d, ed) { saveEd({ tabs: ed.tabs.map(function (t) { return t.id === d.t ? Object.assign({}, t, { rows: t.rows.concat([1, 2, 3, 4, 5].map(function () { return { id: rid('r'), v: {} }; })) }) : t; }) }); },
      cxdel: function (d, ed) { saveEd({ tabs: ed.tabs.map(function (t) { return t.id === d.t ? Object.assign({}, t, { rows: t.rows.filter(function (r) { return r.id !== d.r; }) }) : t; }) }); },
      accadd: function (d, ed) { var a = Object.assign({}, ed.acc); a.add = (a.add || []).concat([{ id: rid('ax'), text: 'New access item' }]); saveEd({ acc: a }); },
      accdel: function (d, ed) { var a = Object.assign({}, ed.acc); if ((a.add || []).some(function (x) { return x.id === d.k; })) a.add = a.add.filter(function (x) { return x.id !== d.k; }); else { a.gone = Object.assign({}, a.gone); a.gone[d.k] = true; } saveEd({ acc: a }); },
      accrestore: function (d, ed) { var a = Object.assign({}, ed.acc); a.gone = Object.assign({}, a.gone); delete a.gone[d.k]; saveEd({ acc: a }); },
      bmadd: function (d, ed) { var b = Object.assign({}, ed.base); b.add = (b.add || []).concat([{ id: rid('bx'), label: 'New metric', where: '', freq: 'Monthly', sec: d.o || '' }]); saveEd({ base: b }); },
      bmdel: function (d, ed) { var b = Object.assign({}, ed.base); if ((b.add || []).some(function (x) { return x.id === d.k; })) b.add = b.add.filter(function (x) { return x.id !== d.k; }); else { b.gone = Object.assign({}, b.gone); b.gone[d.k] = true; } saveEd({ base: b }); },
      bmrestore: function (d, ed) { var b = Object.assign({}, ed.base); b.gone = Object.assign({}, b.gone); delete b.gone[d.k]; saveEd({ base: b }); },
      tabmv: function (d, ed) { var ids = TABS.map(function (t) { return t[0]; }), i = ids.indexOf(d.t), j = i + (+d.d); if (i < 0 || j < 0 || j >= ids.length) return; var t = ids[i]; ids[i] = ids[j]; ids[j] = t; saveEd({ tabOrd: ids }); },
      viewtog: function (d, ed) { var v = Object.assign({}, ed.view); if (v[d.v]) delete v[d.v]; else v[d.v] = true; saveEd({ view: v }); },
      blkmv: function (d, ed) { var IDS = ['progress', 'focus', 'phases', 'numbers', 'links'], dc = ed.dash, order = dc.ord.filter(function (x) { return IDS.indexOf(x) >= 0; }); IDS.forEach(function (x) { if (order.indexOf(x) < 0) order.push(x); }); var col = function (x) { return dc.col[x] || (IDS.indexOf(x) < 3 ? 'l' : 'r'); }, same = order.filter(function (x) { return col(x) === col(d.b); }), i = same.indexOf(d.b), o = same[i + (+d.d)]; if (!o) return; var a = order.indexOf(d.b), b = order.indexOf(o); order[a] = o; order[b] = d.b; saveEd({ dash: Object.assign({}, dc, { ord: order }) }); },
      blkcol: function (d, ed) { var IDS = ['progress', 'focus', 'phases', 'numbers', 'links'], dc = ed.dash, c = Object.assign({}, dc.col), cur = c[d.b] || (IDS.indexOf(d.b) < 3 ? 'l' : 'r'); c[d.b] = cur === 'l' ? 'r' : 'l'; saveEd({ dash: Object.assign({}, dc, { col: c }) }); },
      blkhide: function (d, ed) { var g = Object.assign({}, ed.dash.gone); g[d.b] = true; saveEd({ dash: Object.assign({}, ed.dash, { gone: g }) }); },
      blkshow: function (d, ed) { var g = Object.assign({}, ed.dash.gone); delete g[d.b]; saveEd({ dash: Object.assign({}, ed.dash, { gone: g }) }); },
      kvhide: function (d, ed) { var g = Object.assign({}, ed.dash.kv); g[d.k] = true; saveEd({ dash: Object.assign({}, ed.dash, { kv: g }) }); },
      kvshow: function (d, ed) { var g = Object.assign({}, ed.dash.kv); delete g[d.k]; saveEd({ dash: Object.assign({}, ed.dash, { kv: g }) }); },
      bsecadd: function (d, ed) { var b = Object.assign({}, ed.base); b.addSec = (b.addSec || []).concat([{ id: rid('bs'), label: 'New section' }]); saveEd({ base: b }); }
    };
    var mvOrd = function (id, dir, ed) {
      var p = wph(); if (!p) return; var its = p.items, i = its.findIndex(function (x) { return x.id === id; }), o = its[i + dir];
      if (i < 0 || !o || o.kind === 's') return;
      var ids = its.filter(function (x) { return x.kind !== 's'; }).map(function (x) { return x.id; }), a = ids.indexOf(id), b = ids.indexOf(o.id), t = ids[a]; ids[a] = ids[b]; ids[b] = t;
      var ord = Object.assign({}, ed.ord); ord[p.n] = ids; saveEd({ ord: ord });
    };
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ed]'); if (!b || !S.client || !act[b.dataset.ed]) return; e.stopPropagation(); e.preventDefault();
      act[b.dataset.ed](b.dataset, edits()); render();
      if (S._goLast) { S._goLast = false; S.phase = S.work.length - 1; render(); }
    }, true);
    var ddDrop = {
      tab: function (dr, tg, after, ed) { var ids = TABS.map(function (t) { return t[0]; }).filter(function (x) { return x !== dr; }), i = ids.indexOf(tg); if (i < 0) return; ids.splice(after ? i + 1 : i, 0, dr); saveEd({ tabOrd: ids }); },
      blk: function (dr, tg, after, ed) { var IDS = ['progress', 'focus', 'phases', 'numbers', 'links'], dc = ed.dash, order = dc.ord.filter(function (x) { return IDS.indexOf(x) >= 0; }); IDS.forEach(function (x) { if (order.indexOf(x) < 0) order.push(x); }); var col = function (x) { return dc.col[x] || (IDS.indexOf(x) < 3 ? 'l' : 'r'); }; order = order.filter(function (x) { return x !== dr; }); var i = order.indexOf(tg); if (i < 0) return; order.splice(after ? i + 1 : i, 0, dr); var c = Object.assign({}, dc.col); c[dr] = col(tg); saveEd({ dash: Object.assign({}, dc, { ord: order, col: c }) }); },
      task: function (dr, tg, after, ed) { var p = wph(); if (!p) return; var ids = p.items.filter(function (x) { return x.kind !== 's'; }).map(function (x) { return x.id; }); var di = ids.findIndex(function (x) { return String(x) === dr; }); if (di < 0) return; var dv = ids[di]; ids.splice(di, 1); var ti = ids.findIndex(function (x) { return String(x) === tg; }); if (ti < 0) return; ids.splice(after ? ti + 1 : ti, 0, dv); var ord = Object.assign({}, ed.ord); ord[p.n] = ids; saveEd({ ord: ord }); }
    };
    var ddClear = function () { document.querySelectorAll('.ddt,.ddb').forEach(function (x) { x.classList.remove('ddt', 'ddb'); }); };
    document.addEventListener('dragstart', function (e) { var h = e.target.closest && e.target.closest('[data-dd]'); if (!h || !S.edit) return; S._dd = { k: h.dataset.dd, id: h.dataset.id }; try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'dd'); } catch (x) {} }, true);
    document.addEventListener('dragend', function () { S._dd = null; ddClear(); }, true);
    document.addEventListener('dragover', function (e) { var d = S._dd; if (!d) return; var t = e.target.closest('[data-dt="' + d.k + '"]'); if (!t) return; e.preventDefault(); var r = t.getBoundingClientRect(), after = d.k === 'tab' ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2; ddClear(); if (t.dataset.id !== d.id) t.classList.add(after ? 'ddb' : 'ddt'); }, true);
    document.addEventListener('drop', function (e) { var d = S._dd; if (!d) return; var t = e.target.closest('[data-dt="' + d.k + '"]'); if (!t) return; e.preventDefault(); e.stopPropagation(); var r = t.getBoundingClientRect(), after = d.k === 'tab' ? e.clientX > r.left + r.width / 2 : e.clientY > r.top + r.height / 2; S._dd = null; ddClear(); if (t.dataset.id !== d.id && ddDrop[d.k]) { ddDrop[d.k](d.id, t.dataset.id, after, edits()); render(); } }, true);
    document.addEventListener('keydown', function (e) {
      if (!((e.metaKey || e.ctrlKey) && (e.key || '').toLowerCase() === 'z' && !e.shiftKey) || !S.edit || !S.client) return;
      var tg = e.target; if (tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable)) return;
      var us = S._edUndo || []; if (!us.length) return; e.preventDefault();
      var prev = JSON.parse(us.pop()); S._restoring = true; S.client.meta = S.client.meta || {}; S.client.meta._edits = prev;
      api('/clients/' + S.client.id + '/meta', 'POST', { key: '_edits', patch: prev }).catch(function () {}); S._restoring = false; render(); toast('Undone');
    });
    var chg = {
      ph: function (v, d, ed) { var ph = Object.assign({}, ed.ph); if (v) ph[d.n] = v; else delete ph[d.n]; saveEd({ ph: ph }); },
      sec: function (v, d, ed) { var sc = Object.assign({}, ed.sec); if (v) sc[d.o] = v; else delete sc[d.o]; saveEd({ sec: sc }); },
      text: function (v, d, ed, t) { if (!v) return true; fld('text', v, d, ed); }, how: function (v, d, ed, t) { fld('how', t.value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean), d, ed); },
      mv: function (v, d, ed) { if (!v) return; var cu = customs().find(function (c) { return c.id === d.k; }); if (cu) save(customs().map(function (c) { return c.id === d.k ? Object.assign({}, c, { sec: v }) : c; })); else { var m = Object.assign({}, ed.mv); m[d.k] = v; saveEd({ mv: m }); } },
      tabname: function (v, d, ed) { if (!v) return true; var cust = ed.tabs.find(function (t) { return t.id === d.t; }); if (cust) saveEd({ tabs: ed.tabs.map(function (t) { return t.id === d.t ? Object.assign({}, t, { title: v }) : t; }) }); else { var r = Object.assign({}, ed.tabsRen); r[d.t] = v; saveEd({ tabsRen: r }); } },
      colren: function (v, d, ed) { if (!v) return true; var cust = ed.tabs.find(function (t) { return t.id === d.t; }); if (cust) saveEd({ tabs: ed.tabs.map(function (t) { return t.id === d.t ? Object.assign({}, t, { cols: t.cols.map(function (c) { return c.k === d.k ? Object.assign({}, c, { label: v }) : c; }) }) : t; }) }); else { var c = Object.assign({}, ed.cols), ce = Object.assign({ gone: {}, ren: {}, add: [] }, c[d.t]); if (ce.add.some(function (a) { return a.k === d.k; })) ce.add = ce.add.map(function (a) { return a.k === d.k ? Object.assign({}, a, { label: v }) : a; }); else { ce.ren = Object.assign({}, ce.ren); ce.ren[d.k] = v; } c[d.t] = ce; saveEd({ cols: c }); } },
      acc: function (v, d, ed) { if (!v) return true; var a = Object.assign({}, ed.acc); if ((a.add || []).some(function (x) { return x.id === d.k; })) a.add = a.add.map(function (x) { return x.id === d.k ? Object.assign({}, x, { text: v }) : x; }); else { a.ren = Object.assign({}, a.ren); a.ren[d.k] = v; } saveEd({ acc: a }); },
      bm: function (v, d, ed) { var b = Object.assign({}, ed.base), f = d.f; if ((b.add || []).some(function (x) { return x.id === d.k; })) b.add = b.add.map(function (x) { if (x.id !== d.k) return x; var n = Object.assign({}, x); n[f] = v; return n; }); else { b.ren = Object.assign({}, b.ren); var r = Object.assign({}, b.ren[d.k]); r[f] = v; b.ren[d.k] = r; } saveEd({ base: b }); },
      bsec: function (v, d, ed) { if (!v) return true; var b = Object.assign({}, ed.base); if ((b.addSec || []).some(function (x) { return x.id === d.o; })) b.addSec = b.addSec.map(function (x) { return x.id === d.o ? Object.assign({}, x, { label: v }) : x; }); else { b.secRen = Object.assign({}, b.secRen); b.secRen[d.o] = v; } saveEd({ base: b }); }
    };
    var fld = function (kind, val, d, ed) {
      var cu = customs().find(function (c) { return c.id === d.k; });
      if (cu) save(customs().map(function (c) { if (c.id !== d.k) return c; var n = Object.assign({}, c); n[kind] = val; return n; }));
      else { var it = Object.assign({}, ed.items), cur = Object.assign({}, it[d.k]); cur[kind] = val; it[d.k] = cur; saveEd({ items: it }); }
    };
    document.addEventListener('change', function (e) {
      var t = e.target, d = t.dataset || {};
      if (d.cx) { e.stopPropagation(); var ed0 = edits(); saveEd({ tabs: ed0.tabs.map(function (x) { return x.id !== d.cx ? x : Object.assign({}, x, { rows: x.rows.map(function (r) { if (r.id !== d.r) return r; var v = Object.assign({}, r.v); v[d.k] = t.value; return Object.assign({}, r, { v: v }); }) }); }) }); return; }
      if (!d.ed || !S.client || !chg[d.ed]) return; e.stopPropagation();
      var skip = chg[d.ed](t.value.trim(), d, edits(), t); render();
    }, true);
    ['keydown', 'keyup', 'keypress', 'input'].forEach(function (ev) { document.addEventListener(ev, function (e) { var d = e.target.dataset || {}; if (d.ed || d.cx) { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter' && e.target.tagName === 'INPUT') e.target.blur(); } }, true); });
    document.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ct]'); if (!b || !S.client) return; e.stopPropagation();
      var a = b.dataset.ct, v = +b.dataset.v, i = +b.dataset.i, k = S.sel, m = k ? meta(k) : {};
      if (a === 'open') { S.ctOpen = true; render(); var t = document.querySelector('[data-ct-in="text"]'); if (t) t.focus(); }
      else if (a === 'close') { S.ctOpen = false; S.ctText = ''; render(); }
      else if (a === 'add') {
        var lines = (S.ctText || '').split('\n').map(function (l) { return l.replace(/^\s*(?:[-*•]|\d+[.)])\s*/, '').trim(); }).filter(Boolean);
        if (!lines.length) { toast('Type a task first'); return; }
        var rep = S.ctRep || 'Does not repeat', list = customs().slice(), ph = S.work[S.phase].n;
        lines.forEach(function (l, j) { list.push({ id: 'c' + Date.now().toString(36) + j, text: l, rep: rep, ph: ph, sec: S.ctSec || '' }); });
        S.ctOpen = false; S.ctText = ''; S.ctRep = ''; S.ctSec = ''; save(list); render(); toast(lines.length > 1 ? lines.length + ' tasks added' : 'Task added');
      }
      else if (a === 'del') { var id = S.sel; S.sel = null; delete S.client.marks[id]; save(customs().filter(function (c) { return c.id !== id; })); api('/clients/' + S.client.id + '/mark', 'POST', { key: id, status: null }).catch(function () {}); render(); }
      else if (a === 'est' && k) setM([k], { est: m.est === v ? 0 : v });
      else if (a === 'log' && k) setM([k], { spent: Math.max(0, (m.spent || 0) + v) });
      else if (a === 'subt' && k) setM([k], { subs: (m.subs || []).map(function (s, j) { return j === i ? { name: s.name, done: !s.done } : s; }) });
      else if (a === 'subx' && k) setM([k], { subs: (m.subs || []).filter(function (s, j) { return j !== i; }) });
    }, true);
    document.addEventListener('input', function (e) { var f = e.target.dataset && e.target.dataset.ctIn; if (f === 'text') { S.ctText = e.target.value; var b = document.querySelector('[data-ct="add"]'); if (b) { var n = S.ctText.split('\n').filter(function (l) { return l.trim(); }).length; b.textContent = n > 1 ? 'Add ' + n + ' tasks' : 'Add task'; } } }, true);
    document.addEventListener('change', function (e) {
      var d = e.target.dataset || {}; if (d.ctIn === 'rep') { S.ctRep = e.target.value; e.stopPropagation(); return; } if (d.ctIn === 'sec') { S.ctSec = e.target.value; e.stopPropagation(); return; }
      if (!S.client || !S.sel) return;
      if (d.cf === 'rep') { e.stopPropagation(); setM([S.sel], { rep: e.target.value }); }
      else if (d.cf === 'time') { e.stopPropagation(); setM([S.sel], { time: e.target.value }); }
    }, true);
    document.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter' || !e.target.dataset || e.target.dataset.cf !== 'sub' || !S.sel) return;
      e.preventDefault(); var v = e.target.value.trim(); if (!v) return;
      setM([S.sel], { subs: (meta(S.sel).subs || []).concat([{ name: v, done: false }]) });
      var n = document.querySelector('[data-cf="sub"]'); if (n) n.focus();
    }, true);
    document.addEventListener('keydown', function (e) { var t = e.target; if (!t || !t.dataset || t.dataset.fa !== 'line') return; e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey && t.value.trim()) { e.preventDefault(); var v = t.value; t.value = ''; addLines(v); } }, true);
    document.addEventListener('paste', function (e) { var t = e.target; if (!t || !t.dataset || t.dataset.fa !== 'line') return; var tx = (e.clipboardData || window.clipboardData).getData('text') || ''; if (/\n/.test(tx.trim())) { e.preventDefault(); e.stopPropagation(); addLines(tx); } }, true);
    document.addEventListener('click', function (e) {
      var b = e.target.closest && e.target.closest('[data-wv]'); if (!b || !S.client) return; e.stopPropagation();
      var v = b.dataset.wv;
      if (v === 'hide') S.hideDone = !S.hideDone; else { S.wv = v; try { localStorage.setItem('srwv', v); } catch (x) {} }
      render();
    }, true);
    /* ---- rename by double-click, drag tools to reorder (Notion style) ---- */
    var inlineEdit = function (el, cur, onSave) {
      if (!el || document.querySelector('input.inl')) return;
      var r = el.getBoundingClientRect(), inp = document.createElement('input'); inp.className = 'inl'; inp.value = cur;
      inp.style.cssText = 'position:fixed;z-index:9999;left:' + (r.left - 4) + 'px;top:' + (r.top - 3) + 'px;width:' + Math.max(140, r.width + 24) + 'px;height:' + (r.height + 6) + 'px;box-sizing:border-box';
      document.body.appendChild(inp); inp.focus(); inp.select();
      var done = false, fin = function (ok) { if (done) return; done = true; var v = inp.value.trim(); inp.remove(); if (ok && v && v !== cur) onSave(v); };
      inp.addEventListener('blur', function () { fin(true); });
      inp.addEventListener('keydown', function (e) { e.stopPropagation(); if (e.key === 'Enter') { e.preventDefault(); fin(true); } else if (e.key === 'Escape') fin(false); });
    };
    var lastClk = { k: '', t: 0 };
    var renameTarget = function (kind, key) {
      if (kind === 'ph') { var el = document.querySelector('.leftcol .phase[data-ph="' + key + '"] .pname'); if (!el) return; inlineEdit(el, el.textContent, function (v) { var ed = edits(), o = Object.assign({}, ed.ph); o[+key] = v; saveEd({ ph: o }); render(); }); }
      else if (kind === 'tool') { var el2 = document.querySelector('.toolcol .toolb[data-k="' + key + '"] .tname'); if (!el2) return; inlineEdit(el2, el2.textContent, function (v) { var ed = edits(), o = Object.assign({}, ed.tabsRen); o[key] = v; saveEd({ tabsRen: o }); render(); }); }
      else if (kind === 'task') { var row = document.querySelector('.task .tx[data-k="' + key + '"] .tt'); if (!row) return; inlineEdit(row, row.textContent, function (v) { var cs = customs(); if (cs.some(function (c) { return c.id === key; })) save(cs.map(function (c) { return c.id === key ? Object.assign({}, c, { text: v }) : c; })); else { var ed = edits(), it = Object.assign({}, ed.items), prev = it[key] || {}; it[key] = Object.assign({}, prev, { text: v }); saveEd({ items: it }); } render(); }); }
    };
    document.addEventListener('click', function (e) {
      if (!S.client) return; var t = e.target, kind = '', key = '';
      var pb = t.closest && t.closest('.leftcol .phase'); if (pb) { if (S.tab !== 'work') S.tab = 'work'; kind = 'ph'; key = pb.getAttribute('data-ph'); }
      else { var tb2 = t.closest && t.closest('.toolcol .toolb[data-k]'); if (tb2) { kind = 'tool'; key = tb2.getAttribute('data-k'); } else { var tx = t.closest && t.closest('.task .tx[data-k]'); if (tx && t.closest('.tt')) { kind = 'task'; key = tx.getAttribute('data-k'); } } }
      if (!kind) { lastClk = { k: '', t: 0 }; return; }
      var id = kind + ':' + key, now = Date.now();
      if (lastClk.k === id && now - lastClk.t < 450) { lastClk = { k: '', t: 0 }; setTimeout(function () { renameTarget(kind, key); }, 60); }
      else lastClk = { k: id, t: now };
    }, true);
    var tdrag = null;
    document.addEventListener('dragstart', function (e) { var b = e.target.closest && e.target.closest('.toolcol .toolb[data-k]'); if (!b) return; tdrag = b.getAttribute('data-k'); try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'tool:' + tdrag); } catch (x) {} }, true);
    document.addEventListener('dragover', function (e) { if (tdrag && e.target.closest && e.target.closest('.toolcol .toolb[data-k]')) e.preventDefault(); }, true);
    document.addEventListener('drop', function (e) {
      var b = e.target.closest && e.target.closest('.toolcol .toolb[data-k]'); if (!tdrag || !b) return; e.preventDefault();
      var d = tdrag; tdrag = null; var tg = b.getAttribute('data-k'), ids = TABS.map(function (t) { return t[0]; }).filter(function (x) { return x !== d; }), i = ids.indexOf(tg); if (i < 0 || d === tg) return; var r = b.getBoundingClientRect(); ids.splice(e.clientX > r.left + r.width / 2 ? i + 1 : i, 0, d); saveEd({ tabOrd: ids }); render();
    }, true);
    var hp = null, hpT = 0, hpPin = false;
    var hpClose = function () { if (hp) { hp.remove(); hp = null; } hpPin = false; };
    var hpShow = function (pill) {
      var id = pill.getAttribute('data-k') || (pill.closest('.tx') && pill.closest('.tx').getAttribute('data-k')); if (!id || !S.client) return;
      var t = findTask(id); if (!t) return;
      if (hp && hp.getAttribute('data-k') === id) return; hpClose();
      var tl = taskLinks(t, S.client);
      hp = document.createElement('div'); hp.className = 'howpop'; hp.setAttribute('data-k', id);
      hp.innerHTML = '<div class="hpt">' + esc(t.text) + '</div>' + howHtml(t) + (tl.length ? linkList(tl) : '');
      document.body.appendChild(hp);
      var r = pill.getBoundingClientRect(), w = Math.min(360, window.innerWidth - 24);
      hp.style.width = w + 'px'; hp.style.left = Math.max(12, Math.min(window.innerWidth - w - 12, r.left - 20)) + 'px';
      var h = hp.offsetHeight, top = r.bottom + 6; if (top + h > window.innerHeight - 8 && r.top - h - 6 > 8) top = r.top - h - 6; hp.style.top = Math.max(8, top) + 'px';
      hp.addEventListener('mouseenter', function () { clearTimeout(hpT); }); hp.addEventListener('mouseleave', function () { if (!hpPin) hpT = setTimeout(hpClose, 250); });
    };
    var isHow = function (e) { var b = e.target.closest && e.target.closest('.task .hw, .task .tx .pill'); return b && b.textContent.trim() === 'How' ? b : null; };
    var findTask = function (id) { var out = null; (S.work || []).forEach(function (ph) { if (out) return; try { out = tasksOf(ph).find(function (q) { return q.id === id; }) || null; } catch (x) {} }); return out; };
    window.addEventListener('click', function (e) {
      var b = isHow(e);
      if (b) { e.stopImmediatePropagation(); e.stopPropagation(); e.preventDefault(); if (hp && hpPin) { hpClose(); return; } hpShow(b); hpPin = true; return; }
      if (hp && !e.target.closest('.howpop')) hpClose();
    }, true);
    document.addEventListener('mouseover', function (e) { var b = isHow(e); if (b) { clearTimeout(hpT); hpShow(b); } }, true);
    document.addEventListener('mouseout', function (e) { var b = isHow(e); if (b && !hpPin) { clearTimeout(hpT); hpT = setTimeout(hpClose, 250); } }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') hpClose(); }, true);
    window.addEventListener('scroll', function () { if (hp && !hpPin) hpClose(); }, true);
    /* 1106z: undo. Every tick, task edit or checklist edit is grouped (0.5s) into 1 step; Ctrl/Cmd+Z asks the page around the frame, which undoes the newest step (here or in Eclipse) */
    var UH = [], uSet = null, uTm = 0, uApplying = false;
    var uClone = function () { return JSON.parse(JSON.stringify({ marks: (S.client && S.client.marks) || {}, meta: (S.client && S.client.meta) || {} })); };
    var uTell = function () { try { parent.postMessage({ sr: 'chg', t: UH.length ? UH[UH.length - 1].t : 0 }, '*'); } catch (x) {} };
    var uCommit = function () { uTm = 0; if (!uSet) return; var now = uClone(); if (JSON.stringify(now) === JSON.stringify(uSet)) return; UH.push({ snap: uSet, t: Date.now() }); if (UH.length > 50) UH.shift(); uSet = now; uTell(); };
    var _api0 = api;
    api = function (path, method, body) {
      if (!uApplying && S.client && method === 'POST' && /\/(mark|meta)$/.test(String(path))) { if (!uSet) uSet = uClone(); clearTimeout(uTm); uTm = setTimeout(uCommit, 500); }
      return _api0.apply(this, arguments);
    };
    var uUndo = function () {
      if (uTm) { clearTimeout(uTm); uCommit(); }
      var e = UH.pop(); if (!e || !S.client) { uTell(); return; }
      var cur = uClone(), tg = e.snap, id = S.client.id, ks = {};
      uApplying = true;
      Object.keys(cur.marks).concat(Object.keys(tg.marks)).forEach(function (k) { ks[k] = 1; });
      Object.keys(ks).forEach(function (k) { if (JSON.stringify(cur.marks[k]) !== JSON.stringify(tg.marks[k])) _api0('/clients/' + id + '/mark', 'POST', { key: k, status: tg.marks[k] ? tg.marks[k].s : null }).catch(function () {}); });
      ks = {}; Object.keys(cur.meta).concat(Object.keys(tg.meta)).forEach(function (k) { ks[k] = 1; });
      Object.keys(ks).forEach(function (k) { if (JSON.stringify(cur.meta[k]) === JSON.stringify(tg.meta[k])) return; var pb = Object.assign({}, tg.meta[k] || {}); Object.keys(cur.meta[k] || {}).forEach(function (f) { if (!(f in pb)) pb[f] = null; }); _api0('/clients/' + id + '/meta', 'POST', { key: k, patch: pb }).catch(function () {}); });
      S.client.marks = JSON.parse(JSON.stringify(tg.marks)); S.client.meta = JSON.parse(JSON.stringify(tg.meta));
      uSet = uClone(); uApplying = false; S.just = null; render(); toast('Undone'); uTell();
    };
    window.addEventListener('message', function (e) { if (e.source === parent && e.data && e.data.sr === 'undo') uUndo(); });
    setTimeout(function () {
      document.addEventListener('keydown', function (e) {
        if (!(e.metaKey || e.ctrlKey) || e.shiftKey || (e.key !== 'z' && e.key !== 'Z') || e.defaultPrevented) return;
        var tg = e.target; if (tg && (/^(INPUT|TEXTAREA|SELECT)$/.test(tg.tagName) || tg.isContentEditable)) return;
        e.preventDefault(); parent.postMessage({ sr: 'undoReq' }, '*');
      });
    }, 0);
    /* 1106x: opening a task shows the Eclipse task panel (SR.TaskDrawer) in the page around this frame, over the tools */
    var tSig = '';
    var sendT = function () {
      var id = S.client && S.tab === 'work' && S.sel, full = null;
      if (id) (S.work || []).forEach(function (q) { (q.items || []).forEach(function (x) { if (x.id === id && x.kind !== 's') full = x; }); });
      if (!full) { if (tSig) { tSig = ''; parent.postMessage({ sr: 'task', task: null }, '*'); } return; }
      var m = meta(id), st = status(id), ph = (S.work || []).find(function (q) { return (q.items || []).indexOf(full) > -1; }) || {}, ln = [];
      try { ln = taskLinks(full, S.client) || []; } catch (x) {}
      var T = { id: id, name: full.text, how: (full.how || []).map(function (h) { return typeof h === 'string' ? h : (h && h.text) || ''; }), links: ln, done: st === 'done', na: st === 'na', owner: m.owner || '', date: m.date || '', deadline: m.deadline || '', repeat: cadOf(full), subs: m.subs || [], custom: !!full.custom, where: ph.name || '', showHow: !!S.howOpen };
      var sig = JSON.stringify(T); if (sig === tSig) return; tSig = sig; parent.postMessage({ sr: 'task', task: T }, '*');
    };
    var _rT = render; render = function () { if (!uSet && S.client && S.client.marks) uSet = uClone(); _rT(); try { sendT(); } catch (x) {} };
    window.addEventListener('message', function (e) {
      var d = e.data; if (e.source !== parent || !d || !d.sr || !S.client) return;
      var id = d.id, m = id ? meta(id) : {};
      if (d.sr === 'tclose') { if (S.sel) { S.sel = null; S.howOpen = false; render(); } return; }
      if (!id) return;
      if (d.sr === 'tdone') { mark(id, status(id) === 'done' ? null : 'done'); return; }
      if (d.sr === 'tna') { mark(id, status(id) === 'na' ? null : 'na'); return; }
      if (d.sr === 'tsub') { var sb = (m.subs || []).map(function (x, i) { return i === d.i ? Object.assign({}, x, { done: !x.done }) : x; }); setM([id], { subs: sb }); return; }
      if (d.sr === 'taddsub') { var nm = String(d.name || '').trim(); if (nm) setM([id], { subs: (m.subs || []).concat([{ name: nm, done: false }]) }); return; }
      if (d.sr === 'tdel') { if (customs().some(function (c) { return c.id === id; })) { save(customs().filter(function (c) { return c.id !== id; })); S.sel = null; render(); } return; }
      if (d.sr === 'tp') {
        var pt = d.patch || {}, mp = {};
        if (pt.name !== undefined && customs().some(function (c) { return c.id === id; })) { save(customs().map(function (c) { return c.id === id ? Object.assign({}, c, { text: String(pt.name) }) : c; })); render(); }
        ['owner', 'date', 'deadline', 'subs'].forEach(function (k) { if (pt[k] !== undefined) mp[k] = pt[k]; });
        if (pt.repeat !== undefined) { if (!pt.repeat) mp.rep = 'Does not repeat'; else if (CAD[pt.repeat]) mp.rep = pt.repeat; else { toast('SEO tasks repeat daily, weekly, every 2 weeks, monthly or every 90 days'); tSig = ''; sendT(); } }
        if (Object.keys(mp).length) setM([id], mp);
      }
    });
    setInterval(function () { if (expire()) render(); }, 20000);
  };

  SEO_CSS += '.gridbar{display:flex;flex-direction:column;gap:6px;margin:0 0 8px}.gbtns{display:flex;flex-wrap:wrap;gap:6px}.gbtn{border:1px solid var(--line);background:var(--panel);color:var(--ink);font:inherit;font-size:12.5px;font-weight:500;border-radius:6px;padding:4px 10px;min-height:28px;cursor:pointer}.gbtn:hover:not(:disabled){background:var(--soft);border-color:var(--line2)}.gbtn:disabled{opacity:.4;cursor:default}.fxrow{display:flex;align-items:center;border:1px solid var(--line);border-radius:6px;background:var(--panel);overflow:hidden}.fxname{min-width:74px;padding:5px 10px;font-size:12.5px;font-weight:600;color:var(--muted);border-right:1px solid var(--line);text-align:center}.fxl{padding:0 8px;font-style:italic;font-weight:600;color:var(--muted);font-size:13px}.fxin{flex:1;min-width:0;border:0;outline:none;background:transparent;color:var(--ink);font:inherit;font-size:13.5px;padding:6px 8px}.fxin:disabled{opacity:.5}table.sheet td.gs{background:color-mix(in srgb,var(--accent) 24%,var(--panel))!important}table.sheet td.gs .cell{background:transparent}table.sheet td.ga{outline:2px solid var(--accent);outline-offset:-2px}table.sheet th.gh,table.sheet td.rn.gh{background:color-mix(in srgb,var(--accent) 22%,var(--soft))!important;color:var(--ink)}table.sheet th{cursor:pointer;user-select:none}table.sheet td.rn{cursor:pointer;user-select:none}table.sheet td.fx .cell{color:var(--accent)}body.gdrag{user-select:none}.gren{width:100%;font:inherit;font-weight:600;border:1px solid var(--accent);border-radius:4px;padding:2px 4px;background:var(--panel);color:var(--ink)}.gmenu{position:absolute;z-index:99999;min-width:200px;background:var(--panel);color:var(--ink);border:1px solid var(--line2);border-radius:8px;box-shadow:0 8px 28px rgba(0,0,0,.18);padding:4px}.gmenu button{display:block;width:100%;text-align:left;border:0;background:none;color:inherit;font:inherit;font-size:13px;padding:6px 10px;border-radius:5px;cursor:pointer}.gmenu button:hover{background:var(--soft)}.gmenu button.bad{color:var(--bad)}.gsep{height:1px;background:var(--line);margin:4px 2px}.gl{display:inline-block;min-width:16px;margin-right:6px;color:var(--faint);font-weight:700;font-size:11px}';
  SEO_JS += '\n;(' + seoTasksLayer.toString() + ')();\n';
  if (SR.colResizer) SEO_JS += '\n;(' + SR.colResizer.toString() + ')(document);\n';
  if (SR.seoGrid) SEO_JS += '\n;(' + SR.seoGrid.toString() + ')();\n';
  /* 1106y: simpler sheets. Shorter column names; Baseline hides Where, How often and Next due (where shows on hover, next due as a dot by the name); dates read 27 Oct 2026 */
  var seoSheetLayer = function () {
    var SP = window.__SPECS || {};
    var REN = { baseline: { label: ['Metric', 200], last: ['Logged', 128], v0: ['Start', 80], m1: ['Month 1', 76], m2: ['Month 2', 76], m3: ['Month 3', 76], m6: ['Month 6', 76], target: ['Target', 76], latest: ['Latest', 76], change: ['Change', 76], progress: ['Progress', 90], notes: ['Notes', 220] },
      keywords: { keyword: ['Keyword', 240], vol: ['Volume', 80], url: ['Target page', 200], exists: ['Page?', 70], pos: ['Position', 80], band: ['Band', 100], gmb: ['GMB rank', 84], notes: ['Notes', 220] },
      pages: { kw: ['Keyword', 160], exists: ['Exists', 70], title: ['Title', 220], tlen: ['Length', 64], tchk: ['Title ok', 84], h1: ['H1', 180], h1n: ['H1s', 56], hchk: ['H1 ok', 76], meta: ['Meta', 220], mlen: ['Length', 64], mchk: ['Meta ok', 84], wc: ['Words', 70], cchk: ['Content ok', 90], alt: ['No alt', 70], inc: ['Links in', 76], lchk: ['Links ok', 80], idx: ['Indexed', 76], issues: ['Issues', 200], action: ['Action', 90] } };
    Object.keys(REN).forEach(function (t) { ((SP[t] || {}).cols || []).forEach(function (c) { var r = REN[t][c.k]; if (r) { c.label = r[0]; c.w = r[1]; } }); });
    var MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var nice = function (v) { var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(v || '').trim()); return m ? (+m[3]) + ' ' + MO[+m[2] - 1] + ' ' + m[1] : v; };
    var busy = false, HAD = {};
    var TONE = { ok: '#3FA46A', warn: '#D9A441', bad: '#E5484D', blue: '#5A93C9' };
    var setTip = function (el, t) { if (!el) return; if (t) { if (el.getAttribute('data-tip') !== t) el.setAttribute('data-tip', t); } else if (el.hasAttribute('data-tip')) el.removeAttribute('data-tip'); };
    var valOf = function (tr, k) { var c = tr.querySelector('.c-' + k); if (!c) return ''; var f = c.querySelector('input,select'); return String(f ? f.value : c.textContent).trim(); };
    /* 1107b: keywords and page audit get the baseline treatment: row colour, quiet extra columns moved into a hover tip */
    var extra = function (tab, tr) {
      var sc = '';
      if (tab === 'keywords') {
        var b = valOf(tr, 'band'); sc = b === 'Top 3' ? TONE.ok : b === 'Page 1' ? TONE.blue : b === 'Quick win' ? TONE.warn : b === 'Weak' ? TONE.bad : '';
        var u = valOf(tr, 'url'), n = valOf(tr, 'notes'), v = valOf(tr, 'vol');
        setTip(tr.querySelector('.c-keyword'), [v ? 'Volume: ' + v + ' a month' : '', u ? 'Target page: ' + u : '', b ? 'Band: ' + b : ''].filter(Boolean).join('\n'));
      } else {
        var a = valOf(tr, 'action'); sc = a === 'Fix' ? TONE.bad : a === 'Create' ? TONE.warn : a === 'Keep' ? TONE.ok : '';
        var tl = valOf(tr, 'tlen'), ml = valOf(tr, 'mlen'), tc = valOf(tr, 'tchk'), mc = valOf(tr, 'mchk'), is = valOf(tr, 'issues');
        setTip(tr.querySelector('.c-title'), tl ? tl + ' characters · ' + (tc || '') + '\nGood: 30 to 65' : '');
        setTip(tr.querySelector('.c-meta'), ml ? ml + ' characters · ' + (mc || '') + '\nGood: 120 to 160' : '');
        setTip(tr.querySelector('.c-url'), [a ? 'Action: ' + a : '', is ? 'Issues: ' + is : ''].filter(Boolean).join('\n'));
      }
      if (tr.style.getPropertyValue('--sc') !== sc) { if (sc) tr.style.setProperty('--sc', sc); else tr.style.removeProperty('--sc'); }
    };
    var tag = function () {
      busy = true;
      try {
        document.querySelectorAll('table.sheet').forEach(function (tb) {
          var tab = tb.getAttribute('data-tab'), cols = (SP[tab] || {}).cols || [], defs = {};
          if (tab === 'baseline' && typeof S !== 'undefined' && S.baselineDef) S.baselineDef.forEach(function (m) { if (m.id) defs[m.id] = m; });
          var si = -1, PAL = typeof PC !== 'undefined' ? PC : ['#4F46E5', '#0891B2', '#059669', '#65A30D', '#D97706', '#EA580C', '#DC2626', '#DB2777', '#7C3AED', '#475569'];
          tb.querySelectorAll('tbody tr').forEach(function (tr) {
            if (tab === 'baseline') { if (tr.classList.contains('sec')) si++; var scol = PAL[(si < 0 ? 0 : si) % PAL.length]; if (tr.style.getPropertyValue('--sc') !== scol) tr.style.setProperty('--sc', scol); }
          });
          tb.querySelectorAll('tr').forEach(function (tr) {
            var cells = tr.children; if (cells.length < cols.length + 1) return;
            for (var i = 0; i < cols.length; i++) { var cl = 'c-' + cols[i].k; if (!cells[i + 1].classList.contains(cl)) cells[i + 1].classList.add(cl); }
            if ((tab === 'keywords' || tab === 'pages') && tr.hasAttribute('data-row')) { extra(tab, tr); return; }
            if (tab !== 'baseline' || !tr.hasAttribute('data-row')) return;
            var id = tr.getAttribute('data-row'), nm = tr.querySelector('.c-label'), due = tr.querySelector('.c-due'), d = defs[id];
            if (nm) {
              var tip = [d && d.where ? 'Where: ' + d.where : '', d && d.freq ? 'How often: ' + d.freq : '', due && due.textContent ? 'Next due: ' + nice(due.textContent) : ''].filter(Boolean).join('\n');
              if (nm.getAttribute('data-tip') !== tip) nm.setAttribute('data-tip', tip); if (nm.title) nm.removeAttribute('title');
              var dc = due ? (due.classList.contains('bad') ? 'bad' : due.classList.contains('warn') ? 'warn' : /overdue/i.test(due.textContent) ? 'bad' : /log now|due/i.test(due.textContent) ? 'warn' : '') : '';
              var dot = nm.querySelector('.ddot');
              if (dc) { if (!dot) { dot = document.createElement('i'); nm.insertBefore(dot, nm.firstChild); } var want = 'ddot ' + dc; if (dot.className !== want) dot.className = want; }
              else if (dot) dot.remove();
            }
            var VK = ['v0', 'm1', 'm2', 'm3', 'm6'], has = VK.some(function (k) { var x = tr.querySelector('.c-' + k + ' input'); return x && String(x.value).trim() !== ''; });
            var hk = ((typeof S !== 'undefined' && S.client && S.client.id) || '') + ':' + id, li = tr.querySelector('.c-last input');
            if (HAD[hk] === true && !has && li && li.value) setTimeout(function () { setVal(li, ''); }, 0);
            HAD[hk] = has;
            var lt = tr.querySelector('.c-last'), inp = lt && lt.querySelector('input');
            if (inp) { var sp = lt.querySelector('.dfmt'); if (!sp) { sp = document.createElement('span'); sp.className = 'dfmt'; lt.appendChild(sp); } var tx = nice(inp.value); if (sp.textContent !== tx) sp.textContent = tx; }
          });
        });
      } catch (x) {}
      busy = false;
    };
    /* Logged date: a calendar in the Eclipse style instead of typing */
    var dp = null, dpClose = function () { if (dp) { dp.remove(); dp = null; } };
    var isoOf = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    var setVal = function (inp, v) { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); tag(); };
    var dpOpen = function (td, inp, ym) {
      dpClose();
      var cur = /^\d{4}-\d{2}-\d{2}$/.test(inp.value) ? inp.value : '', base = ym || (cur ? new Date(cur + 'T12:00:00') : new Date());
      var y = base.getFullYear(), m = base.getMonth(), first = new Date(y, m, 1), off = (first.getDay() + 6) % 7, days = new Date(y, m + 1, 0).getDate(), today = isoOf(new Date());
      var cells = ''; for (var i = 0; i < off; i++) cells += '<span></span>';
      for (var d = 1; d <= days; d++) { var iso = isoOf(new Date(y, m, d)); cells += '<button type="button" data-d="' + iso + '" class="' + (iso === cur ? 'on' : '') + (iso === today ? ' td' : '') + '">' + d + '</button>'; }
      dp = document.createElement('div'); dp.className = 'sdp';
      dp.innerHTML = '<div class="sdp-h"><button type="button" data-m="-1" aria-label="Previous month">‹</button><b>' + MO[m] + ' ' + y + '</b><button type="button" data-m="1" aria-label="Next month">›</button></div><div class="sdp-w"><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span><span>S</span></div><div class="sdp-g">' + cells + '</div><div class="sdp-f"><button type="button" data-t="1">Today</button><button type="button" data-c="1">Clear</button></div>';
      document.body.appendChild(dp);
      var r = td.getBoundingClientRect(), top = r.bottom + window.scrollY + 6, left = Math.min(r.left + window.scrollX, document.documentElement.clientWidth - 260);
      dp.style.top = top + 'px'; dp.style.left = Math.max(8, left) + 'px';
      dp.addEventListener('mousedown', function (e) { e.preventDefault(); });
      dp.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return;
        if (b.dataset.m) { dpOpen(td, inp, new Date(y, m + (+b.dataset.m), 1)); return; }
        if (b.dataset.d) { setVal(inp, b.dataset.d); dpClose(); return; }
        if (b.dataset.t) { setVal(inp, isoOf(new Date())); dpClose(); return; }
        if (b.dataset.c) { setVal(inp, ''); dpClose(); }
      });
    };
    document.addEventListener('mousedown', function (e) {
      var t = e.target; if (dp && dp.contains(t)) return;
      var td = t.closest && t.closest('table.sheet td.c-last'), inp = td && td.querySelector('input.cell');
      if (!inp) { dpClose(); return; }
      e.preventDefault(); e.stopPropagation(); if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
      if (dp && dp._td === td) { dpClose(); return; } dpOpen(td, inp); if (dp) dp._td = td;
    }, true);
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape') { dpClose(); ddClose(); } });
    window.addEventListener('scroll', function () { dpClose(); ddClose(); tipHide(); }, true);
    /* hover tip in the Eclipse style (native titles do not show inside the app) */
    var tipEl = null, tipT = 0, tipFor = null;
    var tipHide = function () { clearTimeout(tipT); tipFor = null; if (tipEl) tipEl.classList.remove('on'); };
    document.addEventListener('mouseover', function (e) {
      var el = e.target.closest && e.target.closest('table.sheet [data-tip]');
      if (el === tipFor) return; tipHide(); if (!el || !el.getAttribute('data-tip')) return; tipFor = el;
      tipT = setTimeout(function () {
        if (!tipEl) { tipEl = document.createElement('div'); tipEl.className = 'stip'; document.body.appendChild(tipEl); }
        tipEl.innerHTML = el.getAttribute('data-tip').split('\n').map(function (l) { var i = l.indexOf(': '); return '<div>' + (i > 0 ? '<span>' + l.slice(0, i).replace(/[<&]/g, '') + '</span>' + l.slice(i + 2).replace(/[<&]/g, '') : l.replace(/[<&]/g, '')) + '</div>'; }).join('');
        var r = el.getBoundingClientRect(); tipEl.style.left = Math.max(8, Math.min(r.left + window.scrollX, document.documentElement.clientWidth - 300)) + 'px'; tipEl.style.top = (r.bottom + window.scrollY + 6) + 'px'; tipEl.classList.add('on');
      }, 220);
    });
    /* dropdown cells open a frosted list instead of the system menu */
    var dd = null, ddClose = function () { if (dd) { dd.remove(); dd = null; } };
    document.addEventListener('mousedown', function (e) {
      var t = e.target; if (dd && dd.contains(t)) return;
      var sel = t.closest && t.closest('table.sheet td select.cell');
      if (!sel) { ddClose(); return; }
      e.preventDefault(); if (dd && dd._s === sel) { ddClose(); return; } ddClose();
      /* list = the column's options, plus own values typed in other rows, plus "Add your own" */
      var td0 = sel.closest('td'), ck = ([].slice.call(td0.classList).filter(function (c) { return c.indexOf('c-') === 0; })[0]) || '', tb0 = sel.closest('table');
      var seen = {}, vals = [];
      [].slice.call(sel.options).forEach(function (o) { if (!seen[o.value]) { seen[o.value] = 1; vals.push(o.value); } });
      if (ck && tb0) tb0.querySelectorAll('td.' + ck + ' select.cell').forEach(function (s2) { var v2 = s2.value; if (v2 && !seen[v2]) { seen[v2] = 1; vals.push(v2); } });
      var esc2 = function (x) { return String(x).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); };
      var pick = function (v) {
        if (sel.value !== v) {
          if (![].slice.call(sel.options).some(function (o) { return o.value === v; })) { var no = document.createElement('option'); no.value = v; no.textContent = v; sel.appendChild(no); }
          sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true }));
        }
        ddClose(); setTimeout(tag, 30);
      };
      dd = document.createElement('div'); dd.className = 'sdp sdd'; dd._s = sel;
      dd.innerHTML = vals.map(function (v, i) { return '<button type="button" data-i="' + i + '" class="' + (v === sel.value && v !== '' ? 'on' : '') + (v === '' ? ' none' : '') + '">' + (v === '' ? 'None' : esc2(v)) + '</button>'; }).join('') + '<div class="sdd-own"><input type="text" placeholder="Add your own" aria-label="Add your own value"><button type="button" data-own="1">Add</button></div>';
      document.body.appendChild(dd);
      var r = sel.getBoundingClientRect(); dd.style.top = (r.bottom + window.scrollY + 6) + 'px'; dd.style.left = Math.max(8, Math.min(r.left + window.scrollX, document.documentElement.clientWidth - 220)) + 'px';
      var own = dd.querySelector('.sdd-own input');
      var addOwn = function () { var v = String(own.value || '').trim(); if (v) pick(v); };
      dd.addEventListener('mousedown', function (ev) { if (ev.target !== own) ev.preventDefault(); });
      own.addEventListener('keydown', function (ev) { ev.stopPropagation(); if (ev.key === 'Enter') { ev.preventDefault(); addOwn(); } if (ev.key === 'Escape') ddClose(); });
      dd.addEventListener('click', function (ev) { var b = ev.target.closest('button'); if (!b) return; if (b.dataset.own) { addOwn(); return; } pick(vals[+b.dataset.i]); });
    }, true);
    var q = 0, mo = new MutationObserver(function () { if (busy || q) return; q = requestAnimationFrame(function () { q = 0; tag(); }); });
    mo.observe(document.getElementById('app'), { childList: true, subtree: true });
    document.addEventListener('input', function (e) { if (e.target && e.target.closest && e.target.closest('table.sheet')) setTimeout(tag, 0); }, true);
    document.addEventListener('change', function (e) { if (e.target && e.target.closest && e.target.closest('table.sheet')) setTimeout(tag, 30); }, true);
    ['keyup', 'paste', 'cut'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.target && e.target.closest && (e.target.closest('table.sheet') || e.target.closest('.sheetwrap'))) setTimeout(tag, 60); }, true); });
    document.addEventListener('focusout', function (e) { if (e.target && e.target.closest && e.target.closest('table.sheet')) setTimeout(tag, 30); }, true);
  };
  SEO_JS += '\n;(' + seoSheetLayer.toString() + ')();\n';
  SEO_CSS += 'html{--sheet:var(--g-surf)}.sh-main .gridbar .fxrow,.sh-main .sheet .gl{display:none!important}.sh-main .gridbar{justify-content:flex-end;margin:-40px 0 12px}.sh-main .gbtn{background:transparent!important;border:0!important;box-shadow:none!important;color:var(--muted)!important;font-weight:500;min-height:28px}.sh-main .gbtn:hover:not(:disabled){background:var(--g-hover)!important;color:var(--ink)!important}.sh-main .sheetbar{min-height:32px}'
    + '.sh-main .sheetwrap{background:var(--sheet)!important;border:1px solid var(--g-line)!important;border-radius:16px;max-height:none!important;box-shadow:var(--g-hi),var(--g-sh);padding:2px 0 4px}.sh-main table.sheet{font-size:13px;font-variant-numeric:tabular-nums}'
    + '.sh-main .sheet th{color:var(--muted);font-size:11.5px;font-weight:500;letter-spacing:0;padding:11px 12px 8px;border:0!important;border-bottom:1px solid var(--g-line)!important;white-space:nowrap;vertical-align:bottom}.sh-main .sheet .rn{display:none!important}.sh-main .sheet [style*="left:38px"],.sh-main .sheet .stick{left:0!important}'
    + '.sh-main .sheet td{height:36px;background:var(--sheet)!important;border:0!important;border-bottom:1px solid color-mix(in srgb,var(--g-line) 70%,transparent)!important}.sh-main .sheet tr:last-child td{border-bottom:0!important}.sh-main .sheet tbody tr:not(.sec):hover td{background:color-mix(in srgb,var(--ink) 3%,var(--sheet))!important}.sh-main .sheet tr>:nth-child(2){padding-left:16px}.sh-main .sheet tr>td:nth-child(2) .cell{padding-left:0}'
    + '.sh-main .sheet td.fix{color:var(--muted);font-size:13px;padding:0 12px}.sh-main .sheet td.c-label{color:var(--ink)!important;font-weight:500!important;cursor:default;white-space:nowrap}.sh-main .sheet[data-tab=baseline] .c-where,.sh-main .sheet[data-tab=baseline] .c-freq,.sh-main .sheet[data-tab=baseline] .c-due{display:none!important}'
    + '.sh-main .sheet tr.sec td{padding:18px 16px 7px!important;font-size:11px!important;font-weight:600!important;letter-spacing:.07em!important;text-transform:uppercase;color:var(--muted)!important;border-bottom:1px solid var(--g-line)!important}'
    + '.sh-main .sheet td.calc{color:var(--muted);font-weight:500;padding:0 12px}.sh-main .sheet td.calc.ok{color:#3FA46A}.sh-main .sheet td.calc.bad{color:#E5484D}.sh-main .sheet td.bad:not(.calc) .cell,.sh-main .sheet td.calc.bad{color:#E5484D}.sh-main .sheet td.warn:not(.calc) .cell,.sh-main .sheet td.calc.warn{color:#D9A441}'
    + '.sh-main .cell{height:30px;margin:3px 0;padding:0 10px;border-radius:8px!important;background:transparent!important;color:var(--ink)}.sh-main .cell:hover{background:color-mix(in srgb,var(--ink) 6%,transparent)!important}.sh-main .cell:focus{outline:none!important;background:var(--bg)!important;box-shadow:inset 0 0 0 1.5px color-mix(in srgb,var(--ink) 35%,transparent)!important}.sh-main .cell::placeholder{color:var(--muted)}'
    + '.sh-main td.c-last{position:relative}.sh-main .c-last .dfmt{position:absolute;inset:0;display:flex;align-items:center;padding:0 12px;pointer-events:none;color:var(--ink);font-size:13px;white-space:nowrap}.sh-main .c-last input:not(:focus){color:transparent!important}.sh-main .c-last:focus-within .dfmt{display:none}'
    + '.sh-main table.sheet td.stick,.sh-main table.sheet td.rn{background:color-mix(in srgb,var(--bg) 72%,transparent)!important;-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px)}.sh-main .sheetwrap{-webkit-backdrop-filter:blur(18px) saturate(1.3);backdrop-filter:blur(18px) saturate(1.3)}.sh-main .sheet td{background:transparent!important}.sh-main .sheet th{background:transparent!important}.sh-main .sheet tbody tr:not(.sec):hover td{background:color-mix(in srgb,var(--ink) 4%,transparent)!important}.sh-main .sheet[data-tab=baseline] tr[data-row] td{background:color-mix(in srgb,var(--sc) 6%,transparent)!important}.sh-main .sheet[data-tab=baseline] tr[data-row]:hover td{background:color-mix(in srgb,var(--sc) 12%,transparent)!important}.sh-main .sheet[data-tab=baseline] tr[data-row] td.c-label{box-shadow:inset 3px 0 0 var(--sc)!important;background:color-mix(in srgb,var(--sc) 9%,color-mix(in srgb,var(--bg) 72%,transparent))!important}.sh-main .sheet[data-tab=baseline] tr.sec td{color:var(--sc)!important}.sh-main .sheet[data-tab=baseline] tr.sec td:before{content:"";display:inline-block;width:8px;height:8px;border-radius:50%;background:var(--sc);margin:0 8px 1px 0;vertical-align:middle}.sh-main .c-last,.sh-main .c-last .cell{cursor:pointer}.sh-main .c-last .dfmt:after{content:"";width:6px;height:6px;margin-left:auto;border-right:1.5px solid var(--muted);border-bottom:1.5px solid var(--muted);transform:rotate(45deg) translateY(-2px);opacity:.7}.sdp{position:absolute;z-index:9999;width:248px;padding:10px;border-radius:14px;background:var(--g-pop);border:1px solid var(--g-line2);box-shadow:var(--g-shpop);-webkit-backdrop-filter:blur(24px) saturate(1.5);backdrop-filter:blur(24px) saturate(1.5);font-size:12.5px;color:var(--ink);animation:sdpIn .18s cubic-bezier(.2,.8,.25,1) both}@keyframes sdpIn{from{opacity:0;transform:translateY(-4px) scale(.98)}to{opacity:1;transform:none}}.sdp button{all:unset;cursor:pointer;box-sizing:border-box}.sdp-h{display:flex;align-items:center;justify-content:space-between;margin:0 2px 6px}.sdp-h b{font-size:13px}.sdp-h button{width:26px;height:26px;border-radius:8px;display:grid;place-items:center;font-size:16px;color:var(--muted)}.sdp-h button:hover{background:var(--g-hover);color:var(--ink)}.sdp-w,.sdp-g{display:grid;grid-template-columns:repeat(7,1fr);gap:2px;text-align:center}.sdp-w span{font-size:10.5px;color:var(--muted);padding:2px 0 4px}.sdp-g button{height:30px;border-radius:8px;display:grid;place-items:center}.sdp-g button:hover{background:var(--g-hover)}.sdp-g button.td{box-shadow:inset 0 0 0 1px var(--g-line2);font-weight:600}.sdp-g button.on{background:var(--ink);color:var(--bg);font-weight:600}.sdp-f{display:flex;justify-content:space-between;margin-top:8px;padding-top:8px;border-top:1px solid var(--g-line)}.sdp-f button{padding:4px 10px;border-radius:8px;color:var(--muted);font-weight:500}.sdp-f button:hover{background:var(--g-hover);color:var(--ink)}.sh-main .sheet td.calc{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:180px}.sh-main .card[style*="max-width:720px"]{max-width:none!important}.ddot{display:inline-block;width:7px;height:7px;border-radius:50%;margin:0 8px 1px 0;vertical-align:middle;background:#D9A441}.ddot.bad{background:#E5484D}.sh-main .delx{opacity:0;transition:opacity .15s}.sh-main tr:hover .delx,.sh-main .delx:focus{opacity:.6}'
    // 1107b: keywords and page audit coloured like the baseline, frosted dropdowns and hover tips, solid right-click menu
    + '.sh-main .sheet:is([data-tab=keywords],[data-tab=pages]) tr[data-row] td{background:color-mix(in srgb,var(--sc,transparent) 6%,transparent)!important}.sh-main .sheet:is([data-tab=keywords],[data-tab=pages]) tr[data-row]:hover td{background:color-mix(in srgb,var(--sc,var(--ink)) 11%,transparent)!important}.sh-main .sheet:is([data-tab=keywords],[data-tab=pages]) tr[data-row] td.stick{box-shadow:inset 3px 0 0 var(--sc,transparent)!important;background:color-mix(in srgb,var(--sc,transparent) 9%,color-mix(in srgb,var(--bg) 72%,transparent))!important}'
    + '.sh-main .sheet[data-tab=pages] .c-tlen,.sh-main .sheet[data-tab=pages] .c-mlen{display:none!important}.sh-main .sheet [data-tip]{cursor:default}'
    + '.sh-main .sheet select.cell{-webkit-appearance:none;appearance:none;cursor:pointer;background-image:url("data:image/svg+xml,%3Csvg xmlns=%27http://www.w3.org/2000/svg%27 width=%2710%27 height=%2710%27 viewBox=%270 0 24 24%27 fill=%27none%27 stroke=%27%23888%27 stroke-width=%273%27 stroke-linecap=%27round%27%3E%3Cpath d=%27M6 9l6 6 6-6%27/%3E%3C/svg%3E")!important;background-repeat:no-repeat!important;background-position:right 9px center!important;padding-right:24px!important}'
    + '.sh-main .sheet td.ok select.cell,.sh-main .sheet td.calc.ok{color:#3FA46A!important;font-weight:600}.sh-main .sheet td.warn select.cell{color:#D9A441!important;font-weight:600}.sh-main .sheet td.bad select.cell{color:#E5484D!important;font-weight:600}'
    + '.sdd{width:auto;min-width:170px;max-height:300px;overflow:auto;padding:5px;display:flex;flex-direction:column;gap:1px}.sdd button{padding:7px 10px;border-radius:8px;font-size:13px;color:var(--ink)}.sdd button:hover{background:var(--g-hover)}.sdd button.on{background:var(--ink);color:var(--bg);font-weight:600}.sdd button.none{color:var(--muted)}.sdd{max-height:380px}.sdd-own{display:flex;gap:4px;margin-top:4px;padding:6px 0 0;border-top:1px solid var(--g-line);position:sticky;bottom:-5px;background:var(--bg);padding-bottom:5px}.sdd-own input{flex:1;min-width:0;width:110px;font:inherit;font-size:12.5px;color:var(--ink);background:var(--g-field);border:1px solid var(--g-line);border-radius:8px;padding:6px 8px;outline:none}.sdd-own input:focus{border-color:var(--g-line2)}.sdd .sdd-own button{padding:6px 10px;color:var(--ink);font-weight:600}'
    + '.stip{position:absolute;z-index:9999;max-width:290px;padding:9px 12px;border-radius:12px;background:var(--g-pop);border:1px solid var(--g-line2);box-shadow:var(--g-shpop);-webkit-backdrop-filter:blur(24px) saturate(1.5);backdrop-filter:blur(24px) saturate(1.5);font-size:12.5px;line-height:1.5;color:var(--ink);pointer-events:none;opacity:0;transform:translateY(-3px);transition:opacity .15s,transform .2s cubic-bezier(.2,.8,.25,1)}.stip.on{opacity:1;transform:none}.stip span{color:var(--muted);margin-right:6px}'
    + '.gmenu{background:#232326!important;border-color:rgba(255,255,255,.1)!important;border-radius:12px!important;box-shadow:0 12px 36px rgba(0,0,0,.45)!important;padding:5px!important;-webkit-backdrop-filter:none;backdrop-filter:none}html:not([data-theme=dark]) .gmenu{background:#fff!important;border-color:rgba(0,0,0,.1)!important;box-shadow:0 12px 36px rgba(0,0,0,.16)!important}.gmenu button{border-radius:8px!important;padding:7px 10px!important}.gmenu button:hover{background:rgba(127,127,127,.14)!important}.sdp,.stip{background:color-mix(in srgb,var(--bg) 94%,transparent)!important}'
    // 1107a: clicking or selecting cells keeps the sheet look (no accent fill, no dark field, no coloured text)
    + '.sh-main table.sheet td.gs,.sh-main table.sheet td.ga,.sh-main table.sheet th.gh{outline:none!important}.sh-main .sheet:not([data-tab=baseline]) td.gs{background:color-mix(in srgb,var(--ink) 4%,transparent)!important}.sh-main table.sheet th.gh{background:transparent!important;color:var(--muted)!important}.sh-main table.sheet td.fx .cell{color:var(--ink)}.sh-main .cell:focus{background:color-mix(in srgb,var(--ink) 6%,transparent)!important;box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 22%,transparent)!important}.sh-main .sheet td.ga .cell{box-shadow:inset 0 0 0 1px color-mix(in srgb,var(--ink) 22%,transparent)}';
  /* 1108f: Tasks card with folding phases, Routine and Tools on the right */
  SEO_CSS += '.seo-shell.v2{grid-template-columns:minmax(0,1fr) 330px!important;grid-template-rows:none!important;gap:20px!important}.seo-shell.v2.intool{grid-template-columns:minmax(0,1fr) 250px!important}.seo-shell.v2>.sh-main,.seo-shell.v2>.toolcol{grid-column:auto!important;grid-row:auto!important}.seo-shell.v2 .toolcol{display:flex!important;flex-direction:column;gap:18px}'
    + '@media(max-width:900px){.seo-shell.v2{grid-template-columns:minmax(0,1fr)!important}.seo-shell.v2:not(.intool)>.sh-main{order:0!important}.seo-shell.v2:not(.intool)>.toolcol{order:1!important}}'
    + '.sh-h h2 .nv-n{font-size:12.5px;font-weight:500;color:var(--muted);margin-left:9px;letter-spacing:0}.nv-card{padding:6px}'
    + '.nv-addtop{display:flex;gap:6px;align-items:center;padding:2px 2px 6px}.nv-in{flex:1;min-width:0;height:34px;border-radius:10px;border:1px solid var(--g-line);background:var(--g-field);color:var(--ink);font:inherit;font-size:13.5px;padding:0 12px;outline:none;transition:border-color .15s}.nv-in:focus{border-color:var(--g-line2)}.nv-in::placeholder,.nv-add input::placeholder{color:var(--muted)}'
    + '.nv-addb{height:34px;padding:0 15px;border-radius:10px;border:1px solid var(--g-line);background:var(--g-field);color:var(--ink);font:inherit;font-size:13px;font-weight:600;cursor:pointer;box-shadow:var(--g-hi);transition:background .15s,transform .12s}.nv-addb:hover{background:var(--g-hover)}.nv-addb:active{transform:scale(.96)}'
    + '.nv-sec{display:flex;align-items:center;justify-content:center;position:relative;font-size:11.5px;font-weight:600;color:var(--muted);padding:10px 12px 4px}.nv-sec b{position:absolute;right:12px;font-weight:600}.nv-ys{justify-content:flex-start;padding-top:6px}'
    + '.nv-t{display:flex;align-items:center;gap:6px;padding-right:8px}.nv-t .tx{flex:1;min-width:0}.nv-t.fin{display:flex!important}.nv-t.fin .tt{color:var(--muted)}'
    + '.nv-how{flex:none;border:1px solid var(--g-line);background:var(--g-field);color:var(--muted);font:inherit;font-size:11px;font-weight:600;border-radius:999px;padding:1px 9px;cursor:pointer;transition:color .15s,border-color .15s}.nv-how.on,.nv-how:hover{color:var(--ink);border-color:var(--g-line2)}'
    + '.nv-av{flex:none;width:20px;height:20px;border-radius:50%;display:grid;place-items:center;font-size:10.5px;font-weight:700;color:#fff;background:#5F84B8}.nv-av[data-o=J]{background:#B8729A}'
    + '.nv-howb{margin:0 10px 8px 58px;padding:8px 12px;border-radius:10px;background:var(--g-field);border:1px solid var(--g-line);font-size:13px;color:var(--muted);animation:nvIn .25s ease both}.nv-howb ol{margin:0;padding-left:18px}.nv-howb li{margin:2px 0}.nv-howb .links{margin-top:6px}'
    + '.nv-phs{margin-top:2px}.nv-ph{border-top:1px solid var(--g-line)}.nv-addtop+.nv-phs .nv-ph:first-child{border-top:0}'
    + '.nv-phh{display:grid;grid-template-columns:14px 18px minmax(0,1fr) minmax(60px,130px) 42px;align-items:center;gap:9px;width:100%;border:0;background:transparent;color:var(--ink);font:inherit;font-size:14px;font-weight:600;text-align:left;padding:9px 10px;border-radius:10px;cursor:pointer;transition:background .15s}.nv-phh:hover{background:var(--g-hover)}'
    + '.nv-pn{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.nv-chev{width:14px;height:14px;fill:none;stroke:var(--muted);stroke-width:2.2;stroke-linecap:round;stroke-linejoin:round;transition:transform .3s var(--spring,ease)}.nv-ph.open .nv-chev{transform:rotate(90deg)}'
    + '.nv-ring{width:18px;height:18px;fill:none;stroke-width:2.4;stroke-linecap:round}.nv-ring circle{stroke:var(--pc);transition:stroke-dashoffset .4s}.nv-ring .rb{stroke:color-mix(in srgb,var(--pc) 25%,transparent)}'
    + '.nv-bar{height:4px;border-radius:4px;background:color-mix(in srgb,var(--ink) 10%,transparent);overflow:hidden}.nv-bar i{display:block;height:100%;background:var(--pc);border-radius:4px;transition:width .4s}.nv-ct{font-size:12px;font-weight:600;color:var(--muted);text-align:right}'
    + '.nv-phb{padding:0 0 6px}@keyframes nvIn{from{opacity:0;transform:translateY(-4px)}to{opacity:1;transform:none}}'
    + '.nv-add{display:flex;align-items:center;gap:10px;padding:2px 10px 2px 15px;color:var(--muted)}.nv-add input{flex:1;min-width:0;border:0;background:transparent;color:var(--ink);font:inherit;font-size:13.5px;outline:none;height:30px}'
    + '.nv-rg+.nv-rg{margin-top:4px;border-top:1px solid var(--g-line);padding-top:4px}.nv-rgh{display:flex;align-items:center;gap:8px;padding:8px 10px 4px;font-size:13px;font-weight:600;color:var(--ink)}.nv-rgh svg{width:15px;height:15px;fill:none;stroke:var(--muted);stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}.nv-rgh b{margin-left:auto;font-size:12px;color:var(--muted);font-weight:600}'
    + '.nv-rt .t{display:flex;flex-direction:column;align-items:flex-start;gap:1px}.nv-m{font-size:11.5px;color:var(--muted);font-weight:500}.nv-m.due{color:#E0A33A}.nv-rt.fin .tt{text-decoration:line-through}'
    + '@media(prefers-reduced-motion:reduce){.nv-howb{animation:none}.nv-chev{transition:none}}'
    /* 1108i: compact rows, same size everywhere (phases, Your tasks, Routine) */
    + '.nv-card .task.nv-t{min-height:28px!important;padding:0 8px 0 0!important;font-size:13.5px!important;border-radius:8px}.nv-card .nv-t .cb{padding:4px 4px 4px 8px}.nv-card .nv-t .cb span{width:15px;height:15px}'
    + '.nv-card .nv-t .tx{padding:3px 8px 3px 4px!important;min-height:0;font-size:13.5px!important;gap:6px}.nv-card .nv-t .tt{font-size:13.5px!important;line-height:1.3}.nv-card .nv-t .id{font-size:10.5px;width:28px;flex:0 0 28px;color:var(--muted)}'
    + '.nv-card .nv-how{font-size:10.5px;padding:0 7px;line-height:17px}.nv-card .nv-av{width:18px;height:18px;font-size:9.5px}.nv-card .nv-rt .tx{padding:4px 8px 4px 4px!important}.nv-card .nv-m{font-size:11px}'
    + '.nv-card .nv-sec{padding:7px 12px 2px;font-size:11px}.nv-card .nv-phh{padding:7px 10px;font-size:13.5px}.nv-card .nv-rgh{padding:6px 10px 2px;font-size:12.5px}.nv-card .nv-add{padding:0 10px 0 15px}.nv-card .nv-add input{height:28px;font-size:13px}.nv-howb{margin:0 10px 6px 50px;font-size:12.5px}'
    /* 1108j: section headers left, in their own colour; clearer phase colours */
    + '.nv-card .nv-sec{justify-content:flex-start;padding:8px 10px 3px 12px}.nv-sec span{display:inline-flex;align-items:center;gap:6px;padding:2px 9px 2px 8px;border-radius:999px;font-size:11px;font-weight:650;letter-spacing:.01em;color:color-mix(in srgb,var(--sc,var(--muted)) 72%,var(--ink));background:color-mix(in srgb,var(--sc,var(--muted)) 14%,transparent)}.nv-sec span:before{content:"";width:6px;height:6px;border-radius:50%;background:var(--sc,var(--muted))}.nv-ys span{color:var(--ink);background:color-mix(in srgb,var(--ink) 8%,transparent)}.nv-ys span:before{background:var(--ink)}.nv-sec b{font-size:11px;color:var(--muted)}'
    + '.nv-yl{padding-bottom:4px}.nv-pick{all:unset;cursor:pointer;flex:none;width:17px;height:17px;margin-left:4px;border-radius:50%;border:1.5px solid var(--g-line2,var(--line2));display:inline-flex;align-items:center;justify-content:center;color:transparent;font-size:9.5px;font-weight:800;opacity:0;transition:opacity .15s,background .15s}.nv-t:hover .nv-pick,.nv-t.picked .nv-pick,.nv-pick:focus-visible{opacity:1}.nv-t.picked .nv-pick{background:var(--ink);border-color:var(--ink);color:var(--bg,#fff)}.nv-card .task.nv-t.picked{background:color-mix(in srgb,var(--ink) 7%,transparent)}'
    + '.nv-ring .rb{stroke:color-mix(in srgb,var(--pc) 32%,transparent)}.nv-bar{height:5px;background:color-mix(in srgb,var(--pc) 16%,transparent)}.nv-bar i{background:color-mix(in srgb,var(--pc) 85%,#fff)}';
  SR.seoEdit = function () {
    var f = document.querySelector('iframe[title="SEO / AEO workspace"]');
    if (f && f.contentWindow) f.contentWindow.postMessage({ sr: 'edit' }, '*'); else SR._seoEditPending = true;
  };

  SR.SeoWorkspace = function (p) {
    var c = p.client, B = SR.SEO_BUNDLE;
    var dark = document.documentElement.style.getPropertyValue('color-scheme') === 'dark';
    var id = (c.seoId || c.id || 'client').toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 40);
    var doc = React.useMemo(function () {
      var dom = ((SR.acct && SR.acct[c.id] && SR.acct[c.id].domain) || c.domain || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '');
      var plat = (function () { try { var cs = getComputedStyle(document.querySelector('.nsb') || document.documentElement), g = function (n) { return cs.getPropertyValue(n).trim(); }; var v = { bg: g('--bg'), card: g('--card'), card2: g('--card2'), border: g('--border'), text: g('--text'), muted: g('--muted'), accent: g('--accent'), accentBg: g('--accentBg'), pill: g('--pillBg'), pillInk: g('--pillInk'), cb: g('--cbline'), gold: g('--gold'), goldBg: g('--goldBg'), red: g('--red'), gs: g('--g-surf'), gp: g('--g-pop'), gf: g('--g-field'), gl: g('--g-line'), gl2: g('--g-line2'), gh: g('--g-hover'), ghi: g('--g-hi'), gsh: g('--g-sh'), gshp: g('--g-shpop') }; if (!v.bg) return ''; return 'html,html[data-theme=dark]{--bg:' + v.bg + ';--panel:' + v.card + ';--soft:' + v.card2 + ';--line:' + v.border + ';--line2:' + v.border + ';--ink:' + v.text + ';--muted:' + v.muted + ';--faint:' + v.muted + ';--accent:' + v.accent + ';--accent-ink:' + v.text + ';--accent-soft:' + v.accentBg + ';--on-accent:#fff;--btn-bg:' + v.accent + ';--btn-ink:#fff;--pill-bg:' + v.pill + ';--pill-ink:' + v.pillInk + ';--cbline:' + v.cb + ';--focus:' + v.accent + ';--amber-bg:' + v.goldBg + ';--amber-ink:' + v.gold + ';--gray-bg:' + v.card2 + ';--gray-ink:' + v.muted + ';--bad:' + v.red + ';--calc:' + v.card2 + ';--g-surf:' + (v.gs || v.card) + ';--g-pop:' + (v.gp || v.card) + ';--g-field:' + (v.gf || v.card2) + ';--g-line:' + (v.gl || v.border) + ';--g-line2:' + (v.gl2 || v.border) + ';--g-hover:' + (v.gh || v.card2) + ';--g-hi:' + (v.ghi || 'none') + ';--g-sh:' + (v.gsh || 'none') + ';--g-shpop:' + (v.gshp || 'none') + '}'; } catch (x) { return ''; } })();
      var cfg = { id: id, name: c.name, domain: dom, city: c.region || '', service: 'Local SEO', start: c.start, dark: dark };
      var safe = function (o) { return JSON.stringify(o).replace(/<\//g, '<\\/'); };
      return '<!doctype html><html lang="en"' + (dark ? ' data-theme="dark"' : '') + '><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">' +
        '<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800&display=swap" rel="stylesheet"><style>' + B.css + SEO_CSS + plat + '</style></head><body><div id="app"></div><div id="toast" role="status" aria-live="polite"></div>' +
        '<script>(' + seoShim.toString() + ')(' + safe(cfg) + ',' + safe({ work: B.work, baseline: B.baseline }) + ');<\/script>' +
        '<script>' + B.tabs.replace('return { setup, render, dashStats', 'window.__SPECS = SPECS; window.__SX = { D, rowOf, realize, markDirty, send, setValue, refreshRow, idsOf, uid, num, blank, pad, padRows }; return { setup, render, dashStats').replace(/<\/script/g, '<\\/script') + '<\/script><script>' + B.app.replace(/route\(\);\s*\}\)\(\);\s*$/, function () { return B.embed + SEO_JS + '\nroute();\n})();'; }).replace(/<\/script/g, '<\\/script') + '<\/script></body></html>';
    }, [id, dark, SR.getAccent(), c.name, c.domain, SR.acct && SR.acct[c.id] && SR.acct[c.id].domain]);
    var fr = React.useRef(null), hs = React.useState(900), ht = hs[0], setHt = hs[1];
    /* 1108g: this client's SEO tasks are normal Eclipse tasks (Home, battlefronts); the frame shows them and sends adds, ticks and opens back here */
    var pr = React.useRef(p); pr.current = p;
    var wk = SR.addDays(SR.TODAY, -7);
    var et = (p.tasks || []).filter(function (t) { return t.clientId === c.id && (t.proj || c.type) === 'seo' && (!t.done || (t.doneDay && t.doneDay >= wk)); }).map(function (t) { return { id: t.id, name: t.name, done: !!t.done, owner: t.owner || '', date: t.date || '', ph: t.seoPh, repeat: t.repeat && t.repeat !== 'Does not repeat' ? t.repeat : '', sel: !!(p.sel && p.sel[t.id]) }; });
    var etSig = JSON.stringify(et), etRef = React.useRef(et); etRef.current = et;
    var mkT = function (x) { return Object.assign({ clientId: c.id, proj: 'seo', custom: true, how: [] }, x); };
    var tkS = React.useState(null), tk = tkS[0], setTk = tkS[1], sdS = React.useState(''), subDraft = sdS[0], setSubDraft = sdS[1];
    var toF = function (m) { var f = fr.current; if (f && f.contentWindow) f.contentWindow.postMessage(m, '*'); };
    React.useEffect(function () {
      var f = fr.current;
      var sendV = function () { if (!f || !f.contentWindow) return; var r = f.getBoundingClientRect(); f.contentWindow.postMessage({ sr: 'v', t: Math.max(0, -r.top), h: window.innerHeight - Math.max(0, r.top) }, '*'); };
      var onMsg = function (e) { if (!f || e.source !== f.contentWindow || !e.data) return; var P = pr.current, d0 = e.data;
        if (d0.sr === 'ready') f.contentWindow.postMessage({ sr: 'et', list: etRef.current }, '*');
        if (d0.sr === 'addT' && P.addCustom && (d0.names || []).length) { P.addCustom(d0.names.map(function (nm) { return mkT({ name: String(nm), seoPh: d0.ph }); })); return; }
        if (d0.sr === 'etog' && P.onToggle) { P.onToggle(d0.id); return; }
        if (d0.sr === 'esel' && P.onSelect) { P.onSelect(d0.id); return; }
        if (d0.sr === 'eopen' && P.onOpen) { setTk(null); P.onOpen(d0.id); return; }
        if (d0.sr === 'migT' && P.addCustom && (d0.list || []).length) { P.addCustom(d0.list.map(function (x) { var o = mkT({ name: String(x.name || 'Task'), seoPh: x.ph, repeat: x.repeat || '', done: !!x.done, owner: own(x.owner) || P.me || '', date: x.date || SR.TODAY, deadline: x.deadline || '', subs: x.subs || [], how: x.how || [] }); if (x.done) o.doneDay = SR.TODAY; return o; })); return; }
        if (e.data.sr === 'ready' && SR._seoEditPending) { SR._seoEditPending = false; f.contentWindow.postMessage({ sr: 'edit' }, '*'); } if (e.data.sr === 'seo' && e.data.key) { try { SR.store.saveKV('seo:' + e.data.key, e.data.value); } catch (x) {} return; } if (e.data.sr === 'task') { setTk(e.data.task); return; } if (e.data.sr === 'chg') { SR._frameTop = { t: e.data.t, win: f.contentWindow }; return; } if (e.data.sr === 'undoReq') { if (SR.globalUndo) SR.globalUndo(); return; } if (e.data.sr === 'h') setHt(Math.max(420, e.data.h)); if (e.data.sr === 'h' || e.data.sr === 'ready') sendV(); };
      window.addEventListener('message', onMsg); window.addEventListener('scroll', sendV, true); window.addEventListener('resize', sendV);
      var iv = setInterval(sendV, 600);
      return function () { SR._frameTop = null; window.removeEventListener('message', onMsg); window.removeEventListener('scroll', sendV, true); window.removeEventListener('resize', sendV); clearInterval(iv); };
    }, [doc]);
    React.useEffect(function () { var f = fr.current; if (f && f.contentWindow) f.contentWindow.postMessage({ sr: 'et', list: et }, '*'); }, [etSig, doc]);
    /* 1106x: the frame's task opens in the normal Eclipse task panel */
    var own = function (o) { if (!o) return ''; if (SR.TEAM.indexOf(o) > -1) return o; var m = SR.TEAM.filter(function (n) { return n.charAt(0).toUpperCase() === o.charAt(0).toUpperCase(); })[0]; return m || o; };
    var vt = tk ? { id: tk.id, name: tk.name, clientId: c.id, owner: own(tk.owner), date: tk.date, deadline: tk.deadline, repeat: tk.repeat, subs: tk.subs, how: tk.how, done: tk.done, blockedBy: [] } : null;
    var patchT = function (tid, pt) { setTk(function (o) { if (!o || o.id !== tid) return o; var n = Object.assign({}, o); Object.keys(pt).forEach(function (k) { if (k !== 'repeat') n[k] = pt[k]; }); return n; }); toF({ sr: 'tp', id: tid, patch: pt }); };
    return html`<section style="display:flex;flex-direction:column;gap:8px">
      <iframe ref=${fr} key=${id + dark} title="SEO / AEO workspace" scrolling="no" srcDoc=${doc} style=${'width:100%;height:' + ht + 'px;border:0;background:transparent;display:block'}></iframe>
      ${vt ? ReactDOM.createPortal(html`<${SR.TaskDrawer} key=${vt.id} task=${vt} clients=${[c]} showHow=${tk.showHow} links=${tk.links} fixedClient=${c.name + (tk.where ? ' · ' + tk.where.replace(/ \(hidden\)$/, '') : '')} noDelete=${!tk.custom} readOnlyName=${!tk.custom} noBlocked=${true} allTasks=${[]}
        subDraft=${subDraft} onSubDraft=${setSubDraft}
        onClose=${function () { setTk(null); toF({ sr: 'tclose' }); }}
        onPatch=${patchT}
        onToggle=${function (tid) { toF({ sr: 'tdone', id: tid }); }}
        onToggleSub=${function (tid, i) { toF({ sr: 'tsub', id: tid, i: i }); }}
        onAddSub=${function (tid) { toF({ sr: 'taddsub', id: tid, name: subDraft }); setSubDraft(''); }}
        onDelete=${function (tid) { toF({ sr: 'tdel', id: tid }); }}
        footExtra=${html`<button type="button" class=${'tp-na' + (tk.na ? ' on' : '')} onClick=${function () { toF({ sr: 'tna', id: tk.id }); }}>${tk.na ? 'Undo not needed' : 'Not needed'}</button>`} />`, document.querySelector('.nsb') || document.body) : null}
    </section>`;
  };

  /* ---------- Account (everything editable) ---------- */
  SR.acct = SR.acct || {};
  var addM = function (ds, n) { var d = new Date(ds + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + n); return d.toISOString().slice(0, 10); };
  var dayDiff = function (a, b) { return Math.round((new Date(b + 'T00:00:00Z') - new Date(a + 'T00:00:00Z')) / 86400000); };
  var fmtLong = function (d) { return d ? new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
  var UPSELL = {
    gads: [['aeo', 'Add SEO / AEO', 'Get them mentioned in ChatGPT and Google AI answers, not only the ads.'], ['cro', 'Landing page conversion sprint', 'Test the page that every click lands on. A better rate cuts cost per lead.'], ['meta', 'Meta retargeting', 'Show ads to people who visited but did not enquire.'], ['seo', 'Local SEO', 'Own the map pack so the same keywords bring free leads.']],
    meta: [['gads', 'Add Google Ads', 'Capture people already searching for the service.'], ['creative', 'Monthly creative refresh', 'New video or image every month to fight ad fatigue.'], ['aeo', 'Add SEO / AEO', 'Visibility in AI answers.']],
    aeo: [['gads', 'Add Google Ads', 'Fast leads while organic builds up.'], ['content', 'More articles a week', 'Raise the content volume for faster visibility.'], ['reviews', 'Review system', 'More reviews help both AI answers and Google.']],
    seo: [['gads', 'Add Google Ads', 'Fast leads while rankings climb.'], ['reviews', 'Review system', 'Automate 5-star review requests.'], ['links', 'Link building', 'Local links and partnerships to lift authority.']]
  };
  SR.AccountTab = function (p) {
    var c = p.client, tasks = p.tasks;
    var fs = useState(0), setN = fs[1], force = function () { setN(function (x) { return x + 1; }); };
    var A = SR.acct[c.id];
    if (!A) {
      A = { contact: c.contact || '', email: c.email || '', phone: c.phone || '', domain: c.domain || '', promise: c.promise || '', region: c.region || '', updates: c.updates || 'Weekly', owner: c.owner || SR.TEAM[0] || '', retainer: c.retainer || 0, setup: c.setup || 0, term: c.term || '3 months', start: c.start || SR.TODAY, renewal: '', notice: '', billing: '', signed: '', remindOn: true, remindDays: 30, upsell: {}, payments: [] };
      if (c.plan) A.plan = c.plan;
      /* 1108e: a set-up only deal has no monthly payments; deals from Sales start unpaid */
      var tm = A.plan === 'setup' ? 0 : parseInt(A.term) || 3;
      for (var i = 0; i < tm; i++) { var dd = addM(A.start, i); A.payments.push({ id: i + 1, date: dd, amount: (+A.retainer) + (i === 0 ? (+A.setup) : 0), note: i === 0 ? (+A.setup ? 'Set-up + month 1' : 'Month 1') : 'Month ' + (i + 1), paid: c.fromSale ? false : dd <= SR.TODAY }); }
      SR.acct[c.id] = A;
    }
    var projs = c.projects || [c.type];
    A.pf = A.pf || {};
    projs.forEach(function (t, i) { if (!A.pf[t]) A.pf[t] = i === 0 ? { fee: +A.retainer || 0, setup: +A.setup || 0, mode: 'Main service' } : { fee: 0, setup: 0, mode: 'Upsell add-on' }; });
    A.retainer = projs.reduce(function (t, k) { return t + (+A.pf[k].fee || 0); }, 0);
    A.setup = projs.reduce(function (t, k) { return t + (+A.pf[k].setup || 0); }, 0);
    /* 1108e: deal type. retainer = monthly only, setup = one-off set-up only, both = set-up then monthly */
    var plan = A.plan || (+A.retainer > 0 ? (+A.setup > 0 ? 'both' : 'retainer') : +A.setup > 0 ? 'setup' : 'retainer'), isSetup = plan === 'setup';
    var setPlan = function (np) {
      if (np === plan) return;
      /* 1109j: changing the deal type never moves amounts between monthly and set-up */
      A.retainer = projs.reduce(function (t, k) { return t + (+A.pf[k].fee || 0); }, 0);
      A.setup = projs.reduce(function (t, k) { return t + (+A.pf[k].setup || 0); }, 0);
      A.plan = np;
      if (np === 'setup') { if (A.term !== 'One-off') { A.termWas = A.term; A.term = 'One-off'; } }
      else { if (A.term === 'One-off') A.term = A.termWas || '3 months';
        A.payments.forEach(function (q) { if (!q.paid && /^Month \d+/.test(q.note)) q.amount = A.retainer; });
        if (!A.payments.some(function (q) { return /^(Month|Set-up)/.test(q.note); })) { var n0 = parseInt(A.term) || 3; for (var j = 0; j < n0; j++) { var d0 = addM(A.start, j); A.payments.push({ id: Date.now() + j, date: d0, amount: (+A.retainer) + (j === 0 && np === 'both' ? (+A.setup) : 0), note: j === 0 && np === 'both' ? 'Set-up + month 1' : 'Month ' + (j + 1), paid: false }); } } }
      force();
    };
    var setPf = function (t, k) { return function (v) { A.pf[t][k] = v; if (k !== 'mode') { var tot = projs.reduce(function (a, q) { return a + (+A.pf[q].fee || 0); }, 0); var stt = projs.reduce(function (a, q) { return a + (+A.pf[q].setup || 0); }, 0); A.payments.forEach(function (q) { if (!q.paid && /^Month \d+/.test(q.note)) q.amount = tot; else if (!q.paid && /^Set-up \+ month 1/.test(q.note)) q.amount = tot + stt; }); } force(); }; };
    var set = function (k) { return function (v) { A[k] = v; force(); }; };
    var money = function (v) { return SR.money(+v || 0); };
    var termM = parseInt(A.term) || 3;
    var end = A.renewal || addM(A.start, termM);
    var daysLeft = dayDiff(SR.TODAY, end);
    /* 1109m: a one-off set-up can be paid in parts (payments with setup: true, e.g. 50% upfront, 50% on results); a part with no date is not due yet */
    var pays = A.payments.filter(function (q) { return isSetup ? q.setup : !q.setup; }).sort(function (x, y) { return !x.date ? 1 : !y.date ? -1 : x.date.localeCompare(y.date); });
    var eff = function (q) { return q.paid ? 'paid' : !q.date ? 'scheduled' : (q.date < SR.TODAY ? 'overdue' : 'scheduled'); };
    var parts = isSetup ? pays : [];
    var sPaid = parts.length ? parts.filter(function (q) { return q.paid; }).reduce(function (t, q) { return t + (+q.amount || 0); }, 0) : A.setupPaid ? +A.setup || 0 : 0;
    var sAll = parts.length ? parts.every(function (q) { return q.paid; }) : !!A.setupPaid;
    var sTxt = sAll ? 'Paid' : sPaid > 0 ? SR.money(sPaid) + ' of ' + SR.money(+A.setup || 0) + ' paid' : 'Not paid yet';
    var ltv = isSetup ? sPaid : pays.filter(function (q) { return q.paid; }).reduce(function (t, q) { return t + (+q.amount || 0); }, 0);
    var contractVal = isSetup ? +A.setup || 0 : (+A.setup) + (+A.retainer) * termM;
    var next = pays.filter(function (q) { return !q.paid; })[0];
    var lastPaid = pays.filter(function (q) { return q.paid; }).slice(-1)[0];
    var remDate = SR.addDays(end, -(+A.remindDays || 30)), toRem = dayDiff(SR.TODAY, remDate);
    var months = pays.filter(function (q) { return q.paid; }).length;
    var stat = function (icon, color, label, valueEl, sub, i) { return html`<div class="stat" style=${'--sc:' + color + ';animation-delay:' + (i * 70) + 'ms'}><span class="ic">${SR.Icon(icon, 20)}</span><div class="k">${label}</div><div class="v">${valueEl}</div><div class="s">${sub}</div></div>`; };
    var row = function (icon, label, content) { return html`<div class="arow"><span class="ai">${SR.Icon(icon, 16)}</span><span style="flex:1"><span class="lk">${label}</span>${content}</span></div>`; };
    var ed = function (k, o) { return html`<${SR.Editable} value=${A[k]} onSave=${set(k)} type=${o && o.type} options=${o && o.options} prefix=${o && o.prefix} />`; };
    var accessTasks = tasks.filter(function (t) { return t.step === 'access'; });
    var chipClr = { paid: 'var(--green)', overdue: 'var(--red)', scheduled: 'var(--muted)' };
    var pf = useState({ date: SR.TODAY, amount: A.retainer, note: '', paid: true }), form = pf[0], setForm = pf[1];
    var up = UPSELL[c.type] || UPSELL.gads;
    var UPS = ['idea', 'pitched', 'won', 'no'], UL = { idea: 'Idea', pitched: 'Pitched', won: 'Won', no: 'Not now' };
    /* 1106s: stats line, Billing card and Client and contract card. Same data (SR.acct) as before */
    var cS = useState(false), editC = cS[0], setEditC = cS[1];
    var alS = useState(false), showAll = alS[0], setShowAll = alS[1];
    var paS = useState(false), payAll = paS[0], setPayAll = paS[1];
    var lastPaidId = lastPaid ? lastPaid.id : null;
    var peS = useState(null), payEd = peS[0], setPayEd = peS[1];
    var feS = useState(false), feeEd = feS[0], setFeeEd = feS[1];
    var due = function (q) { if (!q.paid && !q.date) return ['Not due yet', 'n']; var n = dayDiff(SR.TODAY, q.date); return eff(q) === 'paid' ? ['Paid', 'g'] : n < 0 ? ['Overdue ' + Math.abs(n) + 'd', 'r'] : n === 0 ? ['Due today', 'y'] : ['Due in ' + n + ' days', 'y']; };
    var chipOf = function (q) { var e = eff(q); return e === 'paid' ? ['Paid', 'g'] : !q.date ? ['Not due yet', 'n'] : e === 'overdue' ? ['Overdue', 'r'] : q.date && q.date <= SR.addDays(SR.TODAY, 31) ? ['Due', 'y'] : ['Later', 'n']; };
    var setF = function (k, v) { var o = Object.assign({}, form); o[k] = v; setForm(o); };
    var payEdit = function (q, isNew) {
      var v = isNew ? form : q, put = function (k, val) { if (isNew) setF(k, val); else { q[k] = val; force(); } };
      return html`<div class="ac-pe" key=${isNew ? 'new' : 'e' + q.id}>
        <${SR.DateField} value=${v.date || ''} label="Payment date" required=${!isSetup} ph="No date yet" onChange=${function (d) { put('date', isSetup ? d || '' : d || v.date); }} />
        <input class="ac-in" type="text" value=${v.note || ''} placeholder="e.g. Month 4" aria-label="Note" onChange=${function (e) { put('note', e.target.value); }} />
        <${SR.NumField} cls="sm" pre="$" value=${v.amount} label="Amount" onChange=${function (n) { put('amount', n); }} />
        <${SR.Select} value=${v.paid ? 'paid' : 'unpaid'} w=${150} label="Status" options=${[{ v: 'paid', l: 'Paid' }, { v: 'unpaid', l: 'Not paid yet' }]} onChange=${function (x) { put('paid', x === 'paid'); }} />
        <span class="ac-pa">${isNew ? html`<button type="button" class="ac-btn" onClick=${function () { A.payments.push(Object.assign({ id: Date.now(), date: form.date, amount: +form.amount || 0, note: form.note || (isSetup ? 'Set-up' : 'Payment'), paid: form.paid }, isSetup ? { setup: true } : {})); setForm(Object.assign({}, form, { note: '' })); setPayEd(null); force(); }}>Add</button><button type="button" class="ac-link" onClick=${function () { setPayEd(null); }}>Cancel</button>`
          : html`<button type="button" class="ac-btn" onClick=${function () { setPayEd(null); }}>Done</button><button type="button" class="ac-link r" onClick=${function () { SR.undoable('Payment deleted', function () { A.payments = A.payments.filter(function (z) { return z.id !== q.id; }); setPayEd(null); force(); }); }}>Delete</button>`}</span></div>`;
    };
    var opts = function (a) { return a.map(function (x) { return { v: x, l: x }; }); };
    var crow = function (label, k, o) {
      o = o || {}; var v = o.show != null ? o.show : A[k], ctl;
      if (editC) ctl = o.type === 'select' ? html`<${SR.Select} value=${A[k]} w=${200} label=${label} options=${opts(o.options)} onChange=${set(k)} />` : o.type === 'date' ? html`<${SR.DateField} value=${A[k] || ''} label=${label} ph=${o.ph || 'Pick a date'} onChange=${set(k)} />` : html`<input class="ac-in" type="text" value=${A[k] || ''} placeholder=${o.ph || ''} aria-label=${label} onChange=${function (e) { A[k] = e.target.value; force(); }} />`;
      else ctl = v ? html`<b>${o.fmt ? o.fmt(v) : v}</b>` : html`<button type="button" class="ac-add" onClick=${function () { setEditC(true); }}>Add</button>`;
      return html`<div class=${'ac-cr' + (o.opt ? ' opt' : '')} key=${k}><span>${label}</span>${ctl}</div>`;
    };
    var feeTx = function (fee, st) { return isSetup ? money(st) + ' set-up, one-off' : plan === 'both' ? money(fee) + ' a month, set-up ' + money(st) : money(fee) + ' a month'; };
    var remTxt = A.remindOn ? (A.remindDays || 30) + ' days before · ' + fmtLong(remDate) : 'Off';
    var nx = next ? due(next) : null;
    return html`<div class=${'acx' + (showAll || editC ? ' all' : '')}>
      <div class="ac-top">
        ${isSetup ? html`<div class="ac-s"><span>Set-up fee</span><b><${SR.CountUp} value=${+A.setup} fmt=${money} /><small>one-off</small></b></div>
          <div class="ac-s"><span>Payment</span><b class=${sAll ? 'ac-ok' : 'ac-due'}>${sTxt}</b></div>
          <div class="ac-s"><span>Work started</span><b>${fmtLong(A.start)}</b></div>`
        : html`<div class="ac-s"><span>Pays us</span><b><${SR.CountUp} value=${+A.retainer} fmt=${money} /><small>/ month</small></b>${+A.setup ? html`<small>+ ${money(A.setup)} set-up</small>` : null}</div>
        <div class="ac-s"><span>Next invoice</span><b>${next ? fmtLong(next.date) : 'All paid'}</b></div>
        <div class="ac-s"><span>Contract ends</span><b>${fmtLong(end)}</b></div>`}
        <div class="ac-s"><span>Account owner</span><b class="ac-own">${A.owner ? SR.Avatar(A.owner, 20) : null}${A.owner || 'Unassigned'}</b></div>
      </div>
      <div class="ac-two">
        <section class="ac-card">
          <div class="ac-ch">${SR.Icon('coin', 16)}<b>Billing</b></div>
          ${isSetup ? html`<div class="ac-next"><div class="ac-nl"><div class="ac-k">Set-up fee · one-off<span class=${'ac-chip ' + (sAll ? 'g' : 'y')}>${sTxt}</span></div><div class="ac-amt">${money(A.setup)}</div><div class="ac-sub">No monthly fee${A.start ? ' · work started ' + fmtLong(A.start) : ''}</div></div>
            <div class="ac-nr">${parts.length ? (sAll ? null : html`<button type="button" class="ac-btn w" onClick=${function () { var q = parts.filter(function (z) { return !z.paid; })[0]; if (q) { q.paid = true; if (!q.date) q.date = SR.TODAY; } A.setupPaid = parts.every(function (z) { return z.paid; }); force(); if (SR.toast) SR.toast('Marked as paid'); }}>Mark ${SR.money(+(parts.filter(function (z) { return !z.paid; })[0] || {}).amount || 0)} as paid</button>`) : html`<button type="button" class=${'ac-btn' + (A.setupPaid ? '' : ' w')} onClick=${function () { A.setupPaid = !A.setupPaid; force(); if (SR.toast) SR.toast(A.setupPaid ? 'Set-up marked as paid' : 'Set-up marked as not paid'); }}>${A.setupPaid ? 'Mark as not paid' : 'Mark as paid'}</button>`}</div></div>`
          : next ? html`<div class="ac-next"><div class="ac-nl"><div class="ac-k">Next invoice<span class=${'ac-chip ' + nx[1]}>${nx[0]}</span></div><div class="ac-amt">${money(next.amount)}</div><div class="ac-sub">${fmtLong(next.date)} · ${next.note}</div></div>
            <div class="ac-nr"><button type="button" class="ac-btn w" onClick=${function () { next.paid = true; force(); if (SR.toast) SR.toast('Marked as paid'); }}>Mark as paid</button></div></div>`
            : html`<div class="ac-next ok"><div class="ac-k">Next invoice</div><div class="ac-sub">All invoices are paid.</div></div>`}
          ${isSetup && !parts.length && payEd !== 'new' ? html`<div class="ac-sec"><span>Payments</span><button type="button" class="ac-link" onClick=${function () { setForm(Object.assign({}, form, { amount: A.setup, note: 'Set-up' })); setPayEd('new'); }}>Split into parts</button></div>` : html`<div class="ac-sec"><span>Payments</span><span class="ac-secr">${pays.filter(function (q) { return q.paid; }).length > 3 ? html`<button type="button" class="ac-link" onClick=${function () { setPayAll(!payAll); }}>${payAll ? 'Compact' : 'Show all'}</button>` : null}<button type="button" class="ac-link" onClick=${function () { setPayEd(payEd === 'new' ? null : 'new'); }}>+ Log payment</button></span></div>
          ${(function () { var pd = pays.filter(function (q) { return q.paid; }), hid = !payAll && pd.length > 3 ? pd.slice(0, pd.length - 2) : [], tot = hid.reduce(function (t, q) { return t + (+q.amount || 0); }, 0);
            return hid.length ? html`<button type="button" class="ac-fold" onClick=${function () { setPayAll(true); }}><span>${fmtLong(hid[0].date).replace(/^\d+ /, '')} to ${fmtLong(hid[hid.length - 1].date).replace(/^\d+ /, '')}</span><span class="ac-pn">${hid.length} payments</span><span class="ac-num">${money(tot)}</span><span class="ac-chip g">Paid</span><span class="ac-fsh">Show</span></button>` : null; })()}
          ${pays.filter(function (q) { var pd = pays.filter(function (z) { return z.paid; }); return payAll || !q.paid || pd.length <= 3 || pd.indexOf(q) >= pd.length - 2 || payEd === q.id; }).map(function (q) { if (payEd === q.id) return payEdit(q); var ch = chipOf(q); return html`<div class="ac-pr" key=${q.id} role="button" tabindex="0" title="Click to edit" onClick=${function () { setPayEd(q.id); }} onKeyDown=${function (e) { if (e.key === 'Enter') setPayEd(q.id); }}><span>${q.date ? fmtLong(q.date) : 'No date yet'}</span><span class="ac-pn">${q.note}</span><span class="ac-num">${money(q.amount)}</span><button type="button" class=${'ac-chip ' + ch[1]} title="Click to switch paid / not paid" onClick=${function (e) { e.stopPropagation(); q.paid = !q.paid; force(); }}>${ch[0]}</button></div>`; })}
          ${payEd === 'new' ? payEdit(null, true) : null}
          ${pays.length || payEd === 'new' ? null : html`<div class="ac-empty">No payments yet.</div>`}`}
          <div class="ac-sec"><span>Fees</span><button type="button" class="ac-link" onClick=${function () { setFeeEd(!feeEd); }}>${feeEd ? 'Done' : 'Edit'}</button></div>
          ${feeEd ? html`<div class="ac-fe ac-dt"><span class="ac-fn">They pay</span><${SR.Select} value=${plan} w=${210} label="They pay" options=${[{ v: 'retainer', l: 'A monthly retainer' }, { v: 'both', l: 'Set-up + monthly retainer' }, { v: 'setup', l: 'A one-off set-up only' }]} onChange=${setPlan} /></div>` : html`<div class="ac-fr"><span>They pay</span><b>${plan === 'setup' ? 'A one-off set-up only' : plan === 'both' ? 'Set-up + monthly retainer' : 'A monthly retainer'}</b></div>`}
          ${projs.map(function (t) { var T = SR.TEMPLATES[t] || { label: t }, f = A.pf[t];
            return feeEd ? html`<div class="ac-fe" key=${t}><span class="ac-fn">${T.label}</span><${SR.Select} value=${f.mode} w=${190} label="How we charge" options=${opts(['Main service', 'Upsell add-on', 'Charged separately', 'Included free'])} onChange=${setPf(t, 'mode')} />${isSetup ? null : html`<${SR.NumField} cls="sm" pre="$" suf="/ mo" value=${f.fee} label="Monthly fee" onChange=${setPf(t, 'fee')} />`}${plan === 'retainer' ? null : html`<${SR.NumField} cls="sm" pre="$" suf="set-up" value=${f.setup} label="Set-up fee" onChange=${setPf(t, 'setup')} />`}</div>`
              : html`<div class="ac-fr" key=${t}><span>${T.label}</span><b>${feeTx(f.fee, f.setup)}${f.mode && f.mode !== 'Main service' ? html`<small> · ${f.mode}</small>` : null}</b></div>`; })}
          ${projs.length > 1 && !feeEd ? html`<div class="ac-fr tot"><span>Total</span><b>${feeTx(A.retainer, A.setup)}</b></div>` : null}
          ${feeEd && !isSetup ? html`<div class="ac-hint">Changing a fee also updates the unpaid "Month" payments.</div>` : null}
          <div class="ac-foot"><span>Received so far <b>${money(ltv)}</b></span><span>Contract value <b>${money(contractVal)}</b></span></div>
        </section>
        <section class="ac-card">
          <div class="ac-ch">${SR.Icon('users', 16)}<b>Client and contract</b><span style="flex:1"></span><button type="button" class=${'ac-ed' + (editC ? ' on' : '')} onClick=${function () { setEditC(!editC); }}>${editC ? 'Done' : 'Edit'}</button></div>
          ${crow('Main contact', 'contact')}
          ${crow('Email', 'email', { ph: 'name@company.com' })}
          ${crow('Phone', 'phone')}
          ${crow('Website', 'domain', { ph: 'example.com' })}
          ${crow('Country', 'region')}
          ${crow('Update cadence', 'updates', { type: 'select', options: ['Weekly', 'Fortnightly', 'Monthly'] })}
          ${crow('Account owner', 'owner', { type: 'select', options: SR.TEAM.slice() })}
          ${isSetup ? null : crow('Minimum term', 'term', { type: 'select', options: ['1 month', '3 months', '6 months', '12 months', 'Rolling monthly'] })}
          ${crow('Start date', 'start', { type: 'date', fmt: fmtLong })}
          ${isSetup ? null : crow('End date', 'renewal', { type: 'date', fmt: fmtLong, show: end, ph: 'Start + term' })}
          ${/* 1109i: shown only while editing (saved values kept) */ ''}
          ${A.promise || editC ? crow('What we promised', 'promise', { ph: 'e.g. 30 leads a month' }) : null}
          ${isSetup || !editC ? null : crow('Notice period', 'notice', { ph: 'e.g. 30 days' })}
          ${editC ? crow('Contract signed', 'signed', { ph: 'e.g. 8 Oct 2026' }) : null}
          ${editC ? crow('Billing', 'billing', { ph: 'e.g. Invoice on the 8th' }) : null}
          ${isSetup || !editC ? null : html`<div class="ac-cr"><span>Renewal reminder</span>${editC ? html`<${SR.Select} value=${A.remindOn ? String(A.remindDays || 30) : 'off'} w=${200} label="Renewal reminder" options=${[{ v: 'off', l: 'Off' }].concat([30, 45, 60, 90].map(function (x) { return { v: String(x), l: x + ' days before the end' }; }))} onChange=${function (x) { if (x === 'off') A.remindOn = false; else { A.remindOn = true; A.remindDays = +x; } force(); }} />` : html`<b class=${A.remindOn && toRem <= 0 ? 'ac-warn' : ''}>${A.remindOn && toRem <= 0 ? 'Time to talk renewal' : remTxt}</b>`}</div>`}
        </section>
      </div>
    </div>`;
  };

  /* ---------- objective card (static: what we promised; results come from the Results page) ---------- */
  SR.GoalCard = function (p) {
    var c = p.client, G = p.goal || {}, L = p.latest, goal = +G.target || 0, unit = G.unit || 'leads';
    var ed = useState(false), editing = ed[0], setEditing = ed[1];
    var dr = useState({}), draft = dr[0], setDraft = dr[1];
    var cur = Object.assign({ text: G.text || '', target: goal, unit: unit }, draft);
    var upd = function (k, conv) { return function (e) { var d = Object.assign({}, draft); d[k] = conv ? (parseFloat(e.target.value) || 0) : e.target.value; setDraft(d); }; };
    var save = function () { p.onGoal(Object.assign({}, G, cur)); setEditing(false); setDraft({}); };
    var cancel = function () { setEditing(false); setDraft({}); };
    var K = null; Object.keys(KINDS).forEach(function (k) { if (KINDS[k].name === p.label) K = KINDS[k]; }); K = K || KINDS.gads;
    return html`<section class="wgrid gcard" style=${'--k:' + (p.color || K.color)}>
      <div class="wg-top"><span class="wg-chip"><span class="wg-ic">${SR.Icon(K.icon, 16)}</span>${K.name}</span><span class="wg-sub">The promise</span>
        <span style="margin-left:auto">${editing ? html`<span class="o-btns"><button type="button" class="o-save" onClick=${save}>Save</button><button type="button" class="o-cancel" onClick=${cancel}>Cancel</button></span>`
          : html`<button type="button" class="m-edit-btn" onClick=${function () { setEditing(true); }}>${SR.Icon('pencil', 12)} Edit</button>`}</span></div>
      <div class="gc-body">
        <div class="gc-big">
          ${editing ? html`<span class="o-edit"><input class="o-numin" type="number" aria-label="Target" defaultValue=${cur.target || ''} onInput=${upd('target', true)} /><select class="o-selin" aria-label="Counted in" defaultValue=${cur.unit} onChange=${upd('unit')}>${['leads', 'calls', 'sales', 'bookings', '%'].map(function (u) { return html`<option key=${u} value=${u}>${u}</option>`; })}</select></span>`
            : html`<b>${goal || '—'}</b><span class="u">${unit === '%' ? '%' : unit + ' a month'}</span>`}
        </div>
        <div class="gc-txt">
          ${editing ? html`<input class="o-titlein" type="text" aria-label="What we promised" defaultValue=${cur.text} onInput=${upd('text')} placeholder="What we promised, e.g. 30 leads a month" />`
            : html`<h2 class="gc-title">${G.text || '+ Add what we promised'}</h2>`}
          <div class="gc-now">${L ? html`<span>Latest: <b>${L.value}</b> of ${L.target} ${unit} · ${L.label}</span> <span class=${'hchip ' + (L.ok ? 'ok' : 'bad')}>${L.ok ? 'On track' : 'Behind'}</span>` : html`<span class="u">Nothing logged yet</span>`}
            <button type="button" class="m-link" style="margin:0" onClick=${function () { p.goResults(p.gkey); }}>${L ? 'Open the results' : 'Log the first period'} ›</button></div>
        </div>
      </div>
      ${p.supports && p.supports.length ? html`<div class="o-sup gc-sup">${p.supports.map(function (x) { return html`<span key=${x[0]} class="o-chip"><span>${x[0]}</span><b>${x[1]}</b></span>`; })}</div>` : null}
    </section>`;
  };

  /* ---------- Add your own tasks: one at a time or a pasted list, in any stage and in Ongoing ---------- */
  SR.ClientAdd = function (p) {
    var st = useState(''), text = st[0], setText = st[1], rs = useState(p.opts[0][0]), rep = rs[0], setRep = rs[1], tr = React.useRef(''), rr = React.useRef(rep); rr.current = rep;
    var go = function () {
      var names = SR.parseTaskLines(tr.current, [], []).filter(function (x) { return x.include !== false && !x.done; }).map(function (x) { return x.name; });
      if (!names.length) return; p.onAdd(names.map(function (nm) { return p.make(nm, rr.current); })); tr.current = ''; setText('');
    };
    return html`<div class="cadd"><${SR.QuickAdd} value=${text} clients=${[]} onChange=${function (v) { tr.current = v; setText(v); }} onAdd=${function () { go(); }} />
      ${p.opts.length > 1 ? html`<span class="cadd-rep"><${SR.Select} value=${rep} w=${190} label=${p.label || 'Repeats'} options=${p.opts.map(function (o) { return { v: o[0], l: o[1] }; })} onChange=${setRep} /></span>` : null}</div>`;
  };
  SR.AddCustom = function (p) {
    var o = useState(false), open = o[0], setOpen = o[1];
    var m = useState('one'), mode = m[0], setMode = m[1];
    var n = useState(''), name = n[0], setName = n[1];
    var b = useState(''), bulk = b[0], setBulk = b[1];
    var w = useState((p.first ? p.opts[0] : p.opts[p.opts.length - 1])[0]), where = w[0], setWhere = w[1];
    var key = p.opts.map(function (x) { return x[0]; }).join('|');
    if (p.opts.every(function (x) { return x[0] !== where; })) { where = p.opts[p.opts.length - 1][0]; }
    var names = mode === 'one' ? (name.trim() ? [name.trim()] : []) : SR.parseTaskLines(bulk, [], []).filter(function (x) { return !x.done; }).map(function (x) { return x.name; });
    var go = function () {
      if (!names.length) return;
      p.onAdd(names.map(function (nm) { return p.make(nm, where); }));
      setName(''); setBulk(''); if (mode === 'one') { var el = document.getElementById('ac-name'); if (el) el.focus(); } else setOpen(false);
    };
    if (!open) return html`<button type="button" class="ac-open" onClick=${function () { setOpen(true); }}>+ Add your own task</button>`;
    return html`<div class=${'ac-box' + (SR.can && !SR.can(SR._me, 'billing') ? ' ac-ro' : '')} title=${SR.can && !SR.can(SR._me, 'billing') ? 'Your role cannot edit billing' : null}>
      <div class="ac-top"><div class="sr-seg-row" role="group" aria-label="How to add">
        <button type="button" class=${'ac-m' + (mode === 'one' ? ' on' : '')} onClick=${function () { setMode('one'); }}>One task</button>
        <button type="button" class=${'ac-m' + (mode === 'bulk' ? ' on' : '')} onClick=${function () { setMode('bulk'); }}>Paste a list</button></div>
        <button type="button" class="ac-x" aria-label="Close" onClick=${function () { setOpen(false); }}>×</button></div>
      <div class="ac-row">
        ${mode === 'one'
          ? html`<input id="ac-name" class="ac-in" type="text" placeholder="Write the task and press Enter" value=${name} onInput=${function (e) { setName(e.target.value); }} onKeyDown=${function (e) { if (e.key === 'Enter') go(); }} />`
          : html`<textarea id="ac-bulk" class="ac-in" rows="6" placeholder="One task per line. Numbers and dashes at the start are ignored." value=${bulk} onInput=${function (e) { setBulk(e.target.value); }}></textarea>`}
        ${p.opts.length > 1 ? html`<label class="ac-sel"><span>${p.label}</span><select value=${where} onChange=${function (e) { setWhere(e.target.value); }}>${p.opts.map(function (x) { return html`<option key=${x[0]} value=${x[0]}>${x[1]}</option>`; })}</select></label>` : null}
      </div>
      <div class="ac-foot"><span>${names.length ? names.length + ' task' + (names.length > 1 ? 's' : '') + ' ready' : ''}</span>
        <button type="button" class="ac-go" disabled=${!names.length} onClick=${go}>Add ${names.length > 1 ? names.length + ' tasks' : 'task'}</button></div>
    </div>`;
  };

  /* ---------- CLIENT PAGE ---------- */
  SR.ClientPage = function (p) {
    var c = p.client;
    var projs = c.projects || [c.type];
    var pt = p.proj && projs.indexOf(p.proj) > -1 ? p.proj : c.type, tp = SR.TEMPLATES[pt];
    var pk = pt === c.type ? c.id : c.id + ':' + pt;
    var addOpen = useState(false), menu = addOpen[0], setMenu = addOpen[1];
    var dtS = useState(false), det = dtS[0], setDet = dtS[1], detRef = React.useRef(null);
    var tab = p.tab, setTab = function (t) { p.setTab(t); };
    var rm = p.rm, ac = p.ac;
    var tasks = p.tasks.filter(function (t) { return t.clientId === c.id && (t.proj || c.type) === pt; });
    /* edit mode: per client, per project overrides of the default checklist */
    var edS = useState(null), editFor = edS[0], setEditFor = edS[1], edit = editFor === pk;
    var delS = useState(''), delSec = delS[0], setDelSec = delS[1];
    var ddH = useState(null), ddS = ddH[0], setDdS = ddH[1];
    var colH = useState(function () { try { return JSON.parse(localStorage.getItem('sr_secol')) || {}; } catch (e) { return {}; } }), colS = colH[0], setColS = colH[1];
    var isCol = function (k) { return !!colS[k]; };
    var togCol = function (k, v) { setColS(function (o) { var n = Object.assign({}, o); if (v === undefined ? !n[k] : v) n[k] = 1; else delete n[k]; try { localStorage.setItem('sr_secol', JSON.stringify(n)); } catch (e) {} return n; }); };
    var E = (c.edits || {})[pt] || {}, ePh = E.ph || {}, eSt = E.st || {}, eGone = E.gone || {}, eAdd = E.add || {};
    var phs = tp.phases.map(function (ph) {
      var st = ph.steps.filter(function (s) { return !eGone[s[0]]; }).map(function (s) { return [s[0], eSt[s[0]] || s[1], s[2], s[3]]; })
        .concat((eAdd[ph.id] || []).map(function (a) { return [a.id, eSt[a.id] || a.name, [], 'list']; }));
      var so = (E.sord || {})[ph.id]; if (so) st = st.slice().sort(function (a, b) { var i = so.indexOf(a[0]), j = so.indexOf(b[0]); return (i < 0 ? 999 : i) - (j < 0 ? 999 : j); });
      return Object.assign({}, ph, { name: ePh[ph.id] || ph.name, steps: st });
    });
    var setE = function (fn) { if (p.setEdits) p.setEdits(c.id, pt, fn); };
    var updT = function (id, patch) { p.setTasks(function (ts) { return ts.map(function (x) { return x.id === id ? Object.assign({}, x, patch) : x; }); }); };
    var sk = function (t) { return [t.ph === 'research' ? '' : (t.step || ''), t.ph || '', t.repeat || '', t.milestone ? 1 : 0].join('|'); };
    var U = function (msg, fn) { if (SR.undoable) SR.undoable(msg, fn); else fn(); };
    var moveT = function (t, dir) { U('Task moved', function () {
      p.setTasks(function (ts) {
        var sib = ts.filter(function (x) { return x.clientId === t.clientId && (x.proj || c.type) === (t.proj || c.type) && sk(x) === sk(t); });
        var i = sib.findIndex(function (x) { return x.id === t.id; }), o = sib[i + dir]; if (!o) return ts;
        var a = ts.findIndex(function (x) { return x.id === t.id; }), b = ts.findIndex(function (x) { return x.id === o.id; });
        var out = ts.slice(); var tmp = out[a]; out[a] = out[b]; out[b] = tmp; return out;
      });
    }); };
    var delT = function (t) { U('Task deleted', function () { p.setTasks(function (ts) { return ts.filter(function (x) { return x.id !== t.id; }); }); }); };
    /* drag to reorder: a grip on each row; same section reorders, another section moves the task there */
    var ddProps = function (kind, id, fn) {
      return { onDragOver: function (e) { var d = SR._dde; if (!d || d.kind !== kind) return; e.preventDefault(); var r = e.currentTarget.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2; setDdS(function (o) { return o && o.kind === kind && o.id === id && o.after === after ? o : { kind: kind, id: id, after: after }; }); },
        onDragLeave: function () { setDdS(function (o) { return o && o.kind === kind && o.id === id ? null : o; }); },
        onDrop: function (e) { var d = SR._dde; if (!d || d.kind !== kind) return; e.preventDefault(); e.stopPropagation(); var r = e.currentTarget.getBoundingClientRect(), after = e.clientY > r.top + r.height / 2; SR._dde = null; setDdS(null); if (d.id !== id) fn(d.id, id, after); } };
    };
    var ddCls = function (kind, id) { return ddS && ddS.kind === kind && ddS.id === id ? (ddS.after ? ' dbot' : ' dtop') : ''; };
    var grip = function (kind, id, sel) {
      return html`<span class="dd-grip" draggable="true" title="Drag to reorder" aria-label="Drag to reorder" onDragStart=${function (e) { SR._dde = { kind: kind, id: id }; try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'dd'); var row = e.currentTarget.closest(sel); if (row) e.dataTransfer.setDragImage(row, 12, 12); } catch (x) {} }} onDragEnd=${function () { SR._dde = null; setDdS(null); }}>⋮⋮</span>`;
    };
    var dropTask = function (dragId, targetId, after) {
      U('Task moved', function () { p.setTasks(function (ts) {
        var d = null, g = null; ts.forEach(function (x) { if (x.id === dragId) d = x; if (x.id === targetId) g = x; });
        if (!d || !g || d.clientId !== g.clientId || (d.proj || c.type) !== (g.proj || c.type)) return ts;
        var n = d;
        if (sk(d) !== sk(g)) { if (!(d.step && g.step && !d.repeat && !g.repeat)) return ts; n = Object.assign({}, d, { step: g.step, ph: g.ph }); }
        var rest = ts.filter(function (x) { return x.id !== dragId; }); var i = rest.findIndex(function (x) { return x.id === targetId; }); if (i < 0) return ts;
        rest.splice(after ? i + 1 : i, 0, n); return rest;
      }); });
    };
    var dropSec = function (dragSid, targetSid, after) {
      var ph = null; phs.forEach(function (x) { if (x.steps.some(function (s) { return s[0] === dragSid; }) && x.steps.some(function (s) { return s[0] === targetSid; })) ph = x; });
      if (!ph) return;
      var ids = ph.steps.map(function (s) { return s[0]; }).filter(function (x) { return x !== dragSid; }); var i = ids.indexOf(targetSid); ids.splice(after ? i + 1 : i, 0, dragSid);
      U('Section moved', function () { setE(function (o) { var so = Object.assign({}, o.sord); so[ph.id] = ids; return Object.assign({}, o, { sord: so }); }); });
    };
    var removeSec = function (sid) { U('Section deleted', function () {
      p.setTasks(function (ts) { return ts.filter(function (x) { return !(x.clientId === c.id && (x.proj || c.type) === pt && x.step === sid); }); });
      setE(function (o) {
        var gone = Object.assign({}, o.gone), add = Object.assign({}, o.add);
        Object.keys(add).forEach(function (k) { add[k] = add[k].filter(function (a) { return a.id !== sid; }); });
        gone[sid] = true; return Object.assign({}, o, { gone: gone, add: add });
      });
    }); };
    var addSec = function (phid) {
      var id = 'x' + Date.now().toString(36);
      setE(function (o) { var add = Object.assign({}, o.add); add[phid] = (add[phid] || []).concat([{ id: id, name: 'New section' }]); return Object.assign({}, o, { add: add }); });
    };
    var blurOnEnter = function (e) { if (e.key === 'Enter') { e.preventDefault(); e.target.blur(); } };

    /* setup progress */
    var byStep = function (sid) { return tasks.filter(function (t) { return t.step === sid; }); };
    var stepDone = function (sid) { var ts = byStep(sid); return ts.length ? ts.every(function (t) { return t.done; }) : true; };
    var allSteps = 0, doneSteps = 0;
    phs.forEach(function (ph) { ph.steps.forEach(function (s) { allSteps++; if (stepDone(s[0])) doneSteps++; }); });
    var setupComplete = doneSteps === allSteps;
    var live = SR.isLive(c, pt);
    var latestOf = function () {
      var pid = pk, goalU = (((c.pg || {})[pt]) || {}).unit;
      var r1 = function (x) { return Math.round(x * 10) / 10; };
      if (pt === 'gads') { var P = SR.periods && SR.periods[c.id]; if (P && P.length) { var l = SR.adsCalc(P[P.length - 1]), tg = SR.adsTarget(pt === c.type ? (c.math || {}) : {}), tc = tg.conv * l.days / 30; if (tc) return { value: r1(l.conv), target: r1(tc), label: P[P.length - 1].label, ok: l.conv >= tc * 0.97 }; } }
      if (pt === 'seo' || pt === 'aeo') { var O = SR.orgP && SR.orgP[pid], T = SR.orgT && SR.orgT[pid], k = goalU === '%' ? 'ai' : 'leads'; if (O && O.length && T && T[k]) { var lo = O[O.length - 1]; if (lo[k] != null) return { value: r1(lo[k]), target: r1(T[k]), label: lo.label, ok: lo[k] >= T[k] * 0.97 }; } }
      return null;
    };
    var supportsOf = function () { if (tp.kind !== 'ads' || pt !== c.type) return null; var M = c.math || {}; if (!M.cvr) return null; var m = SR.projectMath(pt, M); return [['Clicks a day', SR.n0(m.clicksDay)], ['Cost per lead', SR.money(m.cpl)], ['Monthly budget', SR.money(m.monthly)]]; };
    var goalOf = (c.pg || {})[pt] || (pt === c.type ? (tp.kind === 'ads' ? { text: c.promise, target: (c.math || {}).leads || 0, unit: 'leads' } : tp.kind === 'seo' ? { text: c.promise, target: 0, unit: 'leads' } : { text: c.promise, target: (c.math || {}).vis || 0, unit: '%' }) : { text: '', target: 0, unit: 'leads' });

    /* accordion groups */
    var groups = phs.map(function (ph, gi) {
      var tot = 0, dn = 0;
      var steps = ph.steps.map(function (s) {
        var stl = p.settling || {}; var fin = function (t) { return t.done && !stl[t.id]; };
        var ts = byStep(s[0]).slice();
        var sd = ts.length ? ts.every(function (t) { return t.done; }) : true;
        ts.forEach(function (t) { tot++; if (t.done) dn++; });
        var sc = secOf(s[0], s[3], ph.color); return { id: s[0], name: s[1], done: sd, tasks: ts, icon: sc[1], color: sc[0] };
      });
      return { ph: Object.assign({}, ph, { color: PC[gi % PC.length] }), steps: steps, tot: tot, dn: dn, complete: dn === tot && tot > 0 };
    });
    var ongoing = tasks.filter(function (t) { return t.repeat || t.maint; });

    var seg = function (on) { return 'min-height:36px;padding:0 18px;border:0;border-radius:7px;font-family:inherit;font-size:14px;font-weight:600;cursor:pointer;' + (on ? 'background:var(--accentBg);color:var(--accent)' : 'background:transparent;color:var(--muted)'); };
    var tabBtn = function (key, lbl) { return html`<button key=${key} type="button" onClick=${function () { setTab(key); }} aria-pressed=${tab === key ? 'true' : 'false'} style=${seg(tab === key)}>${lbl}</button>`; };

    /* ---- Overview: promise + progress + accordion tasks ---- */
      var ongoingTasks = tasks.filter(function (t) { return t.repeat || t.maint || (t.custom && !t.ph && !t.step); });
      var just = p.just || {};
      var editRow = function (t) {
        return html`<div class=${'erow dd-row' + ddCls('task', t.id)} key=${t.id} ...${ddProps('task', t.id, dropTask)}>
          <span class="eord">${grip('task', t.id, '.erow')}<button type="button" aria-label="Move up" onClick=${function () { moveT(t, -1); }}>↑</button><button type="button" aria-label="Move down" onClick=${function () { moveT(t, 1); }}>↓</button></span>
          <div class="ebody">
            <input class="ein" type="text" defaultValue=${t.name} aria-label="Task name" onBlur=${function (e) { var v = e.target.value.trim(); if (v && v !== t.name) updT(t.id, { name: v }); else e.target.value = t.name; }} onKeyDown=${blurOnEnter} />
            <textarea class="ehow" rows=${Math.max(2, Math.min(7, (t.how || []).length + 1))} placeholder="How to do it. One step per line." aria-label="How to do it" defaultValue=${(t.how || []).join('\n')} onBlur=${function (e) { var v = e.target.value.split('\n').map(function (l) { return l.trim(); }).filter(Boolean); if (v.join('\n') !== (t.how || []).join('\n')) updT(t.id, { how: v }); }}></textarea>
          </div>
          <button type="button" class="edel" aria-label=${'Delete ' + t.name} title="Delete task" onClick=${function () { delT(t); }}>×</button>
        </div>`;
      };
      var rowFor = function (t, clr, num) {
        if (edit) return editRow(t);
        return html`<${SR.TaskRow} key=${t.id} task=${t} num=${num} selected=${!!(p.sel && p.sel[t.id])} active=${p.openId === t.id} just=${!!just[t.id]}
          onToggle=${p.onToggle} onOpen=${p.onOpen} onSelect=${p.onSelect} />`;
      };
      var secHead = function (icon, name, color, d, t, sid, canDel, ck) {
        if (edit && sid) return html`<div class=${'sub edsec dd-row' + ddCls('sec', sid)} style=${'--sc:' + color} ...${ddProps('sec', sid, dropSec)}>${grip('sec', sid, '.edsec')}${SR.Icon(icon, 18)}
          <input class="ein" type="text" defaultValue=${name} aria-label="Section name" onBlur=${function (e) { var v = e.target.value.trim(); if (v && v !== name) setE(function (o) { var st = Object.assign({}, o.st); st[sid] = v; return Object.assign({}, o, { st: st }); }); else e.target.value = name; }} onKeyDown=${blurOnEnter} />
          ${canDel ? html`<button type="button" class=${'edelsec' + (delSec === sid ? ' sure' : '')} onClick=${function () { if (delSec !== sid) { setDelSec(sid); return; } setDelSec(''); removeSec(sid); }}>${delSec === sid ? 'Delete section and its tasks?' : 'Delete section'}</button>` : null}</div>`;
        var shut = ck && isCol(ck);
        return html`<div class=${'sub subtog' + (shut ? ' shut' : '')} style=${'--sc:' + color} role="button" tabindex="0" aria-expanded=${shut ? 'false' : 'true'} onClick=${function () { if (ck) togCol(ck); }} onKeyDown=${function (e) { if (ck && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); togCol(ck); } }}
          onContextMenu=${function (e) { if (!ck) return; SR.openMenu(e, [{ label: shut ? 'Expand section' : 'Collapse section', fn: function () { togCol(ck); } }, { label: 'Collapse all sections', fn: function () { var n = {}; groups.forEach(function (g) { g.steps.forEach(function (s) { n[pk + '/' + s.id] = 1; }); }); setColS(n); try { localStorage.setItem('sr_secol', JSON.stringify(n)); } catch (x) {} } }, { label: 'Expand all sections', fn: function () { setColS({}); try { localStorage.removeItem('sr_secol'); } catch (x) {} } }, { sep: true }, { label: 'Edit checklist and process', fn: function () { if (pt === 'seo') { SR.seoEdit && SR.seoEdit(c.id); } else setEditFor(pk); } }]); }}><span class="chv">${shut ? '▸' : '▾'}</span>${SR.Icon(icon, 18)}<span>${name}</span><span class="n">${d}/${t}</span></div>`;
      };
      var tasksBlock = function (on, clr) {
        var customCad = []; ongoingTasks.forEach(function (t) { if (t.repeat && !t.milestone && SR.CADENCES.indexOf(t.repeat) < 0 && customCad.indexOf(t.repeat) < 0) customCad.push(t.repeat); }); var order = ['One-off'].concat(SR.CADENCES, customCad, ['Milestones']);
        var og = order.map(function (label) {
          var ts = ongoingTasks.filter(function (t) { return label === 'Milestones' ? t.milestone : label === 'One-off' ? (!t.milestone && !t.repeat) : (!t.milestone && t.repeat === label); }).sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0) || (a.date || '').localeCompare(b.date || ''); });
          return { label: label, tasks: ts };
        }).filter(function (x) { return x.tasks.length; });
        var k = 0;
        return html`<div class="tasksblock">
          <${SR.ClientAdd} first=${true} label="Repeats" opts=${[['Once', 'Does not repeat']].concat(['Weekly', 'Daily', 'Every 3 days', 'Fortnightly', 'Monthly', 'Every 90 days'].map(function (cd) { return [cd, cd]; }), [['Milestone', 'One-off milestone']])} onAdd=${p.addCustom}
            make=${function (nm, rep) { return rep === 'Milestone' ? { clientId: c.id, proj: pt, name: nm, milestone: true, maint: true, date: '', custom: true, how: [] } : rep === 'Once' ? { clientId: c.id, proj: pt, name: nm, custom: true, how: [] } : { clientId: c.id, proj: pt, name: nm, repeat: rep, maint: true, custom: true, how: [] }; }} />
          ${og.map(function (x) {
            var isM = x.label === 'Milestones', isO = x.label === 'One-off', dn = x.tasks.filter(function (t) { return t.done; }).length;
            return html`<div key=${x.label}>
              ${secHead(isM ? 'flag' : isO ? 'check' : 'repeat', isM ? 'Milestones' : x.label, isM ? '#8A6D1F' : isO ? '#4B5563' : ['#0E7490', '#3B6FD4', '#7C3AED', '#C77700', '#BE185D', '#0F766E'][SR.CADENCES.indexOf(x.label) % 6], dn, x.tasks.length, undefined, undefined, pk + '/ong/' + x.label)}
              ${x.tasks.map(function (t) { k++; var r = rowFor(t, clr, on + '.' + k); return edit || !isCol(pk + '/ong/' + x.label) ? r : null; })}</div>`;
          })}
        </div>`;
      };
      var seoTasks = function () { return tasksBlock(1, tp.color); };
    /* 1106s: Tasks (one-off + setup and launch, ticked tasks grey out in place) next to Routine (repeating checks and milestones) */
    var workView = function () {
      var just = p.just || {};
      var row = function (t, num) { return html`<${SR.TaskRow} key=${t.id} task=${t} num=${num} selected=${!!(p.sel && p.sel[t.id])} active=${p.openId === t.id} just=${!!just[t.id]} onToggle=${p.onToggle} onOpen=${p.onOpen} onSelect=${p.onSelect} />`; };
      var isRout = function (t) { return !!(t.repeat || t.milestone); };
      var byDate = function (a, b) { return String(a.date || '9999').localeCompare(String(b.date || '9999')) || ((+a.id || 0) - (+b.id || 0)); };
      var setK = function (k, v) { setColS(function (o) { var n = Object.assign({}, o); if (v) n[k] = v; else delete n[k]; try { localStorage.setItem('sr_secol', JSON.stringify(n)); } catch (e) {} return n; }); };
      /* one-off tasks: every task for this client and project that is not setup and does not repeat, wherever it was added */
      var oneOff = tasks.filter(function (t) { return !t.step && !isRout(t); });
      var wkAgo = SR.addDays(SR.TODAY, -7), oldK = pk + '/olddone', showOld = !!colS[oldK];
      var oldDone = oneOff.filter(function (t) { return t.done && (!t.doneDay || t.doneDay < wkAgo); });
      /* 1110v: done tasks stay for 7 days, then leave this list (still saved, still in history) */
      var ooShown = oneOff.filter(function (t) { return oldDone.indexOf(t) < 0; }).sort(byDate);
      var addTask = html`<${SR.ClientAdd} opts=${[['Once', 'Once']]} onAdd=${p.addCustom} make=${function (nm) { return { clientId: c.id, proj: pt, name: nm, custom: true, how: [] }; }} />`;
      /* setup and launch */
      var totT = 0, dnT = 0; groups.forEach(function (g) { totT += g.tot; dnT += g.dn; });
      var allDone = groups.length && groups.every(function (g) { return g.complete || !g.tot; });
      var firstInc = groups.filter(function (g) { return !g.complete && g.tot; })[0];
      var setK0 = pk + '/setup', setOpen = colS[setK0] === 2 ? true : colS[setK0] === 1 ? false : !allDone;
      var phOpen = function (g) { var v = colS[pk + '/ph/' + g.ph.id]; return v === 2 ? true : v === 1 ? false : g === firstInc; };
      var phMenu = function (e) { SR.openMenu(e, [{ label: 'Edit checklist and process', fn: function () { setEditFor(pk); } }, { label: 'Open all phases', fn: function () { groups.forEach(function (g) { setK(pk + '/ph/' + g.ph.id, 2); }); } }, { label: 'Close all phases', fn: function () { groups.forEach(function (g) { setK(pk + '/ph/' + g.ph.id, 1); }); } }]); };
      /* 1110v: setup and launch inline, no folds: finished phases are 1 "Done" line, open phases list their tasks; all done = nothing shown.
         Right-click a phase for Edit checklist and process. */
      var setupHtml = groups.length && !allDone ? html`<div class="pj-flat">${groups.map(function (g, gi) {
          if (!g.tot && !g.steps.length) return null;
          var k2 = 0, pc = g.tot ? Math.round(g.dn / g.tot * 100) : 0;
          return html`<div key=${g.ph.id} class=${'pj-fph' + (g.complete ? ' ok' : '')} style=${'--pc:' + g.ph.color}>
            <div class="pj-fh" onContextMenu=${phMenu}><span class="pj-pi">${SR.Icon(PIC[g.ph.id] || 'list', 14)}</span><span class="pj-pn">${gi + 1}. ${g.ph.name}</span>${g.complete ? html`<span class="pj-fdone">${SR.Icon('check', 12)} Done</span>` : html`<span class="pj-fn">${g.dn} of ${g.tot}</span><span class="pj-pbar"><i style=${'width:' + pc + '%'}></i></span>`}</div>
            ${g.complete ? null : g.steps.map(function (st) { return st.tasks.map(function (t) { k2++; return t.done && t.doneDay && t.doneDay < wkAgo ? null : row(t, (gi + 1) + '.' + k2); }); })}
          </div>`;
        })}</div>` : null;
      /* routine: daily, weekly ... every 90 days, milestones */
      var rout = tasks.filter(isRout), customCad = [];
      rout.forEach(function (t) { if (t.repeat && !t.milestone && SR.CADENCES.indexOf(t.repeat) < 0 && customCad.indexOf(t.repeat) < 0) customCad.push(t.repeat); });
      var RC = ['#0E7490', '#3B6FD4', '#7C3AED', '#C77700', '#BE185D', '#0F766E'];
      var rg = SR.CADENCES.concat(customCad, ['Milestones']).map(function (label) { return { label: label, tasks: rout.filter(function (t) { return label === 'Milestones' ? t.milestone : (!t.milestone && t.repeat === label); }).sort(byDate) }; }).filter(function (x) { return x.tasks.length; });
      var due = rout.filter(function (t) { return !t.done && !t.milestone && t.date && t.date <= SR.TODAY; }).length, rPaused = SR.routPause()[pk] || '';
      var addRout = html`<${SR.ClientAdd} label="How often" opts=${SR.CADENCES.map(function (cd) { return [cd, cd]; }).concat([['Milestone', 'Milestone (once)']])} onAdd=${p.addCustom}
        make=${function (nm, rep) { return rep === 'Milestone' ? { clientId: c.id, proj: pt, name: nm, milestone: true, maint: true, date: '', custom: true, how: [] } : { clientId: c.id, proj: pt, name: nm, repeat: rep, maint: true, custom: true, how: [] }; }} />`;
      var openN = oneOff.filter(function (t) { return !t.done; }).length + (groups.length ? totT - dnT : 0);
      return html`<div class="pj">
        <section class="pj-col"><div class="pj-h"><h2>Tasks</h2><span>${openN} open</span></div>
          <div class="pj-card">${addTask}
            ${ooShown.length ? html`<div class="pj-oo">${ooShown.map(function (t) { return row(t); })}</div>` : null}
            ${!ooShown.length && !groups.length ? html`<div class="pj-empty">Nothing here yet. Tasks you add for ${c.name} anywhere show up here.</div>` : null}
            ${setupHtml}</div></section>
        <section class=${'pj-col' + (rPaused ? ' pj-rpaused' : '')}><div class="pj-h"><h2>Routine</h2><span>${rPaused ? 'Paused since ' + new Date(rPaused + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }) : due ? due + ' due' : rout.length + ' checks'}</span><span style="flex:1"></span>${rout.length ? html`<button type="button" class=${'pj-pause' + (rPaused ? ' on' : '')} title=${rPaused ? 'Routine checks come back on Home and in the Mission Report' : 'Stops the routine checks from showing on Home and in the Mission Report. Nothing is deleted.'} onClick=${function () { SR.setRoutPause(pk, !rPaused); }}>${rPaused ? html`<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><path d="M7 4.8v14.4a1 1 0 001.5.9l11.2-7.2a1 1 0 000-1.7L8.5 3.9A1 1 0 007 4.8z"/></svg> Resume` : html`<svg viewBox="0 0 24 24" width="12" height="12" fill="currentColor" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg> Pause`}</button>` : null}</div>
          <div class="pj-card">${rPaused ? null : addRout}
            ${rg.map(function (x) {
              var isM = x.label === 'Milestones', dn = x.tasks.filter(function (t) { return t.done; }).length, ck = pk + '/ong/' + x.label;
              return html`<div key=${x.label} class="pj-rg">${secHead(isM ? 'flag' : 'repeat', x.label, isM ? '#8A6D1F' : RC[Math.max(0, SR.CADENCES.indexOf(x.label)) % 6], dn, x.tasks.length, undefined, undefined, ck)}${isCol(ck) ? null : x.tasks.map(function (t) { return row(t); })}</div>`;
            })}
            ${rg.length ? null : html`<div class="pj-empty">No routine checks yet. Add a daily, weekly or every 90 days check above.</div>`}</div></section>
      </div>`;
    };
    var overview = function () {
      if (pt === 'cp_sale') return pickView();
      if (pt === 'seo') return html`<div style="display:flex;flex-direction:column;gap:18px"><${SR.SeoWorkspace} client=${c} tasks=${p.tasks} sel=${p.sel} onSelect=${p.onSelect} me=${p.me} addCustom=${p.addCustom} onToggle=${p.onToggle} onOpen=${p.onOpen} /></div>`;
      if (!edit) return workView();
            var promiseBlock = html`<${SR.GoalCard} key=${pk} client=${c} goal=${goalOf} gkey=${pk} label=${tp.label} color=${tp.color} latest=${latestOf()} supports=${supportsOf()} onGoal=${function (g) { p.setGoal(c.id, pt, g); }} goResults=${p.goResults} />`;

      var ask = null;
      var setupTasks = tasks.filter(function (t) { return t.step && !t.maint; });
      var setupDone = setupTasks.filter(function (t) { return t.done; }).length;
      var planned = (function () { var d = new Date((c.start || SR.TODAY) + 'T00:00:00'); return new Date(d.getTime() + tp.days * 86400000).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); })();
      var progress = null;

      /* phases list + sections (same layout as the Local SEO platform) */
      var ONG = { id: 'ongoing', name: 'Tasks', color: PC[Math.min(groups.length, 9)], scope: 'Recurring checks, milestones and your own tasks' };
      var dueNow = ongoingTasks.filter(function (t) { return !t.done && !t.milestone && t.date && t.date <= SR.TODAY; }).length;
      var firstOpen = groups.filter(function (g) { return !g.complete; })[0];
      var cur = (p.phaseSel && p.phaseSel[pk]) || (live ? 'ongoing' : (firstOpen ? firstOpen.ph.id : groups[groups.length - 1].ph.id));
      var phaseBtn = function (id, n, name, color, label, pct, extra) {
        return html`<button key=${id} type="button" class=${'phase' + (cur === id ? ' on' : '') + (extra && extra.lock ? ' lock' : '') + (extra && extra.newly ? ' newly' : '')} style=${'--pc:' + color} onClick=${function () { p.setPhase(pk, id); }} aria-pressed=${cur === id ? 'true' : 'false'}>
          <span class="l"><span class="pi">${SR.Icon(PIC[id] || 'list', 16)}</span><span class="nm">${n}. ${name}</span>${extra && extra.lock ? SR.Icon('lock', 14) : null}<span class="ct" style=${extra && extra.done ? 'color:var(--green)' : ''}>${label}</span></span>
          ${pct != null ? html`<span class="pbar"><i style=${'width:' + pct + '%'}></i></span>` : null}
        </button>`;
      };
      var phaseList = html`<div class="phases" role="group" aria-label="Phases">
        ${groups.map(function (g, gi) {
          var pct = g.tot ? Math.round(g.dn / g.tot * 100) : 0;
          return phaseBtn(g.ph.id, gi + 1, g.ph.name, g.ph.color, g.dn + '/' + g.tot, pct, { done: g.complete });
        })}
        ${live ? phaseBtn('ongoing', groups.length + 1, 'Tasks', ONG.color, dueNow ? dueNow + ' due' : ongoingTasks.length + ' tasks', null, { newly: p.justLive === pk }) : phaseBtn('ongoing', groups.length + 1, 'Tasks', ONG.color, 'Locked', null, { lock: true })}
      </div>`;

      var mkPanel = function (cur) {
      var panel;
      if (cur === 'ongoing') {
        var on = groups.length + 1;
        panel = html`<div class="list swap" key="ongoing">
          <div class="listhead"><h3>${on}. Tasks</h3><span>${live ? '' : 'Starts when every setup task is done'}</span></div>
          <div class="listcard">
          ${live ? null : html`<div class="lockbox">${SR.Icon('lock', 20)}<div>The every 3 days, weekly, monthly and every 90 days checklists are added automatically after Go live is ticked. You can still add your own tasks below.</div></div>`}
          ${tasksBlock(on, ONG.color)}
          </div>
        </div>`;
      } else {
        var gi = Math.max(0, groups.findIndex(function (x) { return x.ph.id === cur; }));
        var g = groups[gi], k2 = 0, flat = g.ph.id === 'research';
        panel = html`<div class="list swap" key=${g.ph.id}>
          <div class="listhead">${edit ? html`<h3 style="display:flex;align-items:center;gap:8px;flex:1">${gi + 1}.<input class="ein ephase" type="text" defaultValue=${g.ph.name} aria-label="Phase name" onBlur=${function (e) { var v = e.target.value.trim(); if (v && v !== g.ph.name) setE(function (o) { var ph = Object.assign({}, o.ph); ph[g.ph.id] = v; return Object.assign({}, o, { ph: ph }); }); else e.target.value = g.ph.name; }} onKeyDown=${blurOnEnter} /></h3>` : html`<h3>${gi + 1}. ${g.ph.name}</h3>`}<span>${g.dn}/${g.tot} done</span></div>
          <div class="listcard">
          <${SR.AddCustom} label="Section" opts=${(flat ? g.steps.slice(-1) : g.steps).map(function (st) { return [st.id, st.name]; })} onAdd=${p.addCustom}
            make=${function (nm, step) { return { clientId: c.id, proj: pt, name: nm, ph: g.ph.id, step: step, custom: true, deadline: '', how: [] }; }} />
          ${flat ? html`<div class="sgrp" style=${'--sc:' + g.ph.color}>${(function () { var stl = p.settling || {}, all = []; g.steps.forEach(function (st) { st.tasks.forEach(function (t) { all.push(t); }); }); var fin = function (t) { return t.done && !stl[t.id] ? 1 : 0; }; var idx = function (t) { return all.indexOf(t); }; return all.slice().sort(function (a, b) { return fin(a) - fin(b) || idx(a) - idx(b); }); })().map(function (t) { k2++; return rowFor(t, g.ph.color, (gi + 1) + '.' + k2); })}</div>`
            : g.steps.map(function (st, si) {
              var d = st.tasks.filter(function (t) { return t.done; }).length;
              return html`<div key=${st.id} class="sgrp" style=${'--sc:' + st.color}>${secHead(st.icon, st.name, st.color, d, st.tasks.length, st.id, true, pk + '/' + st.id)}${edit || !isCol(pk + '/' + st.id) ? st.tasks.map(function (t) { k2++; return rowFor(t, g.ph.color, (gi + 1) + '.' + k2); }) : null}</div>`;
            })}
          ${edit && !flat ? html`<button type="button" class="ac-open" onClick=${function () { addSec(g.ph.id); }}>+ Add a section</button>` : null}
          </div>
        </div>`;
      }
      return panel;
      };
      var panel = mkPanel(cur), setupBlock = null;
      if (live && groups.length) {
        var sc = cur === 'ongoing' ? groups[0].ph.id : cur, keepCur = cur;
        cur = sc;
        var setList = html`<div class="phases" role="group" aria-label="Setup phases">${groups.map(function (g, gi) { var pct = g.tot ? Math.round(g.dn / g.tot * 100) : 0; return phaseBtn(g.ph.id, gi + 1, g.ph.name, g.ph.color, g.dn + '/' + g.tot, pct, { done: g.complete }); })}</div>`;
        var setPanel = mkPanel(sc);
        cur = keepCur;
        var onN = groups.length + 1;
        panel = html`<div class="list swap" key="ongoing"><div class="listcard">${tasksBlock(onN, ONG.color)}</div></div>`;
        setupBlock = html`<details class="ntoggle"><summary><span class="car" style="margin-right:8px">›</span> Setup and launch <span style="color:var(--muted);font-weight:400;margin-left:8px">${doneSteps} of ${allSteps} done</span><span class="ntag g" style="margin-left:auto">${groups.every(function (g) { return g.complete; }) ? 'Launched' : 'Live'}</span></summary><div class="work" style="margin-top:12px">${setList}${setPanel}</div></details>`;
      }

      return html`<div style="display:flex;flex-direction:column;gap:20px">
        ${ask}${progress}
        ${edit ? html`<div class="editbar"><span><b>Editing the checklist.</b> Rename phases and sections, change task names and how-to steps, move tasks up or down, delete or add anything. Changes save as you go and apply to this client only.</span><button type="button" onClick=${function () { setEditFor(null); }}>Done editing</button></div>` : null}
        <section style="padding:6px 2px 0">
          ${!groups.length ? panel : live ? html`<div class="ntwo"><div style="min-width:0"><h2 style="margin:0 0 6px;font-size:18px">Tasks</h2>${panel}</div><div style="min-width:0"><h2 style="margin:0 0 10px;font-size:18px">Setup</h2>${setupBlock}<p style="font-size:13px;color:var(--muted);margin:10px 2px 0">Open it to see the research, build and launch steps.</p></div></div>` : html`<h2 style="margin:0 0 6px;font-size:18px">Tasks</h2><div class="work">${phaseList}${panel}</div>`}
        </section>
      </div>`;
    };

    var account = function () { return html`<${SR.AccountTab} client=${c} tasks=${tasks} />`; };
    /* 1108e: a client made from a won sale starts with an empty project. Pick which one it is. */
    var pickView = function () {
      var A0 = SR.acct && SR.acct[c.id], pl = (A0 && A0.plan) || c.plan;
      var fee = A0 ? (pl === 'setup' ? SR.money(+A0.setup || 0) + ' one-off set-up' : SR.money(+A0.retainer || 0) + ' a month' + (+A0.setup ? ' + ' + SR.money(+A0.setup) + ' set-up' : ''))
        : pl === 'setup' ? SR.money(+c.setup || 0) + ' one-off set-up' : SR.money(+c.retainer || 0) + ' a month' + (+c.setup ? ' + ' + SR.money(+c.setup) + ' set-up' : '');
      var opts = SR.PROJ_TYPES.filter(function (t) { return projs.indexOf(t) < 0 && SR.TEMPLATES[t]; });
      return html`<section class="pk-card">
        <div class="pk-h"><b>Which project is this?</b><span>${c.name} came from Sales${c.fromSale && c.fromSale.date ? ', closed ' + SR.fmtDay(c.fromSale.date) : ''} · ${fee}${c.promise ? ' · promised: ' + c.promise : ''}</span></div>
        <div class="pk-g">${opts.map(function (t) { var T = SR.TEMPLATES[t]; return html`<button key=${t} type="button" class="pk-o" style=${'--pc:' + (T.color || '#8F99AA')} onClick=${function () { SR.act.pickProject(c.id, t); }}><i></i><b>${T.label}</b><small>${t === 'seo' ? 'Opens the SEO workspace' : T.phases && T.phases.length ? 'Adds the set-up and routine tasks' : 'Empty task list'}</small></button>`; })}</div>
        <form class="pk-own" onSubmit=${function (e) { e.preventDefault(); var v = e.currentTarget.elements.n.value; if (String(v || '').trim()) SR.act.pickProject(c.id, null, v); }}>
          <input name="n" type="text" placeholder="Or type your own, e.g. Website build" aria-label="Own project name" autocomplete="off" /><button type="submit">Use this name</button></form>
      </section>`;
    };

    /* 1106w: Target tab. Each project has its own target, KPIs and missions (its tasks). SEO / AEO shows its numbers here. */
    var targetTab = function () {
      var tsw = projs.length > 1 ? html`<div class="tg-bar"><span>Target for</span><div class="tg-seg" role="tablist">${projs.map(function (x) { var T0 = SR.TEMPLATES[x] || (SR.uiprefs.customProj || {})[x] || {}; return html`<button key=${x} type="button" role="tab" aria-selected=${x === pt} class=${x === pt ? 'on' : ''} style=${'--pc:' + (T0.color || 'var(--accent)')} onClick=${function () { p.setProj(x); }}><i></i>${T0.label || x}</button>`; })}</div></div>` : null;
      var seoN = pt === 'seo' ? (function () {
        var N = SR.seoNums(c) || null, f1 = function (v) { return v == null || isNaN(v) ? '–' : (Math.round(v * 10) / 10).toLocaleString(); };
        var dl = function (now, base, good) { if (now == null || base == null) return null; var d = Math.round((now - base) * 10) / 10; if (!d) return html`<small class="sn-d">same as start</small>`; return html`<small class=${'sn-d ' + ((d * good) > 0 ? 'up' : 'down')}>${(d > 0 ? '+' : '') + d.toLocaleString()} since start</small>`; };
        var tile = function (l, v, d, suf) { return html`<div class="sn-t"><span>${l}</span><b>${f1(v)}${v != null && suf ? suf : ''}</b>${d}</div>`; };
        return html`<section class="sn-card"><div class="sn-h"><b>SEO numbers</b></div>
          <div class="sn-g">${tile('GBP calls', N && N.calls, dl(N && N.calls, N && N.callsB, 1))}${tile('Heatmap top 3', N && N.top3, dl(N && N.top3, N && N.top3B, 1), '%')}${tile('Avg GMB rank', N && N.gmb, null)}${tile('New reviews, 30d', N && N.reviews, dl(N && N.reviews, N && N.reviewsB, 1))}${tile('Website leads', N && N.leads, dl(N && N.leads, N && N.leadsB, 1))}${tile('Keywords in top 3', N && N.kwTop3, N && N.kwTotal ? html`<small class="sn-d">of ${N.kwTotal} tracked</small>` : null)}</div>
</section>`;
      })() : null;
      return html`<div class="cl-ms">${tsw}${seoN}<${SR.Goals} key=${'ms-' + pk} front=${c} bfKey=${pk} proj=${pt} me=${p.me} clients=${p.clients || []} allTasks=${p.tasks} onToggle=${p.onToggle} onOpen=${p.onOpen} onPatch=${p.onPatch} goTasks=${function () { setTab('overview'); }} /></div>`;
    };
    var missing = SR.PROJ_TYPES.filter(function (t) { return projs.indexOf(t) < 0 && !(t === 'seo' && projs.indexOf('aeo') > -1); });
    var projItems = function (type) {
      return [
        { label: 'Open ' + SR.TEMPLATES[type].label, fn: function () { p.setProj(type); setTab('overview'); } },
        { label: 'Edit client details', fn: function () { SR.act.edit(c.id); } },
        ].concat(SR.isCustom(type) ? [{ label: 'Rename project', fn: function () { var nm = window.prompt('Project name', SR.TEMPLATES[type].label); if (nm && nm.trim()) { SR.uiprefs.customProj[type].label = nm.trim(); if (SR.uiBump) SR.uiBump(); } } }] : []).concat([
        { label: (editFor === (type === c.type ? c.id : c.id + ':' + type) ? 'Done editing the checklist' : 'Edit checklist and process'), fn: function () { var k = type === c.type ? c.id : c.id + ':' + type; p.setProj(type); setTab('overview'); if (type === 'seo') { SR.seoEdit && SR.seoEdit(c.id); } else setEditFor(editFor === k ? null : k); } },
        { label: 'Reset tasks to the defaults', fn: function () { SR.act.resetProject(c.id, type); } },
        { sep: true },
        { label: 'Save checklist as a template', fn: function () { SR.act.saveTemplate(c.id, type); } }
      ]).concat((function () {
        var all = Object.keys(SR.templates || {}).map(function (k) { return SR.templates[k]; }).filter(function (x) { return x.type === type; });
        if (!all.length) return [];
        return [{ head: 'Apply a saved template' }].concat(all.map(function (x) { return { label: x.name, hint: (x.tasks || []).length + ' tasks', fn: function () { SR.act.applyTemplate(c.id, type, x.id); } }; }))
          .concat([{ head: 'Remove a template' }]).concat(all.map(function (x) { return { label: x.name, danger: true, fn: function () { SR.act.delTemplate(x.id); } }; }));
      })()).concat([
        { sep: true },
        { label: 'Delete project', hint: projs.length < 2 ? 'needs 2+ projects' : '', danger: true, disabled: projs.length < 2, fn: function () { SR.act.delProject(c.id, type); } }
      ]);
    };
    var ptab = function (type) {
      var T = SR.TEMPLATES[type], on = tab === 'overview' && pt === type;
      return html`<span class="ptw" key=${type}><button type="button" class=${'ptab' + (on ? ' on' : '')} style=${'--pc:' + (T.color || '#C9A84C')} onContextMenu=${function (e) { SR.openMenu(e, projItems(type)); }} onClick=${function () { p.setProj(type); setTab('overview'); setMenu(false); }}><i></i>${T.label}</button>${on ? html`<button type="button" class="ptm" aria-label=${'Options for the ' + T.label + ' project'} title="Project options" onClick=${function (e) { var r = e.currentTarget.getBoundingClientRect(); SR.openMenuAt(r.left, r.bottom + 4, projItems(type)); }}>⋯</button>` : null}</span>`;
    };
    var money0 = function (n) { return SR.money ? SR.money(n) : '$' + n; };
    var pill = pt === 'seo' ? null : html`<span style=${'font-size:12px;font-weight:700;padding:4px 10px;border-radius:7px;' + (live ? 'color:var(--green);background:var(--greenBg)' : 'color:var(--gold);background:var(--goldBg)')}>${live ? 'Maintenance' : (setupComplete ? 'Ready to go live' : 'Setup & launch · ' + doneSteps + ' of ' + allSteps)}</span>`;
    /* 1106s: client header. Icon, name, small subtitle; contact, owner, fee and contract sit in a Details popover */
    var HH = SR.clientHealth(c, p.tasks || tasks), HA = HH.A, fee = HA ? (+HA.retainer || 0) : (c.retainer || 0);
    var drow = function (k, v, s) { return html`<div class="cp-dr"><span>${k}</span><b>${v}</b>${s ? html`<small>${s}</small>` : null}</div>`; };
    return html`<div class="cp" style="display:flex;flex-direction:column;gap:14px">
      <div class="cp-head" style=${'--cc:' + (c.color || '#8F99AA')}>
        <div class="cp-top">
          ${SR.ClientMark ? SR.ClientMark(c, 44) : null}
          <div class="cp-id"><h1 onContextMenu=${function (e) { SR.clientMenu(e, c); }}>${c.name}</h1><div class="cp-sub">${[c.region, projs.map(function (x) { return (SR.TEMPLATES[x] || {}).label; }).filter(Boolean).join(' · ')].filter(Boolean).join(' · ')}</div></div>
          <div class="cp-acts">
            <button type="button" ref=${detRef} class=${'cp-ib' + (det ? ' on' : '')} aria-label="Client details" aria-expanded=${det} title="Details" onClick=${function () { setDet(!det); }}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><circle cx="12" cy="7.8" r=".6" fill="currentColor"/></svg></button>
            <button type="button" class="cp-btn pri" onClick=${function () { SR.act.edit(c.id); }}>${SR.Icon('pen', 14)}<span>Edit client</span></button>
          </div>
        </div>
        ${c.ended ? html`<div class="lc-ban"><span class="lc-chip r">Ended ${SR.fmtDay(c.ended.date)}</span><span>${SR.endReason(c.ended.reason)}${c.ended.note ? ' · ' + c.ended.note : ''}${c.ended.wb ? ' · win back ' + SR.fmtDay(c.ended.wb) : ''}</span><button type="button" onClick=${function () { SR.act.reopen(c.id); }}>Make active again</button></div>` : c.life && c.life.stage === 'talks' ? html`<div class="lc-ban"><span class="lc-chip n">In renewal talks</span><span>since ${SR.fmtDay(c.life.since)}</span><button type="button" class="ok" onClick=${function () { SR.act.renew(c.id); }}>Renewed</button><button type="button" onClick=${function () { SR.act.endClient(c.id); }}>Leaving</button></div>` : null}
        ${det && detRef.current ? html`<${SR.Pop} anchor=${detRef.current} w=${280} onClose=${function () { setDet(false); }}><div class="cp-det">
          ${drow('Contact', c.contact || 'No contact yet', c.email || '')}
          ${drow('Owner', html`<span class="cp-own">${c.owner ? SR.Avatar(c.owner, 18) : null}${c.owner || 'Unassigned'}</span>`)}
          ${HA && HA.plan === 'setup' ? drow('Set-up fee', money0(+HA.setup || 0) + ' one-off', HA.setupPaid ? 'paid' : 'not paid yet') : drow('Pays us', money0(fee) + ' a month')}
          ${drow('Contract ends', HH.end ? SR.fmtDay(HH.end) : 'No end date', HH.dl != null ? (HH.dl < 0 ? 'ended ' + Math.abs(HH.dl) + ' days ago' : HH.dl + ' days left') : '')}
          <button type="button" class="cp-dl" onClick=${function () { setDet(false); setTab('account'); }}>Open account ›</button></div><//>` : null}
      </div>
      <div class="ptabs cp-tabs" role="tablist" ref=${function (el) { SR.segRef(el); }}>
        ${projs.map(ptab)}
        <span class="padd">
          <button type="button" class="ptab plus" aria-label="Add a project" aria-expanded=${menu ? 'true' : 'false'} onClick=${function () { setMenu(!menu); }}>${SR.Icon('plus', 16)}</button>
          ${menu ? html`<div class="pmenu" role="menu"><div class="pm0">New custom project</div><form class="pmnew" onSubmit=${function (e) { e.preventDefault(); var nm = String(e.currentTarget.elements.n.value || '').trim(); if (!nm) return; var cp = (SR.uiprefs.customProj = SR.uiprefs.customProj || {}), id = 'cp_' + Date.now().toString(36), n0 = Object.keys(cp).length; cp[id] = { label: nm, color: SR.CP_COLORS[n0 % SR.CP_COLORS.length] }; setMenu(false); p.addProject(c.id, id); }}><input name="n" class="cal-in" style="margin:0" placeholder="Enter your project" aria-label="Custom project name" /></form>
          ${missing.length ? html`<div class="pm0">Add a project</div>${missing.map(function (t) { var T = SR.TEMPLATES[t]; return html`<button key=${t} type="button" role="menuitem" style=${'--pc:' + (T.color || '#C9A84C')} onClick=${function () { setMenu(false); p.addProject(c.id, t); }}><i></i>${T.label}</button>`; })}` : html`<div class="pm0">All templates added</div>`}</div>` : null}
        </span>
        <span class="cp-tsep" aria-hidden="true"></span>
        <button type="button" class=${'ptab acct' + (tab === 'missions' ? ' on' : '')} style="--pc:var(--accent)" onClick=${function () { setTab('missions'); setMenu(false); }}>${SR.NavIcon ? SR.NavIcon('goals', 15) : null} Target</button>
        <button type="button" class=${'ptab acct' + (tab === 'account' ? ' on' : '')} style="--pc:var(--accent)" onClick=${function () { setTab('account'); setMenu(false); }}>${SR.Icon('shield', 15)} Account</button>
      </div>
      ${tab === 'account' ? account() : tab === 'missions' ? targetTab() : overview()}
    </div>`;
  };



  /* ---------- CSV import (Google Ads and Meta Ads exports) ---------- */
  SR.metaReal = SR.metaReal || {};
  SR.parseCSV = function (text) {
    text = String(text).replace(/^﻿/, '');
    var lines = text.split(/\r?\n/).filter(function (l) { return l.trim(); }).slice(0, 8), best = ',', bc = -1;
    [',', ';', '\t'].forEach(function (d) { var c = lines.reduce(function (a, l) { return a + l.split(d).length - 1; }, 0); if (c > bc) { bc = c; best = d; } });
    var rows = [], row = [], cell = '', q = false;
    for (var i = 0; i < text.length; i++) {
      var ch = text[i];
      if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
      else if (ch === '"') q = true;
      else if (ch === best) { row.push(cell); cell = ''; }
      else if (ch === '\n' || ch === '\r') { if (ch === '\r' && text[i + 1] === '\n') i++; row.push(cell); rows.push(row); row = []; cell = ''; }
      else cell += ch;
    }
    if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
    return rows.filter(function (r) { return r.some(function (c) { return String(c).trim() !== ''; }); });
  };
  SR.csvPeriods = function (rows, kind) {
    var norm = function (x) { return String(x || '').toLowerCase().replace(/\s+/g, ' ').trim(); };
    var hi = -1, k;
    for (k = 0; k < Math.min(rows.length, 12); k++) { var n = rows[k].map(norm); if (n.length >= 3 && n.some(function (c) { return /^(clicks|link clicks|impr\.?|impressions)/.test(c); })) { hi = k; break; } }
    if (hi < 0) return { error: 'I could not find the header row. The file needs columns like Impressions, Clicks and Cost (or Amount spent).' };
    var H = rows[hi].map(norm);
    var find = function (tests) { for (var t = 0; t < tests.length; t++) { for (var j = 0; j < H.length; j++) if (tests[t](H[j])) return j; } return -1; };
    var col = {
      date: find([function (h) { return h === 'day' || h === 'date' || h === 'week' || h === 'reporting starts' || h === 'start date' || h === 'day start'; }]),
      imp: find([function (h) { return h === 'impr.' || h === 'impressions'; }]),
      clicks: find(kind === 'meta' ? [function (h) { return h === 'link clicks'; }, function (h) { return h === 'clicks' || h === 'clicks (all)'; }] : [function (h) { return h === 'clicks'; }]),
      spend: find([function (h) { return h === 'cost' || h === 'spend' || h === 'amount spent' || h.indexOf('amount spent') === 0 || h.indexOf('cost (') === 0; }]),
      conv: find(kind === 'meta' ? [function (h) { return h === 'leads' || h === 'results'; }, function (h) { return h.indexOf('leads') === 0 || h.indexOf('results') === 0; }] : [function (h) { return h === 'conversions' || h === 'conv.'; }, function (h) { return h.indexOf('conversions') === 0; }]),
      freq: find([function (h) { return h === 'frequency'; }])
    };
    if (col.clicks < 0 || col.spend < 0) return { error: 'The file needs at least a Clicks column and a Cost or Amount spent column.' };
    var num = function (v) { var x = parseFloat(String(v == null ? '' : v).replace(/[^0-9.\-]/g, '')); return isNaN(x) ? 0 : x; };
    var iso = function (dt) { return dt.getUTCFullYear() + '-' + ('0' + (dt.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + dt.getUTCDate()).slice(-2); };
    var pd = function (str) {
      str = String(str || '').trim(); var m = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
      if (m) return new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]));
      var d = new Date(str); if (isNaN(d.getTime())) return null; return new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
    };
    var wk = function (dt) { var dow = (dt.getUTCDay() + 6) % 7; return new Date(dt.getTime() - dow * 86400000); };
    var groups = {}, order = [], used = 0;
    rows.slice(hi + 1).forEach(function (r, ri) {
      var first = String(r[0] || '').trim();
      if (/^total|^grand total|^--/i.test(first) || r.length < 3) return;
      var dt = col.date >= 0 ? pd(r[col.date]) : null;
      var key, start;
      if (col.date >= 0 && dt) { start = wk(dt); key = iso(start); }
      else if (col.date < 0) { key = 'row' + ri; start = null; }
      else return;
      if (!groups[key]) { groups[key] = { key: key, start: start, label: start ? 'Week of ' + start.getUTCDate() + ' ' + start.toLocaleDateString('en-GB', { month: 'short', timeZone: 'UTC' }) : (first || 'Period ' + (order.length + 1)), imp: 0, clicks: 0, spend: 0, conv: 0, fsum: 0, fn: 0, days: 7 }; order.push(key); }
      var g = groups[key]; g.imp += col.imp >= 0 ? num(r[col.imp]) : 0; g.clicks += num(r[col.clicks]); g.spend += num(r[col.spend]); g.conv += col.conv >= 0 ? num(r[col.conv]) : 0;
      if (col.freq >= 0) { g.fsum += num(r[col.freq]); g.fn++; }
      used++;
    });
    if (!used) return { error: 'No data rows found under the header.' };
    var out = order.map(function (k) { var g = groups[k]; g.freq = g.fn ? Math.round(g.fsum / g.fn * 100) / 100 : null; return g; });
    out.sort(function (a, b) { return a.key < b.key ? -1 : a.key > b.key ? 1 : 0; });
    return { periods: out, cols: col };
  };
  SR.CsvButton = function (p) {
    var er = useState(''), err = er[0], setErr = er[1];
    var onFile = function (e) {
      var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
      var rd = new FileReader();
      rd.onload = function () { var out = SR.csvPeriods(SR.parseCSV(rd.result), p.kind); if (out.error) { setErr(out.error); return; } setErr(''); p.onData(out.periods, f.name); };
      rd.onerror = function () { setErr('I could not read that file.'); };
      rd.readAsText(f);
    };
    return html`<span style="display:inline-flex;flex-direction:column;align-items:flex-start"><label class="edbtn" style="min-height:38px">${SR.Icon('plus', 14)} Import CSV<input type="file" accept=".csv,text/csv,.tsv,text/plain" onChange=${onFile} style="position:absolute;width:1px;height:1px;opacity:0;pointer-events:none" aria-label=${'Import a ' + (p.kind === 'meta' ? 'Meta Ads' : 'Google Ads') + ' CSV export'} /></label>${err ? html`<span class="csvnote" role="alert" style="color:var(--red);max-width:260px">${err}</span>` : null}</span>`;
  };

  /* ---------- Google Ads results: targets + logged periods ---------- */
  SR.periods = SR.periods || { clear: [
    { label: 'Week 1', days: 7, imp: 5200, clicks: 210, spend: 430, cr: 2.1, close: 8, avg: 8000, margin: 20, comm: 10 },
    { label: 'Week 2', days: 7, imp: 5600, clicks: 238, spend: 470, cr: 2.4, close: 9, avg: 8000, margin: 20, comm: 10 },
    { label: 'Week 3', days: 7, imp: 6100, clicks: 262, spend: 505, cr: 2.8, close: 10, avg: 8000, margin: 20, comm: 10 }
  ] };
  SR.adsCalc = function (i) {
    var cl = i.clicks, conv = cl * i.cr / 100, cust = conv * i.close / 100, rev = cust * i.avg, profit = rev * i.margin / 100 - i.spend;
    return { imp: i.imp, clicks: cl, cpd: cl / i.days, ctr: i.imp ? cl / i.imp * 100 : 0, cpc: cl ? i.spend / cl : 0, spend: i.spend, cr: i.cr, conv: conv, cpa: conv ? i.spend / conv : 0, close: i.close, avg: i.avg, rev: rev, roas: i.spend ? rev / i.spend : 0, margin: i.margin, profit: profit, comm: i.comm, commAmt: profit > 0 ? profit * i.comm / 100 : 0, days: i.days };
  };
  SR.adsTarget = function (M) {
    var cr = M.cvr || 0, clicks = cr ? (M.leads || 0) / (cr / 100) : 0, imp = M.ctr ? clicks / (M.ctr / 100) : 0;
    return SR.adsCalc({ imp: imp, clicks: clicks, spend: clicks * (M.cpc || 0), cr: cr, close: M.close || 0, avg: M.deal || 0, margin: M.margin || 0, comm: M.comm || 0, days: 30 });
  };
  var MET = [
    ['Traffic', [['imp', 'Impressions', 'n', 1, 1, 1], ['clicks', 'Clicks / page views', 'n', 1, 1, 1], ['cpd', 'Clicks / day', 'n1', 1, 0, 0], ['ctr', 'CTR', 'p', 1, 0, 0], ['cpc', 'CPC', 'm2', -1, 0, 0]]],
    ['Spend', [['spend', 'Ad spend', 'm', 0, 1, 1]]],
    ['Conversion', [['cr', 'Conversion rate', 'p', 1, 0, 1], ['conv', 'Conversions / leads', 'n1', 1, 1, 0], ['cpa', 'Cost / conversion', 'm', -1, 0, 0]]],
    ['Sales', [['close', 'Close rate', 'p', 1, 0, 1], ['avg', 'Avg $ per customer / sale', 'm', 1, 0, 1], ['rev', 'Total revenue', 'm', 1, 1, 0]]],
    ['Return', [['roas', 'Client ROAS', 'x', 1, 0, 0], ['margin', 'Client profit margin', 'p', 1, 0, 1], ['profit', 'Total profit', 'm', 1, 1, 0], ['comm', 'Your commission %', 'p', 0, 0, 1], ['commAmt', 'Your commission $', 'm', 1, 1, 0]]]
  ];
  var HINT = { ctr: 'Ad doesn’t stand out, isn’t relevant to the search, offer isn’t interesting enough, or targeting is too broad.', cpc: 'Low quality score, bids too high, broad match leaking, or competitors pushing the price.', cr: 'Not enough social proof, CTA isn’t clear, too much info too fast, or the page is weak on mobile.', close: 'Lead quality, slow follow-up on the client side, or keywords bringing in browsers.', cpa: 'Fix CPC or conversion rate first.', roas: 'Check cost per conversion and close rate.', avg: 'Attracting small deals. Check the keywords and the offer.', conv: 'Not enough volume. Budget, bids or search volume.', clicks: 'Not enough clicks. Budget, bids or search volume.' };
  var fm = function (k, v) { if (v == null || isNaN(v)) return '—'; if (k === 'n') return Math.round(v).toLocaleString('en-US'); if (k === 'n1') return (Math.round(v * 10) / 10).toLocaleString('en-US'); if (k === 'p') return (Math.round(v * 10) / 10) + '%'; if (k === 'x') return (Math.round(v * 100) / 100) + 'x'; if (k === 'm2') return '$' + v.toFixed(2); return '$' + Math.round(v).toLocaleString('en-US'); };
  /* ---------- week-by-week grid, shared by Google Ads, Meta Ads and SEO / AEO ---------- */
  var KINDS = {
    gads: { name: 'Google Ads', sub: 'People searching. Clicks turn into leads.', color: '#4F86C6', icon: 'search', unit: 'Week by week' },
    meta: { name: 'Meta Ads', sub: 'People scrolling. The creative decides the cost per lead.', color: '#C9774F', icon: 'eye', unit: 'Week by week' },
    seo: { name: 'SEO / AEO', sub: 'Slow build. Read it once a month.', color: '#2FA79C', icon: 'globe', unit: 'Month by month' }
  };
  var state3 = function (better, v, t) { if (!better || !t || v == null || isNaN(v)) return ''; var r = v / t; if (better > 0) return r >= 0.97 ? 'good' : r >= 0.85 ? 'near' : 'bad'; return r <= 1.03 ? 'good' : r <= 1.15 ? 'near' : 'bad'; };
  SR.WeekGrid = function (p) {
    var K = KINDS[p.kind] || KINDS.gads, sym = { good: '✓', near: '~', bad: '✕' }, nc = 2 + p.periods.length;
    var cs = useState(-1), ask = cs[0], setAsk = cs[1];
    return html`<section class=${'wgrid' + (p.joined ? ' joined' : '')} style=${'--k:' + K.color}>
      <div class="wg-top"><span class="wg-chip"><span class="wg-ic">${SR.Icon(K.icon, 16)}</span>${K.name}</span><span class="wg-sub">${K.sub}</span><span class="wg-key"><b class="gr">✓</b> on target <b class="am">~</b> near <b class="rd">✕</b> off target</span></div>
      <div class="wg-scroll"><table class="wg-table"><caption class="sr-only">${K.name} results, target against each period</caption>
        <thead><tr><th scope="col">${K.unit}</th><th scope="col">Target</th>${p.periods.map(function (l, i) { return html`<th key=${i} scope="col"><span class="wg-pl">${l}</span>${p.onEdit ? html`<span class="wg-act">${ask === i ? html`<button type="button" class="danger" aria-label=${'Confirm delete ' + l} onClick=${function () { setAsk(-1); p.onDelete(i); }}>Delete?</button><button type="button" onClick=${function () { setAsk(-1); }}>Keep</button>` : html`<button type="button" aria-label=${'Edit ' + l} onClick=${function () { p.onEdit(i); }}>Edit</button><button type="button" aria-label=${'Delete ' + l} onClick=${function () { setAsk(i); }}>Delete</button>`}</span>` : null}</th>`; })}</tr></thead>
        <tbody>${p.groups.map(function (g) { return [html`<tr class="wg-g" key=${'g' + g.title}><th scope="colgroup" colSpan=${nc}>${g.title}</th></tr>`].concat(g.rows.map(function (r) {
          return html`<tr key=${g.title + r.label}><th scope="row">${r.label}</th><td class="tg">${r.target}</td>${r.cells.map(function (c, i) { return html`<td key=${i} class=${c.s ? 's-' + c.s : ''}>${c.s ? html`<span class="sy" aria-hidden="true">${sym[c.s]}</span>` : null}${c.text}${c.s ? html`<span class="sr-only">${c.s === 'good' ? ', on target' : c.s === 'near' ? ', near target' : ', off target'}</span>` : null}</td>`; })}</tr>`;
        })); })}</tbody></table></div>
      ${p.attention && p.attention.length ? html`<div class="wg-foot"><b>Needs attention:</b> ${p.attention.map(function (a) { return html`<span key=${a.label} class="wg-att"><b class="rd">${a.label} ${a.value}</b> ${a.hint}</span>`; })}</div>` : null}
      ${p.note ? html`<div class="wg-foot wg-note">${p.note}</div>` : null}
      ${p.foot ? html`<div class="wg-foot">${p.foot}</div>` : null}
    </section>`;
  };

  /* ---------- trend panel: pick a metric, see actual vs target over the periods ---------- */
  SR.TrendPanel = function (p) {
    var st = useState(p.metrics[0].key), key = st[0];
    var m = p.metrics.filter(function (x) { return x.key === key; })[0] || p.metrics[0];
    var n = p.periods.length, vals = m.vals, tgs = m.targets;
    var W = 760, H = 250, pl = 54, pr = 20, pt = 18, pb = 34;
    var all = vals.concat(tgs).filter(function (x) { return x != null && !isNaN(x); });
    var mx = Math.max.apply(null, all.concat([1])) * 1.15;
    var X = function (i) { return pl + (n === 1 ? (W - pl - pr) / 2 : i * (W - pl - pr) / (n - 1)); };
    var Y = function (v) { return H - pb - (v / mx) * (H - pt - pb); };
    var line = function (arr) { return arr.map(function (v, i) { return v == null || isNaN(v) ? null : X(i).toFixed(0) + ',' + Y(v).toFixed(0); }).filter(Boolean).join(' '); };
    var li = vals.length - 1, last = vals[li], prev = vals[li - 1], tl = tgs[li];
    var ch = prev != null && prev !== 0 && last != null ? (last - prev) / Math.abs(prev) * 100 : null;
    var good = ch == null ? null : m.better ? (ch * m.better > 0) : null;
    var streak = 0; for (var i = li; i > 0; i--) { var d = vals[i] - vals[i - 1]; if (m.better && d * m.better > 0) streak++; else break; }
    var vs = tl && last != null ? Math.round((last / tl - 1) * 100) : null;
    var tgood = vs == null ? null : (m.better >= 0 ? vs >= -3 : vs <= 3);
    var grid = [0, 0.5, 1].map(function (f) { return mx / 1.15 * f; });
    return html`<section class="trend">
      <div class="tr-top"><div class="tr-chips" role="group" aria-label="Metric">${p.metrics.map(function (x) { return html`<button key=${x.key} type="button" class=${'tr-chip' + (x.key === m.key ? ' on' : '')} aria-pressed=${x.key === m.key ? 'true' : 'false'} onClick=${function () { st[1](x.key); }}>${x.label}</button>`; })}</div>
        <span class="tr-range">${n} period${n === 1 ? '' : 's'}</span></div>
      <div class="tr-body">
        <div class="tr-chart"><svg viewBox=${'0 0 ' + W + ' ' + H} role="img" aria-label=${m.label + ' by period, actual against target'}>
          ${grid.map(function (g, i) { return html`<g key=${i}><line x1=${pl} x2=${W - pr} y1=${Y(g)} y2=${Y(g)} stroke="var(--line)" /><text x=${pl - 8} y=${Y(g) + 4} text-anchor="end" font-size="13" fill="var(--muted)">${m.fmt(g)}</text></g>`; })}
          ${tgs.some(function (x) { return x; }) ? html`<polyline points=${line(tgs)} fill="none" stroke="var(--gold)" stroke-width="2" stroke-dasharray="6 5" />` : null}
          <polyline points=${line(vals)} fill="none" stroke="#5A93C9" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" />
          ${vals.map(function (v, i) { return v == null || isNaN(v) ? null : html`<g key=${i}><circle cx=${X(i)} cy=${Y(v)} r=${i === li ? 6 : 4.5} fill="#5A93C9" />${i === li ? html`<text x=${X(i)} y=${Y(v) - 12} text-anchor="middle" font-size="14" font-weight="700" fill="var(--text)">${m.fmt(v)}</text>` : null}</g>`; })}
          ${p.periods.map(function (l, i) { return html`<text key=${i} x=${X(i)} y=${H - 10} text-anchor="middle" font-size="13" fill="var(--muted)">${l}</text>`; })}
        </svg>
          <div class="tr-leg"><span><i style="background:#5A93C9"></i>Actual</span><span><i style="background:var(--gold)"></i>Target</span></div></div>
        <div class="tr-side">
          <div class="tr-card"><div class="tl">WHAT CHANGED</div>
            ${ch == null ? html`<div class="u">Log one more period to see the change.</div>` : html`<div><b class=${good == null ? '' : (good ? 'gr' : 'rd')}>${good == null ? 'Changed' : (good ? 'Improving' : 'Slipping')}</b> <span class="u">${m.label} ${m.fmt(prev)} to ${m.fmt(last)} (${ch > 0 ? '+' : ''}${Math.round(ch)}%).${streak > 1 ? ' Better ' + streak + ' periods in a row.' : ''}</span></div>`}
            ${vs == null ? null : html`<div style="margin-top:6px"><b class=${tgood ? 'gr' : 'rd'}>${vs > 0 ? '+' : ''}${vs}%</b> <span class="u">vs target ${m.fmt(tl)}</span></div>`}</div>
          <div class="tr-card"><div class="tl">NEEDS ATTENTION</div>
            ${p.attention && p.attention.length ? p.attention.map(function (a) { return html`<div key=${a.label} style="margin-top:4px"><b class="rd">${a.label} ${a.value}</b> <span class="u">${a.hint}</span></div>`; }) : html`<div class="u">Everything is meeting its target.</div>`}</div>
          ${p.extra ? html`<div class="tr-card">${p.extra}</div>` : null}
        </div>
      </div>
    </section>`;
  };

  SR.GadsResults = function (p) {
    var c = p.client, M = c.math || {};
    var st = useState(0), tick = st[0], setTick = st[1];
    var fs = useState(false), showForm = fs[0], setShowForm = fs[1];
    var es = useState(null), editI = es[0], setEditI = es[1];
    var ls = SR.periods[c.id] = SR.periods[c.id] || [];
    var T = SR.adsTarget(M);
    var last = ls[ls.length - 1];
    var f0 = last || { label: 'Week 1', days: 7, imp: '', clicks: '', spend: '', cr: M.cvr || '', close: M.close || '', avg: M.deal || '', margin: M.margin || '', comm: M.comm || '' };
    var dr = useState(null), draft = dr[0] || Object.assign({}, f0, { label: 'Week ' + (ls.length + 1) }), setDraft = dr[1];
    var set = function (k) { return function (e) { var d = Object.assign({}, draft); d[k] = e.target.value; setDraft(d); }; };
    var calc = ls.map(SR.adsCalc);
    var tgt = function (key, days) { var pro = ['imp', 'clicks', 'spend', 'conv', 'rev', 'profit', 'commAmt'].indexOf(key) >= 0; return pro ? T[key] * days / 30 : T[key]; };
    var verdict = function (better, v, t) { if (!better || !t) return ''; var r = v / t; return better > 0 ? (r >= 0.97 ? 'good' : 'bad') : (r <= 1.03 ? 'good' : 'bad'); };
    var L = calc[calc.length - 1], P = calc[calc.length - 2];
    var flat = []; MET.forEach(function (g) { g[1].forEach(function (m) { flat.push(m); }); });
    var behind = L ? flat.filter(function (m) { return HINT[m[0]] && verdict(m[3], L[m[0]], tgt(m[0], L.days)) === 'bad'; }) : [];
    var cards = [['clicks', 'Clicks'], ['conv', 'Conversions'], ['cr', 'Conversion rate'], ['cpc', 'CPC'], ['spend', 'Ad spend'], ['cpa', 'Cost / conversion'], ['roas', 'Client ROAS'], ['profit', 'Total profit']];
    var meta = {}; flat.forEach(function (m) { meta[m[0]] = m; });
    var convMax = Math.max.apply(null, calc.map(function (x) { return x.conv; }).concat(calc.map(function (x) { return tgt('conv', x.days); }), [1]));
    var trend = L && P ? (L.cpa <= P.cpa ? 'Improving: cost per conversion is down' : 'Slipping: cost per conversion is up') : '';
    var save = function () {
      var n = {}; Object.keys(draft).forEach(function (k) { n[k] = k === 'label' ? draft.label : parseFloat(draft[k]) || 0; }); n.days = n.days || 7;
      if (editI != null && ls[editI]) ls[editI] = n; else ls.push(n);
      setDraft(null); setShowForm(false); setEditI(null); setTick(tick + 1);
    };
    var openNew = function () { if (showForm && editI == null) { setShowForm(false); return; } setEditI(null); setDraft(null); setShowForm(true); };
    var openEdit = function (i) { setEditI(i); setDraft(Object.assign({}, ls[i])); setShowForm(true); };
    var doImport = function (per, fname) {
      var run = function () { ls.length = 0; per.forEach(function (x) { ls.push({ label: x.label, days: x.days || 7, imp: Math.round(x.imp), clicks: Math.round(x.clicks), spend: Math.round(x.spend * 100) / 100, cr: x.clicks ? Math.round(x.conv / x.clicks * 10000) / 100 : 0, close: M.close || 0, avg: M.deal || 0, margin: M.margin || 0, comm: M.comm || 0 }); }); setTick(tick + 1); };
      if (SR.undoable) SR.undoable('Imported ' + per.length + ' period' + (per.length === 1 ? '' : 's') + ' from ' + fname, run); else run();
    };
    var cancel = function () { setDraft(null); setShowForm(false); setEditI(null); };
    var del = function (i) { ls.splice(i, 1); if (editI != null) cancel(); setTick(tick + 1); };
    var inp = function (k, lbl, step) { return html`<label key=${k}>${lbl}<input type="number" step=${step || 'any'} value=${draft[k] === undefined ? '' : draft[k]} onChange=${set(k)} /></label>`; };
    var hs = 'padding:10px 12px;font-size:12px';
    return html`<div style="display:flex;flex-direction:column;gap:0">
      <section style=${card + ';border-radius:8px 14px 0 0;border-bottom:0;border-top:4px solid #4F86C6;padding:18px 22px;display:flex;flex-wrap:wrap;gap:16px 24px;justify-content:space-between;align-items:center'}>
        <div style="flex:1 1 260px"><div style="font-size:13px;color:var(--muted)">${c.name} · Google Ads</div><h2 style="margin:4px 0 0;font-family:Inter,system-ui,sans-serif;font-size:26px">${c.promise}</h2></div>
        <div style="text-align:right"><div style="font-size:34px;font-weight:700;color:var(--accent)">${L ? Math.round(L.conv * 10) / 10 : '—'} <span style="color:var(--text)">/ ${L ? Math.round(tgt('conv', L.days) * 10) / 10 : (M.leads || '—')}</span></div><div style="font-size:12px;color:var(--muted)">leads, ${L ? 'latest period (' + ls[ls.length - 1].label + ')' : 'no period logged yet'}</div></div>
        <span style="display:inline-flex;gap:10px;align-items:flex-start;flex-wrap:wrap"><${SR.CsvButton} kind="gads" onData=${doImport} /><button type="button" class="logbtn" style="min-height:38px;font-size:14px" onClick=${openNew}>${SR.Icon('plus', 16)} Log a period</button></span>
        ${showForm ? html`<div style="flex:1 1 100%;padding:16px;background:var(--card2);border:1px solid var(--line);border-radius:7px">
          <div style="font-size:14px;font-weight:700;margin-bottom:10px">${editI != null ? 'Edit ' + (ls[editI] ? ls[editI].label : 'period') : 'Log a new period'}</div>
          <div class="rform">
            <label>Period name<input type="text" value=${draft.label} onChange=${set('label')} /></label>
            <label>Length<select value=${draft.days} onChange=${set('days')}><option value="7">1 week</option><option value="14">2 weeks</option><option value="30">1 month</option></select></label>
            ${inp('imp', 'Impressions')}${inp('clicks', 'Clicks')}${inp('spend', 'Ad spend ($)')}${inp('cr', 'Conversion rate (%)')}${inp('close', 'Close rate (%)')}${inp('avg', 'Avg $ per sale')}${inp('margin', 'Client profit margin (%)')}${inp('comm', 'Your commission (%)')}
          </div>
          <div style="font-size:12px;color:var(--muted);margin-top:10px">CTR, CPC, clicks a day, conversions, cost per conversion, revenue, ROAS, profit and your commission are worked out for you.</div>
          <div style="display:flex;gap:10px;margin-top:12px;align-items:center"><button type="button" class="logbtn" style="min-height:40px;font-size:14px" onClick=${save}>${editI != null ? 'Save changes' : 'Save period'}</button><button type="button" class="tr-chip" onClick=${cancel}>Cancel</button></div></div>` : null}
      </section>
      ${L ? html`<${SR.WeekGrid} kind="gads" joined=${true} periods=${ls.map(function (x) { return x.label; })} onEdit=${openEdit} onDelete=${del}
        note=${c.id === 'clear' ? 'Sample numbers: these periods are made up to show the layout. Targets come from onboarding.' : null}
        groups=${MET.map(function (g) { return { title: g[0], rows: g[1].map(function (m) { return { label: m[1], target: fm(m[2], T[m[0]]), cells: calc.map(function (x) { return { text: fm(m[2], x[m[0]]), s: state3(m[3], x[m[0]], tgt(m[0], x.days)) }; }) }; }) }; })}
        attention=${behind.map(function (m) { return { label: m[1], value: fm(m[2], L[m[0]]), hint: HINT[m[0]] }; })}
        foot="Total profit = revenue × client margin − ad spend. Your commission is a share of that profit." />` : html`<section style=${card + ';border-radius:0 0 14px 14px;padding:22px;font-size:14px;color:var(--muted)'}>Nothing logged yet. Targets come from onboarding. Import a CSV export or log your first period to fill the grid.</section>`}
    </div>`;
  };


  /* ---------- SEO / AEO results: targets + logged periods ---------- */
  SR.orgP = SR.orgP || {}; SR.orgT = SR.orgT || {};
  var OM = [['calls', 'Calls from Google Business Profile', 1, 'n'], ['leads', 'Website leads', 1, 'n'], ['rank', 'Avg GMB rank', -1, 'r'], ['heat', 'Heatmap: % of cells in top 3', 1, 'p'], ['rev', 'New reviews', 1, 'n'], ['ai', 'AI visibility (%)', 1, 'p'], ['clicks', 'Organic clicks', 1, 'n'], ['imp', 'Impressions', 1, 'n'], ['pos', 'Avg position in Google', -1, 'r'], ['top10', 'Keywords in top 10', 1, 'n'], ['sov', 'AI share of voice (%)', 1, 'p'], ['pm', 'Prompts mentioning the client', 1, 'n'], ['art', 'Articles published', 1, 'n']];
  var OHINT = { calls: 'Profile is thin: add services, photos, posts and Q&A, and check categories.', leads: 'Pages do not convert: check calls to action, speed and the contact form.', rank: 'Rankings are weak: look at citations, reviews and on-page for the main keyword.', heat: 'Local visibility is patchy: build citations and reviews around the weak areas.', rev: 'Not enough new reviews: send the review link after every job.', ai: 'AI answers do not mention the client: add FAQ content and track the prompts in Peec AI.', clicks: 'Few visits from Google: improve titles and descriptions, publish more, and fix pages that rank 5 to 15.', pos: 'Pages rank low: strengthen on-page for the main keywords and build links.', top10: 'Too few keywords on page 1: push the pages sitting on positions 11 to 20.', sov: 'Competitors are cited more: get cited on the sources AI already uses.', pm: 'Few prompts mention the client: write the answers to those prompts.', art: 'Behind on publishing: the content plan is slipping.' };
  var ofm = function (k, v) { if (v == null || v === '' || isNaN(v)) return '—'; if (k === 'r') return (Math.round(v * 10) / 10).toString(); if (k === 'p') return (Math.round(v * 10) / 10) + '%'; return Math.round(v).toLocaleString('en-US'); };
  SR.OrgResults = function (p) {
    var c = p.client, G = p.goal || {};
    var st = useState(0), tick = st[0], setTick = st[1];
    var fs = useState(false), showForm = fs[0], setShowForm = fs[1];
    var es = useState(null), editI = es[0], setEditI = es[1];
    var ls = SR.orgP[p.pid] = SR.orgP[p.pid] || [];
    var T = SR.orgT[p.pid] = SR.orgT[p.pid] || { calls: 0, leads: (G.unit === 'leads' ? G.target : 0) || 0, rank: 0, heat: 0, rev: 0, ai: (G.unit === '%' ? G.target : 0) || 0 };
    var dr = useState(null), draft = dr[0] || { label: 'Month ' + (ls.length + 1) }, setDraft = dr[1];
    var L = ls[ls.length - 1], P0 = ls[ls.length - 2];
    var verdict = function (better, v, t) { if (!t || v == null) return ''; var r = v / t; return better > 0 ? (r >= 0.97 ? 'good' : 'bad') : (r <= 1.03 ? 'good' : 'bad'); };
    var behind = L ? OM.filter(function (m) { return T[m[0]] && verdict(m[2], L[m[0]], T[m[0]]) === 'bad'; }) : [];
    var save = function () { var n = { label: draft.label || 'Month ' + (ls.length + 1) }; OM.forEach(function (m) { n[m[0]] = parseFloat(draft[m[0]]); if (isNaN(n[m[0]])) n[m[0]] = null; }); if (editI != null && ls[editI]) ls[editI] = n; else ls.push(n); setDraft(null); setShowForm(false); setEditI(null); setTick(tick + 1); };
    var openNew = function () { if (showForm && editI == null) { setShowForm(false); return; } setEditI(null); setDraft(null); setShowForm(true); };
    var openEdit = function (i) { var d = { label: ls[i].label }; OM.forEach(function (m) { d[m[0]] = ls[i][m[0]] == null ? '' : ls[i][m[0]]; }); setEditI(i); setDraft(d); setShowForm(true); };
    var cancel = function () { setDraft(null); setShowForm(false); setEditI(null); };
    var del = function (i) { ls.splice(i, 1); if (editI != null) cancel(); setTick(tick + 1); };
    var setT = function (k) { return function (v) { T[k] = v; setTick(tick + 1); }; };
    var barKey = 'leads', bmax = Math.max.apply(null, ls.map(function (x) { return x[barKey] || 0; }).concat([T[barKey] || 0, 1]));
    var tb = useState(false), tbl = tb[0], setTbl = tb[1];
    var big = G.unit === '%' ? 'ai' : 'leads';
    var bigM = OM.filter(function (m) { return m[0] === big; })[0];
    return html`<div style="display:flex;flex-direction:column;gap:16px">
      <div style="display:flex;flex-direction:column;gap:0">
      <section style=${card + ';border-radius:8px 14px 0 0;border-bottom:0;border-top:4px solid #2FA79C;padding:18px 22px;display:flex;flex-wrap:wrap;gap:16px 24px;justify-content:space-between;align-items:center'}>
        <div style="flex:1 1 260px"><div style="font-size:13px;color:var(--muted)">${c.name} · SEO / AEO</div><h2 style="margin:4px 0 0;font-family:Inter,system-ui,sans-serif;font-size:26px">${G.text || c.promise || 'Set the goal on the client page'}</h2></div>
        <div style="text-align:right"><div style="font-size:34px;font-weight:700;color:var(--accent)">${L ? ofm(bigM[3], L[big]) : '—'} <span style="color:var(--text)">/ ${T[big] ? ofm(bigM[3], T[big]) : '—'}</span></div><div style="font-size:12px;color:var(--muted)">${bigM[1].toLowerCase()}, ${L ? 'latest period (' + L.label + ')' : 'no period logged yet'}</div></div>
        <button type="button" class="logbtn" style="min-height:38px;font-size:14px" onClick=${openNew}>${SR.Icon('plus', 16)} Log a period</button>
        ${showForm ? html`<div style="flex:1 1 100%;padding:16px;background:var(--card2);border:1px solid var(--line);border-radius:7px">
          <div style="font-size:14px;font-weight:700;margin-bottom:10px">${editI != null ? 'Edit ' + (ls[editI] ? ls[editI].label : 'period') : 'Log a new period'}</div>
          <div class="rform">
          <label>Period name<input type="text" value=${draft.label} onChange=${function (e) { setDraft(Object.assign({}, draft, { label: e.target.value })); }} /></label>
          ${OM.map(function (m) { return html`<label key=${m[0]}>${m[1]}<input type="number" step="any" value=${draft[m[0]] === undefined ? '' : draft[m[0]]} onChange=${function (e) { var d = Object.assign({}, draft); d[m[0]] = e.target.value; setDraft(d); }} /></label>`; })}
          </div><div style="display:flex;gap:10px;margin-top:12px;align-items:center"><button type="button" class="logbtn" style="min-height:40px;font-size:14px" onClick=${save}>${editI != null ? 'Save changes' : 'Save period'}</button><button type="button" class="tr-chip" onClick=${cancel}>Cancel</button></div></div>` : null}
      </section>
      ${L ? html`<${SR.WeekGrid} kind="seo" joined=${true} periods=${ls.map(function (x) { return x.label; })} onEdit=${openEdit} onDelete=${del}
        groups=${[['Traffic from Google', ['clicks', 'imp', 'pos', 'top10']], ['Google Business Profile', ['calls', 'rank', 'heat', 'rev']], ['AI answers', ['ai', 'sov', 'pm']], ['Results and work done', ['leads', 'art']]].map(function (g) { return { title: g[0], rows: g[1].map(function (k) { var m = OM.filter(function (o) { return o[0] === k; })[0]; return { label: m[1], target: T[k] ? ofm(m[3], T[k]) : 'Set', cells: ls.map(function (x) { return { text: ofm(m[3], x[k]), s: state3(m[2], x[k], T[k]) }; }) }; }) }; })}
        attention=${behind.map(function (m) { return { label: m[1], value: ofm(m[3], L[m[0]]), hint: OHINT[m[0]] }; })}
        foot="For average rank a lower number is better. Set the targets with the button below." />` : html`<section style=${card + ';border-radius:0 0 14px 14px;padding:22px;font-size:14px;color:var(--muted)'}>Nothing logged yet. Set the targets, then log your first period. The Baseline tab on the SEO / AEO project holds the starting numbers.</section>`}
      </div>
      <section style=${card + ';padding:14px 22px'}>
        <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h2 style="margin:0;font-size:17px">Targets</h2>
          <button type="button" class="tr-chip" onClick=${function () { setTbl(!tbl); }}>${tbl ? 'Hide targets' : 'Set targets'} ${tbl ? '▴' : '▾'}</button></div>
        ${tbl ? html`<div><div style="overflow-x:auto;margin-top:12px"><table class="rtable"><thead><tr><th scope="col">Metric</th><th scope="col">Target</th>${ls.map(function (x, i) { return html`<th key=${i} scope="col">${x.label}</th>`; })}</tr></thead>
          <tbody>${OM.map(function (m) { return html`<tr key=${m[0]}><td class="l">${m[1]}</td><td><${SR.Editable} value=${T[m[0]] || ''} type="number" placeholder="Set" onSave=${setT(m[0])} /></td>${ls.map(function (x, i) { return html`<td key=${i} class=${verdict(m[2], x[m[0]], T[m[0]])}>${ofm(m[3], x[m[0]])}</td>`; })}</tr>`; })}</tbody></table></div>
        <div style="font-size:12px;color:var(--muted);margin-top:8px">Green meets the target, red misses it by more than 3%. For average rank a lower number is better. Numbers are kept in this browser for now.</div></div>` : null}
      </section>
    </div>`;
  };

  /* ---------- RESULTS TRACKER ---------- */
  SR.Results = function (p) {
    var pick = p.resPick, period = p.period, imported = p.imported;
    var projects = [];
    p.clients.forEach(function (c) { (c.projects || [c.type]).forEach(function (t, i) { var prim = t === c.type; var T = SR.TEMPLATES[t]; projects.push({ id: prim ? c.id : c.id + ':' + t, cid: c.id, name: c.name, proj: T.label, color: c.color, type: t, prim: prim }); }); });
    if (!projects.length) projects = [{ id: 'clear', cid: 'clear', name: 'Clear Ally', proj: 'Google Ads', color: '#4F86C6', type: 'gads', prim: true }];
    var cur = null; for (var i = 0; i < projects.length; i++) if (projects[i].id === pick) cur = projects[i];
    if (!cur) cur = projects[0];
    var client0 = SR.clientById(p.clients, cur.cid), client = cur.prim ? client0 : Object.assign({}, client0, { math: {}, promise: ((client0.pg || {})[cur.type] || {}).text || '' });
    var seg = function (on) { return 'min-height:36px;padding:0 16px;border:0;border-radius:7px;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer;' + (on ? 'background:var(--accentBg);color:var(--accent)' : 'background:transparent;color:var(--muted)'); };

    var listPane = html`<section aria-label="Projects" style=${card + ';flex:1 1 230px;min-width:0;padding:8px;display:flex;flex-direction:column;gap:2px'}>
      ${projects.map(function (r) { var on = r.id === pick; return html`<button key=${r.id} type="button" onClick=${function () { p.setResPick(r.id); }} aria-pressed=${on ? 'true' : 'false'} style=${'display:flex;align-items:center;gap:10px;width:100%;min-height:52px;padding:8px 12px;border:0;border-left:4px solid ' + r.color + ';border-radius:8px;font-family:inherit;color:var(--text);cursor:pointer;background:' + (on ? 'color-mix(in srgb,' + r.color + ' 20%,var(--card))' : 'color-mix(in srgb,' + r.color + ' 7%,transparent)')}>
        <span style=${'width:12px;height:12px;border-radius:4px;flex:none;background:' + r.color}></span><span style="flex:1;display:flex;flex-direction:column;text-align:left"><span style="font-size:14px;font-weight:600">${r.name}</span><span style="font-size:12px;color:var(--muted)">${r.proj}</span></span></button>`; })}
    </section>`;

    var detail;
    if (cur.type === 'seo' || cur.type === 'aeo') {
      detail = html`<${SR.OrgResults} key=${cur.id} client=${client} pid=${cur.id} goal=${(client0.pg || {})[cur.type] || (cur.prim ? { text: client0.promise, target: 0, unit: 'leads' } : {})} />`;
    } else if (false) {
      detail = html`<section style=${card + ';padding:20px 22px;display:flex;flex-direction:column;gap:12px'}>
        <h2 style="margin:0;font-size:17px">${cur.name} · AEO</h2>
        <div style="font-size:14px;color:var(--muted)">Target from the promise: ${client.promise || '20% AI visibility'}. Weekly readings import from Peec AI.</div>
        <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px">${[['AI visibility', '[x]%'], ['Share of voice', '[x]%'], ['Prompts mentioned', '[x]/[y]'], ['Leads from AI', '[x]']].map(function (b, i) { return html`<div key=${i} style="background:var(--card2);border-radius:10px;padding:12px"><div style="font-size:12px;color:var(--muted)">${b[0]}</div><div style="font-size:22px;font-weight:700">${b[1]}</div></div>`; })}</div>
      </section>`;
    } else if (cur.type === 'gads') {
      detail = html`<${SR.GadsResults} key=${cur.id} client=${client} />`;
    } else {
      var M = client.math || {}, type = cur.type;
      var m = SR.projectMath(type, M);
      var T = { imp: m.imprMonth, clk: m.clicksDay * 30.4, ctr: M.ctr || 0, cpc: M.cpc || 0, cpm: M.cpm || 0, spend: m.monthly, conv: M.leads || 0, cvr: M.cvr || 0, cpa: m.cpl };
      var targets = type === 'gads'
        ? [['Clicks a day', SR.n0(m.clicksDay)], ['Leads a month', SR.n0(M.leads || 0)], ['Cost per lead', m.cpl ? SR.money(m.cpl) : '—'], ['Monthly budget', SR.money(m.monthly)]]
        : [['Leads a month', SR.n0(M.leads || 0)], ['Cost per lead', m.cpl ? SR.money(m.cpl) : '—'], ['Monthly budget', SR.money(m.monthly)], ['Target CTR', (M.ctr || 0) + '%']];
      var real = !!SR.metaReal[cur.id];
      var D = SR.metaReal[cur.id] || SR.RESULTS_SAMPLE[cur.id] || SR.RESULTS_SAMPLE.clear;
      var nW = D.imp.length;
      var bi = period === 'bi', fr = bi ? 14 / 30 : 7 / 30;
      var periods = []; for (var wi = 0; wi < nW; wi += bi ? 2 : 1) periods.push(bi && wi + 1 < nW ? [wi, wi + 1] : [wi]);
      var isImp = real || !!imported[cur.id];
      var agg = function (key, idx) { return idx.reduce(function (a, i2) { return a + D[key][i2]; }, 0); };
      var calc = function (kind, idx) {
        if (kind === 'sum') return null;
        var im = agg('imp', idx), ck = agg('clk', idx), sp = agg('spend', idx), cv = agg('conv', idx);
        return kind === 'ctr' ? ck / im * 100 : kind === 'cpc' ? sp / ck : kind === 'cpm' ? sp / im * 1000 : kind === 'cvr' ? cv / ck * 100 : sp / cv;
      };
      var rows = type === 'gads'
        ? [['Impressions', 'imp', 'sum', 1], ['Clicks', 'clk', 'sum', 1], ['CTR', 'ctr', 'ctr', 1], ['CPC', 'cpc', 'cpc', -1], ['Spend', 'spend', 'sum', 0], ['Conversions', 'conv', 'sum', 1], ['Conversion rate', 'cvr', 'cvr', 1], ['Cost / conversion', 'cpa', 'cpa', -1]]
        : [['Impressions', 'imp', 'sum', 1], ['CPM', 'cpm', 'cpm', -1], ['Clicks', 'clk', 'sum', 1], ['CTR', 'ctr', 'ctr', 1], ['Spend', 'spend', 'sum', 0], ['Leads', 'conv', 'sum', 1], ['Conversion rate', 'cvr', 'cvr', 1], ['Cost / lead', 'cpa', 'cpa', -1]];
      var fmt = function (kind, v, key) { if (v == null || isNaN(v)) return '—'; if (kind === 'ctr' || kind === 'cvr') return (Math.round(v * 100) / 100) + '%'; if (kind === 'cpc' || kind === 'cpm' || kind === 'cpa' || key === 'spend') return '$' + (v < 10 ? (Math.round(v * 100) / 100).toFixed(2) : Math.round(v).toLocaleString('en-US')); return Math.round(v).toLocaleString('en-US'); };
      var flags = {};
      var cellBase = 'padding:10px 12px;border-top:1px solid var(--line);text-align:right;white-space:nowrap;';
      var hs = 'padding:10px 12px;font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:var(--muted);text-align:right;font-weight:700;white-space:nowrap';
      detail = html`<div style="display:flex;flex-direction:column;gap:16px">
        <section style=${card + ';padding:16px 22px;display:flex;flex-wrap:wrap;gap:24px;align-items:center'}>
          <div style="flex:1 1 200px"><h2 style="margin:0;font-size:16px">${cur.name} · ${cur.proj}</h2><div style="font-size:12px;color:var(--muted);margin-top:2px">Targets from the project math set at onboarding</div></div>
          ${targets.map(function (t, i) { return html`<div key=${i}><div style="font-size:12px;color:var(--muted)">${t[0]}</div><div style="font-size:20px;font-weight:700">${t[1]}</div></div>`; })}
        </section>
        <section style=${card + ';padding:18px 22px'}>
          <div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;align-items:center"><h2 style="margin:0;font-size:17px">Actual vs target</h2>
            <div style="display:flex;gap:8px;flex-wrap:wrap"><div role="group" aria-label="Period" style="display:inline-flex;background:var(--card2);border:1px solid var(--border);border-radius:9px;padding:3px;gap:3px"><button type="button" onClick=${function () { p.setPeriod('week'); }} aria-pressed=${!bi ? 'true' : 'false'} style=${seg(!bi)}>Weekly</button><button type="button" onClick=${function () { p.setPeriod('bi'); }} aria-pressed=${bi ? 'true' : 'false'} style=${seg(bi)}>Bi-weekly</button></div>
            <${SR.CsvButton} kind="meta" onData=${function (per, fname) { var run = function () { SR.metaReal[cur.id] = { labels: per.map(function (x) { return x.label; }), imp: per.map(function (x) { return x.imp; }), clk: per.map(function (x) { return x.clicks; }), spend: per.map(function (x) { return x.spend; }), conv: per.map(function (x) { return x.conv; }), freq: per.some(function (x) { return x.freq != null; }) ? per.map(function (x) { return x.freq == null ? 0 : x.freq; }) : undefined }; p.doImport(cur.id); }; if (SR.undoable) SR.undoable('Imported ' + per.length + ' period' + (per.length === 1 ? '' : 's') + ' from ' + fname, run); else run(); }} />
            ${real ? null : html`<button type="button" onClick=${function () { p.doImport(cur.id); }} style="min-height:38px;padding:0 14px;border-radius:8px;border:1px solid var(--border);background:transparent;color:var(--muted);font-family:inherit;font-size:13px;font-weight:600;cursor:pointer">${isImp ? '↻ Reload sample' : 'Load sample data'}</button>`}</div></div>
          <div style="font-size:12px;color:var(--muted);margin-top:6px">${real ? 'Imported from your CSV export. Green meets the target, red misses it.' : isImp ? 'Sample import: 4 weeks of made-up numbers. Green meets the target, red misses it.' : 'Nothing imported yet. Import a CSV export from Meta Ads Manager, or load sample data.'}</div>
          ${(function () {
             var lab = { 'Clicks': 'Link clicks', 'CTR': 'Link CTR', 'Cost / lead': 'Cost per lead' };
             var byL = {}; rows.forEach(function (r) { byL[r[0]] = r; });
             var mk = function (name) {
               var r = byL[name]; var tval = r[2] === 'sum' ? T[r[1]] * fr : T[r[1]];
               return { label: lab[name] || name, target: fmt(r[2], tval, r[1]), cells: periods.map(function (idx) { if (!isImp) return { text: '—', s: '' }; var v = r[2] === 'sum' ? agg(r[1], idx) : calc(r[2], idx); return { text: fmt(r[2], v, r[1]), s: state3(r[3], v, tval) }; }) };
             };
             var av = function (label, key, tv, better, kind, tlabel) {
               return { label: label, target: tlabel, cells: periods.map(function (idx) { if (!isImp || !D[key]) return { text: '—', s: '' }; var v = idx.reduce(function (a2, i2) { return a2 + D[key][i2]; }, 0) / idx.length; return { text: kind === 'p' ? (Math.round(v * 10) / 10) + '%' : (Math.round(v * 10) / 10).toString(), s: state3(better, v, tv) }; }) };
             };
             return html`<${SR.WeekGrid} kind="meta" periods=${periods.map(function (pp, i) { return D.labels ? (bi ? D.labels[pp[0]].replace('Week of', pp.length > 1 ? '2 weeks from' : 'Week of') : D.labels[pp[0]]) : (bi ? 'Weeks ' + (i * 2 + 1) + '–' + (i * 2 + 2) : 'Week ' + (i + 1)); })}
               groups=${[{ title: 'Delivery', rows: ['Impressions', 'CPM', 'Spend'].map(mk).concat([av('Frequency', 'freq', 2, -1, 'f', 'Under 2')]) }, { title: 'Attention', rows: ['Clicks', 'CTR'].map(mk).concat([av('Video hook rate', 'hook', 30, 1, 'p', '30%')]) }, { title: 'Results', rows: ['Leads', 'Cost / lead', 'Conversion rate'].map(mk).concat([av('Qualified lead %', 'qual', 50, 1, 'p', '50%')]) }, { title: 'Tracking', rows: [av('Event Match Quality', 'emq', 6, 1, 'f', '6 or more')] }]}
               foot="Targets for frequency, hook rate, qualified lead % and Event Match Quality are starting defaults. Breakeven cost per lead is the line. Testing means do nothing: only turn off ads above it after the test ends." />`;
           })()}
        </section>
        ${isImp && (flags.ctr || flags.cvr) ? html`<section style="background:var(--goldBg);border:1px solid var(--gold);border-radius:7px;padding:16px 20px">
          ${flags.ctr ? html`<div style="margin-bottom:10px"><h3 style="margin:0 0 6px;font-size:15px;color:var(--gold)">CTR is under target. Check:</h3>${['Ad doesn’t stand out', 'Ad isn’t relevant to the search', 'Offer isn’t interesting enough', 'Targeting is off'].map(function (x, i) { return html`<div key=${i} style="font-size:14px;padding:2px 0">☐ ${x}</div>`; })}</div>` : null}
          ${flags.cvr ? html`<div><h3 style="margin:0 0 6px;font-size:15px;color:var(--gold)">Conversion rate is under target. Check:</h3>${['Not enough social proof', 'CTA isn’t clear enough', 'Too much info too fast', 'Page is weak on mobile'].map(function (x, i) { return html`<div key=${i} style="font-size:14px;padding:2px 0">☐ ${x}</div>`; })}</div>` : null}
        </section>` : null}
      </div>`;
    }

    return html`<div style="display:flex;flex-direction:column;gap:18px">
      <div><h1 style="margin:0;font-family:Inter,system-ui,sans-serif;font-size:32px">Results</h1><p style="margin:6px 0 0;font-size:14px;color:var(--muted)">Targets come from the project math. Actuals come from the ad account.</p></div>
      <div style="display:flex;flex-wrap:wrap;gap:18px;align-items:flex-start">${listPane}<div style="flex:999 1 600px;min-width:0">${detail}</div></div>
    </div>`;
  };

  /* ---------- Battlefronts: the war map (parchment) ---------- */
  SR.Battlefronts = function (p) {
    var R = React, html = SR.html, useState = R.useState;
    var sl = useState('agency'), selId = sl[0], setSel = sl[1];
    var ck = useState(0), tick = ck[0], setTick = ck[1];
    var ly = useState('health'), layer = ly[0], setLayer = ly[1];
    var ms = useState(''), msDraft = ms[0], setMsDraft = ms[1];
    var qk = useState(''), quick = qk[0], setQuick = qk[1];
    var T0 = SR.TODAY, fronts = SR.fronts(p.clients), W = 1200, H = 720, cx = W / 2, cy = H / 2;
    var hash = function (s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967295; };
    var stats = function (f) {
      var ts = p.tasks.filter(function (t) { return t.clientId === f.id; }), open = ts.filter(function (t) { return !t.done; });
      var over = open.filter(function (t) { return SR.isLate(t, T0); }).length, done = ts.length - open.length;
      var health = !open.length ? 'calm' : over >= 3 || over / open.length > 0.4 ? 'red' : over ? 'amber' : 'green';
      return { total: ts.length, open: open.length, over: over, done: done, pct: ts.length ? Math.round(done / ts.length * 100) : 0, health: health, due: open.filter(function (t) { return t.date === T0; }).length };
    };
    var COL = { green: '#4E8F4A', amber: '#C98A1E', red: '#B5382E', calm: '#7B735F' }, INK = '#4B3A22', NAVY = '#16233B';
    var cl = p.clients, n = cl.length, pos = {};
    pos.agency = { x: cx, y: cy, r: 74 }; pos.sales = { x: W - 130, y: 110, r: 62 }; pos.marketing = { x: 130, y: 110, r: 62 };
    cl.forEach(function (c, i) {
      var ang = (i / Math.max(n, 1)) * Math.PI * 2 + Math.PI * 0.55 + (hash(c.id) - 0.5) * 0.25, ring = 235 + hash(c.id + 'r') * 70;
      pos[c.id] = { x: Math.max(80, Math.min(W - 80, cx + Math.cos(ang) * ring * 1.45)), y: Math.max(80, Math.min(H - 70, cy + Math.sin(ang) * ring * 0.95)), r: 40 + Math.min(22, (c.retainer || 0) / 100) };
    });
    var ids = Object.keys(pos), pinned = { agency: 1, sales: 1, marketing: 1 };
    for (var it = 0; it < 60; it++) ids.forEach(function (a) { ids.forEach(function (b) { if (a >= b) return; var A = pos[a], B = pos[b], dx = B.x - A.x, dy = (B.y - A.y) * 1.25, d = Math.sqrt(dx * dx + dy * dy) || 1, min = A.r + B.r + 46; if (d < min) { var f = (min - d) / 2, fx = dx / d * f, fy = dy / d * f / 1.25, fa = pinned[a] ? 0 : 1, fb = pinned[b] ? 0 : 1, t = fa + fb || 1; A.x -= fx * 2 * fa / t; A.y -= fy * 2 * fa / t; B.x += fx * 2 * fb / t; B.y += fy * 2 * fb / t; [A, B].forEach(function (q) { q.x = Math.max(90, Math.min(W - 90, q.x)); q.y = Math.max(80, Math.min(H - 70, q.y)); }); } }); });
    var blob = function (id, x, y, r) {
      var pts = [], k = 11; for (var i = 0; i < k; i++) { var a = i / k * Math.PI * 2, rr = r * (0.82 + hash(id + i) * 0.4); pts.push([x + Math.cos(a) * rr * 1.18, y + Math.sin(a) * rr * 0.92]); }
      var d = 'M' + ((pts[0][0] + pts[k - 1][0]) / 2).toFixed(1) + ',' + ((pts[0][1] + pts[k - 1][1]) / 2).toFixed(1);
      for (var j = 0; j < k; j++) { var a1 = pts[j], b1 = pts[(j + 1) % k]; d += ' Q' + a1[0].toFixed(1) + ',' + a1[1].toFixed(1) + ' ' + ((a1[0] + b1[0]) / 2).toFixed(1) + ',' + ((a1[1] + b1[1]) / 2).toFixed(1); }
      return d + 'Z';
    };
    var sel = fronts.filter(function (f) { return f.id === selId; })[0] || fronts[0], ss = stats(sel), plan = SR.warmap[sel.id] || {}, steps = plan.steps || [];
    var setPlan = function (o) { SR.warmap[sel.id] = Object.assign({}, SR.warmap[sel.id] || {}, o); setTick(tick + 1); };
    var dirs = [['push', 'Push'], ['hold', 'Hold'], ['fix', 'Fix first'], ['grow', 'Grow'], ['exit', 'Wind down']];
    var secured = function (f) { var st = (SR.warmap[f.id] || {}).steps || []; return st.length > 0 && st.every(function (x) { return x.done; }); };
    var totals = fronts.reduce(function (a, f) { var s = stats(f); a.open += s.open; a.over += s.over; a[s.health]++; if (secured(f)) a.sec++; if ((SR.warmap[f.id] || {}).target) a.set++; return a; }, { open: 0, over: 0, green: 0, amber: 0, red: 0, calm: 0, sec: 0, set: 0 });
    var mrr = cl.reduce(function (a, c) { return a + (c.retainer || 0); }, 0);
    var seltasks = p.tasks.filter(function (t) { return t.clientId === sel.id && !t.done; }).sort(function (a, b) { return String(a.date || '9999').localeCompare(String(b.date || '9999')); }).slice(0, 5);
    var isClient = cl.some(function (c) { return c.id === sel.id; });
    var addStep = function () { var t = msDraft.trim(); if (!t) return; setPlan({ steps: steps.concat([{ t: t, done: false }]) }); setMsDraft(''); };
    var tickStep = function (i) {
      var was = steps[i].done, next = steps.map(function (x, k) { return k === i ? { t: x.t, done: !x.done } : x; });
      setPlan({ steps: next });
      if (!was) { if (next.every(function (x) { return x.done; })) setTimeout(function () { SR.fx('Front secured', 'big'); SR.toast('Front secured: ' + sel.name); }, 250); }
    };
    /* the route from the selected front to its objective */
    var route = null;
    (function () {
      var A = pos[sel.id], best = null, bs = -1;
      [0, 30, -30, 60, -60, 90, -90, 120, -120, 150, -150, 180].forEach(function (deg) { [260, 340].forEach(function (L) { [0, 1, 2, 3, 4, 5, 6, 7].forEach(function (k) {
        var ang = (k * 45 + deg) * Math.PI / 180, fx = A.x + Math.cos(ang) * (L + A.r), fy = A.y + Math.sin(ang) * (L + A.r) * 0.75;
        if (fx < 130 || fx > W - 130 || fy < 120 || fy > H - 110) return;
        var md = 9999; ids.forEach(function (id) { if (id === sel.id) return; var q = pos[id], dd = Math.sqrt(Math.pow((fx - q.x) / 1.2, 2) + Math.pow(fy - q.y, 2)) - q.r; if (dd < md) md = dd; });
        var sc = md + L * 0.05; if (sc > bs) { bs = sc; best = { x: fx, y: fy }; } }); }); });
      var F = best || { x: Math.max(130, Math.min(W - 130, A.x + 200)), y: Math.max(120, Math.min(H - 110, A.y - 150)) }, dx = F.x - A.x, dy = F.y - A.y, d = Math.sqrt(dx * dx + dy * dy) || 1, ux = dx / d, uy = dy / d;
      var S = { x: A.x + ux * A.r * 0.5, y: A.y + uy * A.r * 0.5 }, C = { x: (S.x + F.x) / 2 - uy * 90, y: (S.y + F.y) / 2 + ux * 90 };
      var at = function (t) { var m = 1 - t; return { x: m * m * S.x + 2 * m * t * C.x + t * t * F.x, y: m * m * S.y + 2 * m * t * C.y + t * t * F.y }; };
      route = { S: S, C: C, F: F, at: at, d: 'M' + S.x.toFixed(1) + ',' + S.y.toFixed(1) + ' Q' + C.x.toFixed(1) + ',' + C.y.toFixed(1) + ' ' + F.x.toFixed(1) + ',' + F.y.toFixed(1) };
    })();
    var doneN = steps.filter(function (x) { return x.done; }).length, prog = steps.length ? doneN / steps.length : 0, me = route.at(Math.max(0.02, prog));
    var trees = []; for (var tI = 0; tI < 46; tI++) { var tx = 30 + hash('tx' + tI) * (W - 60), ty = 30 + hash('ty' + tI) * (H - 60), ok = true; ids.forEach(function (id) { var q = pos[id], ddx = (tx - q.x) / 1.2, ddy = (ty - q.y); if (Math.sqrt(ddx * ddx + ddy * ddy) < q.r + 26) ok = false; }); if (ok) trees.push([tx, ty]); }
    var peak = function (x, y, sz, k) { return html`<g key=${k} class="wm-mt"><path d=${'M' + (x - sz) + ',' + y + ' L' + x + ',' + (y - sz * 1.15) + ' L' + (x + sz) + ',' + y + 'Z'} /><path d=${'M' + x + ',' + (y - sz * 1.15) + ' L' + (x + sz) + ',' + y + ' L' + (x + sz * 0.1) + ',' + y + 'Z'} class="sh" /></g>`; };
    var lines = fronts.filter(function (f) { return f.id !== 'agency'; }).map(function (f) { var a = pos.agency, b = pos[f.id]; return html`<line key=${f.id} x1=${a.x} y1=${a.y} x2=${b.x} y2=${b.y} class="wm-supply" />`; });
    var pinVal = function (f, s) { return layer === 'money' ? (f.retainer ? '$' + (f.retainer >= 1000 ? (f.retainer / 1000).toFixed(1).replace('.0', '') + 'k' : f.retainer) : '-') : layer === 'late' ? s.over : s.open; };
    var pinCol = function (f, s) { return layer === 'money' ? (f.retainer ? '#4E8F4A' : '#7B735F') : layer === 'late' ? (s.over ? '#B5382E' : '#7B735F') : COL[s.health]; };
    var tcard = function (x, y, w, tag, txt, k, cls) { var tw = Math.max(w, Math.min(300, txt.length * 7.4 + 28)); return html`<g key=${k} class=${'wm-card ' + (cls || '')} transform=${'translate(' + x + ',' + y + ')'}><rect width=${tw} height="44" rx="5" /><text x="12" y="17" class="tg">${tag}</text><text x="12" y="34" class="tx">${txt.length > 40 ? txt.slice(0, 39) + '…' : txt}</text></g>`; };
    return html`<div class="wm" style="display:flex;flex-direction:column;gap:14px">
      <div style="display:flex;justify-content:space-between;align-items:flex-end;gap:12px;flex-wrap:wrap"><div><div style="font-size:13px;color:var(--muted)">All fronts of the business</div><h1 style="margin:0;font-family:Inter,system-ui,sans-serif;font-size:32px">Battlefronts</h1></div>
        <div class="viewsw" role="group" aria-label="Map layer">${[['health', 'Health'], ['money', 'Revenue'], ['late', 'Overdue']].map(function (v) { return html`<button key=${v[0]} type="button" aria-pressed=${layer === v[0] ? 'true' : 'false'} class=${layer === v[0] ? 'on' : ''} onClick=${function () { setLayer(v[0]); }}>${v[1]}</button>`; })}</div></div>
      <div class="wm-stats">${[['Fronts', fronts.length, ''], ['MRR', '$' + mrr.toLocaleString('en-US'), ''], ['Open tasks', totals.open, ''], ['Overdue', totals.over, totals.over ? 'red' : ''], ['Secured', totals.sec + '/' + fronts.length, 'green'], ['With an objective', totals.set + '/' + fronts.length, totals.set < fronts.length ? 'amber' : 'green']].map(function (c) { return html`<div key=${c[0]} class=${'wm-stat ' + c[2]}><b>${c[1]}</b><span>${c[0]}</span></div>`; })}</div>
      <div class="wm-wrap">
        <div class="wm-map"><svg viewBox=${'0 0 ' + W + ' ' + H} role="img" aria-label="Map of all battlefronts" preserveAspectRatio="xMidYMid meet">
          <defs><radialGradient id="wmp" cx="50%" cy="48%" r="75%"><stop offset="0%" stop-color="#F1E5C9" /><stop offset="70%" stop-color="#E8D8B5" /><stop offset="100%" stop-color="#D2BE93" /></radialGradient>
            <pattern id="wmg" width="80" height="80" patternUnits="userSpaceOnUse"><path d="M80 0H0V80" fill="none" class="wm-gl" /></pattern>
            <filter id="wmn"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="4" /><feColorMatrix values="0 0 0 0 .3  0 0 0 0 .22  0 0 0 0 .1  0 0 0 .09 0" /></filter></defs>
          <rect width=${W} height=${H} fill="url(#wmp)" /><rect width=${W} height=${H} fill="url(#wmg)" /><rect width=${W} height=${H} filter="url(#wmn)" />
          <path d=${'M0,' + (H * 0.36) + ' C220,' + (H * 0.28) + ' 330,' + (H * 0.5) + ' 560,' + (H * 0.44) + ' S900,' + (H * 0.62) + ' ' + W + ',' + (H * 0.55)} class="wm-river" />
          ${ids.map(function (id) { var q = pos[id]; return [1.9, 1.55, 1.25].map(function (m, k) { return html`<path key=${id + k} d=${blob(id + 'c' + k, q.x, q.y, q.r * m)} class="wm-contour" />`; }); })}
          ${trees.map(function (t, k) { return html`<g key=${'t' + k} class="wm-tree" transform=${'translate(' + t[0].toFixed(0) + ',' + t[1].toFixed(0) + ')'}><circle r="5" /><rect x="-0.8" y="4" width="1.6" height="4" /></g>`; })}
          ${lines}
          ${fronts.map(function (f) {
            var ps = pos[f.id], s = stats(f), on = f.id === sel.id, pl = SR.warmap[f.id] || {}, sec = secured(f), fog = !pl.target, dir = pl.dir, c = f.color || '#8F99AA';
            var peaks = Math.min(3, 1 + Math.floor(s.open / 20));
            return html`<g key=${f.id} class=${'wm-t' + (on ? ' on' : '') + (fog ? ' fog' : '')} tabindex="0" role="button" aria-label=${f.name + ', ' + s.open + ' open, ' + s.over + ' overdue' + (sec ? ', secured' : '')} onClick=${function () { setSel(f.id); }} onKeyDown=${function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); setSel(f.id); } }}>
              <path d=${blob(f.id, ps.x, ps.y, ps.r)} fill=${c} fill-opacity=".28" stroke=${on ? NAVY : INK} stroke-width=${on ? 3 : 1.4} stroke-dasharray=${fog ? '5 4' : ''} />
              ${[0, 1, 2].slice(0, peaks).map(function (k) { return peak(ps.x + (k - (peaks - 1) / 2) * 24, ps.y - ps.r * 0.28 - (k === 1 ? 8 : 0), 11 + (k === 1 ? 4 : 0), k); })}
              <circle cx=${ps.x} cy=${ps.y + 8} r=${14 + Math.min(6, String(pinVal(f, s)).length)} fill=${pinCol(f, s)} class="wm-pin" /><text x=${ps.x} y=${ps.y + 13} text-anchor="middle" class="wm-n">${pinVal(f, s)}</text>
              ${s.over && layer !== 'late' ? html`<g><circle cx=${ps.x + ps.r * 0.78} cy=${ps.y - ps.r * 0.5} r="11" fill=${COL.red} class="wm-pin" /><text x=${ps.x + ps.r * 0.78} y=${ps.y - ps.r * 0.5 + 4} text-anchor="middle" class="wm-n sm">${s.over}</text></g>` : null}
              ${sec ? html`<g transform=${'translate(' + (ps.x - ps.r * 0.8) + ',' + (ps.y - ps.r * 0.6) + ')'}><path d="M0 14V-14" stroke=${INK} stroke-width="2" /><path d="M0 -14 L22 -8 L0 -2Z" fill="#C98A1E" stroke=${INK} /></g>` : null}
              <text x=${ps.x} y=${ps.y + ps.r + 22} text-anchor="middle" class="wm-lbl">${f.name.length > 22 ? f.name.slice(0, 21) + '…' : f.name}</text>
              ${dir || fog ? html`<text x=${ps.x} y=${ps.y + ps.r + 37} text-anchor="middle" class=${'wm-dir' + (fog && !dir ? ' q' : '')}>${dir ? (dirs.filter(function (d) { return d[0] === dir; })[0] || ['', ''])[1].toUpperCase() : 'SET AN OBJECTIVE'}</text>` : null}
            </g>`; })}
          <g class="wm-route">
            <path d=${route.d} class="wm-rt-halo" /><path d=${route.d} class="wm-rt" />
            ${steps.map(function (st, i) { var q = route.at((i + 1) / (steps.length + 1)); return html`<g key=${'s' + i} class=${'wm-ms' + (st.done ? ' done' : '')} transform=${'translate(' + q.x.toFixed(1) + ',' + q.y.toFixed(1) + ')'}><circle r="8" /><text y="-14" text-anchor="middle">${st.t.length > 24 ? st.t.slice(0, 23) + '…' : st.t}</text></g>`; })}
            <g transform=${'translate(' + route.F.x.toFixed(1) + ',' + route.F.y.toFixed(1) + ')'}><circle r="15" class="wm-goalglow" /><circle r="6" class="wm-goal" /><path d="M0 -4 V-38" stroke=${NAVY} stroke-width="2.5" /><path d="M0 -38 L26 -31 L0 -24Z" fill=${doneN && doneN === steps.length ? '#4E8F4A' : '#C98A1E'} stroke=${NAVY} /></g>
            <circle cx=${me.x} cy=${me.y} r="10" class="wm-me" /><circle cx=${me.x} cy=${me.y} r="4.5" fill="#C98A1E" />
          </g>
          ${tcard(Math.max(8, Math.min(W - 260, route.S.x - 30)), (route.S.y > H - 210 ? route.S.y - 120 : route.S.y + 30), 150, 'YOU ARE HERE', plan.here || 'Write where this front stands', 'h', 'here')}
          ${tcard(Math.max(8, Math.min(W - 290, route.F.x - 130)), Math.max(8, route.F.y - 92), 190, 'OBJECTIVE', plan.target || 'Set an objective', 'o', 'obj')}
          <g transform=${'translate(' + (W - 80) + ',' + (H - 84) + ')'} class="wm-comp"><circle r="30" fill="none" /><path d="M0 -26 L6 0 L0 26 L-6 0Z" /><path d="M-26 0 L0 -6 L26 0 L0 6Z" opacity=".5" /><text y="-35" text-anchor="middle">N</text></g>
          <rect x="5" y="5" width=${W - 10} height=${H - 10} class="wm-frame" />
        </svg>
        <div class="wm-key"><span><i style="background:#4E8F4A"></i>Holding</span><span><i style="background:#C98A1E"></i>Overdue work</span><span><i style="background:#B5382E"></i>Losing ground</span><span><i style="background:#7B735F"></i>Quiet</span><span>Dashed outline = no objective yet. Flag = secured.</span></div></div>
        <aside class="wm-side" aria-label=${sel.name}>
          <div style="display:flex;align-items:center;gap:10px"><span style=${'width:12px;height:12px;border-radius:3px;background:' + (sel.color || '#8F99AA')}></span><h2 style="margin:0;font-size:20px;font-family:Inter,system-ui,sans-serif;flex:1">${sel.name}</h2>${secured(sel) ? html`<span class="wm-seal">SECURED</span>` : null}</div>
          <div class="wm-kv"><div><b>${ss.open}</b><span>open</span></div><div class=${ss.over ? 'bad' : ''}><b>${ss.over}</b><span>overdue</span></div><div><b>${ss.due}</b><span>today</span></div><div><b>${ss.pct}%</b><span>done</span></div></div>
          ${isClient && sel.retainer ? html`<div class="wm-line">$${sel.retainer}/month${sel.owner ? ' · ' + sel.owner : ''}${sel.region ? ' · ' + sel.region : ''}</div>` : null}
          <label class="wm-f">Direction<div class="wm-dirs">${dirs.map(function (d) { return html`<button key=${d[0]} type="button" aria-pressed=${plan.dir === d[0] ? 'true' : 'false'} class=${plan.dir === d[0] ? 'on' : ''} onClick=${function () { setPlan({ dir: plan.dir === d[0] ? '' : d[0] }); }}>${d[1]}</button>`; })}</div></label>
          <label class="wm-f">You are here<input class="cal-in" type="text" placeholder="e.g. Ads, but no steady leads" value=${plan.here || ''} onChange=${function (e) { setPlan({ here: e.target.value }); }} /></label>
          <label class="wm-f">Objective<input class="cal-in" type="text" placeholder="e.g. 30 qualified leads a month" value=${plan.target || ''} onChange=${function (e) { setPlan({ target: e.target.value }); }} /></label>
          <label class="wm-f">Reach it by<input class="cal-in" type="date" value=${plan.by || ''} onChange=${function (e) { setPlan({ by: e.target.value }); }} /></label>
          <div class="wm-f"><span>Route · ${doneN}/${steps.length} waypoints</span>
            ${steps.map(function (st, i) { return html`<div key=${i} class=${'wm-step' + (st.done ? ' done' : '')}><input type="checkbox" checked=${st.done} aria-label=${'Waypoint ' + st.t} onChange=${function () { tickStep(i); }} /><span>${st.t}</span><button type="button" aria-label="Remove waypoint" onClick=${function () { setPlan({ steps: steps.filter(function (x, k) { return k !== i; }) }); }}>×</button></div>`; })}
            <input class="cal-in" type="text" placeholder="+ Add a waypoint, press Enter" value=${msDraft} onChange=${function (e) { setMsDraft(e.target.value); }} onKeyDown=${function (e) { if (e.key === 'Enter') { e.preventDefault(); addStep(); } }} style="margin:0;font-weight:400" /></div>
          <label class="wm-f">Notes<textarea class="cal-in" rows="3" placeholder="Plan, risks, who does what" value=${plan.note || ''} onChange=${function (e) { setPlan({ note: e.target.value }); }} style="resize:vertical;margin:0;font-weight:400"></textarea></label>
          <div class="wm-f"><span>Next up</span>${seltasks.length ? seltasks.map(function (t) { return html`<div key=${t.id} class="wm-task"><span class=${t.date && SR.dueDay(t) < T0 ? 'bad' : ''}>${t.date ? SR.fmtDeadline(t.date) : 'No date'}</span>${t.name}</div>`; }) : html`<div class="wm-line">Nothing open.</div>`}
            <input class="cal-in" type="text" placeholder=${'+ Task for ' + sel.name + ', press Enter'} value=${quick} onChange=${function (e) { setQuick(e.target.value); }} onKeyDown=${function (e) { if (e.key === 'Enter' && quick.trim()) { e.preventDefault(); p.onQuick(sel.id, quick.trim()); setQuick(''); } }} style="margin:6px 0 0;font-weight:400" /></div>
          ${isClient ? html`<button type="button" class="ar-go" onClick=${function () { p.onOpenClient(sel.id); }}>Open ${sel.name}</button>` : sel.id === 'sales' ? html`<button type="button" class="ar-go" onClick=${function () { p.onGo('sales'); }}>Open Sales</button>` : null}
        </aside>
      </div>
    </div>`;
  };

  /* ===== Finance: spend, pots, money in (Wise CSV import) ===== */
  SR.fin = SR.fin || {};
  (function () {
    var pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var fm = function (v) { v = Number(v) || 0; return (v < 0 ? '-' : '') + '$' + Math.abs(v).toLocaleString('en-US', { minimumFractionDigits: v % 1 ? 2 : 0, maximumFractionDigits: 2 }); };
    var MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var MS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var mlabel = function (mo) { return MN[+mo.slice(5, 7) - 1] + ' ' + mo.slice(0, 4); };
    var dlabel = function (d) { return d ? MS[+d.slice(5, 7) - 1] + ' ' + (+d.slice(8, 10)) : ''; };
    var shift = function (mo, n) { var y = +mo.slice(0, 4), m = +mo.slice(5, 7) - 1 + n; y += Math.floor(m / 12); m = ((m % 12) + 12) % 12; return y + '-' + pad(m + 1); };
    var CATS = [['Sales tools', 'target', ''], ['Outreach', 'mail', 'b'], ['Calling', 'phone', 'o'], ['Website', 'web', 'n'], ['Equipment', 'laptop', 'n'], ['Other', 'coins', 'n']];
    /* 1107d: own duotone icon set for Finance (stroke plus a soft fill layer) */
    var FI = {target:'<circle fill="currentColor" stroke="none" opacity=".22" cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="8.5"/><circle cx="12" cy="12" r="4.5"/><path d="M12 12l6.5-6.5M16 5.5h2.5V8"/>',mail:'<rect fill="currentColor" stroke="none" opacity=".22" x="3" y="5.5" width="18" height="13" rx="2.5"/><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="m3.5 7 8.5 6 8.5-6"/>',phone:'<path fill="currentColor" stroke="none" opacity=".22" d="M6.2 3.5h2.6l1.6 4.2-2 1.3a10.5 10.5 0 0 0 5.6 5.6l1.3-2 4.2 1.6v2.6a2 2 0 0 1-2 2A15.4 15.4 0 0 1 4.2 5.5a2 2 0 0 1 2-2Z"/><path d="M6.2 3.5h2.6l1.6 4.2-2 1.3a10.5 10.5 0 0 0 5.6 5.6l1.3-2 4.2 1.6v2.6a2 2 0 0 1-2 2A15.4 15.4 0 0 1 4.2 5.5a2 2 0 0 1 2-2Z"/><path d="M15 3.5a5.5 5.5 0 0 1 5.5 5.5M15 7a2 2 0 0 1 2 2"/>',web:'<rect fill="currentColor" stroke="none" opacity=".22" x="3" y="4.5" width="18" height="15" rx="2.5"/><rect x="3" y="4.5" width="18" height="15" rx="2.5"/><path d="M3 9h18M6 6.8h.01M8.5 6.8h.01M7 13h5M7 16h8"/>',laptop:'<rect fill="currentColor" stroke="none" opacity=".22" x="5" y="5" width="14" height="10" rx="1.8"/><rect x="5" y="5" width="14" height="10" rx="1.8"/><path d="M2.5 18.5h19"/>',coins:'<ellipse fill="currentColor" stroke="none" opacity=".22" cx="10" cy="7" rx="6" ry="2.5"/><ellipse cx="10" cy="7" rx="6" ry="2.5"/><path d="M4 7v4c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V7M4 11v4c0 1.4 2.7 2.5 6 2.5 1 0 2-.1 2.8-.3"/><circle cx="17.5" cy="16.5" r="3.5"/>',receipt:'<path fill="currentColor" stroke="none" opacity=".22" d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21Z"/><path d="M6 3h12v18l-2-1.4-2 1.4-2-1.4-2 1.4-2-1.4L6 21Z"/><path d="M9 8h6M9 12h6M9 16h3"/>',shield:'<path fill="currentColor" stroke="none" opacity=".22" d="M12 3 5 6v5.5c0 4.3 2.9 7.8 7 9.5 4.1-1.7 7-5.2 7-9.5V6Z"/><path d="M12 3 5 6v5.5c0 4.3 2.9 7.8 7 9.5 4.1-1.7 7-5.2 7-9.5V6Z"/><path d="m9 12 2.2 2.2L15.2 10"/>',stack:'<path fill="currentColor" stroke="none" opacity=".22" d="m12 3.5 9 4.5-9 4.5L3 8Z"/><path d="m12 3.5 9 4.5-9 4.5L3 8Z"/><path d="m3 12 9 4.5 9-4.5M3 16l9 4.5 9-4.5"/>',wallet:'<path fill="currentColor" stroke="none" opacity=".22" d="M4 7.5h15.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 4 18.5Z"/><path d="M4 7.5h15.5A1.5 1.5 0 0 1 21 9v9.5a1.5 1.5 0 0 1-1.5 1.5h-14A1.5 1.5 0 0 1 4 18.5V6a2 2 0 0 1 2-2h11"/><path d="M16.5 13.8h.01"/>',piggy:'<path fill="currentColor" stroke="none" opacity=".22" d="M5 11.5a7 6 0 0 1 12.6-3.4L20 7.5v4l1 .5v3l-2 .5a7 6 0 0 1-2.5 2.6V20h-3v-1.2a8 8 0 0 1-3 0V20h-3v-2a6 6 0 0 1-2.5-6.5Z"/><path d="M5 11.5a7 6 0 0 1 12.6-3.4L20 7.5v4l1 .5v3l-2 .5a7 6 0 0 1-2.5 2.6V20h-3v-1.2a8 8 0 0 1-3 0V20h-3v-2a6 6 0 0 1-2.5-6.5Z"/><path d="M10 7.2h3.5M16 11h.01"/>',mega:'<path fill="currentColor" stroke="none" opacity=".22" d="M4 10v4h3l8 4.5V5.5L7 10Z"/><path d="M4 10v4h3l8 4.5V5.5L7 10Z"/><path d="M7 14l1.2 5H10M18.5 9.5a3 3 0 0 1 0 5"/>',plane:'<path fill="currentColor" stroke="none" opacity=".22" d="M21 4 3 11l7 2.5L12.5 21Z"/><path d="M21 4 3 11l7 2.5L12.5 21Z"/><path d="M10 13.5 21 4"/>',in:'<path fill="currentColor" stroke="none" opacity=".22" d="M4 14h4l1.5 2.5h5L16 14h4v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><path d="M4 14h4l1.5 2.5h5L16 14h4M4 14v4a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-4M12 3.5v8M8.5 8l3.5 3.5L15.5 8"/>',out:'<rect fill="currentColor" stroke="none" opacity=".22" x="3" y="5.5" width="18" height="13" rx="2.5"/><rect x="3" y="5.5" width="18" height="13" rx="2.5"/><path d="M3 10h18M7 15h3"/>',pro:'<path fill="currentColor" stroke="none" opacity=".22" d="M3.5 20V17.5L9 12l3.5 3.5 8-8V20Z"/><path d="M3.5 17.5 9 12l3.5 3.5 8-8"/><path d="M15 7.5h5.5V13"/>'};
    var fiSvg = function (k, sz) { return SR.SfIcon(FI[k] ? k : 'coins', sz || 18); }; /* 1107k: same SF style set as the menu */
    var potIc = function (pt) { var n = String(pt.name || '').toLowerCase();
      if (/tax|vat|mva|invoice/.test(n)) return 'receipt'; if (/buffer|emergenc|safety|reserve/.test(n)) return 'shield'; if (/tool|software|saas|app/.test(n)) return 'stack';
      if (/salar|wage|pay|owner/.test(n)) return 'wallet'; if (/sav|goal|fund/.test(n)) return 'piggy'; if (/market|ads|advert/.test(n)) return 'mega'; if (/travel|trip/.test(n)) return 'plane';
      return ({ doc: 'receipt', shield: 'shield', layers: 'stack' })[pt.icon] || 'coins'; };
    var catOf = function (n) { for (var i = 0; i < CATS.length; i++) if (CATS[i][0] === n) return CATS[i]; return CATS[5]; };
    var SPLITC = ['#3B6FD4', '#6FBF3B', '#C77700', '#8B5CF6', '#0891B2', '#9AA3B2'];

    var ensure = function () {
      var F = SR.fin;
      F.spends = F.spends || []; F.income = F.income || []; F.seq = F.seq || 1;
      if (!F.pots) F.pots = [
        { id: 'p1', name: 'Tax and VAT', icon: 'doc', goal: 0, bal: 0, rt: 'none', rv: 0 },
        { id: 'p2', name: 'Buffer', icon: 'shield', goal: 0, bal: 0, rt: 'none', rv: 0 },
        { id: 'p3', name: 'Tools and software', icon: 'layers', goal: 0, bal: 0, rt: 'none', rv: 0 }
      ];
      return F;
    };
    var chargesIn = function (s, mo) {
      var y = +mo.slice(0, 4), m = +mo.slice(5, 7), last = new Date(y, m, 0).getDate(), first = mo + '-01', out = [];
      var st = s.start || first;
      if (s.kind === 'one') return st.slice(0, 7) === mo ? [st] : [];
      if (s.every === 'week') { var dw = new Date(st + 'T12:00:00').getDay(); for (var d = 1; d <= last; d++) { var dt = mo + '-' + pad(d); if (dt >= st && new Date(dt + 'T12:00:00').getDay() === dw) out.push(dt); } }
      else if (s.every === 'year') { if (+st.slice(5, 7) === m && st.slice(0, 7) <= mo) out.push(mo + '-' + pad(Math.min(+st.slice(8, 10), last))); }
      else if (st.slice(0, 7) <= mo) out.push(mo + '-' + pad(Math.min(+st.slice(8, 10) || 1, last)));
      return out.filter(function (d) { return !s.end || d <= s.end; });
    };
    var monthlyCost = function (s) { var a = Number(s.amt) || 0; return s.every === 'year' ? a / 12 : s.every === 'week' ? a * 52 / 12 : a; };
    var nextCharge = function (s, today) {
      if (s.kind === 'one') return s.start >= today ? s.start : '';
      var mo = today.slice(0, 7);
      for (var i = 0; i < 14; i++) { var ds = chargesIn(s, shift(mo, i)).filter(function (d) { return d >= today; }); if (ds.length) return ds[0]; }
      return '';
    };
    var setAside = function (pt, inc) { return pt.rt === 'pct' ? inc * (Number(pt.rv) || 0) / 100 : pt.rt === 'fix' ? (Number(pt.rv) || 0) : 0; };
    var parseCsv = function (txt) {
      var rows = [], row = [], cur = '', q = false, i, c;
      txt = String(txt || '').replace(/^﻿/, '');
      for (i = 0; i < txt.length; i++) {
        c = txt[i];
        if (q) { if (c === '"') { if (txt[i + 1] === '"') { cur += '"'; i++; } else q = false; } else cur += c; }
        else if (c === '"') q = true;
        else if (c === ',') { row.push(cur); cur = ''; }
        else if (c === '\n' || c === '\r') { if (c === '\r' && txt[i + 1] === '\n') i++; row.push(cur); cur = ''; if (row.some(function (x) { return x !== ''; })) rows.push(row); row = []; }
        else cur += c;
      }
      row.push(cur); if (row.some(function (x) { return x !== ''; })) rows.push(row);
      return rows;
    };
    var wiseDate = function (s) {
      s = String(s || '').trim().slice(0, 10);
      var m = s.match(/^(\d{1,2})[-\/.](\d{1,2})[-\/.](\d{4})$/); if (m) return m[3] + '-' + pad(+m[2]) + '-' + pad(+m[1]);
      m = s.match(/^(\d{4})-(\d{2})-(\d{2})$/); return m ? s : '';
    };
    var parseWise = function (txt, clients, have) {
      var rows = parseCsv(txt); if (rows.length < 2) return { rows: [], err: 'No rows found. Paste or choose a Wise statement CSV.' };
      var H = rows[0].map(function (h) { return String(h).trim().toLowerCase(); });
      var col = function () { for (var a = 0; a < arguments.length; a++) { var k = H.indexOf(arguments[a]); if (k >= 0) return k; } return -1; };
      var ci = { id: col('transferwise id', 'id', 'wise id'), date: col('date', 'date time', 'created on', 'finished on'), amt: col('amount'), cur: col('currency'), desc: col('description'), ref: col('payment reference', 'reference'), payer: col('payer name', 'sender name', 'payee name', 'merchant') };
      if (ci.date < 0 || ci.amt < 0) return { rows: [], err: 'Could not find the Date and Amount columns. Use the CSV from Wise, Statements.' };
      var out = [];
      rows.slice(1).forEach(function (r) {
        var amt = parseFloat(String(r[ci.amt] || '').replace(/[^0-9.\-]/g, '')); if (!(amt > 0)) return;
        var d = wiseDate(r[ci.date]); if (!d) return;
        var wid = ci.id >= 0 ? String(r[ci.id] || '').trim() : '';
        var payer = ci.payer >= 0 ? r[ci.payer] || '' : '', desc = ci.desc >= 0 ? r[ci.desc] || '' : '', ref = ci.ref >= 0 ? r[ci.ref] || '' : '';
        var hay = (payer + ' ' + desc + ' ' + ref).toLowerCase(), cid = '';
        clients.forEach(function (c) { if (cid) return; var nm = String(c.name || '').toLowerCase(); var w = nm.split(/\s+/)[0]; if (nm && (hay.indexOf(nm) >= 0 || (w.length >= 4 && hay.indexOf(w) >= 0))) cid = c.id; });
        out.push({ wid: wid || ('csv:' + d + ':' + amt + ':' + (payer || desc).slice(0, 20)), date: d, amt: amt, cur: ci.cur >= 0 ? String(r[ci.cur] || '').trim() : '', client: cid, note: (payer || desc || ref).slice(0, 80), dup: !!have[wid || ('csv:' + d + ':' + amt + ':' + (payer || desc).slice(0, 20))] });
      });
      return { rows: out, err: out.length ? '' : 'No incoming payments found in this file.' };
    };

    var inp = 'width:100%;box-sizing:border-box;min-height:38px;padding:0 10px;border:1px solid var(--border);border-radius:7px;background:var(--card);color:var(--text);font-family:inherit;font-size:14px';
    var lab = 'display:block;font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--muted);margin-bottom:5px';

    /* revenue: money in per month against the year before. Hover, touch or arrow keys show 1 month, a click opens it on the page (p.onPick) */
    var RevCard = function (p) {
      var hs = useState(-1), hi = hs[0], setHi = hs[1], D = p.data, yr = +D[0].m.slice(0, 4), cls = (p.cls || 'fin-card') + ' rvc';
      var n = D.filter(function (d) { return d.cur != null; }).length, live = D.slice(0, n), hasPrev = D.some(function (d) { return d.prev > 0; });
      var sum = function (k) { return live.reduce(function (t, d) { return t + d[k]; }, 0); };
      var pk = hi > -1 && hi < n ? D[hi] : null, now = pk ? pk.cur : sum('cur'), was = pk ? pk.prev : sum('prev');
      var full = function (m) { return new Date(m + '-15T12:00:00').toLocaleDateString('en-GB', { month: 'long' }); };
      var part = n < 12 || D[11].m === (SR.TODAY || '').slice(0, 7);
      if (!D.some(function (d) { return d.cur > 0 || d.prev > 0; })) return html`<div class=${cls}><div class="fn-ch"><b>Revenue</b></div><div class="fn-empty">No money in for ${yr} or ${yr - 1} yet. Paid invoices show here by themselves.</div></div>`;
      return html`<div class=${cls}>
        ${SR.chartHead({ l: pk ? full(pk.m) + ' ' + yr : 'Revenue ' + yr + (part ? ' so far' : ''), v: html`<${SR.Odo} text=${fm(Math.round(now))} />`, ch: was > 0 ? Math.round((now - was) / was * 1000) / 10 : null,
          sub: was > 0 ? fm(Math.round(was)) + (pk ? ' a year earlier' : part ? ' in the same months of ' + (yr - 1) : ' in ' + (yr - 1)) : 'Nothing logged for ' + (pk ? full(pk.m) + ' ' : part && hasPrev ? 'the same months of ' : '') + (yr - 1),
          right: html`<div class="rvc-lg"><span><i></i>${yr}</span>${hasPrev ? html`<span><i class="p"></i>${yr - 1}</span>` : null}</div>` })}
        <${SR.Lines} n=${12} live=${n} k=${yr} hi=${hi} setHi=${setHi} start=${D.map(function (d) { return d.m; }).indexOf(p.mo)} label=${'Revenue per month in ' + yr + '. Use the arrow keys to read each month' + (p.onPick ? ', Enter to open it.' : '.')}
          series=${[{ id: 'cur', v: D.map(function (d) { return d.cur; }), col: '#3FB07A' }].concat(hasPrev ? [{ id: 'prev', v: D.map(function (d) { return d.prev; }), col: 'var(--muted)', quiet: true }] : [])}
          xl=${function (W) { return D.map(function (d, i) { return { i: i, l: full(d.m).slice(0, 3), on: d.m === p.mo }; }).filter(function (x) { return W >= 560 || x.i % 2 === 0; }); }}
          fy=${function (v) { return '$' + (v >= 1000 ? Math.round(v / 100) / 10 + 'k' : Math.round(v)); }} onPick=${p.onPick && function (i) { p.onPick(D[i].m); }} />
      </div>`;
    };
    /* client billing with an amount and a date: { c, q, d } */
    var billing = function (clients) {
      var out = [];
      clients.forEach(function (c) {
        var A = SR.acct && SR.acct[c.id]; if (!A || !Array.isArray(A.payments)) return;
        var su = A.plan === 'setup', list = A.payments.filter(function (q) { return su ? q.setup : !q.setup; });
        if (su && !list.length && +A.setup > 0 && A.start) list = [{ id: 'su', date: A.start, amount: +A.setup, note: 'Set-up, one-off', paid: !!A.setupPaid }];
        list.forEach(function (q) { var d = String(q.date || '').slice(0, 10); if (+q.amount > 0 && d) out.push({ c: c, q: q, d: d }); });
      });
      return out;
    };
    /* every payment of a month: manual and Wise ones (x), plus client billing (q) that is not the same payment */
    var rowsIn = function (m, clients, pays) {
      var bill = pays.filter(function (B) { return B.d.slice(0, 7) === m; }), used = {};
      var out = SR.fin.income.filter(function (x) { return x.date && x.date.slice(0, 7) === m; }).map(function (x) {
        for (var i = 0; i < bill.length; i++) { var B = bill[i]; if (!used[i] && B.q.paid && B.c.id === x.client && Math.abs((+B.q.amount || 0) - (+x.amt || 0)) < 1) { used[i] = 1; break; } }
        var c = clients.filter(function (c) { return c.id === x.client; })[0];
        return { k: 'i' + x.id, d: x.date, c: c, n: c ? c.name : 'Other', a: +x.amt || 0, st: 'Paid', sub: x.note || (x.wid ? 'Wise' : ''), x: x };
      });
      bill.forEach(function (B, i) { if (!used[i]) out.push({ k: 'b' + B.c.id + B.q.id, d: B.d, c: B.c, n: B.c.name, a: +B.q.amount || 0, st: B.q.paid ? 'Paid' : B.d < SR.TODAY ? 'Overdue' : 'Due', sub: B.q.note || '', bill: true }); });
      return out;
    };
    var revYear = function (yr, clients, pays) {
      var paid = function (m) { return rowsIn(m, clients, pays).reduce(function (t, r) { return t + (r.st === 'Paid' ? r.a : 0); }, 0); }, out = [];
      for (var i = 1; i <= 12; i++) { var m = yr + '-' + pad(i); out.push({ m: m, cur: m > SR.TODAY.slice(0, 7) ? null : paid(m), prev: paid((yr - 1) + '-' + pad(i)) }); }
      return out;
    };
    /* the same card inside Sales > Revenue (another document, so it borrows the chart styles from here). Only for people who may see Finance */
    var revRoot = null, revEl = null;
    SR.revIn = function (el) {
      if (el && !SR.can(SR._me, 'finance')) el = null;
      if (revRoot && revEl !== el) { var old = revRoot; revRoot = revEl = null; setTimeout(function () { old.unmount(); }, 0); }
      if (!el) return;
      var doc = el.ownerDocument, m = SR.TODAY.slice(0, 7), cl = SR._clients || [];
      if (!doc.getElementById('sr-chart-css')) {
        var RX = /^\.(rvc|odo|hr-(gl|ax|cx|dot)|fn-(st|l|ch|empty))\b/, css = '';
        var take = function (r) { if (r.selectorText) return RX.test(r.selectorText) ? r.cssText : ''; if (r.type === 7) return r.name === 'rvcIn' ? r.cssText : ''; if (!r.media) return ''; var t = [].map.call(r.cssRules, take).join(''); return t ? '@media ' + r.media.mediaText + '{' + t + '}' : ''; };
        [].forEach.call(document.styleSheets, function (sh) { if (/styles\.css/.test(sh.href || '')) css += [].map.call(sh.cssRules, take).join('\n'); });
        var tag = doc.createElement('style'); tag.id = 'sr-chart-css'; tag.textContent = css; doc.head.appendChild(tag);
      }
      if (!revRoot) { revRoot = ReactDOM.createRoot(el); revEl = el; }
      ensure(); revRoot.render(html`<${RevCard} cls="rv-card" data=${revYear(+m.slice(0, 4), cl, billing(cl))} mo=${m} fm=${fm} />`);
    };

    SR.Finance = function (p) {
      var F = ensure(), clients = p.clients || [];
      var st = useState(0), setTick = st[1], tick = st[0];
      var bump = function () { setTick(function (x) { return x + 1; }); };
      var today = SR.TODAY || new Date().toISOString().slice(0, 10);
      var ms = useState(today.slice(0, 7)), mo = ms[0], setMo = ms[1];
      var hvS = useState(-1), hv = hvS[0], setHv = hvS[1];
      var mdS = useState(null), md = mdS[0], setMd = mdS[1];
      var close = function () { setMd(null); };
      var cname = function (id) { for (var i = 0; i < clients.length; i++) if (clients[i].id === id) return clients[i].name; return ''; };
      var nid = function (pre) { F.seq = (F.seq || 1) + 1; return pre + F.seq + Math.random().toString(36).slice(2, 5); };

      var inc = F.income.filter(function (x) { return x.date && x.date.slice(0, 7) === mo; });
      var moneyIn = inc.reduce(function (a, x) { return a + (Number(x.amt) || 0); }, 0);
      var lines = []; F.spends.forEach(function (s) { chargesIn(s, mo).forEach(function (d) { lines.push({ s: s, d: d }); }); });
      var spendTot = lines.reduce(function (a, l) { return a + (Number(l.s.amt) || 0); }, 0);
      var aside = F.pots.reduce(function (a, pt) { return a + setAside(pt, moneyIn); }, 0);
      var free = moneyIn - spendTot - aside;
      var recs = F.spends.filter(function (s) { return s.kind !== 'one'; });
      var subTot = recs.reduce(function (a, s) { return a + monthlyCost(s); }, 0);
      var potsHeld = F.pots.reduce(function (a, pt) { return a + (Number(pt.bal) || 0); }, 0);
      var shown = F.spends;
      var byClient = {}; inc.forEach(function (x) { var k = x.client || ''; byClient[k] = (byClient[k] || 0) + (Number(x.amt) || 0); });
      var clientRows = Object.keys(byClient).map(function (k) { return { k: k, n: k ? cname(k) || 'Client' : 'Other', v: byClient[k] }; }).sort(function (a, b) { return b.v - a.v; });
      var where = recs.map(function (s) { return { n: s.name, v: monthlyCost(s) }; }).sort(function (a, b) { return b.v - a.v; });
      if (where.length > 5) { var rest = where.slice(5).reduce(function (a, x) { return a + x.v; }, 0); where = where.slice(0, 5); where.push({ n: 'Other', v: rest }); }
      var whereTot = where.reduce(function (a, x) { return a + x.v; }, 0);

      var ic = function (name, cls) { return html`<span class=${'fin-ic' + (cls ? ' ' + cls : '')}>${FI[name] ? fiSvg(name, 18) : SR.Icon(name, 18)}</span>`; };
      var PLUS = html`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5.5v13M5.5 12h13"/></svg>`;
      var btn = function (label, fn, primary) { return html`<button type="button" class=${'fin-btn' + (primary ? ' pri' : '')} onClick=${fn}>${label}</button>`; };

      /* ---- modals ---- */
      var Modal = function (title, body, foot) {
        return html`<div class="fin-scrim" onMouseDown=${function (e) { if (e.target === e.currentTarget) close(); }}><div class="fin-mod" role="dialog" aria-label=${title}>
          <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:14px"><b style="font-size:17px">${title}</b><button type="button" class="fin-x" aria-label="Close" onClick=${close}>${SR.Icon('close', 15)}</button></div>
          ${body}<div style="display:flex;justify-content:flex-end;gap:8px;margin-top:18px;align-items:center">${foot}</div></div></div>`;
      };
      var setM = function (k, v) { setMd(function (o) { var n = Object.assign({}, o); n.f = Object.assign({}, o.f); n.f[k] = v; return n; }); };
      var field = function (label, node) { return html`<div style="margin-bottom:12px"><label style=${lab}>${label}</label>${node}</div>`; };
      var delBtn = function (what, fn) { return md.ask ? html`<button type="button" class="fin-btn dng" onClick=${fn}>Yes, delete</button>` : html`<button type="button" class="fin-btn" style="margin-right:auto" onClick=${function () { setMd(function (o) { return Object.assign({}, o, { ask: true }); }); }}>${'Delete ' + what}</button>`; };

      var modal = null;
      if (md && md.t === 'spend') {
        var f = md.f, rec = f.kind !== 'one';
        var saveSp = function () {
          var amt = parseFloat(f.amt); if (!String(f.name || '').trim() || !(amt > 0)) { SR.toast && SR.toast('Add a name and an amount'); return; }
          var o = { id: f.id || nid('s'), name: String(f.name).trim(), amt: amt, kind: rec ? 'rec' : 'one', every: rec ? (f.every || 'month') : '', start: f.start || today, cat: f.cat || 'Other', pot: f.pot || '', note: f.note || '', end: f.end || '' };
          if (f.id) F.spends = F.spends.map(function (x) { return x.id === f.id ? o : x; }); else F.spends = F.spends.concat([o]);
          close(); bump();
        };
        var delSp = function () { var old = F.spends; SR.fold('.fn-r[data-fid="' + CSS.escape(f.id) + '"]', function () { F.spends = old.filter(function (x) { return x.id !== f.id; }); close(); bump(); }); SR.toast && SR.toast('Spend deleted', function () { F.spends = old; bump(); }); };
        var prev = []; if (rec && parseFloat(f.amt) > 0) { var tmp = { kind: 'rec', every: f.every || 'month', start: f.start || today, amt: parseFloat(f.amt), end: f.end || '' }; for (var pm = 0; pm < 14 && prev.length < 3; pm++) chargesIn(tmp, shift(today.slice(0, 7), pm)).forEach(function (d) { if (d >= today && prev.length < 3) prev.push(d); }); }
        modal = Modal(f.id ? 'Edit spend' : 'Add spend', html`<div>
          <div class="fin-seg" style="margin-bottom:14px"><button type="button" class=${rec ? 'on' : ''} onClick=${function () { setM('kind', 'rec'); }}>Recurring subscription</button><button type="button" class=${!rec ? 'on' : ''} onClick=${function () { setM('kind', 'one'); }}>One-off payment</button></div>
          <div class="fin-g2">${field('Name', html`<input style=${inp} placeholder="Apollo" value=${f.name || ''} onInput=${function (e) { setM('name', e.target.value); }} autofocus />`)}${field('Amount ($)', html`<input style=${inp} type="number" min="0" step="0.01" placeholder="99" value=${f.amt == null ? '' : f.amt} onInput=${function (e) { setM('amt', e.target.value); }} />`)}</div>
          <div class="fin-g2">${rec ? field('Repeats', html`<${SR.Select} cls="fin-sel" value=${f.every || 'month'} options=${[{ v: 'month', l: 'Monthly' }, { v: 'year', l: 'Yearly' }, { v: 'week', l: 'Weekly' }]} onChange=${function (v) { setM('every', v); }} />`) : null}${field(rec ? 'First charge' : 'Date paid', html`<${SR.DateField} cls="fin-sel" required=${true} value=${f.start || today} onChange=${function (v) { setM('start', v); }} />`)}</div>
          <div class="fin-g2">${field('Category', html`<${SR.Select} cls="fin-sel" value=${f.cat || 'Other'} options=${CATS.map(function (c) { return { v: c[0], l: c[0] }; })} onChange=${function (v) { setM('cat', v); }} />`)}</div>
          ${rec ? field('Ends (optional)', html`<${SR.DateField} cls="fin-sel" ph="No end date" value=${f.end || ''} onChange=${function (v) { setM('end', v); }} />`) : null}
          ${field('Note (optional)', html`<input style=${inp} placeholder="What it is for" value=${f.note || ''} onInput=${function (e) { setM('note', e.target.value); }} />`)}
          ${rec && prev.length ? html`<div class="fin-prev"><b>Next charges</b>${prev.map(function (d, i) { return html`<div key=${i}><span>${dlabel(d)}</span><span>${fm(parseFloat(f.amt))}</span></div>`; })}<div style="font-weight:700"><span>Per year</span><span>${fm(monthlyCost({ amt: parseFloat(f.amt), every: f.every || 'month' }) * 12)}</span></div></div>` : null}
        </div>`, html`${f.id ? delBtn('spend', delSp) : null}${btn('Cancel', close)}${btn('Save', saveSp, true)}`);
      } else if (md && md.t === 'income') {
        var g = md.f;
        var saveIn = function () {
          var amt = parseFloat(g.amt); if (!(amt > 0) || !g.date) { SR.toast && SR.toast('Add a date and an amount'); return; }
          var o = { id: g.id || nid('i'), date: g.date, amt: amt, client: g.client || '', note: g.note || '', wid: g.wid || '', cur: g.cur || '' };
          if (g.id) F.income = F.income.map(function (x) { return x.id === g.id ? o : x; }); else F.income = F.income.concat([o]);
          if (o.date.slice(0, 7) !== mo) setMo(o.date.slice(0, 7));
          close(); bump();
        };
        var delIn = function () { var old = F.income; SR.fold('.fn-r[data-fid="i' + CSS.escape(g.id) + '"]', function () { F.income = old.filter(function (x) { return x.id !== g.id; }); close(); bump(); }); SR.toast && SR.toast('Payment deleted', function () { F.income = old; bump(); }); };
        modal = Modal(g.id ? 'Edit payment' : 'Add money in', html`<div>
          <div class="fin-g2">${field('Date received', html`<${SR.DateField} cls="fin-sel" required=${true} value=${g.date} onChange=${function (v) { setM('date', v); }} />`)}${field('Amount ($)', html`<input style=${inp} type="number" min="0" step="0.01" value=${g.amt == null ? '' : g.amt} onInput=${function (e) { setM('amt', e.target.value); }} autofocus />`)}</div>
          ${field('Client', html`<${SR.Select} cls="fin-sel" value=${g.client || ''} options=${[{ v: '', l: 'Other' }].concat(clients.map(function (c) { return { v: c.id, l: c.name }; }))} onChange=${function (v) { setM('client', v); }} />`)}
          ${field('Note (optional)', html`<input style=${inp} placeholder="Invoice number or what it was for" value=${g.note || ''} onInput=${function (e) { setM('note', e.target.value); }} />`)}
        </div>`, html`${g.id ? delBtn('payment', delIn) : null}${btn('Cancel', close)}${btn('Save', saveIn, true)}`);
      } else if (md && md.t === 'pot') {
        var q = md.f;
        var savePot = function () {
          if (!String(q.name || '').trim()) { SR.toast && SR.toast('Name the pot'); return; }
          var o = { id: q.id || nid('p'), name: String(q.name).trim(), icon: q.icon || 'coin', goal: parseFloat(q.goal) || 0, bal: parseFloat(q.bal) || 0, rt: q.rt || 'none', rv: parseFloat(q.rv) || 0 };
          if (q.id) F.pots = F.pots.map(function (x) { return x.id === q.id ? o : x; }); else F.pots = F.pots.concat([o]);
          close(); bump();
        };
        var delPot = function () { var old = F.pots, oldS = F.spends; F.pots = old.filter(function (x) { return x.id !== q.id; }); F.spends = oldS.map(function (s) { return s.pot === q.id ? Object.assign({}, s, { pot: '' }) : s; }); close(); bump(); SR.toast && SR.toast('Pot deleted', function () { F.pots = old; F.spends = oldS; bump(); }); };
        modal = Modal(q.id ? 'Edit pot' : 'New pot', html`<div>
          ${field('Name', html`<input style=${inp} placeholder="Owner pay" value=${q.name || ''} onInput=${function (e) { setM('name', e.target.value); }} autofocus />`)}
          <div class="fin-g2">${field('Held now ($)', html`<input style=${inp} type="number" min="0" step="0.01" value=${q.bal == null ? '' : q.bal} onInput=${function (e) { setM('bal', e.target.value); }} />`)}${field('Goal ($, optional)', html`<input style=${inp} type="number" min="0" step="1" value=${q.goal || ''} onInput=${function (e) { setM('goal', e.target.value); }} />`)}</div>
          <div class="fin-g2">${field('Monthly rule', html`<${SR.Select} cls="fin-sel" value=${q.rt || 'none'} options=${[{ v: 'none', l: 'No rule' }, { v: 'pct', l: '% of money in' }, { v: 'fix', l: 'Fixed amount each month' }]} onChange=${function (v) { setM('rt', v); }} />`)}${q.rt === 'pct' || q.rt === 'fix' ? field(q.rt === 'pct' ? 'Percent' : 'Amount ($)', html`<input style=${inp} type="number" min="0" step="0.01" value=${q.rv == null ? '' : q.rv} onInput=${function (e) { setM('rv', e.target.value); }} />`) : null}</div>
        </div>`, html`${q.id ? delBtn('pot', delPot) : null}${q.id && !md.ask ? btn('Add or take out', function () { var cur = null; F.pots.forEach(function (x) { if (x.id === q.id) cur = x; }); if (cur) setMd({ t: 'move', pot: cur, amt: '' }); }) : null}${btn('Cancel', close)}${btn('Save', savePot, true)}`);
      } else if (md && md.t === 'move') {
        var pt0 = md.pot;
        var doMove = function (sign) { var a = parseFloat(md.amt); if (!(a > 0)) return; F.pots = F.pots.map(function (x) { return x.id === pt0.id ? Object.assign({}, x, { bal: Math.max(0, (Number(x.bal) || 0) + sign * a) }) : x; }); close(); bump(); };
        modal = Modal(pt0.name, html`<div>${field('Amount ($)', html`<input style=${inp} type="number" min="0" step="0.01" value=${md.amt || ''} onInput=${function (e) { var v = e.target.value; setMd(function (o) { return Object.assign({}, o, { amt: v }); }); }} autofocus />`)}<div style="font-size:13px;color:var(--muted)">Held now: ${fm(pt0.bal)}. This only changes the number tracked here. Move the real money in Wise.</div></div>`, html`${btn('Take out', function () { doMove(-1); })}${btn('Add money', function () { doMove(1); }, true)}`);
      } else if (md && md.t === 'import') {
        var have = {}; F.income.forEach(function (x) { if (x.wid) have[x.wid] = 1; });
        var parsed = md.text ? parseWise(md.text, clients, have) : { rows: [], err: '' };
        var rows = md.rows || parsed.rows;
        var pick = function (i, v) { setMd(function (o) { var rr = (o.rows || parsed.rows).map(function (r, k) { return k === i ? Object.assign({}, r, { client: v }) : r; }); return Object.assign({}, o, { rows: rr }); }); };
        var onFile = function (e) { var fl = e.target.files && e.target.files[0]; if (!fl) return; var rd = new FileReader(); rd.onload = function () { var t = String(rd.result || ''); var pr = parseWise(t, clients, have); setMd(function (o) { return Object.assign({}, o, { text: t, rows: pr.rows }); }); }; rd.readAsText(fl); };
        var onPaste = function (e) { var t = e.target.value; var pr = parseWise(t, clients, have); setMd(function (o) { return Object.assign({}, o, { text: t, rows: pr.rows }); }); };
        var fresh = rows.filter(function (r) { return !r.dup; });
        var doImp = function () { var add = fresh.map(function (r) { return { id: nid('i'), date: r.date, amt: r.amt, client: r.client, note: r.note, wid: r.wid, cur: r.cur }; }); F.income = F.income.concat(add); F.lastSync = new Date().toISOString(); if (add.length) setMo(add.map(function (a) { return a.date; }).sort().pop().slice(0, 7)); close(); bump(); SR.toast && SR.toast(add.length + (add.length === 1 ? ' payment imported' : ' payments imported')); };
        modal = Modal('Import from Wise', html`<div>
          <div style="font-size:13px;color:var(--muted);margin-bottom:12px">In Wise, open Statements, pick the balance and dates, and download CSV. Choose the file here or paste it. Payments already imported are skipped, so you can import the same month twice.</div>
          <input type="file" accept=".csv,text/csv" onChange=${onFile} style="margin-bottom:10px;font-size:13px" />
          <textarea placeholder="Or paste the CSV here" style=${inp + ';min-height:70px;padding:8px 10px;font-family:monospace;font-size:12px'} value=${md.text || ''} onInput=${onPaste}></textarea>
          ${parsed.err && md.text ? html`<div style="color:var(--red);font-size:13px;margin-top:8px">${parsed.err}</div>` : null}
          ${rows.length ? html`<div class="fin-imp"><div class="fin-impr h"><span>Date</span><span>From</span><span>Client</span><span style="text-align:right">Amount</span></div>${rows.map(function (r, i) { return html`<div key=${i} class="fin-impr" style=${r.dup ? 'opacity:.45' : ''}><span>${dlabel(r.date)}</span><span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title=${r.note}>${r.note || 'Payment'}${r.dup ? ' (already in)' : ''}</span>${r.dup ? html`<span style="font-size:12px;color:var(--muted)">${cname(r.client) || 'Other'}</span>` : html`<${SR.Select} cls="fin-sel sm" w=${220} value=${r.client || ''} options=${[{ v: '', l: 'Other' }].concat(clients.map(function (c) { return { v: c.id, l: c.name }; }))} onChange=${function (v) { pick(i, v); }} />`}<span style="text-align:right;font-weight:600">${fm(r.amt)}${r.cur && r.cur !== 'USD' ? ' ' + r.cur : ''}</span></div>`; })}</div>` : null}
        </div>`, html`${btn('Cancel', close)}${fresh.length ? btn('Import ' + fresh.length + ' payment' + (fresh.length === 1 ? '' : 's'), doImp, true) : null}`);
      }

      /* ---- page ---- */
      /* 1109l: calm page. 1 numbers strip, Money in (manual and Wise payments plus client billing) and Spend side by side, no pots or donut */
      var mEnd = mo + '-31';
      var cic = SR.clientIcons ? SR.clientIcons(clients) : {};
      var pays = billing(clients), owedL = pays.filter(function (B) { return !B.q.paid && !B.c.ended && B.d <= mEnd; }), owedN = owedL.length, owed = owedL.reduce(function (t, B) { return t + +B.q.amount; }, 0);
      var rows = rowsIn(mo, clients, pays), year = revYear(+mo.slice(0, 4), clients, pays);
      rows.sort(function (x, y) { return x.d < y.d ? -1 : x.d > y.d ? 1 : 0; });
      var inTot = rows.reduce(function (t, r) { return t + (r.st === 'Paid' ? r.a : 0); }, 0);
      var dueTot = rows.reduce(function (t, r) { return t + (r.st !== 'Paid' ? r.a : 0); }, 0);
      var profit = inTot - spendTot;
      var spList = F.spends.slice().sort(function (x, y) { return monthlyCost(y) - monthlyCost(x); });
      var colOf = {}; spList.forEach(function (s, i) { colOf[s.id] = SPLITC[i % 6]; });
      var openSpend = function (s) { setMd({ t: 'spend', f: s ? Object.assign({}, s) : { kind: 'rec', every: 'month', start: today, cat: 'Sales tools', pot: '' } }); };
      var openIncome = function (x) { setMd({ t: 'income', f: x ? Object.assign({}, x) : { date: mo === today.slice(0, 7) ? today : mo + '-01', client: '' } }); };
      var num = function (label, val, cls, sub) { return html`<div class="fn-n"><span class="fn-l" data-s=${label === 'Unpaid invoices' ? 'Unpaid' : label}>${label}</span><b class=${cls || ''} style=${'--n:' + val.length}><${SR.Odo} text=${val} /></b>${sub ? html`<em>${sub}</em>` : null}</div>`; };
      var dd = function (d) { return (+d.slice(8, 10)) + ' ' + MS[+d.slice(5, 7) - 1]; };

      return html`<div class="fin fn2">
        <div class="fn-head">
          <${SR.Ed} tag="h1" id="finance.title" def="Finance" style="margin:0;font-family:Inter,system-ui,sans-serif;font-size:30px" ph="Add a title" />
          <span style="flex:1"></span>
          <div class="fn-hr"><${SR.MonthPick} value=${mo} onChange=${setMo} />
          <button type="button" class="fin-add" aria-label="Add" onClick=${function (e) { var b = e.currentTarget.getBoundingClientRect(); SR.openMenuAt(b.right - 190, b.bottom + 6, [{ label: 'Spend', fn: function () { openSpend(); } }, { label: 'Money in', fn: function () { openIncome(); } }, { sep: true }, { label: 'Import from Wise', fn: function () { setMd({ t: 'import', text: '' }); } }]); }}>${PLUS}Add</button></div>
        </div>
        <div class="fn-strip">
          ${num('Money in', fm(inTot), 'g', dueTot > 0 ? fm(dueTot) + ' still to come' : '')}
          ${num('Spend', fm(spendTot), '')}
          ${num('Unpaid invoices', fm(owed), owed > 0 ? 'y' : '', owedN ? owedN + (owedN === 1 ? ' invoice' : ' invoices') + ' due by ' + dd(mEnd.slice(0, 8) + new Date(+mo.slice(0, 4), +mo.slice(5, 7), 0).getDate()) : 'All paid')}
          ${num('Profit', fm(profit), profit < 0 ? 'r' : '', 'Money in minus spend')}
        </div>
        <${RevCard} data=${year} mo=${mo} fm=${fm} onPick=${setMo} />
        <div class="fn-cols">
          <div class="fin-card fn-card">
            <div class="fn-ch"><b><${SR.Ed} id="finance.h2" def="Money in" /></b><span class="fn-hint"></span><button type="button" class="fin-plus" aria-label="Add money in" onClick=${function () { openIncome(); }}>${PLUS}</button></div>
            ${[['Still to come', dueTot, rows.filter(function (r) { return r.st !== 'Paid'; })], ['Paid', inTot, rows.filter(function (r) { return r.st === 'Paid'; })]].map(function (g) { return g[2].length ? html`<section key=${g[0]} class="fn-g"><div class="fn-gh"><span>${g[0]}</span><b>${fm(g[1])}</b></div>
            ${g[2].map(function (r) {
              return html`<button key=${r.k} data-fid=${r.k} type="button" class="fn-r fn-in" data-tip=${r.bill ? 'Opens billing for this client' : null} onClick=${function () { if (r.x) openIncome(r.x); else if (p.openAccount) p.openAccount(r.c.id); }}>
                <span class="fn-d">${dd(r.d)}</span>
                <span class="fn-nm">${r.c ? SR.ClientMark(r.c, 26, cic[r.c.id]) : html`<span class="fn-av">${r.n.slice(0, 1)}</span>`}<span><b>${r.n}</b>${r.sub ? html`<em>${r.sub}</em>` : null}<em class="fn-m">${dd(r.d)}${r.sub ? ' · ' + r.sub : ''}</em></span></span>
                ${r.st === 'Paid' ? null : html`<span class=${'fn-st ' + (r.st === 'Overdue' ? 'r' : 'y')}>${r.st}</span>`}
                <b class="fn-a">${fm(r.a)}</b></button>`;
            })}</section>` : null; })}
            ${!rows.length ? html`<div class="fn-empty">No payments in ${mlabel(mo)}. Client billing shows here by itself, or add one with +.</div>` : null}
          </div>
          <div class="fin-card fn-card">
            <div class="fn-ch"><b><${SR.Ed} id="finance.h1" def="Spend" /></b><span class="fn-hint">${recs.length ? fm(subTot) + ' a month' : ''}</span><button type="button" class="fin-plus" aria-label="Add spend" onClick=${function () { openSpend(); }}>${PLUS}</button></div>
            ${subTot > 0 ? html`<div class="fn-bar">${spList.filter(function (s) { return s.kind !== 'one'; }).map(function (s, i) { return html`<i key=${s.id} class=${hv === i ? 'on' : hv > -1 ? 'dim' : ''} title=${s.name + ' ' + fm(monthlyCost(s)) + ' a month'} style=${'flex:' + monthlyCost(s) + ';background:' + colOf[s.id]} onMouseEnter=${function () { setHv(i); }} onMouseLeave=${function () { setHv(-1); }}></i>`; })}</div>` : null}
            ${spList.map(function (s) {
              var nx = nextCharge(s, today), ri = spList.filter(function (z) { return z.kind !== 'one'; }).indexOf(s);
              var rep = s.kind === 'one' ? 'One-off' : s.every === 'year' ? 'Yearly' : s.every === 'week' ? 'Weekly' : 'Monthly';
              var when = s.kind === 'one' ? (nx ? dd(nx) : 'Paid ' + dd(s.start)) : nx ? dd(nx) : 'Ended';
              return html`<button key=${s.id} data-fid=${s.id} type="button" class=${'fn-r fn-sp' + (ri > -1 && hv === ri ? ' on' : '')} onMouseEnter=${function () { if (ri > -1) setHv(ri); }} onMouseLeave=${function () { setHv(-1); }} onClick=${function () { openSpend(s); }}>
                <span class="fn-dot" style=${'background:' + colOf[s.id]}></span>
                <span class="fn-nm"><span><b>${s.name}</b><em>${s.cat} · ${rep}</em></span></span>
                <span class="fn-d r">${when}</span>
                <b class="fn-a">${fm(s.amt)}</b></button>`;
            })}
            ${!spList.length ? html`<div class="fn-empty">No spend yet. Add tools and subscriptions with +.</div>` : null}
          </div>
          <div class="fin-card fn-card fn-wc">
            <div class="fn-ch"><b><${SR.Ed} id="finance.h3" def="Where it goes" /></b></div>
            ${subTot > 0 ? (function () { var acc = 0, rl = spList.filter(function (s) { return s.kind !== 'one'; }), H = rl[hv];
              return html`<div class="fn-dn" onMouseLeave=${function () { setHv(-1); }}><svg viewBox="0 0 140 140" width="170" height="170" aria-label="Where the money goes">${rl.map(function (s, i) { var v = monthlyCost(s), len = v / subTot * 100, st = acc; acc += len; var g = rl.length > 1 ? Math.min(1.4, len / 3) : 0;
                return html`<circle key=${s.id} cx="70" cy="70" r="56" pathLength="100" class=${'fdn-s' + (hv === i ? ' on' : hv > -1 ? ' dim' : '')} stroke=${colOf[s.id]} stroke-dasharray=${Math.max(0.2, len - g) + ' ' + (100 - len + g)} stroke-dashoffset=${-st} transform="rotate(-90 70 70)" onMouseEnter=${function () { setHv(i); }}></circle>`; })}</svg>
                <div class="fn-dc">${H ? html`<span>${H.name}</span><b>${fm(monthlyCost(H))}</b><em>${Math.round(monthlyCost(H) / subTot * 100)}%</em>` : html`<span>Per month</span><b>${fm(subTot)}</b><em>${rl.length} ${rl.length === 1 ? 'tool' : 'tools'}</em>`}</div></div>`; })() : html`<div class="fn-empty">Add spend to see where it goes.</div>`}
          </div>
        </div>
        <${SR.Blocks} id="finance" />
        ${modal}
      </div>`;
    };
  })();


  /* ---------- BATTLEFRONTS: the system view (clients orbit the agency) + the old map ---------- */
  SR.agoals = SR.agoals || {};
  var SYS_MRR_GOAL = 12000;
  var mixHex = function (h, t, a) { h = String(h || '#888888').replace('#', ''); if (h.length === 3) h = h.replace(/(.)/g, '$1$1'); var n = parseInt(h, 16), r = n >> 16 & 255, g = n >> 8 & 255, b = n & 255, T = t === 'w' ? 255 : 0; return 'rgb(' + Math.round(r + (T - r) * a) + ',' + Math.round(g + (T - g) * a) + ',' + Math.round(b + (T - b) * a) + ')'; };
  var arcPath = function (x, y, r, frac) { var a0 = -Math.PI / 2, a1 = a0 + Math.PI * 2 * Math.max(0.001, Math.min(0.999, frac)); return 'M' + (x + Math.cos(a0) * r) + ' ' + (y + Math.sin(a0) * r) + ' A' + r + ' ' + r + ' 0 ' + (frac > 0.5 ? 1 : 0) + ' 1 ' + (x + Math.cos(a1) * r) + ' ' + (y + Math.sin(a1) * r); };
  var STARS = (function () { var s = 7, o = []; for (var i = 0; i < 90; i++) { s = (s * 9301 + 49297) % 233280; var x = s / 233280; s = (s * 9301 + 49297) % 233280; var y = s / 233280; s = (s * 9301 + 49297) % 233280; o.push([x * 2000, y * 1300, 0.8 + (s / 233280) * 1.6, 0.25 + (s / 233280) * 0.5]); } return o; })();

  var shortName = function (n) { return String(n).replace(/\s+(Consulting|Services?)$/i, '').replace(/\s+for\s+Expats$/i, ''); };
  var ceSave = function (e, fn, keep) { var v = String(e.currentTarget.textContent || '').replace(/\s+/g, ' ').trim(); if (v || keep) fn(v); else e.currentTarget.textContent = ''; };

  SR.Battlefronts = function (p) {
    var useState = React.useState, mrrLive = SR.useMrr(), money = SR.money;
    var tk = useState(0), setTick = tk[1], tick = function () { setTick(function (x) { return x + 1; }); };
    if (!SR.agoals.list) SR.agoals.list = [{ id: 'g1', t: 'Hire 1 part-time SEO specialist', due: 'Feb 28', p: 20 }, { id: 'g2', t: 'Open Dubai with 2 clients', due: 'Mar 31', p: 15 }];
    if (!SR.agoals.mrr) SR.agoals.mrr = { target: SYS_MRR_GOAL, due: 'Dec 31' };
    var goals = SR.agoals.list, MG = SR.agoals.mrr, TARGET = +MG.target || SYS_MRR_GOAL;
    var rows = (p.clients || []).map(function (c) {
      var H = SR.clientHealth(c, p.tasks || []), A = H.A, fee = A ? (+A.retainer || 0) : (+c.retainer || 0);
      var why = H.payOver ? H.payOver + ' payment' + (H.payOver > 1 ? 's' : '') + ' overdue' : H.over ? H.over + ' overdue task' + (H.over > 1 ? 's' : '') : (H.dl != null && H.dl <= 45 && H.dl >= -3) ? 'Contract ends in ' + Math.max(0, H.dl) + ' days' : '';
      var next = H.payOver ? 'Chase the payment' : H.over ? 'Clear the overdue tasks' : why ? 'Talk about renewing' : '';
      return { c: c, H: H, fee: fee, why: why, next: next };
    });
    var sum = rows.reduce(function (t, r) { return t + r.fee; }, 0), mrr = mrrLive == null ? sum : mrrLive, pct = Math.max(0, Math.min(100, Math.round(mrr / TARGET * 100)));
    var attn = rows.filter(function (r) { return r.H.h !== 'ok'; }).sort(function (a, b) { return (a.H.h === 'risk' ? 0 : 1) - (b.H.h === 'risk' ? 0 : 1); });
    var renew = rows.filter(function (r) { return r.H.dl != null && r.H.dl >= 0 && r.H.dl <= 90; }).sort(function (a, b) { return a.H.dl - b.H.dl; });
    var tag = function (h) { var m = { ok: ['On track', 'var(--greenBg)', 'var(--green)'], watch: ['Watch', 'var(--goldBg)', 'var(--gold)'], risk: ['At risk', 'var(--redBg)', 'var(--red)'] }[h] || ['', '', '']; return html`<span style=${'background:' + m[1] + ';color:' + m[2] + ';border-radius:4px;padding:1px 8px;font-size:12px;font-weight:500;white-space:nowrap'}>${m[0]}</span>`; };
    var card = 'border:1px solid var(--border);border-radius:10px;padding:14px 16px;min-width:0';
    var upG = function (id, o) { SR.agoals.list = goals.map(function (g) { return g.id === id ? Object.assign({}, g, o) : g; }); tick(); };
    var rowBtn = function (r, extra) { return html`<button key=${r.c.id} type="button" class="bf-row" onClick=${function () { p.onOpenClient && p.onOpenClient(r.c.id); }}><span class="sr-ib" style=${'background:' + (r.c.color || '#888') + ';width:22px;height:22px;border-radius:6px;flex:none'}></span><b>${r.c.name}</b><span class="bf-sub">${extra}</span>${r.H ? tag(r.H.h) : null}</button>`; };
    return html`<div class="bf">
      <${SR.Ed} tag="h1" id="war.title" def="Battlefronts" style="margin:0;font-size:32px" ph="Add a title" />
      <${SR.Ed} tag="p" id="war.desc" def="Your weekly check-in. Where income stands, who needs you this week, and what is coming up." style="color:var(--muted);margin:4px 0 20px" ph="Add a description" />
      <div class="bf-top">
        <div style=${card}>
          <div class="bf-lb">Monthly income</div>
          <div style="display:flex;align-items:baseline;gap:8px;flex-wrap:wrap"><b style="font-size:28px">${money(mrr)}</b><span style="color:var(--muted);font-size:13px">of $<input aria-label="Monthly income goal" type="number" class="bf-in" value=${TARGET} onChange=${function (e) { SR.agoals.mrr = Object.assign({}, MG, { target: Math.max(1, +e.target.value || SYS_MRR_GOAL) }); tick(); }} /></span></div>
          <div class="bf-bar"><i style=${'width:' + pct + '%'}></i></div>
          <div style="font-size:12.5px;color:var(--muted)">${pct}% there. ${money(Math.max(0, TARGET - mrr))} to go.</div>
        </div>
        <div style=${card}><div class="bf-lb">Active clients</div><b style="font-size:28px">${rows.length}</b><div style="font-size:12.5px;color:var(--muted)">${rows.length - attn.length} on track</div></div>
        <div style=${card}><div class="bf-lb">Need attention</div><b style=${'font-size:28px;color:' + (attn.length ? 'var(--red)' : 'var(--green)')}>${attn.length}</b><div style="font-size:12.5px;color:var(--muted)">${attn.length ? 'See the list below' : 'All clear'}</div></div>
      </div>
      <h2 class="bf-h">Needs attention this week</h2>
      ${attn.length ? html`<div class="bf-list">${attn.map(function (r) { return rowBtn(r, r.why + ' · Do this next: ' + r.next); })}</div>` : html`<div class="bf-empty">Nothing is late or at risk. Good week.</div>`}
      <h2 class="bf-h">Renewals in the next 90 days</h2>
      ${renew.length ? html`<div class="bf-list">${renew.map(function (r) { return rowBtn(r, 'Ends ' + SR.fmtDay(r.H.end) + ' (' + r.H.dl + ' days) · ' + money(r.fee) + ' a month'); })}</div>` : html`<div class="bf-empty">No contracts end in the next 90 days.</div>`}
      <h2 class="bf-h">Agency goals</h2>
      <div class="bf-goals">${goals.map(function (g) { return html`<div key=${g.id} style=${card + ';position:relative'}>
        <button type="button" class="qas-x" aria-label="Delete goal" title="Delete goal" style="position:absolute;right:8px;top:8px" onClick=${function () { SR.agoals.list = goals.filter(function (x) { return x.id !== g.id; }); tick(); }}>×</button>
        <div contentEditable="true" suppressContentEditableWarning=${true} spellcheck="false" class="ed" style="font-weight:600;padding-right:22px" data-ph="Name this goal" onBlur=${function (e) { upG(g.id, { t: String(e.currentTarget.textContent || '').trim() }); }}>${g.t}</div>
        <div class="bf-bar" style="margin:10px 0 6px"><i style=${'width:' + Math.max(0, Math.min(100, +g.p || 0)) + '%'}></i></div>
        <div style="display:flex;align-items:center;gap:10px;font-size:12.5px;color:var(--muted)"><input type="range" min="0" max="100" aria-label="Progress" value=${+g.p || 0} onChange=${function (e) { upG(g.id, { p: +e.target.value }); }} style="flex:1;accent-color:var(--accent)" /><span>${+g.p || 0}%</span><span contentEditable="true" suppressContentEditableWarning=${true} spellcheck="false" class="ed" data-ph="Due" onBlur=${function (e) { upG(g.id, { due: String(e.currentTarget.textContent || '').trim() }); }}>${g.due}</span></div></div>`; })}
        <button type="button" class="bf-add" onClick=${function () { SR.agoals.list = goals.concat([{ id: 'g' + Date.now().toString(36), t: '', due: '', p: 0 }]); tick(); }}>+ New goal</button></div>
      <${SR.Blocks} id="war" /></div>`;
  };


  /* ---------- Battlefront goals: missions, targets and habits ---------- */
  var PCOL = ['#5b7fb5', '#b5805b', '#5f9e75', '#a06bb5', '#b56b6b', '#4f9aa8'];
  SR.pcol = function (n) { return n ? PCOL[(n.charCodeAt(0) + n.length) % 6] : '#888'; };
  var iso = function (d) { return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  var addD = function (s, n) { var d = new Date(s + 'T12:00:00'); d.setDate(d.getDate() + n); return iso(d); };
  var wkDays = function () { var t = SR.TODAY, d = new Date(t + 'T12:00:00'), off = (d.getDay() + 6) % 7, m = addD(t, -off), o = []; for (var i = 0; i < 7; i++) o.push(addD(m, i)); return o; };
  SR.gt = function (n) { var k = 'gt_' + n; SR[k] = SR[k] || {}; return SR[k]; };
  var ticked = function (n, hid, day) { var m = SR.gt(n)[hid]; return !!(m && m[day]); };
  var sched = function (h, day) { var wd = new Date(day + 'T12:00:00').getDay(); return (h.days || [1, 2, 3, 4, 5]).indexOf(wd) > -1; };
  var who = function (h) { return h.mode === 'owned' && h.owner ? [h.owner] : SR.TEAM.slice(); };
  SR.streak = function (n, h) { var d = SR.TODAY, c = 0, guard = 0; while (guard++ < 400) { if (sched(h, d)) { if (ticked(n, h.id, d)) c++; else if (d !== SR.TODAY) break; } d = addD(d, -1); } return c; };
  SR.teamStreak = function (h) { var P = who(h), d = SR.TODAY, c = 0, guard = 0; while (guard++ < 400) { if (sched(h, d)) { var all = P.length && P.every(function (n) { return ticked(n, h.id, d); }); if (all) c++; else if (d !== SR.TODAY) break; } d = addD(d, -1); } return c; };
  /* ---- numbers from other parts of the platform. Sales data is read live from the same database the Sales page uses (SR.salesStore, cached copy as fallback). ---- */
  var arr = function (x) { return Array.isArray(x) ? x : Object.keys(x || {}).map(function (k) { return x[k]; }); };
  /* what each kind needs from the Sales database */
  var NEED = { dials: ['callingByCampaign'], pickups: ['callingByCampaign'], owners: ['callingByCampaign'], booked: ['callingByCampaign'], won: ['crmData'], wonval: ['crmData'], held: ['crmData'], showrate: ['crmData'], replies: ['apolloSequences', 'apolloDaily', 'apolloHidden', 'apolloSearchFilter', 'crmData'], pos: ['apolloContactsData', 'crmData'], proposals: ['callLog'], cb: ['crmData', 'cbDone'] };
  SR.salesData = function (cb, kinds) {
    var d = SR._sd = SR._sd || { data: null, t: {}, loading: {}, src: '' };
    if (!d.data) { d.data = {}; try { d.data = JSON.parse(localStorage.getItem('sr_dashboard_v2') || '{}') || {}; d.src = 'cache'; } catch (e) { d.data = {}; } }
    var need = {}; (kinds || ['dials']).forEach(function (k) { (NEED[k] || []).forEach(function (x) { need[x] = 1; }); });
    Object.keys(need).forEach(function (key) {
      if (Date.now() - (d.t[key] || 0) < 45000 || d.loading[key] || !SR.salesStore.available()) return;
      d.loading[key] = true;
      SR.salesStore.load(encodeURIComponent(key)).then(function (r) { return SR.salesStore.stateOf(r.rows, [key])[key]; })
        .then(function (v) { d.data[key] = v == null ? (key === 'callLog' || key === 'apolloSequences' ? [] : {}) : v; d.src = 'live'; d.t[key] = Date.now(); d.loading[key] = false; if (cb) cb(); })
        .catch(function () { d.t[key] = Date.now(); d.loading[key] = false; });
    });
    return d.data;
  };
  var inR = function (day, r) { return !!day && day >= r[0] && day <= r[1]; };
  var callSum = function (d, r, key) {
    var n = 0, names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
    Object.keys(d.callingByCampaign || {}).forEach(function (c) { var camp = d.callingByCampaign[c] || {}; Object.keys(camp).forEach(function (k) {
      var wk = k.split('_')[1]; if (!wk || !/^\d{4}-\d{2}-\d{2}$/.test(wk)) return;
      names.forEach(function (dn, i) { var x = (camp[k] || {})[dn]; if (!x || !inR(addD(wk, i), r)) return; n += +x[key] || 0; });
    }); });
    return n;
  };
  var wonSum = function (d, r, money) {
    var n = 0, seen = {};
    Object.keys(d.crmData || {}).forEach(function (c) { arr((d.crmData[c] || {}).pipeline).forEach(function (l) {
      if (!l || (l.pipelineStage || l.dealStage) !== 'Closed Won' || !inR(String(l.closedWonDate || '').slice(0, 10), r)) return;
      var id = String(l.name || l.id || '').toLowerCase().trim(); if (id && seen[id]) return; if (id) seen[id] = 1;
      n += money ? (+l.value || 0) : 1;
    }); });
    return n;
  };
  var nk = function (l) { return String(l.name || '').replace(/[‎\s]+/g, ' ').trim().toLowerCase(); };
  var leadAtt = function (l) { if (Array.isArray(l.attendance)) return l.attendance; var out = [], lc = l.rescheduleCount !== undefined ? (l.rescheduleCount || 0) : (l.cancelledDates || []).length, dts = l.cancelledDates || [], i; for (i = 0; i < lc; i++) out.push({ stage: 'discovery', outcome: 'cancelled', date: dts[i] || '' }); for (i = 0; i < (l.noShowCount || 0); i++) out.push({ stage: 'discovery', outcome: 'noShow', date: '' }); return out; };
  var callRes = function (l, today) { /* same rules as the Sales page: held, noShow, upcoming, pending */
    var d = (l.pipelineDate || '').slice(0, 10), ev = leadAtt(l), dFuture = (l.discDate || '').slice(0, 10) > today;
    if (!dFuture && (l.callOutcome === 'noShow' || ev.some(function (e) { return e.stage !== 'sales' && e.outcome === 'noShow'; }))) return 'noShow';
    var st0 = l.pipelineStage || l.dealStage || '', discD = (l.discDate || '').slice(0, 10);
    if (discD && discD > today) return 'upcoming';
    var dd = discD || d;
    if (st0 === 'Disc Call Booked' && d && d > today) return 'upcoming';
    if (st0 === 'Sales Call Booked' && dd && dd > today && l.callOutcome !== 'held') return 'upcoming';
    if (l.callOutcome === 'held') return 'held';
    if (l.callOutcome === 'cancelled') return 'pending';
    var st = l.pipelineStage || l.dealStage || '';
    if (st === 'Disc Call Booked') return d && d > today ? 'upcoming' : 'pending';
    if (st === 'Cancelled / Re-book') return 'pending';
    var cxOpen = ev.some(function (e) { return e.stage !== 'sales' && e.outcome === 'cancelled' && e.rebooked !== true; });
    if (['Sales Call Being Booked', 'Sales Call Booked', 'In Negotiation', 'Closed Won'].indexOf(st) > -1) return 'held';
    if (cxOpen) return 'noShow';
    if (st === 'Closed Lost') return 'held';
    return 'pending';
  };
  var heldCount = function (d, r) {
    var held = 0, no = 0, seen = {}, today = SR.TODAY;
    Object.keys(d.crmData || {}).forEach(function (c) { var rd = d.crmData[c] || {}; ['pipeline', 'recycle'].forEach(function (g) { arr(rd[g]).forEach(function (l) {
      if (!l || (g === 'recycle' && !l.recycledFrom && !l.pipelineDate)) return;
      var id = nk(l) || l.id; if (id && seen[id]) return; if (id) seen[id] = 1;
      if (!inR(String(l.discDate || l.pipelineDate || '').slice(0, 10), r)) return;
      var x = callRes(l, today); if (x === 'held') held++; else if (x === 'noShow') no++;
    }); }); });
    return { held: held, no: no };
  };
  var emailSum = function (d, r, positive) {
    var s = (d.apolloSearchFilter === undefined ? 'Sarac Ramsay' : d.apolloSearchFilter || '').toLowerCase(), hid = d.apolloHidden || {}, replies = 0;
    arr(d.apolloSequences).forEach(function (q) { var n = String(q.name || '').toLowerCase(); if (!q || n.indexOf('atrium') > -1 || (s && n.indexOf(s) < 0) || hid[q.id]) return;
      var dl = (d.apolloDaily || {})[q.id] || {}; Object.keys(dl).forEach(function (day) { if (inR(day, r)) replies += +(dl[day] || {}).replies || 0; }); });
    var pos = {}, inD = function (x) { return inR(String(x || '').slice(0, 10), r); };
    Object.keys(d.crmData || {}).forEach(function (c) { var rd = d.crmData[c] || {}; ['leads', 'pipeline', 'recycle'].forEach(function (g) { arr(rd[g]).forEach(function (l) { if (l && (l.channel === 'email' || (l.channel !== 'cold' && (l.source === 'Email' || l.bookedVia === 'Email' || l.fromEmailReply || l.emailBookedDate || l.campaign || l.apolloStatus || l.sequenceName))) && inD(l.replyDate)) pos[String(l.email || l.name || '').toLowerCase()] = 1; }); }); });
    arr(d.apolloContactsData).forEach(function (c) { if (c && c.positive && inD(c.replyDate)) pos[String(c.email || c.name || '').toLowerCase()] = 1; });
    var np = Object.keys(pos).length;
    return positive ? np : Math.max(replies, np);
  };
  /* what a target can be synced to. "now" ones have no date range. */
  var SYNC = {
    dials: { l: 'Calls made', g: 'Cold calls · Sales tracker' }, pickups: { l: 'Pick-ups', g: 'Cold calls · Sales tracker' }, owners: { l: 'Owners reached', g: 'Cold calls · Sales tracker' }, booked: { l: 'Calls booked', g: 'Cold calls · Sales tracker' },
    won: { l: 'Deals closed won', g: 'Deals · Sales pipeline' }, wonval: { l: 'Value of deals closed won', g: 'Deals · Sales pipeline' },
    replies: { l: 'Cold email replies', g: 'Cold email · Sales' }, pos: { l: 'Positive email replies', g: 'Cold email · Sales' },
    held: { l: 'Discovery calls held', g: 'Discovery calls · Sales pipeline' }, showrate: { l: 'Show-up rate', g: 'Discovery calls · Sales pipeline', unit: '%' }, proposals: { l: 'Proposal calls logged', g: 'Proposals · Sales call log' },
    clients: { l: 'Active clients', g: 'Platform', now: true }, mrr: { l: 'MRR (monthly retainers)', g: 'Platform', now: true },
    revenue: { l: 'Revenue collected', g: 'Platform · Finance payments' }, tasksdone: { l: 'Tasks completed here', g: 'Platform · this battlefront' },
    /* 1106v: client metrics (only offered on a client). Ads numbers come from the latest logged results period */
    cleads: { l: 'Leads (latest results)', g: 'This client · Results', now: true, cl: 1 }, cspend: { l: 'Ad spend (latest results)', g: 'This client · Results', now: true, cl: 1 },
    ccpl: { l: 'Cost per lead', g: 'This client · Results', now: true, cl: 1, lower: true }, cclicks: { l: 'Clicks (latest results)', g: 'This client · Results', now: true, cl: 1 },
    croas: { l: 'Return on ad spend', g: 'This client · Results', now: true, cl: 1, unit: 'x' }, cai: { l: 'AI visibility (SEO / AEO)', g: 'This client · Results', now: true, cl: 1, unit: '%' },
    cpaid: { l: 'Paid by this client', g: 'This client · Account', cl: 1 }, cfee: { l: 'Monthly fee', g: 'This client · Account', now: true, cl: 1 },
    copen: { l: 'Open tasks', g: 'This client · Work', now: true, cl: 1, lower: true }, coverdue: { l: 'Overdue tasks', g: 'This client · Work', now: true, cl: 1, lower: true },
    /* 1106w: SEO numbers (from the SEO workspace, only on an SEO / AEO project) */
    sgbp: { l: 'Calls from Google Business Profile', g: 'This client · SEO numbers', now: true, cl: 1, seo: 1, n: 'calls' }, stop3: { l: 'Heatmap: % of cells in top 3', g: 'This client · SEO numbers', now: true, cl: 1, seo: 1, unit: '%', n: 'top3' },
    sgmb: { l: 'Avg GMB rank', g: 'This client · SEO numbers', now: true, cl: 1, seo: 1, lower: true, n: 'gmb' }, srev: { l: 'New reviews (last 30 days)', g: 'This client · SEO numbers', now: true, cl: 1, seo: 1, n: 'reviews' },
    sleads: { l: 'Website leads', g: 'This client · SEO numbers', now: true, cl: 1, seo: 1, n: 'leads' }, skw: { l: 'Keywords in top 3', g: 'This client · SEO numbers', now: true, cl: 1, seo: 1, n: 'kwTop3' }
  };
  var RM = [['month', 'This month'], ['week', 'This week'], ['last', 'Last N days'], ['mission', 'Target dates'], ['custom', 'Custom dates']];
  var rangeOf = function (t, M) {
    var T = SR.TODAY, m = t.rm || 'month', d = new Date(T + 'T12:00:00');
    if (m === 'week') { var w = wkDays(); return [w[0], w[6]]; }
    if (m === 'last') { var n = Math.max(1, +t.rn || 30); return [addD(T, -(n - 1)), T]; }
    if (m === 'mission') return [M.start || T, M.due || T];
    if (m === 'custom') return [t.rf || T, t.rt || T];
    var f = new Date(d.getFullYear(), d.getMonth(), 1, 12), l = new Date(d.getFullYear(), d.getMonth() + 1, 0, 12); return [iso(f), iso(l)];
  };
  /* a starting goal that fits what was picked. The user can change it. */
  var GOALS = { dials: 1050, pickups: 260, owners: 105, booked: 10, won: 1, wonval: 1750, replies: 100, pos: 15, held: 8, showrate: 80, proposals: 4, tasksdone: 20, revenue: 6000, manual: 100 };
  var defGoal = function (k, t, cx) {
    if (k === 'clients') return tval(t, cx) + 1;
    if (k === 'mrr') return Math.ceil((tval(t, cx) + 2500) / 500) * 500;
    return GOALS[k] || 100;
  };
  var short = function (x) { return new Date(x + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };
  var F0id = function (ctx) { return ctx.F || {}; };
  /* 1106w: SEO numbers for the Target tab and the SEO KPI kinds */
  SR.seoId = function (c) { return String((c && (c.seoId || c.id)) || 'client').toLowerCase().replace(/[^a-z0-9-]+/g, '-').slice(0, 40); };
  /* 1106x: worked out straight from the client's Baseline and Keywords tables, so they always match them */
  SR.seoNums = function (c) {
    var id = SR.seoId(c), rd = function (t) { try { return JSON.parse(localStorage.getItem('srseo:data:' + id + ':' + t)) || { order: [], rows: {} }; } catch (e) { return { order: [], rows: {} }; } };
    var num = function (v) { var t = String(v == null ? '' : v).replace(/[, ]/g, '').replace(/%$/, ''); return t !== '' && /^-?\d+(\.\d+)?$/.test(t) ? parseFloat(t) : null; };
    var blank = function (v) { return v === undefined || v === null || String(v).trim() === ''; };
    var B = rd('baseline'), K = rd('keywords');
    var bv = function (k) { var r = (B.rows || {})[k] || {}, vals = ['m1', 'm2', 'm3', 'm6'].map(function (x) { return r[x]; }).filter(function (v) { return !blank(v); }); return { base: num(r.v0), now: num(vals.length ? vals[vals.length - 1] : r.v0), has: vals.length > 0 }; };
    var kr = (K.order || []).map(function (i) { return (K.rows || {})[i]; }).filter(function (r) { return r && !blank(r.keyword); });
    var pos = kr.map(function (r) { var l = r.checks && r.checks.length ? r.checks[r.checks.length - 1] : null; return num(r.pos != null ? r.pos : l && l.pos); });
    var maps = kr.map(function (r) { return num(r.gmb); }).filter(function (v) { return v !== null; });
    var L = ['m34', 'm35', 'm36'].map(bv), lok = L.filter(function (x) { return x.now !== null; });
    var cl = bv('m9'), t3 = bv('m6'), rv = bv('m22');
    return { calls: cl.now, callsB: cl.has ? cl.base : null, top3: t3.now, top3B: t3.has ? t3.base : null, reviews: rv.now, reviewsB: rv.has ? rv.base : null,
      leads: lok.length ? lok.reduce(function (a, x) { return a + x.now; }, 0) : null, leadsB: L.some(function (x) { return x.has; }) ? L.reduce(function (a, x) { return a + (x.base || 0); }, 0) : null,
      gmb: maps.length ? maps.reduce(function (a, b) { return a + b; }, 0) / maps.length : null, kwTop3: kr.length ? pos.filter(function (x) { return x !== null && x <= 3; }).length : null, kwTotal: kr.length };
  };
  var tval = function (t, ctx) {
    if (!SYNC[t.kind]) return +t.cur || 0;
    var r = rangeOf(t, ctx.M), k = t.kind;
    if (k === 'dials' || k === 'pickups' || k === 'owners' || k === 'booked') return callSum(ctx.sd, r, { dials: 'callsMade', pickups: 'pickUps', owners: 'owners', booked: 'booked' }[k]);
    if (k === 'replies') return emailSum(ctx.sd, r, false);
    if (k === 'pos') return emailSum(ctx.sd, r, true);
    if (k === 'held') return heldCount(ctx.sd, r).held;
    if (k === 'showrate') { var h = heldCount(ctx.sd, r); return h.held + h.no ? Math.round(h.held / (h.held + h.no) * 100) : 0; }
    if (k === 'proposals') return arr(ctx.sd.callLog).filter(function (l) { return l && l.callType === 'Proposal Call' && inR(String(l.date || '').slice(0, 10), r); }).length;
    if (k === 'won') return wonSum(ctx.sd, r, false);
    if (k === 'wonval') return wonSum(ctx.sd, r, true);
    if (k === 'clients') return (ctx.clients || []).length;
    if (k === 'mrr') return (ctx.clients || []).reduce(function (a, c) { var A = SR.acct && SR.acct[c.id]; return a + (A ? (+A.retainer || 0) : (+c.retainer || 0)); }, 0);
    if (k === 'revenue') return (ctx.clients || []).reduce(function (a, c) { var A = SR.acct && SR.acct[c.id]; return a + arr(A && A.payments).filter(function (x) { return x.paid && inR(String(x.date || '').slice(0, 10), r); }).reduce(function (b, x) { return b + (+x.amount || 0); }, 0); }, 0);
    if (SYNC[k] && SYNC[k].cl) {
      if (SYNC[k].seo) { var N0 = SR.seoNums(F0id(ctx)); var nv = N0 && N0[SYNC[k].n]; return nv == null || isNaN(nv) ? 0 : Math.round(nv * 10) / 10; }
      var F0 = ctx.F || {}, PID = ctx.pid || F0.id, P0 = SR.periods && SR.periods[PID], L0 = P0 && P0.length && SR.adsCalc ? SR.adsCalc(P0[P0.length - 1]) : null, A0 = SR.acct && SR.acct[F0.id];
      var r1 = function (x) { return Math.round((+x || 0) * 10) / 10; };
      if (k === 'cleads') { if (L0) return r1(L0.conv); var O0 = SR.orgP && SR.orgP[PID]; return O0 && O0.length ? r1(O0[O0.length - 1].leads) : 0; }
      if (k === 'cspend') return L0 ? Math.round(L0.spend) : 0;
      if (k === 'ccpl') return L0 ? Math.round(L0.cpa) : 0;
      if (k === 'cclicks') return L0 ? Math.round(L0.clicks) : 0;
      if (k === 'croas') return L0 ? r1(L0.roas) : 0;
      if (k === 'cai') { var O1 = SR.orgP && SR.orgP[PID]; return O1 && O1.length ? r1(O1[O1.length - 1].ai) : 0; }
      if (k === 'cpaid') return arr(A0 && A0.payments).filter(function (x) { return x.paid && inR(String(x.date || '').slice(0, 10), r); }).reduce(function (b, x) { return b + (+x.amount || 0); }, 0);
      if (k === 'cfee') return A0 ? (+A0.retainer || 0) : (+F0.retainer || 0);
      if (k === 'copen') return (ctx.tasks || []).filter(function (x) { return x.clientId === F0.id && !x.done; }).length;
      if (k === 'coverdue') return (ctx.tasks || []).filter(function (x) { return x.clientId === F0.id && !x.done && SR.isLate && SR.isLate(x, SR.TODAY); }).length;
      return 0;
    }
    if (k === 'tasksdone') return (ctx.tasks || []).filter(function (x) { return x.clientId === ctx.F.id && x.done && inR(x.doneDay, r); }).length;
    return 0;
  };
  var pct = function (a, b) { return b > 0 ? Math.max(0, Math.min(100, Math.round(a / b * 100))) : 0; };
  var Ring = function (p) {
    var z = p.size || 40, r = z / 2 - Math.max(3, z / 14), C = 2 * Math.PI * r, w = Math.max(3, z / 14);
    return html`<svg width=${z} height=${z} style="flex:none"><circle cx=${z / 2} cy=${z / 2} r=${r} stroke="var(--line)" stroke-width=${w} fill="none" /><circle cx=${z / 2} cy=${z / 2} r=${r} stroke=${p.color} stroke-width=${w} fill="none" stroke-linecap="round" stroke-dasharray=${(C * p.pct / 100) + ' ' + C} transform=${'rotate(-90 ' + z / 2 + ' ' + z / 2 + ')'} style="transition:stroke-dasharray .5s" />${p.label ? html`<text x="50%" y="52%" text-anchor="middle" dominant-baseline="middle" fill="var(--text)" font-size=${z * 0.22} font-weight="700">${p.pct}%</text>` : null}</svg>`;
  };
  var Dot = function (p) { /* one day: slices by person */
    var P = p.people, n = P.length || 1, parts = [], cols = P.map(function (x) { return ticked(x, p.h.id, p.day) ? SR.pcol(x) : 'var(--line)'; });
    var bg = n === 1 ? cols[0] : 'conic-gradient(' + cols.map(function (c, i) { return c + ' ' + (i * 360 / n) + 'deg ' + ((i + 1) * 360 / n) + 'deg'; }).join(',') + ')';
    var on = sched(p.h, p.day), any = cols.some(function (c) { return c !== 'var(--line)'; });
    return html`<span class=${'gl-d' + (on ? '' : ' off') + (p.day === SR.TODAY ? ' today' : '')} title=${p.day} style=${'background:' + (on ? bg : 'transparent') + ';color:' + (any ? '#fff' : 'var(--muted)')}>${'MTWTFSS'[(new Date(p.day + 'T12:00:00').getDay() + 6) % 7]}</span>`;
  };
  var Tick = function (p) {
    var done = ticked(p.n, p.h.id, SR.TODAY), mine = p.n === p.me;
    return html`<button type="button" class=${'gl-tk' + (done ? ' on' : '')} disabled=${!mine} title=${mine ? (done ? 'Untick today' : 'Tick today') : p.n + ' ticks their own'} onClick=${function () { var g = SR.gt(p.n); g[p.h.id] = Object.assign({}, g[p.h.id] || {}); if (done) delete g[p.h.id][SR.TODAY]; else g[p.h.id][SR.TODAY] = 1; p.re(); }}>${SR.Avatar(p.n, 18)}<span>${done ? '✓' : 'Tick'}</span></button>`;
  };

  /* 1106q: frosted controls. SR.Pop (anchored glass popover), SR.Select (dropdown), SR.DateField (calendar) */
  SR.Pop = function (p) {
    var ref = React.useRef(null), r = p.anchor.getBoundingClientRect(), W = p.w || Math.max(200, r.width), vw = window.innerWidth, vh = window.innerHeight;
    var left = Math.max(12, Math.min(r.left, vw - W - 12)), below = vh - r.bottom > (p.h || 300) || r.top < vh / 2;
    var pos = 'left:' + left + 'px;width:' + W + 'px;' + (below ? 'top:' + (r.bottom + 6) + 'px;max-height:' + (vh - r.bottom - 18) + 'px' : 'bottom:' + (vh - r.top + 6) + 'px;max-height:' + (r.top - 18) + 'px');
    React.useEffect(function () {
      var md = function (e) { if (ref.current && !ref.current.contains(e.target) && !p.anchor.contains(e.target)) p.onClose(); };
      var kd = function (e) { if (e.key === 'Escape') { e.stopPropagation(); p.onClose(); } };
      var sc = function (e) { if (ref.current && ref.current.contains(e.target)) return; p.onClose(); };
      document.addEventListener('mousedown', md, true); document.addEventListener('keydown', kd, true); window.addEventListener('scroll', sc, true); window.addEventListener('resize', p.onClose);
      return function () { document.removeEventListener('mousedown', md, true); document.removeEventListener('keydown', kd, true); window.removeEventListener('scroll', sc, true); window.removeEventListener('resize', p.onClose); };
    }, []);
    var host = document.querySelector('.nsb') || document.body;
    return ReactDOM.createPortal(html`<div ref=${ref} class=${'sp-pop' + (below ? '' : ' up')} style=${pos} role=${p.role || 'dialog'}>${p.children}</div>`, host);
  };
  var chev = html`<svg class="sp-chev" viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 10l5 5 5-5"/></svg>`;
  /* options: [{v, l, g (group), d (small note)}] */
  SR.Select = function (p) {
    var o = useState(false), open = o[0], setOpen = o[1], bt = React.useRef(null);
    var cur = (p.options || []).filter(function (x) { return x.v === p.value; })[0], groups = [], seen = {};
    (p.options || []).forEach(function (x) { var g = x.g || ''; if (!seen[g]) { seen[g] = []; groups.push(g); } seen[g].push(x); });
    return html`<span class=${'sp-sel' + (p.cls ? ' ' + p.cls : '')}><button type="button" ref=${bt} class=${'sp-btn' + (open ? ' on' : '') + (cur ? '' : ' ph')} aria-haspopup="listbox" aria-expanded=${open} aria-label=${p.label || null} onClick=${function () { setOpen(!open); }}><span class="sp-v">${cur ? cur.l : (p.ph || 'Pick')}</span>${chev}</button>
      ${open ? html`<${SR.Pop} anchor=${bt.current} w=${p.w} role="listbox" onClose=${function () { setOpen(false); }}>${groups.map(function (g) { return html`<div key=${'g' + g} class="sp-grp">${g ? html`<div class="sp-gh">${g}</div>` : null}${seen[g].map(function (x) { return html`<button type="button" key=${x.v} role="option" aria-selected=${x.v === p.value} class=${'sp-opt' + (x.v === p.value ? ' on' : '')} onClick=${function () { setOpen(false); if (x.v !== p.value) p.onChange(x.v); }}><span>${x.l}${x.d ? html`<small>${x.d}</small>` : null}</span>${x.v === p.value ? html`<i>✓</i>` : null}</button>`; })}</div>`; })}<//>` : null}</span>`;
  };
  /* 1110m: white month button (calendar icon + month) that opens a month grid with a year switch and This month; value 'YYYY-MM' */
  SR.MonthPick = function (p) {
    var o = useState(false), open = o[0], setOpen = o[1], bt = React.useRef(null);
    var MS3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    var MSL = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var now = new Date(), nowM = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    var y0 = +p.value.slice(0, 4), m0 = +p.value.slice(5, 7) - 1, ys = useState(y0), yr = ys[0], setYr = ys[1];
    var lab = y0 === now.getFullYear() ? MSL[m0] : MS3[m0] + ' ' + y0;
    var pick = function (v) { setOpen(false); p.onChange(v); };
    return html`<span class=${'mpk' + (p.cls ? ' ' + p.cls : '')}><button type="button" ref=${bt} class="mpk-btn" aria-haspopup="dialog" aria-expanded=${open} onClick=${function () { setYr(y0); setOpen(!open); }}><svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>${lab}</button>
      ${open ? html`<${SR.Pop} anchor=${bt.current} w=${244} h=${230} onClose=${function () { setOpen(false); }}><div class="mpk-pop">
        <div class="dp-h"><button type="button" class="dp-nav" aria-label="Previous year" onClick=${function () { setYr(yr - 1); }}>‹</button><b>${yr}</b><button type="button" class="dp-nav" aria-label="Next year" onClick=${function () { setYr(yr + 1); }}>›</button></div>
        <div class="mpk-g">${MS3.map(function (m, i) { var v = yr + '-' + String(i + 1).padStart(2, '0'); return html`<button type="button" key=${v} class=${'dp-d' + (v === p.value ? ' on' : '') + (v === nowM ? ' now' : '')} onClick=${function () { pick(v); }}>${m}</button>`; })}</div>
        <div class="dp-f"><span></span><button type="button" class="mpk-now" onClick=${function () { pick(nowM); }}>This month</button></div>
      </div></${SR.Pop}>` : null}</span>`;
  };

  var MN = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var dIso = function (y, m, d) { return y + '-' + String(m + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0'); };
  var dAdd = function (v, days, months) {
    var y = +v.slice(0, 4), m = +v.slice(5, 7) - 1, d = +v.slice(8, 10), x;
    if (months) x = new Date(y, m + months, Math.min(d, new Date(y, m + months + 1, 0).getDate())); else x = new Date(y, m, d + days);
    return dIso(x.getFullYear(), x.getMonth(), x.getDate());
  };
  /* always 6 weeks, so the card never changes height. cur.d = the day the keyboard is on (its month is shown), cur.dir = slide direction */
  SR.DateField = function (p) {
    var o = useState(false), open = o[0], setOpen = o[1], bt = React.useRef(null), box = React.useRef(null), tm = React.useRef(0);
    var cs = useState({ d: SR.TODAY, dir: 0 }), cur = cs[0], setCur = cs[1], ks = useState(null), picked = ks[0], setPicked = ks[1];
    var y = +cur.d.slice(0, 4), m = +cur.d.slice(5, 7) - 1, first = (new Date(y, m, 1).getDay() + 6) % 7, cells = [], sel = picked || p.value;
    for (var i = 0; i < 42; i++) cells.push(dAdd(dIso(y, m, 1), i - first));
    React.useEffect(function () { if (open && cur.focus && box.current) { var b = box.current.querySelector('.dp-d[tabindex="0"]'); if (b) b.focus({ preventScroll: true }); } }, [open, cur]);
    React.useEffect(function () { return function () { clearTimeout(tm.current); }; }, []);
    var close = function () { clearTimeout(tm.current); setOpen(false); setPicked(null); if (bt.current && box.current && box.current.contains(document.activeElement)) bt.current.focus({ preventScroll: true }); };
    var toggle = function () { if (open) return close(); setCur({ d: (p.value || SR.TODAY).slice(0, 10), dir: 0, focus: true }); setOpen(true); };
    var go = function (v, focus) { var a = v.slice(0, 7), b = cur.d.slice(0, 7); setCur({ d: v, dir: a > b ? 1 : a < b ? -1 : 0, focus: focus }); };
    /* the value is saved at once; the card stays a moment so the chosen day can pop */
    var pick = function (v) { if (picked) return; p.onChange(v); if (!v || SR.calm()) return close(); setPicked(v); go(v, true); tm.current = setTimeout(close, 180); };
    var key = function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var wd = (new Date(cur.d + 'T12:00:00').getDay() + 6) % 7, k = e.key, st = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7, Home: -wd, End: 6 - wd }[k];
      var mo = k === 'PageUp' ? -1 : k === 'PageDown' ? 1 : 0;
      if (st == null && !mo) return;
      e.preventDefault(); e.stopPropagation(); go(dAdd(cur.d, st || 0, mo * (e.shiftKey ? 12 : 1)), true);
    };
    var long = function (v) { return new Date(v + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };
    var nice = p.value ? new Date(p.value + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : (p.ph || 'Pick a date');
    var sl = cur.dir ? ' dp-sl' : '', dx = '--dx:' + cur.dir * 12 + 'px', ym = y + '-' + m;
    return html`<span class=${'sp-sel' + (p.cls ? ' ' + p.cls : '')}><button type="button" ref=${bt} class=${'sp-btn' + (open ? ' on' : '') + (p.value ? '' : ' ph')} aria-label=${p.label || 'Pick a date'} aria-haspopup="dialog" aria-expanded=${open} onClick=${toggle}><svg class="sp-cal" viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><rect x="4" y="5.5" width="16" height="14" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4"/></svg><span class="sp-v">${nice}</span></button>
      ${open ? html`<${SR.Pop} anchor=${bt.current} w=${264} h=${350} onClose=${close}><div class="dp" ref=${box}>
        <div class="dp-h"><button type="button" class="dp-nav" aria-label="Previous month" onClick=${function () { go(dAdd(cur.d, 0, -1)); }}>‹</button><b key=${ym} class=${sl} style=${dx} aria-live="polite">${MN[m]} ${y}</b><button type="button" class="dp-nav" aria-label="Next month" onClick=${function () { go(dAdd(cur.d, 0, 1)); }}>›</button></div>
        <div class="dp-g">${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (d, j) { return html`<span key=${'h' + j} class="dp-wd">${d}</span>`; })}</div>
        <div class="dp-w" onKeyDown=${key}><div key=${ym} class=${'dp-g' + sl} style=${dx}>
          ${cells.map(function (v) { return html`<button type="button" key=${v} tabindex=${v === cur.d ? 0 : -1} aria-label=${long(v)} aria-pressed=${v === sel} class=${'dp-d' + (v.slice(0, 7) === cur.d.slice(0, 7) ? '' : ' out') + (v === sel ? ' on' : '') + (v === picked ? ' pop' : '') + (v === SR.TODAY ? ' now' : '')} onClick=${function () { pick(v); }}>${+v.slice(8)}</button>`; })}</div></div>
        <div class="dp-f"><button type="button" onClick=${function () { pick(SR.TODAY); }}>Today</button>${p.value && !p.required ? html`<button type="button" onClick=${function () { pick(''); }}>Clear</button>` : null}</div></div><//>` : null}</span>`;
  };
  /* number field that looks like the rest: prefix/suffix inside a frosted pill */
  SR.NumField = function (p) {
    return html`<label class=${'sp-num' + (p.cls ? ' ' + p.cls : '')}>${p.pre ? html`<span>${p.pre}</span>` : null}<input type="number" inputmode="decimal" value=${p.value == null ? '' : p.value} placeholder=${p.ph || ''} aria-label=${p.label || 'Number'} onChange=${function (e) { p.onChange(+e.target.value || 0); }} />${p.suf ? html`<span>${p.suf}</span>` : null}</label>`;
  };
  /* pop-up shell in the pipeline pop-up style (.ob-*) */
  SR.Sheet = function (p) {
    React.useEffect(function () { var kd = function (e) { if (e.key === 'Escape' && !document.querySelector('.sp-pop:not(.bye)')) p.onClose(); }; document.addEventListener('keydown', kd); return function () { document.removeEventListener('keydown', kd); }; }, []);
    var host = document.querySelector('.nsb') || document.body;
    return ReactDOM.createPortal(html`<div class="ob-ov" onMouseDown=${function (e) { if (e.target === e.currentTarget) p.onClose(); }}><form class="ob-modal sp-sheet" onSubmit=${function (e) { e.preventDefault(); if (!p.disabled) p.onSubmit(); }}>
      <div class=${'ob-mh' + (p.pill ? '' : ' np')}>${p.pill ? html`<span class="ob-pill">${p.pill}</span>` : null}<span style="flex:1"></span><button type="button" class="ob-ib" aria-label="Close" onClick=${p.onClose}>✕</button></div>
      <div class="ob-title">${p.title}</div>${p.sub ? html`<div class="ob-sub">${p.sub}</div>` : null}
      ${p.children}
      <div class="ob-foot"><button type="button" class="c" onClick=${p.onClose}>Cancel</button><button type="submit" class="ob-main" disabled=${!!p.disabled}>${p.cta}</button></div></form></div>`, host);
  };

  /* 1106p: battlefront page. 1 Target (big goal) with milestones as checkpoints, KPI cards,
     missions = the battlefront's tasks, habits as a week checklist.
     Stored in SR.uiprefs.goals.bf[frontId]. Until the first edit it is built from the old
     missions (copies only; old missions stay saved and untouched). */
  var MONEY = { mrr: 1, wonval: 1, revenue: 1, cspend: 1, ccpl: 1, cpaid: 1, cfee: 1 };
  SR.Goals = function (p) {
    var F = p.front, me = p.me, rs = useState(0), re = function () { rs[1](rs[0] + 1); rs[0]++; };
    var kindsRef = React.useRef({ k: [] });
    React.useEffect(function () { var iv = setInterval(function () { SR.salesData(re, kindsRef.current.k); }, 20000); return function () { clearInterval(iv); }; }, []);
    var G = SR.uiprefs.goals = SR.uiprefs.goals || { missions: [] };
    var save = function () { SR.uiprefs.goals = Object.assign({}, G); re(); };
    var migrate = function () {
      var ms = (G.missions || []).filter(function (m) { return m.front === F.id; });
      var main = ms.filter(function (m) { return (m.targets || []).length; })[0] || null, T = null, kpis = [], habits = [];
      if (main) T = Object.assign({}, main.targets[0], { title: main.name, why: main.why || '', start: main.start || '', due: main.due || '' });
      ms.forEach(function (m) { (m.targets || []).forEach(function (t, i) { if (m === main && i === 0) return; kpis.push(Object.assign({}, t)); }); (m.habits || []).forEach(function (h) { habits.push(Object.assign({}, h)); }); });
      return { target: T, kpis: kpis, milestones: [], habits: habits };
    };
    /* 1106w: each client project has its own target. The main project keeps the old key (client id), others use client id + ':' + type */
    var bfKey = p.bfKey || F.id;
    var B = (G.bf || {})[bfKey] || (bfKey === F.id ? migrate() : { target: null, kpis: [], milestones: [], habits: [] });
    var saveB = function () { G.bf = Object.assign({}, G.bf || {}); G.bf[bfKey] = B; save(); };
    var T = B.target, pm = { id: 'bf', start: T ? T.start : '', due: T ? T.due : '', targets: T ? [T] : [], habits: B.habits || [] };
    var kinds = []; (T ? [T] : []).concat(B.kpis || []).forEach(function (t) { if (SYNC[t.kind]) kinds.push(t.kind); });
    var sd = SR.salesData(re, kinds); kindsRef.current.k = kinds;
    var cx = { sd: sd, M: pm, F: F, clients: p.clients, tasks: p.allTasks, pid: bfKey, proj: p.proj || '' };
    var color = F.color || '#6aa5ff', people = SR.TEAM.slice(), groups = {};
    Object.keys(SYNC).forEach(function (k) { (groups[SYNC[k].g] = groups[SYNC[k].g] || []).push(k); });
    /* 1106s: custom targets and KPIs (kind 'manual') carry their own unit: '$', '%', a word like 'leads', or none */
    var isMon = function (t) { return !!(MONEY[t.kind] || (!SYNC[t.kind] && t.unit === '$')); };
    var sufOf = function (t) { if (SYNC[t.kind]) return SYNC[t.kind].unit || ''; var u = t.unit || ''; return u === '$' || u === '__other' ? '' : u === '%' || u === 'x' ? u : u ? ' ' + u : ''; };
    var UNITS = [{ v: '', l: 'Plain number' }, { v: '$', l: 'Money ($)' }, { v: '%', l: 'Percent (%)' }, { v: 'x', l: 'Times (x), like ROAS' }, { v: 'leads', l: 'Leads' }, { v: 'calls', l: 'Calls' }, { v: 'bookings', l: 'Bookings' }, { v: 'sales', l: 'Sales' }, { v: 'clients', l: 'Clients' }, { v: 'deals', l: 'Deals' }, { v: 'reviews', l: 'Reviews' }, { v: 'visitors', l: 'Visitors' }, { v: 'clicks', l: 'Clicks' }, { v: 'keywords', l: 'Keywords' }, { v: 'articles', l: 'Articles' }, { v: 'posts', l: 'Posts' }, { v: 'hours', l: 'Hours' }, { v: 'days', l: 'Days' }, { v: '__other', l: 'Other, type it…' }];
    var unitOpts = function (u) { return u && u !== '__other' && UNITS.every(function (o) { return o.v !== u; }) ? UNITS.slice(0, -1).concat([{ v: u, l: u }], UNITS.slice(-1)) : UNITS; };
    var lowerOf = function (t) { return !!((SYNC[t.kind] || {}).lower || (!SYNC[t.kind] && t.lower)); };
    var prog = function (t, v) { v = +v || 0; var g = +t.goal || 0; if (lowerOf(t)) return v <= 0 ? (g > 0 ? 100 : 0) : pct(g, v); return pct(v, g); };
    var fmt = function (t, v) { v = +v || 0; if (isMon(t)) return v >= 10000 ? '$' + (Math.round(v / 100) / 10) + 'k' : SR.money(v); return v.toLocaleString() + sufOf(t); };
    var isCl = !!(F.type && SR.TEMPLATES && SR.TEMPLATES[F.type]), isSeoP = isCl && (p.proj || F.type) === 'seo';
    var okK = function (k) { return (!SYNC[k].cl || isCl) && (!SYNC[k].seo || isSeoP); };
    var gk = Object.keys(groups).filter(function (g) { return groups[g].some(okK); });
    gk.sort(function (a, b) { return (/^This client/.test(b) ? 1 : 0) - (/^This client/.test(a) ? 1 : 0); });
    var kindOpts = [{ v: 'manual', l: 'Custom', d: 'Your own name, unit and number' }].concat([].concat.apply([], gk.map(function (g) { return groups[g].filter(okK).map(function (k) { return { v: k, l: SYNC[k].l, g: g }; }); })));
    var kindSel = function (val, onPick, ph) { return html`<${SR.Select} value=${val || ''} options=${kindOpts} w=${280} ph=${ph} label=${ph} onChange=${onPick} />`; };
    var rmOpts = RM.map(function (o) { return { v: o[0], l: o[1] }; });
    var newT = function (k) { var nt = { id: 't' + Date.now().toString(36), name: k === 'manual' ? 'New number' : SYNC[k].l, kind: k, cur: 0, rm: 'month', rn: 30 }; nt.goal = defGoal(k, nt, cx); return nt; };
    var periodCtl = function (x, withRange) {
      var sy = SYNC[x.kind]; if (!sy || sy.now) return null; var r = rangeOf(x, pm);
      return html`<span class="sp-row"><${SR.Select} value=${x.rm || 'month'} options=${rmOpts} label="Period" onChange=${function (v) { x.rm = v; saveB(); }} />
        ${x.rm === 'last' ? html`<${SR.NumField} cls="sm" value=${x.rn || 30} suf="days" label="Days" onChange=${function (v) { x.rn = v || 30; saveB(); }} />` : null}
        ${x.rm === 'custom' ? html`<${SR.DateField} value=${x.rf || ''} label="From" onChange=${function (v) { x.rf = v; saveB(); }} /><${SR.DateField} value=${x.rt || ''} label="To" onChange=${function (v) { x.rt = v; saveB(); }} />` : null}</span>
        ${withRange ? html`<span class="kp-rng">${short(r[0])} to ${short(r[1])}</span>` : null}`;
    };
    var syncIc = function (x) { var sy = SYNC[x.kind]; return sy ? html`<span class="kp-sy" title=${'Synced from ' + sy.g}><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20 11a8 8 0 0 0-14.3-4.9L4 8"/><path d="M4 4v4h4"/><path d="M4 13a8 8 0 0 0 14.3 4.9L20 16"/><path d="M20 20v-4h-4"/></svg></span>` : null; };
    var aS = useState(null), addSheet = aS[0], setAddSheet = aS[1];
    /* ---------- Target hero ---------- */
    var hero;
    if (!T) {
      hero = html`<div class="ms-hero bf-empty"><div class="ms-k">Target</div><h2>Set the big goal for ${F.name}${p.proj && p.proj !== F.type && SR.TEMPLATES[p.proj] ? ' · ' + SR.TEMPLATES[p.proj].label : ''}</h2><div><button type="button" class="bf-set" onClick=${function () { setAddSheet({ t: 'target', kind: '', goal: 0, rm: 'month', name: '', unit: '', due: '' }); }}>Set the target</button></div></div>`;
    } else {
      var v = tval(T, cx), pc = prog(T, v), d = T.due ? Math.round((new Date(T.due + 'T12:00:00') - new Date(SR.TODAY + 'T12:00:00')) / 864e5) : null;
      var el = (T.start && T.due && T.due > T.start) ? Math.max(0, Math.min(100, Math.round((new Date(SR.TODAY + 'T12:00:00') - new Date(T.start + 'T12:00:00')) / (new Date(T.due + 'T12:00:00') - new Date(T.start + 'T12:00:00')) * 100))) : null;
      var pace = pc >= 100 ? ['Reached', 'ok'] : d != null && d < 0 ? ['Overdue', 'bad'] : el == null ? null : pc + 10 >= el ? ['On track', 'ok'] : pc + 25 >= el ? ['A bit behind', 'warn'] : ['Behind', 'bad'];
      var togo = Math.max(0, (+T.goal || 0) - (+v || 0));
      var marks = (B.milestones || []).filter(function (m) { return +m.value > 0 && +m.value < +T.goal; });
      hero = html`<div class="ms-hero">
        <div class="ms-hm"><div class="ms-k">Target${pace ? html`<span class=${'ms-pace ' + pace[1]}><i></i>${pace[0]}</span>` : null}</div>
          <h2 contentEditable="true" suppressContentEditableWarning=${true} spellcheck="false" onBlur=${function (e) { var s = e.currentTarget.textContent.trim(); if (s && s !== T.title) { T.title = s; saveB(); } }} onKeyDown=${function (e) { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}>${T.title || T.name}</h2>
          <input class="ms-why" placeholder="Why does this matter? Click to write" value=${T.why || ''} onChange=${function (e) { T.why = e.target.value; saveB(); }} />
          <div class="ms-track bf-track"><div class="ms-fill" style=${'width:' + pc + '%'}></div>
            ${marks.map(function (m) { var at = Math.round(+m.value / +T.goal * 100), ok = m.done || (+v || 0) >= +m.value; return html`<span key=${m.id} class=${'bf-mk' + (ok ? ' ok' : '')} style=${'left:' + at + '%'}><em>${fmt(T, m.value)}${m.due ? html`<small>${short(m.due)}</small>` : null}</em></span>`; })}</div>
          <div class="ms-ends"><span>${T.start ? short(T.start) : ''}</span><span>${fmt(T, T.goal)}${T.due ? ' · ' + short(T.due) : ''}</span></div></div>
        <div class="ms-big2"><b>${pc}%</b><small>complete</small></div>
        <div class="ms-side bf-side">
          <div><span>Tracks</span>${kindSel(T.kind, function (k) { var nt = newT(k); T.kind = k; T.name = nt.name; T.goal = nt.goal; saveB(); }, 'Pick')}</div>
          ${SYNC[T.kind] ? null : html`<div><span>Unit</span><${SR.Select} value=${T.unit || ''} options=${unitOpts(T.unit)} label="Unit" onChange=${function (u) { T.unit = u === '__other' ? 'units' : u; saveB(); }} /></div>`}
          ${!SYNC[T.kind] && T.unit && UNITS.every(function (o) { return o.v !== T.unit; }) ? html`<div><span>Unit name</span><input class="ac-in" value=${T.unit} aria-label="Unit name" onChange=${function (e) { T.unit = e.target.value; saveB(); }} /></div>` : null}
          ${SYNC[T.kind] ? null : html`<div><span>Better</span><${SR.Select} value=${T.lower ? 'low' : 'high'} options=${[{ v: 'high', l: 'Higher is better' }, { v: 'low', l: 'Lower is better' }]} label="Which way is better" onChange=${function (x) { T.lower = x === 'low'; saveB(); }} /></div>`}
          <div><span>Goal</span><${SR.NumField} value=${T.goal || 0} pre=${isMon(T) ? '$' : ''} suf=${sufOf(T).trim()} label="Goal" onChange=${function (n) { T.goal = n; saveB(); }} /></div>
          ${SYNC[T.kind] ? null : html`<div><span>Now</span><${SR.NumField} value=${T.cur || 0} label="Current value" onChange=${function (n) { T.cur = n; saveB(); }} /></div>`}
          <div><span>Start</span><${SR.DateField} value=${T.start || ''} label="Start date" onChange=${function (s) { T.start = s; saveB(); }} /></div>
          <div><span>Due</span><${SR.DateField} value=${T.due || ''} label="Due date" ph="No due date" onChange=${function (s) { T.due = s; saveB(); }} /></div>
          ${SYNC[T.kind] && !SYNC[T.kind].now ? html`<div><span>Period</span>${periodCtl(T)}</div>` : null}</div>
      </div>`;
    }

    /* ---------- Milestones ---------- */
    var mls = (B.milestones || []).slice().sort(function (a, b) { return (+a.value || 0) - (+b.value || 0); });
    var vNow = T ? (+tval(T, cx) || 0) : 0, nextId = null;
    mls.forEach(function (m) { if (!nextId && !(m.done || vNow >= +m.value)) nextId = m.id; });
    var addMs = function () { var last = mls.length ? +mls[mls.length - 1].value : vNow, g = T ? +T.goal || 0 : 0, val = g > last ? Math.round((last + (g - last) / 2) / 100) * 100 : last; setAddSheet({ t: 'ms', value: val, due: '' }); };
    var mlRow = T ? html`<div class="ms-sec">Milestones</div><div class="bf-ml">${mls.map(function (m) {
        var ok = m.done || vNow >= +m.value, st = ok ? ['Reached', 'ok'] : m.id === nextId ? ['Next', 'next'] : ['Later', 'later'];
        return html`<div key=${m.id} class=${'bf-mc ' + st[1]}><div class="bf-mh"><span class="bf-ms">${st[0]}</span><button type="button" class=${'bf-tick' + (m.done ? ' on' : '')} title=${m.done ? 'Untick' : 'Mark reached by hand'} aria-label="Mark reached" onClick=${function () { m.done = !m.done; saveB(); }}>✓</button><button type="button" class="ms-rm" title="Remove milestone" aria-label="Remove milestone" onClick=${function () { SR.undoable('Milestone removed. Ctrl+Z to undo', function () { B.milestones = B.milestones.filter(function (x) { return x !== m; }); saveB(); }); }}>×</button></div>
          <div class="bf-mv"><${SR.NumField} cls="big" value=${m.value || 0} pre=${isMon(T) ? '$' : ''} label="Milestone value" onChange=${function (n) { m.value = n; saveB(); }} /></div>
          <div class="bf-md"><${SR.DateField} value=${m.due || ''} ph="Set a due date" label="Milestone due date" onChange=${function (s) { m.due = s; saveB(); }} /></div>
          ${st[1] === 'next' ? html`<div class="bf-mg">${fmt(T, Math.max(0, +m.value - vNow))} to go</div>` : null}</div>`; })}
        <button type="button" class="bf-mc bf-add" onClick=${addMs}><span class="mc-plus">+</span><b>Add milestone</b></button></div>` : null;

    /* ---------- KPI cards ---------- */
    var kcard = function (x) {
      var kv = tval(x, cx), q = prog(x, kv), u = sufOf(x).trim();
      return html`<div class="ms-tc kp" key=${x.id} style=${'--tc:' + (q >= 100 ? '#4ade80' : color)}>
        <div class="ms-tch"><input class="ms-tn" value=${x.name} aria-label="KPI name" onChange=${function (e) { x.name = e.target.value; saveB(); }} />${syncIc(x)}<button type="button" class="ms-rm" title="Remove KPI" aria-label="Remove KPI" onClick=${function () { SR.undoable('KPI removed. Ctrl+Z to undo', function () { B.kpis = B.kpis.filter(function (y) { return y !== x; }); saveB(); }); }}>×</button></div>
        <div class="kp-v">${SYNC[x.kind] ? html`<b>${fmt(x, kv)}</b>` : html`<input class="kp-in" type="number" value=${x.cur || 0} aria-label="Current value" onChange=${function (e) { x.cur = +e.target.value || 0; saveB(); }} />`}<span class="kp-of">of</span><${SR.NumField} cls="kp-goal" value=${x.goal || 0} pre=${isMon(x) ? '$' : ''} suf=${u} label="Goal" onChange=${function (n) { x.goal = n; saveB(); }} /></div>
        <div class="ms-bar"><i style=${'width:' + q + '%'}></i></div>
        <div class="kp-ft">${SYNC[x.kind] ? periodCtl(x, true) : html`<span class="kp-rng">Custom · you update the number</span>`}</div></div>`;
    };
    var kpiRow = html`<div class="ms-sec">KPIs</div><div class="ms-tg">${(B.kpis || []).map(kcard)}<button type="button" class="ms-tc ms-add" onClick=${function () { setAddSheet({ t: 'kpi', kind: '', goal: 0, rm: 'month' }); }}><span class="mc-plus">+</span><b>Add KPI</b></button></div>`;

    /* ---------- Add KPI / Add milestone pop-ups ---------- */
    var sheet = null, S = addSheet, setS = function (o) { setAddSheet(Object.assign({}, S, o)); };
    if (S && (S.t === 'kpi' || S.t === 'target')) {
      var sy2 = SYNC[S.kind], isT = S.t === 'target', cus = S.kind === 'manual', sp = { kind: S.kind, unit: S.unit === '__other' ? S.uo : S.unit };
      var okS = S.kind && (!cus || String(S.name || '').trim());
      sheet = html`<${SR.Sheet} pill=${isT ? 'Target' : 'New KPI'} title=${isT ? 'Set the target' : 'Add a KPI'} sub=${isT ? 'The 1 big number this battlefront is fighting for.' : 'A number to watch next to the target.'} cta=${isT ? 'Set target' : 'Add KPI'} disabled=${!okS} onClose=${function () { setAddSheet(null); }}
        onSubmit=${function () { var nt = newT(S.kind); nt.goal = +S.goal || nt.goal; nt.rm = S.rm || 'month'; if (cus) { nt.name = String(S.name).trim(); nt.unit = S.unit === '__other' ? String(S.uo || '').trim() : (S.unit || ''); nt.lower = !!S.lower; }
          if (isT) { nt.title = cus ? nt.name : nt.name; nt.start = SR.TODAY; nt.due = S.due || ''; B.target = nt; } else B.kpis = (B.kpis || []).concat([nt]);
          setAddSheet(null); saveB(); }}>
        <div class="ob-box"><div class="h">What to track</div><div class="sp-tiles">${kindOpts.map(function (o) { return html`<button type="button" key=${o.v} class=${'sp-tile' + (S.kind === o.v ? ' on' : '') + (o.v === 'manual' ? ' cus' : '')} onClick=${function () { var nt = newT(o.v); setS({ kind: o.v, goal: nt.goal }); }}><b>${o.l}</b><small>${o.g || o.d || ''}</small></button>`; })}</div></div>
        ${cus ? html`<div class="ob-box"><div class="h">Your own number</div><div class="ob-g2"><div class="ob-f"><label>Name</label><input type="text" value=${S.name || ''} placeholder=${isT ? 'e.g. Recurring revenue' : 'e.g. Leads from Google Ads'} onChange=${function (e) { setS({ name: e.target.value }); }} /></div>
          <div class="ob-f"><label>Counted in</label><${SR.Select} value=${S.unit || ''} options=${UNITS} label="Unit" onChange=${function (u) { setS({ unit: u }); }} /></div>
          ${S.unit === '__other' ? html`<div class="ob-f"><label>Your unit</label><input type="text" value=${S.uo || ''} placeholder="e.g. quotes, demos, signups" onChange=${function (e) { setS({ uo: e.target.value }); }} /></div>` : null}
          <div class="ob-f"><label>Better when</label><div class="ob-seg"><button type="button" class=${S.lower ? '' : 'on'} onClick=${function () { setS({ lower: false }); }}>Higher</button><button type="button" class=${S.lower ? 'on' : ''} onClick=${function () { setS({ lower: true }); }}>Lower</button></div></div></div></div>` : null}
        ${S.kind ? html`<div class="ob-box"><div class="h">Goal</div><div class="ob-g2"><div class="ob-f"><label>Aim for</label><${SR.NumField} value=${S.goal} pre=${isMon(sp) ? '$' : ''} suf=${sufOf(sp).trim()} label="Goal" onChange=${function (n) { setS({ goal: n }); }} /></div>
          ${isT ? html`<div class="ob-f"><label>By</label><${SR.DateField} value=${S.due || ''} ph="No due date" label="Due date" onChange=${function (d) { setS({ due: d }); }} /></div>` : sy2 && !sy2.now ? html`<div class="ob-f"><label>Counted over</label><${SR.Select} value=${S.rm} options=${rmOpts} label="Period" onChange=${function (v) { setS({ rm: v }); }} /></div>` : null}</div>
          ${cus ? html`<div class="sp-hint">You type the current number on the card. It does not sync.</div>` : null}</div>` : null}
      <//>`;
    } else if (S && S.t === 'ms' && T) {
      sheet = html`<${SR.Sheet} pill="New milestone" title="Add a milestone" sub=${'A checkpoint on the way to ' + fmt(T, T.goal) + '. It is reached when the number gets there.'} cta="Add milestone" disabled=${!(+S.value > 0)} onClose=${function () { setAddSheet(null); }} onSubmit=${function () { B.milestones = (B.milestones || []).concat([{ id: 'ms' + Date.now().toString(36), value: +S.value, due: S.due || '' }]); setAddSheet(null); saveB(); }}>
        <div class="ob-box"><div class="ob-g2"><div class="ob-f"><label>Reach</label><${SR.NumField} value=${S.value} pre=${isMon(T) ? '$' : ''} suf=${sufOf(T).trim()} label="Milestone value" onChange=${function (n) { setS({ value: n }); }} /></div>
          <div class="ob-f"><label>By</label><${SR.DateField} value=${S.due} ph="Pick a date" label="Milestone due date" onChange=${function (s) { setS({ due: s }); }} /></div></div>
          <div class="sp-hint">Now ${fmt(T, vNow)} · target ${fmt(T, T.goal)}</div></div>
      <//>`;
    }

    /* ---------- Missions = this battlefront's tasks ---------- */
    var all = (p.allTasks || []).filter(function (t) { return t.clientId === F.id && (!p.proj || (t.proj || F.type) === p.proj); });
    var openT = all.filter(function (t) { return !t.done; }).sort(function (a, b) { return String(a.date || '9999').localeCompare(String(b.date || '9999')); });
    var doneT = all.filter(function (t) { return t.done && t.doneDay === SR.TODAY; });
    var missions = html`<div class="ms-pan"><div class="ms-ph"><b>Missions</b><span class="ms-sp"></span><small>${openT.length} open</small>${p.goTasks ? html`<button type="button" class="ms-lk" onClick=${p.goTasks}>See all<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>` : null}</div>
      ${openT.concat(doneT).map(function (x) { var late = SR.isLate(x, SR.TODAY); return html`<div class="ms-tk" key=${x.id}><button type="button" class=${'gl-cb' + (x.done ? ' d' : '')} aria-label="Tick mission" onClick=${function () { p.onToggle(x.id); setTimeout(re, 50); }}>${x.done ? '✓' : ''}</button><span class=${'ms-tkn' + (x.done ? ' dn' : '')} onClick=${function () { p.onOpen(x.id); }}>${x.name}</span><span class=${'ms-dt2' + (late ? ' late' : '')}>${late ? 'Late' : x.date === SR.TODAY ? 'Today' : x.date ? short(x.date) : ''}</span>${x.owner ? SR.Avatar(x.owner, 20) : null}</div>`; })}</div>`;

    /* ---------- Habits: week checklist ---------- */
    var habs = B.habits || [], wk = wkDays(), DL = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
    var todayH = habs.filter(function (h) { return sched(h, SR.TODAY) && who(h).indexOf(me) > -1; }), todayD = todayH.filter(function (h) { return ticked(me, h.id, SR.TODAY); }).length;
    var tickMe = function (h) { var g = SR.gt(me); g[h.id] = Object.assign({}, g[h.id] || {}); if (g[h.id][SR.TODAY]) delete g[h.id][SR.TODAY]; else g[h.id][SR.TODAY] = 1; re(); };
    var hcell = function (h, dy) {
      var P2 = who(h), on = sched(h, dy), isT = dy === SR.TODAY, fut = dy > SR.TODAY, got = P2.filter(function (x) { return ticked(x, h.id, dy); }), n = P2.length || 1;
      if (!on) return html`<span key=${dy} class="hw-c rest" title=${short(dy) + ' · rest day'}><i></i></span>`;
      var bg = got.length === 0 ? '' : got.length === n ? '#4ade80' : 'conic-gradient(' + P2.map(function (x, k) { return (ticked(x, h.id, dy) ? '#4ade80' : 'transparent') + ' ' + (k * 360 / n) + 'deg ' + ((k + 1) * 360 / n) + 'deg'; }).join(',') + ')';
      var tip = short(dy) + ' · ' + P2.map(function (x) { return x + (ticked(x, h.id, dy) ? ' done' : ' not yet'); }).join(', ');
      var cls = 'hw-c' + (isT ? ' today' : '') + (fut ? ' fut' : '') + (got.length ? ' got' : '') + (got.length === n ? ' full' : '');
      return isT && P2.indexOf(me) > -1 ? html`<button type="button" key=${dy} class=${cls} title=${tip} aria-label=${'Tick ' + h.name + ' today'} aria-pressed=${ticked(me, h.id, dy)} onClick=${function () { tickMe(h); }}><i style=${bg ? 'background:' + bg : ''}></i></button>`
        : html`<span key=${dy} class=${cls} title=${tip}><i style=${bg ? 'background:' + bg : ''}></i></span>`;
    };
    var addHabit = function (o) { B.habits = (B.habits || []).concat([{ id: 'h' + Date.now().toString(36), name: 'New habit', mode: o ? 'owned' : 'shared', owner: o || '', days: [1, 2, 3, 4, 5] }]); saveB(); setTimeout(function () { var ins = document.querySelectorAll('.hw-n'); if (ins.length) { var i = ins[ins.length - 1]; i.focus(); i.select(); } }, 60); };
    /* 1110n: habits live on the Habits page; here only the ones linked to this battlefront's target or KPIs */
    var habitsP = SR.BfHabits ? html`<${SR.BfHabits} me=${me} bfKey=${bfKey} clients=${p.clients} target=${B.target} />` : null;

    return html`<div class="gl gl-one"><div class="gl-right ms bf" style=${'--mcol:' + color}>
      ${hero}${mlRow}${kpiRow}${sheet}
      <div class="ms-two">${missions}${habitsP}</div></div></div>`;
  };

  /* tabs on a battlefront page: Missions, Tasks */
  SR.FrontTabs = function (p) {
    var t = useState(function () { try { return localStorage.getItem('sr_fronttab') || 'missions'; } catch (e) { return 'missions'; } }), tab = t[0], setTab = t[1];
    var go = function (k) { setTab(k); try { localStorage.setItem('sr_fronttab', k); } catch (e) {} };
    return html`<div><div class="gl-tabs" ref=${function (el) { SR.segRef(el); }}>${[['missions', 'Overview'], ['tasks', 'Missions']].map(function (x) { return html`<button type="button" key=${x[0]} class=${tab === x[0] ? 'on' : ''} onClick=${function () { go(x[0]); }}>${x[1]}</button>`; })}</div>
      ${tab === 'missions' ? html`<${SR.Goals} front=${p.front} me=${p.me} clients=${p.clients} allTasks=${p.allTasks} onToggle=${p.onToggle} onOpen=${p.onOpen} onPatch=${p.onPatch} goTasks=${function () { go('tasks'); }} />` : p.tasksNode}</div>`;
  };

  /* ---- Overview hub: every battlefront as a planet around the Eclipse orb ---- */
  SR.missionProg = function (m, F, ctx) {
    var G = SR.uiprefs.goals || {}, c = { sd: ctx.sd, M: m, F: F, clients: ctx.clients, tasks: ctx.tasks }, parts = [];
    (m.targets || []).forEach(function (t) { parts.push(pct(tval(t, c), t.goal)); });
    var ts = (ctx.tasks || []).filter(function (t) { return t.clientId === F.id && t.mission === m.id; });
    if (ts.length) parts.push(pct(ts.filter(function (t) { return t.done; }).length, ts.length));
    return parts.length ? Math.round(parts.reduce(function (a, b) { return a + b; }, 0) / parts.length) : 0;
  };
  var hexRgb = function (h) { var m = /^#([0-9a-f]{6})$/i.exec(h || ''); return m ? [parseInt(m[1].slice(0, 2), 16), parseInt(m[1].slice(2, 4), 16), parseInt(m[1].slice(4, 6), 16)] : [154, 163, 181]; };
  var rgba = function (c, a) { return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' + a + ')'; };
  var mixc = function (c, t, to) { return c.map(function (v) { return Math.round(v + (to - v) * t); }); };
  var TILT = 0.6;

  SR.hubEngine = function (cv, box, api) {
    var ctx = cv.getContext('2d'), W = 0, H = 0, dpr = 1, fit = 1, T = 0, drag = null, hover = null, sel = null, alive = true;
    var RMo = false; try { RMo = matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) {}
    var MS = RMo ? 0.15 : 1, FF = 'system-ui,sans-serif', MONO = 'ui-monospace,Menlo,monospace';
    try { FF = getComputedStyle(box).fontFamily || FF; } catch (e) {}
    var cam = { x: 0, y: 0, z: 1, tx: 0, ty: 0, tz: 1, follow: null }, st = {}, list = [], all = [];
    var stars = [], dust = [], i;
    for (i = 0; i < 240; i++) stars.push({ x: Math.random(), y: Math.random(), l: Math.random() < 0.6 ? 0 : Math.random() < 0.6 ? 1 : 2, s: Math.random() * 1.2 + 0.3, t: Math.random() * 6.28, k: Math.random() * 1.5 + 0.5 });
    for (i = 0; i < 44; i++) dust.push({ a: Math.random() * 6.28, d: 1.25 + Math.random() * 0.7, s: Math.random() * 1.4 + 0.4, v: (Math.random() * 0.08 + 0.02) * (Math.random() < 0.5 ? -1 : 1) });
    var pw = function () { return W > 700 ? 350 : 0; };
    var maxR = function () { var m = 0; list.forEach(function (f) { m = Math.max(m, st[f.id] ? st[f.id].R : 0); }); return Math.max(m, 300); };
    var resize = function () {
      var r = box.getBoundingClientRect(); dpr = Math.min(2, window.devicePixelRatio || 1); W = Math.max(300, r.width); H = Math.max(300, r.height);
      cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px';
      var f0 = fit; var mg = W < 700 ? 70 : 150; fit = Math.min(W / (2 * (maxR() + mg)), H / (2 * (maxR() * TILT + 150)));
      if (!f0 || !sel) { cam.tz = fit; if (!f0) cam.z = fit; }
    };
    var sync = function () {
      list = api.data(); all = [];
      list.forEach(function (f, i) {
        var s = st[f.id];
        if (!s) { var sv = (SR.uiprefs.hub || {})[f.id]; s = st[f.id] = { R: sv ? sv.R : 255 + i * 92, a: sv ? sv.a : -0.7 + i * 2.4, sp: 0.05 / (1 + i * 0.35), x: 0, y: 0, dy: 0, bob: 0 }; s.x = Math.cos(s.a) * s.R; s.y = Math.sin(s.a) * s.R * TILT; }
        f.s = s; f.r = 32 + Math.min(5, f.ms.length) * 4; f.ms.forEach(function (m, j) { m.f = f; m.j = j; if (m.x == null) { m.x = 0; m.y = 0; m.z = 0; m.ox = 1; } all.push(m); });
      });
      if (sel && !list.some(function (f) { return f.id === sel; })) { sel = null; cam.follow = null; api.onSelect(null); }
    };
    var sdep = function (f) { return 1 + Math.max(-1, Math.min(1, f.s.y / 260)) * 0.08; };
    var layout = function () {
      list.forEach(function (f) {
        var s = f.s, n = f.ms.length; s.bob = RMo ? 0 : Math.sin(T * 0.8 + s.R) * 3; s.dy = s.y + s.bob;
        f.ms.forEach(function (m, j) {
          var d = f.r + 36 + (j % 2) * 14, ang = T * 0.45 * MS * (j % 2 ? -1 : 1) + j * 6.283 / n + s.R;
          m.ox = Math.cos(ang) * d; m.oy = Math.sin(ang) * d * 0.55; m.z = Math.sin(ang); m.x = s.x + m.ox; m.y = s.dy + m.oy;
        });
      });
    };
    var byId = function (id) { for (var k = 0; k < list.length; k++) if (list[k].id === id) return list[k]; return null; };
    var update = function (dt) {
      T += dt; sync();
      list.forEach(function (f) {
        var s = f.s;
        if (drag && drag.f === f) { var k = 1 - Math.exp(-dt * 14); s.x += (drag.tx - s.x) * k; s.y += (drag.ty - s.y) * k; }
        else { s.a += s.sp * dt * MS; s.x = Math.cos(s.a) * s.R; s.y = Math.sin(s.a) * s.R * TILT; }
      });
      layout();
      if (cam.follow) { var f = byId(cam.follow); if (f) { var p = pw(); cam.tx = f.s.x + (p ? p / 2 / cam.tz : 0); cam.ty = f.s.dy + (p ? 0 : H * 0.22 / cam.tz); } }
      var k2 = 1 - Math.exp(-dt * (RMo ? 30 : 5.5));
      cam.x += (cam.tx - cam.x) * k2; cam.y += (cam.ty - cam.y) * k2; cam.z += (cam.tz - cam.z) * k2;
    };
    var w2s = function (x, y) { return [(x - cam.x) * cam.z + W / 2, (y - cam.y) * cam.z + H / 2]; };
    var s2w = function (x, y) { return [(x - W / 2) / cam.z + cam.x, (y - H / 2) / cam.z + cam.y]; };
    var overall = function () { return all.length ? all.reduce(function (a, m) { return a + m.p; }, 0) / all.length : 0; };
    var drawOrb = function () {
      var r = 58 * (1 + (RMo ? 0 : 0.025 * Math.sin(T * 1.2))), g = ctx.createRadialGradient(0, 0, r * 0.9, 0, 0, r * 3.4);
      g.addColorStop(0, 'rgba(255,214,150,.6)'); g.addColorStop(0.25, 'rgba(255,170,90,.2)'); g.addColorStop(1, 'rgba(255,150,80,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, r * 3.4, 0, 6.283); ctx.fill();
      dust.forEach(function (d) { var a = d.a + T * d.v * MS, rr = r * d.d; ctx.fillStyle = 'rgba(255,226,180,' + (0.25 + 0.2 * Math.sin(T + d.a)) + ')'; ctx.beginPath(); ctx.arc(Math.cos(a) * rr, Math.sin(a) * rr * 0.82, d.s / Math.sqrt(cam.z) * 0.8, 0, 6.283); ctx.fill(); });
      ctx.fillStyle = '#030307'; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.fill();
      var rim = ctx.createLinearGradient(r * 0.8, -r * 0.8, -r * 0.8, r * 0.8);
      rim.addColorStop(0, 'rgba(255,240,215,1)'); rim.addColorStop(0.45, 'rgba(255,190,120,.35)'); rim.addColorStop(1, 'rgba(255,190,120,0)');
      ctx.strokeStyle = rim; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(0, 0, r, 0, 6.283); ctx.stroke();
      ctx.textAlign = 'center'; ctx.font = '600 10px ' + FF; ctx.fillStyle = 'rgba(255,236,210,.85)'; ctx.fillText('E C L I P S E', 0, -4);
      ctx.font = '500 15px ' + MONO; ctx.fillStyle = '#fff'; ctx.fillText(all.length ? Math.round(overall()) + '%' : '–', 0, 16);
    };
    var drawPlanet = function (f) {
      var s = f.s, sc = sdep(f), r = f.r * sc, x = s.x, y = s.dy, c = f.c, on = sel === f.id, has = f.ms.length > 0;
      var g = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 2.6); g.addColorStop(0, rgba(c, on ? 0.45 : 0.28)); g.addColorStop(1, rgba(c, 0)); ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r * 2.6, 0, 6.283); ctx.fill();
      var sp = ctx.createRadialGradient(x - r * 0.4, y - r * 0.45, r * 0.1, x, y, r); sp.addColorStop(0, rgba(mixc(c, 0.55, 255), 1)); sp.addColorStop(0.5, rgba(c, 1)); sp.addColorStop(1, rgba(mixc(c, 0.75, 0), 1));
      ctx.globalAlpha = has ? 1 : 0.55; ctx.fillStyle = sp; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
      var rr = r + 9; ctx.lineWidth = 3.2; ctx.lineCap = 'round';
      ctx.strokeStyle = 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(x, y, rr, 0, 6.283); ctx.stroke();
      if (has && f.p > 0) { ctx.strokeStyle = rgba(mixc(c, 0.25, 255), 1); ctx.beginPath(); ctx.arc(x, y, rr, -1.5708, -1.5708 + 6.283 * Math.min(1, f.p / 100)); ctx.stroke(); }
      if (on) { ctx.setLineDash([3, 5]); ctx.lineWidth = 1; ctx.strokeStyle = rgba(c, 0.8); ctx.beginPath(); ctx.arc(x, y, rr + 9, 0, 6.283); ctx.stroke(); ctx.setLineDash([]); }
      ctx.textAlign = 'center'; ctx.fillStyle = 'rgba(8,8,16,.88)'; ctx.font = '500 ' + Math.round(r * 0.46) + 'px ' + MONO; ctx.fillText(has ? Math.round(f.p) + '%' : '–', x, y + r * 0.16);
      ctx.fillStyle = '#eceaf4'; ctx.font = '600 13px ' + FF; ctx.fillText(f.name, x, y + rr + 24);
      ctx.fillStyle = '#8b8aa0'; ctx.font = '400 10.5px ' + MONO; ctx.fillText(has ? f.ms.length + (f.ms.length > 1 ? ' missions' : ' mission') : 'no missions yet', x, y + rr + 38);
    };
    var drawMoon = function (m) {
      var f = m.f, c = f.c, sc = 1 + m.z * 0.15, r = 6 * sc * (hover === m ? 1.5 : 1), x = m.x, y = m.y, p = m.p / 100;
      ctx.strokeStyle = rgba(c, 0.12); ctx.lineWidth = 1 / cam.z; ctx.beginPath(); ctx.moveTo(f.s.x, f.s.dy); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = m.over ? 'rgba(229,83,75,.55)' : rgba(c, 0.2 + 0.8 * Math.min(1, p)); ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.fill();
      ctx.strokeStyle = m.over ? '#E5534B' : rgba(mixc(c, 0.3, 255), 1); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.arc(x, y, r, 0, 6.283); ctx.stroke();
      if (m.p >= 100) { ctx.strokeStyle = '#06070d'; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.moveTo(x - 2.4, y); ctx.lineTo(x - 0.6, y + 2); ctx.lineTo(x + 2.6, y - 2); ctx.stroke(); }
      if (sel === f.id || hover === m) { ctx.textAlign = m.ox >= 0 ? 'left' : 'right'; ctx.fillStyle = '#eceaf4'; ctx.font = '500 11px ' + FF; ctx.fillText(m.n, x + (m.ox >= 0 ? r + 7 : -r - 7), y + 4); }
    };
    var draw = function () {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.fillStyle = '#06070d'; ctx.fillRect(0, 0, W, H);
      var nx = -cam.x * 0.05 * cam.z, ny = -cam.y * 0.05 * cam.z, g = ctx.createRadialGradient(W * 0.25 + nx, H * 0.3 + ny, 0, W * 0.25 + nx, H * 0.3 + ny, Math.max(W, H) * 0.6);
      g.addColorStop(0, 'rgba(90,60,170,.22)'); g.addColorStop(1, 'rgba(90,60,170,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      g = ctx.createRadialGradient(W * 0.8 + nx, H * 0.75 + ny, 0, W * 0.8 + nx, H * 0.75 + ny, Math.max(W, H) * 0.55); g.addColorStop(0, 'rgba(40,150,140,.16)'); g.addColorStop(1, 'rgba(40,150,140,0)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
      var par = [0.04, 0.1, 0.2];
      stars.forEach(function (s) {
        var px = ((s.x * W * 1.4 - cam.x * par[s.l] * cam.z) % (W * 1.4) + W * 1.4) % (W * 1.4) - W * 0.2, py = ((s.y * H * 1.4 - cam.y * par[s.l] * cam.z) % (H * 1.4) + H * 1.4) % (H * 1.4) - H * 0.2;
        var a = 0.35 + (RMo ? 0 : 0.45 * Math.sin(T * s.k + s.t)) + (RMo ? 0.3 : 0);
        ctx.fillStyle = 'rgba(235,235,255,' + Math.max(0.08, a * (0.5 + s.l * 0.25)) + ')'; ctx.beginPath(); ctx.arc(px, py, s.s * (1 + s.l * 0.35), 0, 6.283); ctx.fill();
      });
      ctx.save(); ctx.translate(W / 2, H / 2); ctx.scale(cam.z, cam.z); ctx.translate(-cam.x, -cam.y);
      list.forEach(function (f) {
        var s = f.s, on = sel === f.id;
        ctx.beginPath(); ctx.ellipse(0, 0, s.R, s.R * TILT, 0, 0, 6.283); ctx.strokeStyle = rgba(f.c, on ? 0.35 : 0.1); ctx.lineWidth = (on ? 1.6 : 1) / cam.z; ctx.setLineDash([4 / cam.z, 8 / cam.z]); ctx.stroke(); ctx.setLineDash([]);
        ctx.beginPath(); ctx.moveTo(0, 0); ctx.quadraticCurveTo(s.x * 0.5 - s.y * 0.12, s.dy * 0.5 + s.x * 0.06, s.x, s.dy); ctx.strokeStyle = rgba(f.c, on ? 0.3 : 0.1); ctx.lineWidth = 1.2 / cam.z; ctx.stroke();
      });
      drawOrb();
      list.slice().sort(function (a, b) { return a.s.dy - b.s.dy; }).forEach(function (f) { f.ms.forEach(function (m) { if (m.z < 0) drawMoon(m); }); drawPlanet(f); f.ms.forEach(function (m) { if (m.z >= 0) drawMoon(m); }); });
      ctx.restore();
    };
    var planetAt = function (wx, wy) { var b = null; list.forEach(function (f) { if (Math.hypot(wx - f.s.x, wy - f.s.dy) <= f.r * sdep(f) + 14) b = f; }); return b; };
    var moonAt = function (wx, wy) { var b = null; all.forEach(function (m) { if (Math.hypot(wx - m.x, wy - m.y) <= 12) b = m; }); return b; };
    var pos = function (e) { var r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    var select = function (f) { sel = f.id; cam.follow = f.id; cam.tz = Math.max(cam.tz, fit * 1.6); api.onSelect(f.id); };
    var deselect = function () { sel = null; cam.follow = null; cam.tx = 0; cam.ty = 0; cam.tz = fit; api.onSelect(null); };
    var zoomAt = function (sx, sy, fac) {
      var nz = Math.min(fit * 4, Math.max(fit * 0.45, cam.tz * fac));
      if (cam.follow) { cam.tz = nz; return; }
      var wx = (sx - W / 2) / cam.tz + cam.tx, wy = (sy - H / 2) / cam.tz + cam.ty; cam.tz = nz; cam.tx = wx - (sx - W / 2) / nz; cam.ty = wy - (sy - H / 2) / nz;
    };
    var onDown = function (e) {
      try { cv.setPointerCapture(e.pointerId); } catch (x) {}
      var p = pos(e), w = s2w(p[0], p[1]), f = planetAt(w[0], w[1]);
      drag = { f: f, sx: p[0], sy: p[1], lx: p[0], ly: p[1], moved: false, gx: f ? f.s.x - w[0] : 0, gy: f ? f.s.y - w[1] : 0, tx: f ? f.s.x : 0, ty: f ? f.s.y : 0 };
      cv.classList.add('grabbing'); api.tip(null);
    };
    var onMove = function (e) {
      var p = pos(e), w = s2w(p[0], p[1]);
      if (drag) {
        if (Math.hypot(p[0] - drag.sx, p[1] - drag.sy) > 4) drag.moved = true;
        if (drag.f) { drag.tx = w[0] + drag.gx; drag.ty = w[1] + drag.gy; }
        else if (drag.moved) { var dx = (p[0] - drag.lx) / cam.z, dy = (p[1] - drag.ly) / cam.z; cam.x -= dx; cam.y -= dy; cam.tx = cam.x; cam.ty = cam.y; cam.follow = null; }
        drag.lx = p[0]; drag.ly = p[1]; return;
      }
      hover = moonAt(w[0], w[1]); var pl = planetAt(w[0], w[1]);
      cv.classList.toggle('hit', !!(hover || pl || Math.hypot(w[0], w[1]) < 58));
      api.tip(hover ? { x: Math.min(p[0] + 14, W - 230), y: p[1] + 14, n: hover.n, p: hover.p, due: hover.due } : null);
    };
    var onUp = function (e) {
      if (!drag) return; var d = drag; drag = null; cv.classList.remove('grabbing');
      if (d.f) {
        var f = d.f;
        if (!d.moved) select(f);
        else { var yy = f.s.y / TILT, R = Math.min(760, Math.max(150, Math.hypot(f.s.x, yy))); f.s.a = Math.atan2(yy, f.s.x); f.s.R = R; var h = Object.assign({}, SR.uiprefs.hub || {}); h[f.id] = { R: Math.round(R), a: +f.s.a.toFixed(3) }; SR.uiprefs.hub = h; }
      } else if (!d.moved) { var p = pos(e), w = s2w(p[0], p[1]); if (Math.hypot(w[0], w[1]) < 64 || sel) deselect(); }
    };
    var onWheel = function (e) { e.preventDefault(); var p = pos(e); zoomAt(p[0], p[1], Math.exp(-e.deltaY * 0.0015)); };
    var onKey = function (e) { if (e.key === 'Escape' && sel) deselect(); };
    var onLeave = function () { hover = null; api.tip(null); };
    cv.addEventListener('pointerdown', onDown); cv.addEventListener('pointermove', onMove); cv.addEventListener('pointerup', onUp); cv.addEventListener('pointercancel', onUp); cv.addEventListener('pointerleave', onLeave);
    cv.addEventListener('wheel', onWheel, { passive: false }); window.addEventListener('keydown', onKey);
    var ro = null; try { ro = new ResizeObserver(resize); ro.observe(box); } catch (e) { window.addEventListener('resize', resize); }
    sync(); layout(); resize(); cam.z = cam.tz = fit;
    var last = performance.now(), raf = 0;
    var frame = function (now) { if (!alive) return; var dt = Math.min(0.05, (now - last) / 1000); last = now; update(dt); draw(); raf = requestAnimationFrame(frame); };
    raf = requestAnimationFrame(frame);
    return {
      select: function (id) { var f = byId(id); if (f) select(f); }, deselect: deselect, zoom: function (fac) { zoomAt(W / 2, H / 2, fac); },
      destroy: function () { alive = false; cancelAnimationFrame(raf); cv.removeEventListener('pointerdown', onDown); cv.removeEventListener('pointermove', onMove); cv.removeEventListener('pointerup', onUp); cv.removeEventListener('pointercancel', onUp); cv.removeEventListener('pointerleave', onLeave); cv.removeEventListener('wheel', onWheel); window.removeEventListener('keydown', onKey); if (ro) ro.disconnect(); else window.removeEventListener('resize', resize); }
    };
  };

  /* ---------- 1107i: Goals hub. One card per battlefront (business areas and live clients): target, pace, milestones, KPIs, tasks. Map view = the old constellation ---------- */
  SR.GoalsHub = function (p) {
    var rs = useState(0), re = function () { rs[1](rs[0] + 1); rs[0]++; };
    var vS = useState(function () { try { return localStorage.getItem('sr_goalsview') || 'cards'; } catch (e) { return 'cards'; } }), view = vS[0];
    var setView = function (v) { vS[1](v); try { localStorage.setItem('sr_goalsview', v); } catch (e) {} };
    var hr = React.useRef(null); React.useLayoutEffect(function () { if (SR.segInd) SR.segInd(hr.current); });
    var G = SR.uiprefs.goals || { missions: [] }, BF = G.bf || {}, ms = G.missions || [];
    var live = (p.clients || []).filter(function (c) { return !c.ended; }), cid = {}; live.forEach(function (c) { cid[c.id] = 1; });
    var fronts = SR.fronts([]).filter(function (f) { return !cid[f.id]; }).map(function (f) { return { F: f, cl: false }; }).concat(live.map(function (c) { return { F: c, cl: true }; }));
    var bOf = function (F) { if (BF[F.id]) return BF[F.id]; var main = ms.filter(function (m) { return m.front === F.id && (m.targets || []).length; })[0]; return main ? { target: Object.assign({}, main.targets[0], { title: main.name, start: main.start || '', due: main.due || '' }), kpis: [], milestones: [], habits: main.habits || [] } : { target: null, kpis: [], milestones: [] }; };
    var kinds = []; fronts.forEach(function (x) { var B = bOf(x.F); [B.target].concat(B.kpis || []).forEach(function (t) { if (t && SYNC[t.kind]) kinds.push(t.kind); }); });
    var kRef = React.useRef([]); kRef.current = kinds;
    var sd = SR.salesData(re, kinds);
    React.useEffect(function () { var iv = setInterval(function () { SR.salesData(re, kRef.current); }, 20000); return function () { clearInterval(iv); }; }, []);
    var day = function (d) { return new Date(d + 'T12:00:00'); };
    var rows = fronts.map(function (x) {
      var F = x.F, B = bOf(F), T = B.target, open = (p.tasks || []).filter(function (t) { return t.clientId === F.id && !t.done; }), late = open.filter(function (t) { return t.date && SR.dueDay(t) < SR.TODAY; }).length;
      var r = { F: F, cl: x.cl, B: B, T: T, open: open.length, late: late, kpis: (B.kpis || []).length, st: 'none' };
      if (T) {
        var pm = { id: 'bf', start: T.start, due: T.due, targets: [T], habits: [] }, cx = { sd: sd, M: pm, F: F, clients: p.clients, tasks: p.tasks, pid: F.id, proj: '' };
        var v = +tval(T, cx) || 0, g = +T.goal || 0, low = !!((SYNC[T.kind] || {}).lower || (!SYNC[T.kind] && T.lower));
        var pc = low ? (v <= 0 ? (g > 0 ? 100 : 0) : pct(g, v)) : pct(v, g);
        var d = T.due ? Math.round((day(T.due) - day(SR.TODAY)) / 864e5) : null;
        var el = T.start && T.due && T.due > T.start ? Math.max(0, Math.min(100, Math.round((day(SR.TODAY) - day(T.start)) / (day(T.due) - day(T.start)) * 100))) : null;
        r.st = pc >= 100 ? 'ok' : d != null && d < 0 ? 'bad' : el == null ? 'ok' : pc + 10 >= el ? 'ok' : pc + 25 >= el ? 'warn' : 'bad';
        r.pace = pc >= 100 ? 'Reached' : d != null && d < 0 ? 'Overdue' : el == null ? 'No dates' : pc + 10 >= el ? 'On track' : pc + 25 >= el ? 'A bit behind' : 'Behind';
        var mon = !!(MONEY[T.kind] || (!SYNC[T.kind] && T.unit === '$')), suf = SYNC[T.kind] ? (SYNC[T.kind].unit || '') : (T.unit === '$' || T.unit === '__other' || !T.unit ? '' : T.unit === '%' || T.unit === 'x' ? T.unit : ' ' + T.unit);
        var fm = function (n) { return mon ? (n >= 10000 ? '$' + (Math.round(n / 100) / 10) + 'k' : SR.money(n)) : Math.round(n).toLocaleString() + suf; };
        var mls = (B.milestones || []).filter(function (m) { return +m.value > 0; });
        r.pc = pc; r.el = el; r.d = d; r.val = fm(v); r.goal = fm(g); r.title = T.title || T.name || 'Target';
        r.ms = mls.length; r.msDone = mls.filter(function (m) { return m.done || (low ? v <= +m.value : v >= +m.value); }).length;
      }
      return r;
    });
    /* 1107j: groups ("fronts") you make yourself; each battlefront sits in one. Saved in SR.uiprefs.goalGroups / goalGroupOf */
    var GG = (SR.uiprefs.goalGroups && SR.uiprefs.goalGroups.length) ? SR.uiprefs.goalGroups : [{ id: 'g_business', name: 'Business' }, { id: 'g_clients', name: 'Clients' }];
    var GOF = SR.uiprefs.goalGroupOf || {}, gids = {}; GG.forEach(function (g) { gids[g.id] = 1; });
    var grpOf = function (r) { var g = GOF[r.F.id]; return g && gids[g] ? g : (r.cl ? (gids.g_clients ? 'g_clients' : GG[0].id) : (gids.g_business ? 'g_business' : GG[0].id)); };
    var saveG = function (list, of) { SR.uiprefs.goalGroups = list; if (of) SR.uiprefs.goalGroupOf = of; re(); };
    var nS = useState(null), naming = nS[0], setNaming = nS[1];
    var moveTo = function (r, gid) { var of = Object.assign({}, GOF); of[r.F.id] = gid; saveG(GG.slice(), of); };
    var rowMenu = function (e, r) { e.preventDefault(); e.stopPropagation(); var cur = grpOf(r), pos = e.type === 'contextmenu' ? [e.clientX, e.clientY] : (function () { var b = e.currentTarget.getBoundingClientRect(); return [b.right - 180, b.bottom + 4]; })();
      SR.openMenuAt(pos[0], pos[1], [{ label: 'Open', fn: function () { open(r); } }, { head: 'Move to front' }].concat(GG.map(function (g) { return { label: (g.id === cur ? '✓ ' : '') + g.name, fn: function () { if (g.id !== cur) moveTo(r, g.id); } }; }))); };
    var grpMenu = function (e, g) { e.preventDefault(); e.stopPropagation(); var b = e.currentTarget.getBoundingClientRect();
      SR.openMenuAt(b.left, b.bottom + 4, [{ label: 'Rename front', fn: function () { setNaming({ id: g.id, v: g.name }); } }].concat(GG.length > 1 ? [{ sep: true }, { label: 'Delete front', danger: true, fn: function () { var left = GG.filter(function (x) { return x.id !== g.id; }), of = Object.assign({}, GOF); Object.keys(of).forEach(function (k) { if (of[k] === g.id) delete of[k]; }); saveG(left, of); } }] : [])); };
    var commitName = function () { if (!naming) return; var v = String(naming.v || '').trim(); if (v && naming.id === '__bf') { var nid = SR.act && SR.act.addFront ? SR.act.addFront(v) : null; if (nid) { var of = Object.assign({}, GOF); of[nid] = naming.g; saveG(GG.slice(), of); } setNaming(null); return; } if (v) { if (naming.id === '__new') saveG(GG.concat([{ id: 'g_' + Date.now().toString(36), name: v }])); else saveG(GG.map(function (g) { return g.id === naming.id ? Object.assign({}, g, { name: v }) : g; })); } setNaming(null); };
    var nameIn = function () { return html`<input class="gt-in" autofocus value=${naming.v} placeholder=${naming.id === '__bf' ? 'Battlefront name' : 'Front name'} onInput=${function (e) { var v = e.target.value; setNaming(function (o) { return Object.assign({}, o, { v: v }); }); }} onKeyDown=${function (e) { if (e.key === 'Enter') commitName(); if (e.key === 'Escape') setNaming(null); }} onBlur=${commitName} />`; };
    var cIc = SR.clientIcons(p.clients || []);
    /* 1107k: + on a front adds a battlefront straight into it (or onboards a client there) */
    var addIn = function (e, g) { e.preventDefault(); e.stopPropagation(); var b = e.currentTarget.getBoundingClientRect();
      SR.openMenuAt(b.left, b.bottom + 4, [{ label: 'New battlefront', fn: function () { setNaming({ id: '__bf', g: g.id, v: '' }); } }, { label: 'Onboard a client', fn: function () { if (SR.act && SR.act.onboard) SR.act.onboard(g.id); } }]); };
    var open = function (r) { if (r.cl && p.openTarget) p.openTarget(r.F.id); else p.openFront(r.F.id); };
    var row = function (r) { var F = r.F;
      return html`<div key=${F.id} class=${'gt-r ' + r.st} role="button" tabindex="0" onClick=${function () { open(r); }} onKeyDown=${function (e) { if (e.key === 'Enter') open(r); }} onContextMenu=${function (e) { rowMenu(e, r); }}>
        <span class="gt-nm">${r.cl ? SR.ClientMark(F, 22, cIc[F.id]) : SR.FrontMark(F, 22)}<b>${F.name}</b></span>
        <span class="gt-tg">${r.T ? r.title : html`<em>Set a target</em>`}</span>
        <span class="gt-pg">${r.T ? html`<span class="gt-bar" data-tip=${r.el == null || r.pc >= 100 ? null : r.pc + '% done, ' + r.el + '% of the time used'}><i style=${'width:' + Math.min(100, r.pc) + '%'}></i>${r.el == null || r.pc >= 100 ? null : html`<s style=${'left:' + r.el + '%'}></s>`}</span><b>${r.pc}%</b>` : null}</span>
        <span class="gt-v">${r.T ? html`${r.val} <em>of ${r.goal}</em>` : null}</span>
        <span class="gt-pc">${r.T ? html`<b>${r.pace}</b>${r.d == null || r.pc >= 100 || r.d < 0 ? null : html`<em>${r.d === 0 ? 'Due today' : r.d + (r.d === 1 ? ' day left' : ' days left')}</em>`}` : null}</span>
        <span class="gt-tk">${r.open || html`<em>0</em>`}${r.late ? html`<b>${r.late} late</b>` : null}</span>
        <button type="button" class="gt-more" aria-label=${'Options for ' + F.name} onClick=${function (e) { rowMenu(e, r); }}>⋯</button></div>`; };
    return html`<div ref=${hr} class="gh">
      <div class="gh-head"><h1>Battlefronts</h1>
        <div class="gh-acts">${view === 'map' ? null : html`<button type="button" class="fin-add" onClick=${function () { setNaming({ id: '__new', v: '' }); }}><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13"/></svg>New front</button>`}
        <div class="hm-seg" role="tablist" aria-label="View">${[['cards', 'Table'], ['map', 'Map']].map(function (v) { return html`<button key=${v[0]} type="button" role="tab" aria-selected=${view === v[0]} class=${view === v[0] ? 'on' : ''} onClick=${function () { setView(v[0]); }}>${v[1]}</button>`; })}</div></div></div>
      ${view === 'map' ? html`<${SR.GoalsMap} groups=${GG.map(function (g) { return { g: g, list: rows.filter(function (r) { return grpOf(r) === g.id; }) }; })} icons=${cIc} open=${open} />` : html`<div class="gt">
        <div class="gt-h"><span>Battlefront</span><span>Target</span><span>Progress</span><span>Now</span><span>Pace</span><span>Open tasks</span><span></span></div>
        ${GG.map(function (g) { var list = rows.filter(function (r) { return grpOf(r) === g.id; });
          return html`<section key=${g.id} class="gt-g"><div class="gt-gh">${naming && naming.id === g.id ? nameIn() : html`<b onDblClick=${function () { setNaming({ id: g.id, v: g.name }); }}>${g.name}</b>`}<span>${list.length}</span><button type="button" class="gt-plus" aria-label=${'Add a battlefront to ' + g.name} onClick=${function (e) { addIn(e, g); }}><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5.5v13M5.5 12h13"/></svg></button><button type="button" class="gt-more" aria-label=${'Options for ' + g.name} onClick=${function (e) { grpMenu(e, g); }}>⋯</button></div>
            ${list.map(row)}${naming && naming.id === '__bf' && naming.g === g.id ? html`<div class="gt-r gt-newr"><span class="gt-nm"><span class="sr-bfm gt-ph" style="width:24px;height:24px;border-radius:8px"></span>${nameIn()}</span></div>` : null}
            ${!list.length && !(naming && naming.g === g.id) ? html`<div class="gt-empty">Empty. Press + to add a battlefront, or right-click one to move it here.</div>` : null}</section>`; })}
        ${naming && naming.id === '__new' ? html`<section class="gt-g"><div class="gt-gh">${nameIn()}</div></section>` : null}
      </div>`}
    </div>`;
  };

  /* 1107l: Goals map as a small galaxy. Each front is a glowing core with orbit paths; its battlefronts orbit it slowly
     (business areas as stars coloured by pace, clients as planets in their own colour). Click a front to drift in,
     click a battlefront for its card. Esc or All fronts drifts back out. Hover an orbit to pause it. */
  var GM_HUE = ['#D9A441', '#4B8BE0', '#8B7CF6', '#3FA796', '#E0674A', '#C45A9B'];
  var GM_SKY = (function () { var sd = 11, rnd = function () { sd = (sd * 9301 + 49297) % 233280; return sd / 233280; }, o = [];
    for (var i = 0; i < 170; i++) o.push({ x: rnd() * 100, y: rnd() * 100, z: rnd() < 0.12 ? 2 : rnd() < 0.5 ? 1.4 : 1, a: 0.25 + rnd() * 0.6, tw: rnd() < 0.3, d: (rnd() * 6).toFixed(2) });
    return o; })();
  SR.GoalsMap = function (p) {
    var boxR = React.useRef(null), szS = useState([900, 560]), sz = szS[0];
    var fS = useState(null), foc = fS[0], setFoc = fS[1], sS = useState(null), sel = sS[0], setSel = sS[1];
    React.useLayoutEffect(function () {
      var el = boxR.current; if (!el) return;
      var m = function () { var w = el.clientWidth, h = el.clientHeight; szS[1](function (o) { return o[0] === w && o[1] === h ? o : [w, h]; }); };
      m(); var ro = window.ResizeObserver ? new ResizeObserver(m) : null; if (ro) ro.observe(el); else window.addEventListener('resize', m);
      return function () { if (ro) ro.disconnect(); else window.removeEventListener('resize', m); };
    }, []);
    React.useEffect(function () { var k = function (e) { if (e.key !== 'Escape' || document.querySelector('.ctx:not(.bye),.sr-navmenu:not(.bye)')) return; if (sel) setSel(null); else if (foc) setFoc(null); }; window.addEventListener('keydown', k); return function () { window.removeEventListener('keydown', k); }; }, [sel, foc]);
    var W = sz[0], H = sz[1], G = p.groups || [], n = Math.max(1, G.length);
    var narrow = W < 640, cols = narrow ? 1 : n <= 3 ? n : Math.min(n, Math.ceil(Math.sqrt(n * W / H))), rowsN = Math.ceil(n / cols);
    var cw = W / cols, ch = H / rowsN, R = Math.max(50, Math.min(cw * 0.42, ch * 0.4));
    var lay = G.map(function (x, i) { var c = i % cols, r = Math.floor(i / cols), inRow = r === rowsN - 1 ? n - cols * (rowsN - 1) : cols; return { x: (cols - inRow) * cw / 2 + cw * (c + 0.5), y: ch * (r + 0.5) }; });
    var fi = -1; G.forEach(function (x, i) { if (x.g.id === foc) fi = i; });
    var selR = null; if (fi > -1) G[fi].list.forEach(function (r) { if (r.F.id === sel) selR = r; });
    var side = selR && W > 1000 ? 330 : 0, s = 1, T = function (pt) { return pt; };
    if (fi > -1) { var Rf = Math.min((W - side) * 0.46, H * 0.43), c0 = lay[fi], fx = (W - side) / 2, fy = H / 2; s = Rf / R; T = function (pt) { return { x: fx + (pt.x - c0.x) * s, y: fy + (pt.y - c0.y) * s }; }; }
    /* ring 0 = outer path, ring 1 = inner path (only when a front has more than 10) */
    var ringsOf = function (m) { return m > 10 ? [0.8, 0.5] : [0.72]; };
    var avg = function (list) { var t = list.filter(function (r) { return r.T && !r.cl; }); return t.length ? Math.round(t.reduce(function (a, r) { return a + r.pc; }, 0) / t.length) : null; };
    var bg = function (e) { if (e.target !== e.currentTarget && !(e.target.classList && e.target.classList.contains('gm-bgx'))) return; if (sel) setSel(null); else if (foc) setFoc(null); };
    var px = function (v) { return Math.round(v * 10) / 10 + 'px'; };
    var sky = fi > -1 ? (function () { var c = lay[fi]; return 'transform:scale(1.18) translate(' + px((W / 2 - c.x) * 0.06) + ',' + px((H / 2 - c.y) * 0.06) + ')'; })() : '';
    var node = function (x, i, r, j, rad, ang) { var on = fi === i, hid = fi > -1 && !on, pc = r.T ? Math.min(100, r.pc) : 0, cc = r.F.color || '#8E96A3';
      var ox = Math.cos(ang) * R * rad * s, oy = Math.sin(ang) * R * rad * s;
      return html`<button key=${r.F.id} type="button" class=${'gm-n ' + (r.cl ? 'cl' : r.st) + (on ? ' big' : '') + (sel === r.F.id ? ' sel' : '') + (hid ? ' hid' : '')} tabindex=${hid ? -1 : 0} aria-label=${r.F.name + (r.cl ? '' : r.T ? ', ' + r.pc + '%, ' + r.pace : ', no target')} style=${'--cc:' + cc + ';transform:translate(' + px(ox) + ',' + px(oy) + ')'} onClick=${function (e) { e.stopPropagation(); setFoc(x.g.id); setSel(sel === r.F.id && on ? null : r.F.id); }}>
        <span class="gm-up"><span class="gm-fl" style=${'animation-delay:-' + (j * 1.7 % 7).toFixed(1) + 's'}>
          <i class="gm-dot">${r.cl ? SR.Icon((p.icons || {})[r.F.id] || 'briefcase', 10) : null}</i>
          <span class="gm-t">${!r.cl ? html`<svg class="gm-ring" viewBox="0 0 64 64" width="64" height="64" aria-hidden="true"><circle cx="32" cy="32" r="29.5" class="gm-tr"/>${r.T ? html`<circle cx="32" cy="32" r="29.5" class="gm-ta" pathLength="100" stroke-dasharray=${Math.max(0.5, pc) + ' 100'} transform="rotate(-90 32 32)"/>` : null}</svg>` : null}${(r.cl ? SR.ClientMark(r.F, 40, (p.icons || {})[r.F.id]) : SR.FrontMark(r.F, 40))}</span>
          <span class="gm-l"><b>${r.F.name}</b>${r.cl ? null : html`<em>${r.T ? r.pc + '%' : 'No target'}</em>`}</span>
        </span></span></button>`; };
    var C = selR;
    return html`<div class=${'gm' + (fi > -1 ? ' foc' : '')} ref=${boxR} onClick=${bg}>
      <div class="gm-sky gm-bgx" style=${sky}>${GM_SKY.map(function (t, i) { return html`<i key=${i} class=${t.tw ? 'tw' : ''} style=${'left:' + t.x + '%;top:' + t.y + '%;width:' + t.z + 'px;height:' + t.z + 'px;opacity:' + t.a + (t.tw ? ';animation-delay:-' + t.d + 's' : '')}></i>`; })}<b class="gm-neb a"></b><b class="gm-neb b"></b></div>
      ${G.map(function (x, i) { var c = T(lay[i]), r = R * s, hid = fi > -1 && fi !== i, hue = GM_HUE[i % GM_HUE.length], rings = ringsOf(x.list.length), a = avg(x.list);
        return html`<div key=${'f' + x.g.id} class=${'gm-f' + (hid ? ' hid' : '') + (fi === i ? ' on' : '')} style=${'left:' + px(c.x - r) + ';top:' + px(c.y - r) + ';width:' + px(2 * r) + ';height:' + px(2 * r)} onClick=${function (e) { if (fi === i) { bg(e); return; } e.stopPropagation(); setSel(null); setFoc(x.g.id); }}>
          <span class="gm-arm gm-bgx"></span>${rings.map(function (rr, k) { return html`<span key=${k} class="gm-path gm-bgx" style=${'inset:' + ((1 - rr) / 2 * 100) + '%'}></span>`; })}
          <span class="gm-core gm-bgx"></span></div>`; })}
      ${G.map(function (x, i) { var c = T(lay[i]), hid = fi > -1 && fi !== i, a = avg(x.list);
        return html`<div key=${'c' + x.g.id} class=${'gm-c' + (hid ? ' hid' : '') + (fi === i ? ' on' : '')} style=${'left:' + px(c.x) + ';top:' + px(c.y)}><b>${x.g.name}</b></div>`; })}
      ${G.map(function (x, i) { var c = T(lay[i]), m = x.list.length, rings = ringsOf(m), hid = fi > -1 && fi !== i, paused = fi === i && !!C;
        return rings.map(function (rad, k) { var mine = x.list.filter(function (r, j) { return rings.length === 1 || j % 2 === k; }), cnt = mine.length;
          return html`<div key=${'o' + x.g.id + k} class=${'gm-orb' + (k ? ' in' : '') + (hid ? ' hid' : '') + (paused ? ' stop' : '')} style=${'left:' + px(c.x) + ';top:' + px(c.y)}>
            ${mine.map(function (r, j) { return node(x, i, r, j + k, rad, -Math.PI / 2 + (k ? Math.PI / Math.max(1, cnt) : 0) + 2 * Math.PI * j / Math.max(1, cnt)); })}</div>`; }); })}
      <button type="button" class=${'gm-back' + (fi > -1 ? ' on' : '')} tabindex=${fi > -1 ? 0 : -1} onClick=${function (e) { e.stopPropagation(); setSel(null); setFoc(null); }}><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M14.5 6 8.5 12l6 6"/></svg>All fronts</button>
      <div class="gm-key"><span class="ok">On track</span><span class="warn">A bit behind</span><span class="bad">Behind</span><span class="none">No target</span></div>
      <aside class=${'gm-card' + (C ? ' on' : '')} onClick=${function (e) { e.stopPropagation(); }}>${C ? html`
        <div class="gm-ch">${(C.cl ? SR.ClientMark(C.F, 34, (p.icons || {})[C.F.id]) : SR.FrontMark(C.F, 34))}<div><b>${C.F.name}</b><em>${C.cl ? 'Client' : C.T ? C.title : 'No target yet'}</em></div><button type="button" class="gm-x" aria-label="Close" onClick=${function () { setSel(null); }}>×</button></div>
        ${!C.cl && C.T ? html`<div class="gm-big"><strong>${C.pc}%</strong><span class=${'gh-pace ' + C.st}>${C.pace}</span></div>
          <div class=${'gt-bar gm-bar ' + C.st}><i style=${'width:' + Math.min(100, C.pc) + '%'}></i>${C.el != null && C.pc < 100 ? html`<s style=${'left:' + C.el + '%'}></s>` : null}</div>
          <div class="gm-rows"><div><span>Now</span><b>${C.val} <em>of ${C.goal}</em></b></div>${C.d != null ? html`<div><span>Time left</span><b>${C.d < 0 ? Math.abs(C.d) + ' days over' : C.d + ' days'}</b></div>` : null}${C.ms ? html`<div><span>Milestones</span><b>${C.msDone} of ${C.ms}</b></div>` : null}<div><span>Open tasks</span><b>${C.open}${C.late ? html` <em class="late">· ${C.late} late</em>` : null}</b></div></div>` : html`<div class="gm-rows"><div><span>Open tasks</span><b>${C.open}${C.late ? html` <em class="late">· ${C.late} late</em>` : null}</b></div></div>`}
        <button type="button" class="gm-open" onClick=${function () { p.open(C); }}>${C.cl ? 'Open client' : C.T ? 'Open' : 'Set a target'}</button>` : null}</aside>
    </div>`;
  };

  SR.Hub = function (p) {
    var rs = useState(0), re = function () { rs[1](rs[0] + 1); rs[0]++; };
    var selS = useState(null), selId = selS[0], setSel = selS[1], tipS = useState(null), tip = tipS[0], setTip = tipS[1];
    var cvR = React.useRef(null), boxR = React.useRef(null), engR = React.useRef(null), dataR = React.useRef([]);
    var G = SR.uiprefs.goals || { missions: [] }, ms = G.missions || [], kinds = [];
    ms.forEach(function (m) { (m.targets || []).forEach(function (t) { if (SYNC[t.kind]) kinds.push(t.kind); }); });
    var kRef = React.useRef([]); kRef.current = kinds;
    var sd = SR.salesData(re, kinds);
    var fronts = SR.fronts([]);
    var data = fronts.map(function (F) {
      var mine = ms.filter(function (m) { return m.front === F.id; }), items = mine.map(function (m) {
        var d = m.due ? Math.round((new Date(m.due + 'T12:00:00') - new Date(SR.TODAY + 'T12:00:00')) / 864e5) : null, pc = SR.missionProg(m, F, { sd: sd, clients: p.clients, tasks: p.tasks });
        return { id: m.id, n: m.name, p: pc, due: m.due ? 'due ' + short(m.due) : 'no date', over: d != null && d < 0 && pc < 100 };
      });
      return { id: F.id, name: F.name, c: hexRgb(F.color), ms: items, p: items.length ? items.reduce(function (a, x) { return a + x.p; }, 0) / items.length : 0, open: (p.tasks || []).filter(function (t) { return t.clientId === F.id && !t.done; }).length, color: F.color };
    });
    dataR.current = data;
    React.useEffect(function () {
      var eng = SR.hubEngine(cvR.current, boxR.current, { data: function () { return dataR.current; }, onSelect: function (id) { setSel(id); }, tip: function (t) { setTip(t); } });
      engR.current = eng; var iv = setInterval(function () { SR.salesData(re, kRef.current); }, 20000);
      return function () { clearInterval(iv); eng.destroy(); engR.current = null; };
    }, []);
    var F = selId ? data.filter(function (f) { return f.id === selId; })[0] : null, col = F ? 'rgb(' + F.c.join(',') + ')' : '#fff';
    var total = data.reduce(function (a, f) { return a + f.ms.length; }, 0);
    return html`<div class="hb" ref=${boxR}>
      <canvas class="hb-cv" ref=${cvR} aria-label="Map of all battlefronts"></canvas>
      <div class="hb-top"><h1>Overview</h1><p>${data.length} battlefronts · ${total} missions</p></div>
      <div class="hb-tools"><button type="button" aria-label="Zoom in" onClick=${function () { engR.current && engR.current.zoom(1.3); }}>+</button><button type="button" aria-label="Zoom out" onClick=${function () { engR.current && engR.current.zoom(1 / 1.3); }}>−</button><button type="button" aria-label="Reset view" onClick=${function () { engR.current && engR.current.deselect(); }}>⌖</button></div>
      ${selId ? null : html`<div class="hb-hint">Drag a planet to move it · drag space to pan · scroll to zoom · click a planet to focus</div>`}
      ${tip ? html`<div class="hb-tip" style=${'left:' + tip.x + 'px;top:' + tip.y + 'px'}><b>${tip.n}</b><span>${Math.round(tip.p)}% · ${tip.due}</span></div>` : null}
      <aside class=${'hb-panel' + (F ? ' on' : '')} aria-live="polite">${F ? html`<div class="hb-ph"><span class="hb-dot" style=${'background:' + col}></span><h2>${F.name}</h2><button type="button" class="hb-close" aria-label="Close" onClick=${function () { engR.current && engR.current.deselect(); }}>×</button></div>
        <div class="hb-big"><strong>${F.ms.length ? Math.round(F.p) + '%' : '–'}</strong><span>${F.ms.length ? 'average across ' + F.ms.length + (F.ms.length > 1 ? ' missions' : ' mission') : 'no missions yet'}</span></div>
        <ul class="hb-ms">${F.ms.map(function (m) { return html`<li key=${m.id}><button type="button" onClick=${function () { SR._pickM = m.id; p.openFront(F.id); }}><div class="hb-mr"><b>${m.n}</b><i>${Math.round(m.p)}%</i></div><div class="hb-bar"><div style=${'width:' + Math.min(100, m.p) + '%;background:' + (m.over ? '#E5534B' : col)}></div></div><div class="hb-due">${m.over ? 'Overdue · ' : ''}${m.due}${m.p >= 100 ? ' · done' : ''}</div></button></li>`; })}</ul>
        <div class="hb-due" style="margin-top:14px">${F.open} open task${F.open === 1 ? '' : 's'}</div>
        <button type="button" class="hb-open" onClick=${function () { p.openFront(F.id); }}>Open ${F.name}</button>` : null}</aside>
    </div>`;
  };

})(window.SR);

/* 1110n: Habits page (SR.HabitsPage under Battlefronts in the menu), pop-up SR.HabitSheet, rows SR.HabitRows
   (also on a battlefront page for habits linked to its target), helpers SR.habit.
   Saved in SR.uiprefs.habits = [{id, name, kind 'check'|'count', goal, unit, bf (battlefront: front id, client id
   or client::project), tgt (target or KPI id, optional), who 'me'|'all'|'team', owner, rep (in Mission Report),
   cad {t:'days', days} | {t:'week', n} | {t:'month', n} | {t:'every', n, u 'd'|'w'|'m'}, icon, color, start, pauses}].
   Ticks: per person SR.gt(name)[habit id][day] = number (1 for a check-in), same store as the old battlefront habits.
   Days off: SR.uiprefs.habitOff = {team: [day], people: {name: [day]}}; day based habits skip them.
   Rules: a period that ends short resets the streak; 7 in a row earns a shield (max 2) that saves 1 miss;
   a period that ended yesterday can still be done today; paused days and days off never count.
   Old battlefront habits are copied in once with the same ids (ticks carry over); the old lists stay saved. */
(function (SR) {
  var html = SR.html, useState = React.useState;
  var DL = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];
  var COLORS = ['#5DB98B', '#8CBBE8', '#D9A35B', '#B48CF2', '#4FC1B0', '#E07A8B', '#E8C35A', '#9AA0A6'];
  var HI = {
    target: ['<circle cx="12" cy="12" r="8.4"/>', '<circle cx="12" cy="12" r="8.4"/><circle cx="12" cy="12" r="4.6"/><circle cx="12" cy="12" r="1" fill="currentColor"/>'],
    phone: ['<path d="M6.6 3.6h2.2l1.6 4-1.6 1.6a11 11 0 005.6 5.6l1.6-1.6 4 1.6v2.2a2 2 0 01-2.1 2A15.6 15.6 0 014.6 5.7a2 2 0 012-2.1z"/>', '<path d="M6.6 3.6h2.2l1.6 4-1.6 1.6a11 11 0 005.6 5.6l1.6-1.6 4 1.6v2.2a2 2 0 01-2.1 2A15.6 15.6 0 014.6 5.7a2 2 0 012-2.1z"/>'],
    mail: ['<rect x="3" y="5.6" width="18" height="12.8" rx="2.7"/>', '<rect x="3" y="5.6" width="18" height="12.8" rx="2.7"/><path d="M3.8 7.4l7 5.1a2 2 0 002.4 0l7-5.1"/>'],
    chat: ['<path d="M4 6.4A2.4 2.4 0 016.4 4h11.2A2.4 2.4 0 0120 6.4v7.8a2.4 2.4 0 01-2.4 2.4H10l-4.6 3.4v-3.4h-.1A1.3 1.3 0 014 15.3z"/>', '<path d="M4 6.4A2.4 2.4 0 016.4 4h11.2A2.4 2.4 0 0120 6.4v7.8a2.4 2.4 0 01-2.4 2.4H10l-4.6 3.4v-3.4h-.1A1.3 1.3 0 014 15.3z"/><path d="M8.4 9.4h7.2M8.4 12.4h4.4"/>'],
    pen: ['<path d="M15.6 4.4l4 4L9 19H5v-4z"/>', '<path d="M15.6 4.4l4 4L9 19H5v-4z"/><path d="M13.4 6.6l4 4"/>'],
    trend: ['<path d="M8 15.2l3.2-3.6 2.7 2.5L19.3 8v11.2H8z"/>', '<path d="M4 4.2v14a1.8 1.8 0 001.8 1.8H20"/><path d="M8 15.2l3.2-3.6 2.7 2.5L19.3 8"/><path d="M15.7 8h3.6v3.6"/>'],
    gym: ['<rect x="6.6" y="7" width="3" height="10" rx="1.2"/><rect x="14.4" y="7" width="3" height="10" rx="1.2"/>', '<rect x="6.6" y="7" width="3" height="10" rx="1.2"/><rect x="14.4" y="7" width="3" height="10" rx="1.2"/><path d="M9.6 12h4.8M3.6 9.6v4.8M20.4 9.6v4.8M3.6 12h3M17.4 12h3"/>'],
    book: ['<path d="M4.4 5.4c2.6-.9 5.2-.6 7.6 1v13c-2.4-1.6-5-1.9-7.6-1z"/>', '<path d="M4.4 5.4c2.6-.9 5.2-.6 7.6 1v13c-2.4-1.6-5-1.9-7.6-1zM19.6 5.4c-2.6-.9-5.2-.6-7.6 1v13c2.4-1.6 5-1.9 7.6-1z"/>'],
    moon: ['<path d="M19.2 14.6A7.8 7.8 0 019.4 4.8a7.8 7.8 0 109.8 9.8z"/>', '<path d="M19.2 14.6A7.8 7.8 0 019.4 4.8a7.8 7.8 0 109.8 9.8z"/>'],
    drop: ['<path d="M12 3.6c3.4 4 5.6 7.2 5.6 10a5.6 5.6 0 01-11.2 0c0-2.8 2.2-6 5.6-10z"/>', '<path d="M12 3.6c3.4 4 5.6 7.2 5.6 10a5.6 5.6 0 01-11.2 0c0-2.8 2.2-6 5.6-10z"/><path d="M9.4 14.2a2.6 2.6 0 002.4 2.4"/>'],
    walk: ['<circle cx="13.4" cy="4.8" r="1.8"/>', '<circle cx="13.4" cy="4.8" r="1.8"/><path d="M10.4 20l2-5.6 2.8 2.4V20M12.4 14.4l.8-5.2-3.4 1.6-1.4 3M13.2 9.2l2.4 2.6 2.6.8"/>'],
    sun: ['<circle cx="12" cy="12" r="4"/>', '<circle cx="12" cy="12" r="4"/><path d="M12 3.4v1.8M12 18.8v1.8M3.4 12h1.8M18.8 12h1.8M5.9 5.9l1.3 1.3M16.8 16.8l1.3 1.3M5.9 18.1l1.3-1.3M16.8 7.2l1.3-1.3"/>'],
    heart: ['<path d="M12 19.4s-7.4-4.4-7.4-9.6A4.1 4.1 0 0112 7.4a4.1 4.1 0 017.4 2.4c0 5.2-7.4 9.6-7.4 9.6z"/>', '<path d="M12 19.4s-7.4-4.4-7.4-9.6A4.1 4.1 0 0112 7.4a4.1 4.1 0 017.4 2.4c0 5.2-7.4 9.6-7.4 9.6z"/>'],
    flame: ['<path d="M12 20.4a6 6 0 01-6-6c0-3.4 2.6-5.4 3.6-8.8 1.4 1.6 2 3 2.2 4.4 1-.6 1.6-1.6 1.8-2.8 2.4 2 4.4 4.6 4.4 7.2a6 6 0 01-6 6z"/>', '<path d="M12 20.4a6 6 0 01-6-6c0-3.4 2.6-5.4 3.6-8.8 1.4 1.6 2 3 2.2 4.4 1-.6 1.6-1.6 1.8-2.8 2.4 2 4.4 4.6 4.4 7.2a6 6 0 01-6 6z"/>'],
    shield: ['<path d="M12 3.6l7 2.6v5.4c0 4.4-3 7.6-7 8.8-4-1.2-7-4.4-7-8.8V6.2z"/>', '<path d="M12 3.6l7 2.6v5.4c0 4.4-3 7.6-7 8.8-4-1.2-7-4.4-7-8.8V6.2z"/>']
  };
  var PICK_ICONS = ['target', 'phone', 'mail', 'chat', 'pen', 'trend', 'gym', 'book', 'moon', 'drop', 'walk', 'sun', 'heart'];
  var ic = function (n, z) { var I = HI[n] || HI.target; return html`<svg class="ni hbi" viewBox="0 0 24 24" width=${z || 16} height=${z || 16} fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" dangerouslySetInnerHTML=${{ __html: '<g class="ni-s">' + I[0] + '</g>' + I[1] }}></svg>`; };
  var check = html`<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path class="hb-ck" d="M5.5 12.5l4.5 4.5 9-9"/></svg>`;
  var A = function (d, n) { return SR.addDays(d, n); };
  var wdOf = function (d) { return new Date(d + 'T12:00:00').getDay(); };
  var monOf = function (d) { return A(d, -((wdOf(d) + 6) % 7)); };
  var addM = function (d, n) { var y = +d.slice(0, 4), m = +d.slice(5, 7) - 1 + n, dd = +d.slice(8, 10); var t = new Date(Date.UTC(y, m, 1)); var last = new Date(Date.UTC(t.getUTCFullYear(), t.getUTCMonth() + 1, 0)).getUTCDate(); t.setUTCDate(Math.min(dd, last)); return t.toISOString().slice(0, 10); };
  var short = function (d) { return new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }); };
  var dm = function (d) { return new Date(d + 'T12:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' }); };

  var H = SR.habit = {};
  H.TEMPLATES = [
    { g: 'Business', name: 'Plan tomorrow before 6pm', icon: 'pen' }, { g: 'Business', name: '90 minutes deep work, no email', icon: 'target' },
    { g: 'Business', name: '20 cold calls before 10am', kind: 'count', goal: 20, unit: 'calls', icon: 'phone' }, { g: 'Business', name: '5 LinkedIn comments on prospects', kind: 'count', goal: 5, unit: 'comments', icon: 'chat' },
    { g: 'Business', name: 'Post on LinkedIn', cad: { t: 'week', n: 3 }, icon: 'pen' }, { g: 'Business', name: 'Record 1 short video', cad: { t: 'week', n: 2 }, icon: 'sun' },
    { g: 'Business', name: 'Send a Loom update to a client', cad: { t: 'week', n: 1 }, icon: 'mail' }, { g: 'Business', name: 'Ask a client for a review or referral', cad: { t: 'month', n: 1 }, icon: 'heart' },
    { g: 'Business', name: '30 minutes learning', icon: 'book' }, { g: 'Business', name: 'Listen back to 1 sales call', cad: { t: 'week', n: 1 }, icon: 'phone' },
    { g: 'Business', name: 'Inbox zero by end of day', icon: 'mail' }, { g: 'Business', name: 'Team stand-up held', who: 'all', icon: 'chat' },
    { g: 'Business', name: 'Weekly review', cad: { t: 'days', days: [5] }, icon: 'trend' }, { g: 'Business', name: 'Quarterly strategy review', cad: { t: 'every', n: 3, u: 'm' }, icon: 'target' },
    { g: 'Personal', name: 'Gym or training', cad: { t: 'week', n: 4 }, icon: 'gym' }, { g: 'Personal', name: '10k steps', kind: 'count', goal: 10000, unit: 'steps', cad: { t: 'days', days: [0, 1, 2, 3, 4, 5, 6] }, icon: 'walk' },
    { g: 'Personal', name: 'Water', kind: 'count', goal: 8, unit: 'glasses', cad: { t: 'days', days: [0, 1, 2, 3, 4, 5, 6] }, icon: 'drop' }, { g: 'Personal', name: 'Read 10 pages', cad: { t: 'days', days: [0, 1, 2, 3, 4, 5, 6] }, icon: 'book' },
    { g: 'Personal', name: 'Sleep by 11pm', cad: { t: 'days', days: [0, 1, 2, 3, 4, 5, 6] }, icon: 'moon' }, { g: 'Personal', name: 'No phone the first hour', cad: { t: 'days', days: [0, 1, 2, 3, 4, 5, 6] }, icon: 'sun' },
    { g: 'Personal', name: 'Meditate 10 minutes', cad: { t: 'days', days: [0, 1, 2, 3, 4, 5, 6] }, icon: 'heart' }, { g: 'Personal', name: 'Journal, 3 lines', cad: { t: 'days', days: [0, 1, 2, 3, 4, 5, 6] }, icon: 'pen' },
    { g: 'Personal', name: 'Protein goal', kind: 'count', goal: 150, unit: 'g', cad: { t: 'days', days: [0, 1, 2, 3, 4, 5, 6] }, icon: 'gym' }, { g: 'Personal', name: 'Call family or a friend', cad: { t: 'week', n: 1 }, icon: 'phone' }
  ];

  /* ---------- data ---------- */
  H.list = function () { return Array.isArray(SR.uiprefs.habits) ? SR.uiprefs.habits : []; };
  H.save = function (arr) { SR.uiprefs.habits = arr; };
  H.visible = function (me) { return H.list().filter(function (h) { return h.who !== 'me' || h.owner === me; }); };
  H.people = function (h) { return h.who === 'me' ? [h.owner] : SR.TEAM.slice(); };
  H.startOf = function (h) {
    if (h.start) return h.start;
    var ms = /^h[0-9a-z]+$/.test(h.id || '') ? parseInt(h.id.slice(1), 36) : 0;
    return ms > 1.5e12 && ms < 4e12 ? new Date(ms).toISOString().slice(0, 10) : SR.TODAY;
  };
  H.cad = function (h) { return h.cad && h.cad.t ? h.cad : { t: 'days', days: h.days && h.days.length ? h.days : [1, 2, 3, 4, 5] }; };
  H.off = function () { var o = SR.uiprefs.habitOff || {}; return { team: o.team || [], people: o.people || {} }; };
  H.paused = function (h, d) { return (h.pauses || []).some(function (p) { return p[0] <= d && (!p[1] || d <= p[1]); }); };
  H.isPaused = function (h) { return (h.pauses || []).some(function (p) { return !p[1] && p[0] <= SR.TODAY; }); };
  H.dayOff = function (d, n) { var o = H.off(); return o.team.indexOf(d) > -1 || (n && n !== '__team' && n !== '__all' && (o.people[n] || []).indexOf(d) > -1) || ((n === '__team' || n === '__all') && Object.keys(o.people).some(function (k) { return (o.people[k] || []).indexOf(d) > -1; })); };
  H.val = function (n, h, d) { if (n !== '__team' && n !== '__all' && h.kind === 'auto' && H.autoVal) { var av = H.autoVal(n, h, d); if (av != null) return av; } if (n === '__all') return Math.min.apply(null, H.people(h).map(function (x) { return H.val(x, h, d); })); if (n === '__team') return SR.TEAM.reduce(function (s, x) { return s + H.val(x, h, d); }, 0); var m = SR.gt(n)[h.id]; return m && m[d] ? +m[d] || 0 : 0; };
  H.goalOf = function (h) { return h.kind === 'count' || (h.kind === 'auto' && !(H.AUTO && H.AUTO[h.src] && H.AUTO[h.src].check)) ? Math.max(1, +h.goal || 1) : 1; };
  H.dayDone = function (n, h, d) { return H.val(n, h, d) >= H.goalOf(h); };
  /* who carries a streak: each person, or the team as 1 */
  /* whose streak a row shows: Everyone habits share 1 streak that breaks when anyone misses */
  var DLN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
  H.sk = function (h, me) { return h.who === 'team' ? '__team' : h.who === 'all' ? '__all' : me; };
  H.missedBy = function (h, s) { return h.who === 'all' ? H.people(h).filter(function (x) { return H.doneIn(x, h, s) < s.need; }) : []; };
  H.streakers = function (h) { return h.who === 'team' ? ['__team'] : H.people(h); };
  /* periods (slots) from the start to today: {from, to, need} */
  H.slots = function (h, n) {
    var T = SR.TODAY, c = H.cad(h), st = H.startOf(h), lim = A(T, -400), out = [], d, i;
    if (st < lim) st = lim;
    if (c.t === 'days') {
      for (d = st, i = 0; d <= T && i < 420; d = A(d, 1), i++) if ((c.days || []).indexOf(wdOf(d)) > -1 && !H.paused(h, d) && !H.dayOff(d, n)) out.push({ from: d, to: d, need: 1 });
    } else if (c.t === 'week') {
      for (d = monOf(st), i = 0; d <= T && i < 60; d = A(d, 7), i++) { var e = A(d, 6); if (!H.paused(h, d) && !H.paused(h, e)) out.push({ from: d < st ? st : d, to: e, need: Math.max(1, +c.n || 1) }); }
    } else if (c.t === 'month') {
      for (d = st.slice(0, 8) + '01', i = 0; d <= T && i < 14; d = addM(d, 1), i++) { var e2 = A(addM(d, 1), -1); if (!H.paused(h, e2)) out.push({ from: d < st ? st : d, to: e2, need: Math.max(1, +c.n || 1) }); }
    } else {
      var N = Math.max(1, +c.n || 1), nx = function (x) { return c.u === 'm' ? addM(x, N) : A(x, c.u === 'w' ? 7 * N : N); };
      for (d = H.startOf(h), i = 0; d <= T && i < 400; d = nx(d), i++) { var e3 = A(nx(d), -1); if (e3 >= lim && !H.paused(h, e3)) out.push({ from: d, to: e3, need: 1 }); }
    }
    return out;
  };
  H.doneIn = function (n, h, s) { if (n === '__all') return Math.min.apply(null, H.people(h).map(function (x) { return H.doneIn(x, h, s); })); var k = 0; for (var d = s.from; d <= s.to && d <= SR.TODAY; d = A(d, 1)) if (H.dayDone(n, h, d)) k++; return k; };
  /* streak, best, shields, per-slot state: done | miss | saved | open | now */
  H.stats = function (h, n) {
    var T = SR.TODAY, Y = A(T, -1), r = { cur: 0, best: 0, sh: 0, lost: null, slots: [] };
    H.slots(h, n).forEach(function (s) {
      var got = H.doneIn(n, h, s), ok = got >= s.need, x = { from: s.from, to: s.to, need: s.need, got: got, st: '' };
      if (s.to >= T) { x.st = ok ? 'done' : 'now'; if (ok) { r.cur++; } }
      else if (ok) { x.st = 'done'; r.cur++; if (r.cur % 7 === 0 && r.sh < 2) r.sh++; }
      else if (s.to === Y) x.st = 'open';
      else if (r.sh > 0) { r.sh--; x.st = 'saved'; }
      else { if (r.cur >= 3) r.lost = { n: r.cur, d: s.to, by: n === '__all' ? H.missedBy(h, s) : [] }; r.cur = 0; x.st = 'miss'; }
      if (r.cur > r.best) r.best = r.cur;
      r.slots.push(x);
    });
    return r;
  };
  H.cadLabel = function (h) {
    var c = H.cad(h);
    if (c.t === 'week') return c.n + 'x a week'; if (c.t === 'month') return c.n + 'x a month';
    if (c.t === 'every') { var u = { d: 'day', w: 'week', m: 'month' }[c.u || 'd']; if (c.u === 'm' && c.n == 3) return 'Every quarter'; if (c.u === 'm' && c.n == 12) return 'Every year'; return +c.n === 1 ? 'Every ' + u : 'Every ' + c.n + ' ' + u + 's'; }
    var s = (c.days || []).slice().sort().join('');
    if (s === '0123456') return 'Every day'; if (s === '12345') return 'Weekdays'; if (s === '06') return 'Weekends';
    var N = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
    return [1, 2, 3, 4, 5, 6, 0].filter(function (x) { return (c.days || []).indexOf(x) > -1; }).map(function (x) { return N[x]; }).join(', ');
  };
  H.dueToday = function (h, n) { var c = H.cad(h), T = SR.TODAY; if (H.paused(h, T) || T < H.startOf(h)) return false; if (c.t === 'days') return (c.days || []).indexOf(wdOf(T)) > -1 && !H.dayOff(T, n); return true; };
  H.upsert = function (h) {
    var keep = ['id', 'name', 'kind', 'src', 'goal', 'unit', 'bf', 'tgt', 'who', 'owner', 'rep', 'cad', 'icon', 'color', 'start', 'pauses', 'from'], c = {};
    keep.forEach(function (k) { if (h[k] !== undefined) c[k] = h[k]; });
    var l = H.list(), has = l.some(function (x) { return x.id === h.id; });
    H.save(has ? l.map(function (x) { return x.id === h.id ? c : x; }) : l.concat([c]));
  };
  H.remove = function (h) { H.save(H.list().filter(function (x) { return x.id !== h.id; })); };
  H.setPause = function (h, on) {
    var T = SR.TODAY, ps = (h.pauses || []).map(function (p) { return p.slice(); });
    if (on) { if (!ps.some(function (p) { return !p[1]; })) ps.push([T, null]); }
    else ps = ps.map(function (p) { return p[1] ? p : p[0] >= T ? null : [p[0], A(T, -1)]; }).filter(Boolean);
    H.upsert(Object.assign({}, h, { pauses: ps }));
  };
  /* battlefronts: options, names and marks */
  H.bfOpts = function (clients) { return SR.frontOpts ? SR.frontOpts(clients) : []; };
  H.bfName = function (v, clients) {
    if (!v) return 'No battlefront';
    var o = H.bfOpts(clients).filter(function (x) { return x.v === v; })[0];
    if (o) return o.l + (o.d && String(v).indexOf('::') > -1 ? ' · ' + o.d : '');
    var id = String(v).split('::')[0], f = SR.FRONTS && SR.FRONTS[id]; if (f) return f.name;
    var c = (clients || []).filter(function (x) { return String(x.id) === id; })[0]; return c ? c.name : 'Battlefront';
  };
  /* 1110q: a habit wears its battlefront's colour (client colour or the battlefront's own); no battlefront = its own colour */
  H.colOf = function (h) {
    var id = String(h && h.bf || '').split('::')[0]; if (!id) return h.color || '#5DB98B';
    var c = (SR._clients || []).filter(function (x) { return String(x.id) === id; })[0]; if (c && c.color) return c.color;
    var f = (SR.fronts ? SR.fronts([]) : []).filter(function (x) { return x.id === id; })[0];
    return f && f.color || h.color || '#5DB98B';
  };
  H.bfMark = function (v, clients, z) {
    var id = String(v || '').split('::')[0], c = (clients || []).filter(function (x) { return String(x.id) === id; })[0];
    if (c && SR.ClientMark) return SR.ClientMark(c, z || 22, SR.clientIcons(clients)[c.id]);
    var f = (SR.fronts ? SR.fronts([]) : []).filter(function (x) { return x.id === id; })[0];
    return f && SR.FrontMark ? SR.FrontMark(f, z || 22) : SR.FrontMark ? SR.FrontMark({ id: 'personal', name: 'Personal', icon: 'heart' }, z || 22) : null;
  };
  H.targetsOf = function (v) {
    if (!v) return [];
    var key = String(v).replace('::', ':'), B = ((SR.uiprefs.goals || {}).bf || {})[key];
    if (!B) return [];
    return (B.target ? [{ v: B.target.id, l: 'Target: ' + (B.target.title || B.target.name) }] : []).concat((B.kpis || []).map(function (k) { return { v: k.id, l: 'KPI: ' + k.name }; })).filter(function (x) { return x.v; });
  };
  /* copy the old battlefront habits in once (same ids, so ticks carry over); old lists stay saved */
  H.migrate = function () {
    var G = SR.uiprefs.goals; if (!G || !G.bf) return false;
    var add = [], have = {}, moved = false; H.list().forEach(function (h) { have[h.id] = 1; });
    Object.keys(G.bf).forEach(function (k) {
      var B = G.bf[k]; if (!B || B.habitsMoved || !(B.habits || []).length) return;
      B.habits.forEach(function (o) { if (!o.id || have[o.id]) return; have[o.id] = 1;
        add.push({ id: o.id, name: o.name || 'Habit', kind: 'check', bf: String(k).replace(':', '::'), tgt: B.target && B.target.id || '', who: o.mode === 'owned' && o.owner ? 'me' : 'all', owner: o.owner || SR.TEAM[0], rep: true, cad: { t: 'days', days: o.days || [1, 2, 3, 4, 5] }, icon: 'target', color: '#8CBBE8', start: H.startOf(o), pauses: [], from: 'bf' }); });
      moved = true;
    });
    if (!moved) return false;
    var bf = Object.assign({}, G.bf); Object.keys(bf).forEach(function (k) { if (bf[k] && (bf[k].habits || []).length && !bf[k].habitsMoved) bf[k] = Object.assign({}, bf[k], { habitsMoved: true }); });
    SR.uiprefs.goals = Object.assign({}, G, { bf: bf });
    if (add.length) H.save(H.list().concat(add));
    return true;
  };
  /* Mission Report: habits due today that this person ticks and that are set to show there */
  H.reportItems = function (me) {
    if (!me) return [];
    if (H.syncAuto) H.syncAuto(me);
    return H.visible(me).filter(function (h) { return h.rep !== false && H.people(h).indexOf(me) > -1 && H.dueToday(h, me); }).map(function (h) {
      var n = h.who === 'team' ? '__team' : me, st = H.stats(h, n), cur = st.slots[st.slots.length - 1], c = H.cad(h);
      /* day habits: done or failed today. Weekly, monthly and every-N habits: listed when done today, or failed when their period ends today short */
      if (c.t === 'days') return { name: h.name, done: H.dayDone(n, h, SR.TODAY) };
      if (H.dayDone(n, h, SR.TODAY)) return { name: h.name, done: true };
      if (cur && cur.to === SR.TODAY && cur.got < cur.need) return { name: h.name, done: false };
      return null;
    }).filter(Boolean);
  };

  /* ---------- fun ---------- */
  var MILES = { 3: 'Day 3. The habit is forming.', 7: '7 in a row. Shield earned.', 14: '14 in a row. 2 shields.', 21: '21 in a row. This is who you are now.', 30: '30 in a row.', 50: '50 in a row. Unbreakable.', 66: '66 in a row. It is automatic now.', 100: '100 in a row. Legend.', 200: '200 in a row.', 365: '365 in a row. 1 whole year.' };
  var sparks = function (el, color) {
    if (!el || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var r = el.getBoundingClientRect(), host = document.querySelector('.nsb') || document.body;
    for (var i = 0; i < 10; i++) {
      var s = document.createElement('i'); s.className = 'hb-spark'; s.style.cssText = 'left:' + (r.left + r.width / 2) + 'px;top:' + (r.top + r.height / 2) + 'px;background:' + color;
      host.appendChild(s);
      var a = i / 10 * Math.PI * 2, dist = 16 + Math.random() * 14;
      s.animate([{ transform: 'translate(-50%,-50%) scale(1)', opacity: 1 }, { transform: 'translate(calc(-50% + ' + Math.cos(a) * dist + 'px),calc(-50% + ' + Math.sin(a) * dist + 'px)) scale(.3)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.2,.8,.3,1)' }).onfinish = (function (x) { return function () { x.remove(); }; })(s);
    }
  };
  H.add = function (me, h, d, by, el, allToday) {
    var g = SR.gt(me), before = H.val(me, h, d), n = H.sk(h, me), wasDone = H.dayDone(n, h, d), s0 = H.stats(h, n).cur;
    g[h.id] = Object.assign({}, g[h.id] || {});
    var v = Math.max(0, before + by); if (v) g[h.id][d] = v; else delete g[h.id][d];
    var nowDone = H.dayDone(n, h, d);
    if (d === SR.TODAY && H.dayDone(me, h, d)) H.nudgeDone(me, h);
    if (by > 0 && SR.playTick && (nowDone || h.kind === 'count')) SR.playTick();
    if (!wasDone && nowDone) {
      sparks(el, h.color || '#5DB98B');
      var st = H.stats(h, n), msg = st.cur > s0 && MILES[st.cur] ? h.name + ': ' + MILES[st.cur] : '';
      if (!msg && allToday && allToday()) msg = 'Every habit due today is done. Flawless.';
      if (!msg && d !== SR.TODAY) msg = 'Yesterday saved. Streak kept.';
      if (msg && SR.toast) SR.toast(msg);
    }
  };

  /* ---------- rows (Habits page and battlefront page) ---------- */
  SR.HabitRows = function (p) {
    var me = p.me, list = p.list, T = SR.TODAY, Y = A(T, -1), week = [0, 1, 2, 3, 4, 5, 6].map(function (i) { return A(monOf(T), i); });
    var allToday = function () { return H.visible(me).filter(function (x) { return H.people(x).indexOf(me) > -1 && H.cad(x).t === 'days' && H.dueToday(x, me); }).every(function (x) { return H.dayDone(x.who === 'team' ? '__team' : me, x, T); }); };
    var bump = function (h, d, by, el) { H.add(me, h, d, by, el, allToday); p.re(); };
    var menu = function (e, h) {
      e.stopPropagation(); var r = e.currentTarget.getBoundingClientRect();
      var nn = H.nudgeable(me, h).map(function (x) { var was = H.nudgeOf(h, x); return { label: was ? x + ' nudged ' + H.ago(was.ts) : 'Nudge ' + x, fn: function () { if (H.nudge(me, h, x)) { if (SR.toast) SR.toast(x + ' got a nudge in Eclipse'); p.re(); } } }; });
      var items = nn.concat([{ label: 'Edit', fn: function () { p.onEdit(h); } }, { label: H.isPaused(h) ? 'Resume' : 'Pause', fn: function () { var was = H.isPaused(h); H.setPause(h, !was); p.re(); if (SR.toast) SR.toast(was ? h.name + ' resumed' : h.name + ' paused. Paused days never break a streak.'); } },
        { label: 'Delete', danger: true, fn: function () { SR.fold('.hp-r[data-hid="' + CSS.escape(h.id) + '"]', function () { SR.undoable('Habit "' + h.name + '" deleted', function () { H.remove(h); p.re(); }); }); } }]);
      SR.openMenuAt(Math.max(8, r.right - 150), r.bottom + 4, items);
    };
    var circle = function (h, sl, cls, tip, inner, click) {
      return click ? html`<button type="button" key=${sl.k} class=${'hb-c ' + cls} title=${tip} aria-label=${tip} onClick=${click}>${inner}</button>` : html`<span key=${sl.k} class=${'hb-c ' + cls} title=${tip}>${inner}</span>`;
    };
    var cells = function (h, n, st, canMe) {
      var c = H.cad(h), col = H.colOf(h);
      if (c.t === 'days') {
        var map = {}; st.slots.forEach(function (s) { map[s.from] = s; });
        return week.map(function (d) {
          var s = map[d], isT = d === T;
          if (d > T) return html`<span key=${d} class=${'hb-c ' + ((c.days || []).indexOf(wdOf(d)) > -1 ? 'fut' : 'rest')}><i></i></span>`;
          if (!s) return html`<span key=${d} class=${'hb-c rest' + (isT ? ' today' : '')} title=${short(d) + (H.paused(h, d) ? ' · paused' : H.dayOff(d, n) ? ' · day off' : d < H.startOf(h) ? '' : ' · not a habit day')}><i></i></span>`;
          var v = H.val(n, h, d), g = H.goalOf(h), part = h.kind === 'count' && v > 0 && v < g;
          var who = h.who === 'all' ? SR.TEAM.filter(function (x) { return H.dayDone(x, h, d); }) : [];
          var fill = s.st === 'done' ? col : part ? 'conic-gradient(' + col + ' 0 ' + Math.round(v / g * 360) + 'deg,transparent 0)' : h.who === 'all' && who.length ? 'conic-gradient(' + col + ' 0 ' + Math.round(who.length / SR.TEAM.length * 360) + 'deg,transparent 0)' : '';
          var cls = (isT ? 'today ' : '') + (d === Y ? 'yday ' : '') + (s.st === 'done' ? 'full got' : s.st === 'miss' ? 'miss' : s.st === 'saved' ? 'saved' : fill ? 'got' : '');
          var tip = short(d) + ' · ' + (s.st === 'done' ? 'done' : s.st === 'saved' ? 'saved by a shield' : s.st === 'miss' ? 'missed' : s.st === 'open' ? 'still open today' : 'to do') + (h.kind === 'count' ? ' · ' + v + ' of ' + g : '') + (h.who === 'all' && SR.TEAM.length > 1 ? ' · ' + SR.TEAM.map(function (x) { return x + (H.dayDone(x, h, d) ? ' done' : s.st === 'miss' || s.st === 'saved' ? ' missed' : ' not yet'); }).join(', ') : '');
          var inner = html`<i style=${fill ? 'background:' + fill : ''}>${s.st === 'done' ? check : s.st === 'saved' ? ic('shield', 11) : null}</i>`;
          var can = canMe && h.kind !== 'count' && h.kind !== 'auto' && (isT || (d === Y && s.st === 'open'));
          return circle(h, { k: d }, cls, tip, inner, can ? function (e) { bump(h, d, H.dayDone(me, h, d) ? -H.val(me, h, d) : 1, e.currentTarget); } : null);
        });
      }
      var sl = st.slots.slice(-6), out = sl.map(function (s, i) {
        var lab = c.t === 'week' ? 'Week of ' + dm(s.from) : c.t === 'month' ? new Date(s.from + 'T12:00:00').toLocaleDateString('en-GB', { month: 'long' }) : dm(s.from) + ' to ' + dm(s.to);
        var mb = h.who === 'all' && (s.st === 'miss' || s.st === 'saved') ? H.missedBy(h, s) : [];
        var tip = lab + ' · ' + s.got + ' of ' + s.need + (mb.length ? ' · missed by ' + mb.join(', ') : '') + (s.st === 'saved' ? ' · saved by a shield' : s.st === 'miss' ? ' · missed' : s.st === 'open' ? ' · still open today' : '');
        var fill = s.st === 'done' ? col : s.got ? 'conic-gradient(' + col + ' 0 ' + Math.round(s.got / s.need * 360) + 'deg,transparent 0)' : '';
        return circle(h, { k: s.from }, (s.st === 'done' ? 'full got' : s.st === 'miss' ? 'miss' : s.st === 'saved' ? 'saved' : fill ? 'got' : '') + (s.to >= T ? ' today' : ''), tip, html`<i style=${fill ? 'background:' + fill : ''}>${s.st === 'done' ? check : s.st === 'saved' ? ic('shield', 11) : null}</i>`, null);
      });
      return out;
    };
    var action = function (h, n, st, canMe) {
      var col = H.colOf(h), c = H.cad(h), ms = n === me ? st : c.t !== 'days' ? H.stats(h, me) : st, cur = ms.slots[ms.slots.length - 1];
      if (!canMe) return html`<span class="hp-who">${h.who === 'me' ? h.owner : ''}</span>`;
      if (H.isPaused(h)) return html`<span class="hp-who">Paused</span>`;
      if (!H.dueToday(h, me)) { var nx = ''; if (c.t === 'days') for (var k = 1; k < 15 && !nx; k++) { var dd = A(T, k); if ((c.days || []).indexOf(wdOf(dd)) > -1 && !H.dayOff(dd, me) && !H.paused(h, dd)) nx = k === 1 ? 'Tomorrow' : DLN[wdOf(dd)]; } return html`<span class="hp-who" title=${T < H.startOf(h) ? 'Starts ' + short(H.startOf(h)) : 'Not a habit day today. Check in opens on the next habit day.'}>${T < H.startOf(h) ? 'Starts ' + dm(H.startOf(h)) : (h.pauses || []).some(function (q) { return q[1] && q[0] <= T && T <= q[1]; }) ? 'Back ' + dm(A((h.pauses || []).filter(function (q) { return q[1] && q[0] <= T && T <= q[1]; })[0][1], 1)) : nx === 'Tomorrow' ? 'Tomorrow' : nx ? 'Next ' + nx : 'Not today'}</span>`; }
      if (H.isAuto(h)) {
        var av = H.val(me, h, T), ag = H.goalOf(h), aok = av >= ag, a = H.AUTO[h.src];
        return html`<span class=${'hp-auto' + (aok ? ' ok' : '')} style=${'--hc:' + col} title=${'Ticks itself from ' + a.src + (a.check ? '' : ': ' + av + ' of ' + ag + (a.unit ? ' ' + a.unit : ''))}><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 3L5 13.5h6L10 21l8-10.5h-6z"/></svg>${a.check ? (aok ? 'Done' : 'Not yet') : html`<b>${av}</b><small>/${ag}</small>`}</span>`;
      }
      if (h.kind === 'count') {
        var v = h.who === 'team' ? H.val('__team', h, T) : H.val(me, h, T), g = H.goalOf(h), ok = v >= g;
        return html`<span class=${'hp-cnt' + (ok ? ' ok' : '')} style=${'--hc:' + col}><button type="button" aria-label="Take 1 off" disabled=${!H.val(me, h, T)} onClick=${function (e) { bump(h, T, -1, e.currentTarget); }}>−</button><b title=${(h.who === 'team' ? 'Team total today: ' : 'Today: ') + v + ' of ' + g + (h.unit ? ' ' + h.unit : '')}>${v}<small>/${g}</small></b><button type="button" aria-label="Add 1" onClick=${function (e) { bump(h, T, 1, e.currentTarget); }}>+</button></span>`;
      }
      var mine = H.dayDone(me, h, T), full = mine || (c.t !== 'days' && cur && cur.got >= cur.need);
      var sub = c.t !== 'days' && cur ? cur.got + '/' + cur.need : '';
      return html`<button type="button" class=${'hp-ci' + (full ? ' done' : '')} style=${'--hc:' + col} aria-pressed=${mine} title=${mine ? 'Done today. Click to undo.' : full ? 'Done for this period. Click to log today too.' : 'Check in for today'} onClick=${function (e) { bump(h, T, mine ? -H.val(me, h, T) : 1, e.currentTarget); }}>${full ? html`${check}<span>Done</span>` : html`<span>Check in</span>`}${sub ? html`<small>${sub}</small>` : null}</button>`;
    };
    return html`${list.map(function (h) {
      var ppl = H.people(h), canMe = ppl.indexOf(me) > -1, n = H.sk(h, canMe ? me : ppl[0]), st = H.stats(h, n), paused = H.isPaused(h), col = H.colOf(h);
      var whoL = h.who === 'me' ? (h.owner === me ? 'Just me' : h.owner) : h.who === 'team' ? 'Team total' : 'Everyone';
      var aU = H.isAuto(h) ? H.AUTO[h.src].unit || '' : h.unit;
      var sub = (H.isAuto(h) ? 'Auto · ' : '') + whoL + ' · ' + H.cadLabel(h) + (H.isCheck(h) ? '' : ' · ' + H.goalOf(h) + (aU ? ' ' + aU : ''));
      var nb = canMe && !paused && H.nudgeOf(h, me), nbOn = nb && !H.dayDone(me, h, T);
      var lost = !paused && st.cur === 0 && st.lost && st.lost.d >= A(T, -3) ? (st.lost.by && st.lost.by.length ? st.lost.by.join(' and ') + ' broke the ' + st.lost.n + ' streak' : 'Lost a ' + st.lost.n + ' streak') : '';
      var last = st.slots[st.slots.length - 2], yOpen = canMe && last && last.st === 'open';
      var tg = h.tgt && p.showTgt ? H.targetsOf(h.bf).filter(function (x) { return x.v === h.tgt; })[0] : null;
      return html`<div key=${h.id} data-hid=${h.id} class=${'hb-r hp-r' + (paused ? ' paused' : '') + (nbOn ? ' nudged' : '')} style=${'--hc:' + col}>
        <span class="hb-ic">${ic(h.icon || 'target', 16)}</span>
        <button type="button" class="hb-nm" onClick=${function () { if (p.onOpen) p.onOpen(h); else p.onEdit(h); }} title=${p.onOpen ? 'Open habit' : 'Edit habit'}><b>${h.name}</b><small class=${nbOn ? 'warn' : lost ? 'bad' : yOpen ? 'warn' : ''}>${paused ? 'Paused' : nbOn ? nb.from + ' nudged you ' + H.ago(nb.ts) + (H.progTxt(h, me) ? ' · ' + H.progTxt(h, me) : '') : lost || (yOpen ? 'Finish yesterday before midnight' : sub)}${tg ? html` · <span class="hp-tg">${tg.l}</span>` : null}</small></button>
        <span class="hb-wk">${cells(h, n, st, canMe)}</span>
        <span class=${'hb-st' + (st.cur ? ' on' : '')} title=${(h.who === 'team' ? 'Team streak ' : h.who === 'all' ? 'Shared streak (breaks when anyone misses) ' : 'Streak ') + st.cur + ' · best ' + st.best + (st.sh ? ' · ' + st.sh + ' shield' + (st.sh > 1 ? 's' : '') : '')}>${ic('flame', 14)}<b>${st.cur}</b>${st.sh ? html`<span class="hb-sh">${ic('shield', 11)}${st.sh > 1 ? st.sh : ''}</span>` : null}</span>
        <span class="hp-act">${action(h, n, st, canMe)}</span>
        <button type="button" class="hb-more" aria-label=${'More for ' + h.name} onClick=${function (e) { menu(e, h); }}>⋯</button>
      </div>`;
    })}`;
  };

  /* ---------- Habits page ---------- */
  /* % of the day habits that were due and got done, 1 number per week from Monday `from`. null = nothing was due */
  H.weekly = function (n, from, k) {
    var T = SR.TODAY, due = [], done = [], t0 = new Date(from + 'T12:00:00');
    H.list().filter(function (h) { return (h.who !== 'me' || h.owner === n) && H.cad(h).t === 'days'; }).forEach(function (h) {
      var w = h.who === 'team' ? '__team' : n;
      H.slots(h, w).forEach(function (s) { if (s.from < from || s.from > T) return; var i = Math.floor(Math.round((new Date(s.from + 'T12:00:00') - t0) / 864e5) / 7); due[i] = (due[i] || 0) + 1; if (H.dayDone(w, h, s.from)) done[i] = (done[i] || 0) + 1; });
    });
    var out = []; for (var i = 0; i < k; i++) out.push(due[i] ? Math.round((done[i] || 0) / due[i] * 100) : null); return out;
  };
  var WeekCard = function (p) {
    var hs = useState(-1), hi = hs[0], setHi = hs[1], L = p.wks, first = 0, k = L[0].v.length;
    while (first < k - 2 && L.every(function (x) { return x.v[first] == null; })) first++; /* start at the first week with a habit */
    var S = L.map(function (x) { return { id: x.n, v: x.v.slice(first), col: SR.personColor(x.n) }; }), n = k - first, i = hi > -1 && hi < n ? hi : n - 1;
    var wk = function (j) { return dm(A(p.from, 7 * (first + j))); }, a = S[0].v[i], b = i ? S[0].v[i - 1] : null;
    if (n < 2 || L.every(function (x) { return x.v.filter(function (v) { return v != null; }).length < 2; })) return null;
    return html`<section class="hbk rvc">
      ${SR.chartHead({ l: (i === n - 1 ? (S[0].id === p.me ? 'Your habits' : S[0].id) + ' this week' : (S[0].id === p.me ? 'Your habits' : S[0].id) + ', week of ' + wk(i)), v: a == null ? 'Nothing due' : html`<${SR.Odo} text=${a + '%'} />`, ch: a != null && b != null ? a - b : null, u: ' pts', sub: b == null ? 'No week before this to compare with' : b + '% the week before',
        right: html`<div class="rvc-lg">${S.map(function (x, j) { return html`<span key=${x.id}><i class=${j ? 'p' : ''} style=${'border-color:' + x.col}></i>${x.id}${j && x.v[i] != null ? ' ' + x.v[i] + '%' : ''}</span>`; })}</div>` })}
      <${SR.Lines} n=${n} hi=${hi} setHi=${setHi} series=${S} ticks=${[0, 50, 100]} fy=${function (v) { return v + '%'; }} label="Habits done per week. Use the arrow keys to read each week." xl=${function (W) { var o = [], st = W < 560 ? 4 : 2; for (var j = n - 1; j >= 0; j -= st) o.push({ i: j, l: j === n - 1 ? 'This week' : wk(j), on: j === n - 1 }); return o; }} />
    </section>`;
  };
  SR.HabitsPage = function (p) {
    var me = p.me, clients = p.clients || [], rs = useState(0), re = function () { rs[1](function (x) { return x + 1; }); };
    var sh = useState(null), sheet = sh[0], setSheet = sh[1];
    /* 1110y: Habits | Race tabs, per device */
    var tb = useState(function () { return localStorage.getItem('sr_habtab') === 'race' ? 'race' : 'list'; }), tab = tb[0], setTab0 = tb[1];
    var setTab = function (v) { setTab0(v); try { localStorage.setItem('sr_habtab', v); } catch (e) {} };
    var op = useState(function () { var x = SR._habFocus || null; SR._habFocus = null; return x; }), openId = op[0], setOpenId = op[1];
    React.useEffect(function () { var a = H.migrate(), b = H.seedAuto(clients); if (a || b) re(); }, []);
    /* auto habits: read the numbers now, again when Sales data arrives and every 30s */
    React.useEffect(function () {
      var tick = function () { H.backfill(); H.syncAuto(me); re(); };
      H._subs.push(tick); H.backfill(); H.syncAuto(me); re();
      var iv = setInterval(tick, 30000);
      SR._habOpen = function (id) { SR._habFocus = null; setOpenId(id); window.scrollTo(0, 0); };
      return function () { clearInterval(iv); H._subs = H._subs.filter(function (f) { return f !== tick; }); SR._habOpen = null; };
    }, [me]);
    React.useEffect(function () { var el = document.querySelector('.hp .hm-seg'); if (el && SR.segInd) SR.segInd(el.parentNode); });
    if (!me) return null;
    var openH = openId ? H.list().filter(function (x) { return x.id === openId; })[0] : null;
    if (openH) return html`<div><${SR.HabitDetail} me=${me} h=${openH} clients=${clients} re=${re} onBack=${function () { setOpenId(null); }} onEdit=${function (h) { setSheet(h); }} />
      ${sheet ? html`<${SR.HabitSheet} me=${me} clients=${clients} habit=${sheet} onClose=${function () { setSheet(null); }} onSaved=${function () { setSheet(null); re(); }} />` : null}</div>`;
    var T = SR.TODAY, all = H.visible(me);
    /* 1110p: All = everything you see, Just me = your own habits, Everyone = habits the whole team does */
    var list = all; /* 1110z: no Just me / Everyone / All switch, every habit you can see shows */
    /* today */
    var dueDay = list.filter(function (h) { return H.people(h).indexOf(me) > -1 && H.cad(h).t === 'days' && H.dueToday(h, me); });
    var doneDay = dueDay.filter(function (h) { return H.dayDone(h.who === 'team' ? '__team' : me, h, T); }).length;
    /* day habits done per week, per person. The last week is this one, Monday to today */
    var WK = 12, wkF = A(monOf(T), -7 * (WK - 1)), wks = SR.TEAM.map(function (n) { return { n: n, v: H.weekly(n, wkF, WK) }; }).filter(function (x) { return x.v.some(function (v) { return v != null; }); });
    wks.sort(function (a, b) { return a.n === me ? -1 : b.n === me ? 1 : 0; });
    var score = SR.TEAM.map(function (n) { var w = wks.filter(function (x) { return x.n === n; })[0]; return { n: n, pct: w ? w.v[WK - 1] : null }; }).filter(function (x) { return x.pct != null; });
    var lead = score.length > 1 ? score.slice().sort(function (a, b) { return b.pct - a.pct; })[0] : null;
    /* group by battlefront in the Battlefronts order */
    var opts = H.bfOpts(clients), ord = {}; opts.forEach(function (o, i) { ord[o.v] = i; });
    var groups = {}, keys = [];
    list.forEach(function (h) { var k = h.bf || ''; if (!groups[k]) { groups[k] = []; keys.push(k); } groups[k].push(h); });
    keys.sort(function (a, b) { return (a ? (ord[a] != null ? ord[a] : 900) : 999) - (b ? (ord[b] != null ? ord[b] : 900) : 999); });
    var pct = dueDay.length ? doneDay / dueDay.length : 0, C = 2 * Math.PI * 15;
    return html`<div class="hp">
      <div class="hp-head">
        <div class="hp-ring" title="Today"><svg viewBox="0 0 36 36" width="40" height="40"><circle cx="18" cy="18" r="15" class="tr" /><circle cx="18" cy="18" r="15" class="fg" style=${'stroke-dasharray:' + C.toFixed(1) + ';stroke-dashoffset:' + (C * (1 - pct)).toFixed(1)} /></svg>${dueDay.length && pct === 1 ? check : null}</div>
        <div class="hp-t"><h1>Habits</h1><small>${dueDay.length ? doneDay + ' of ' + dueDay.length + ' done today' : 'Nothing due today'}${score.length ? ' · This week ' : ''}${score.map(function (x, i) { return html`<span key=${x.n} class="hp-sc">${i ? ' · ' : ''}${lead && lead.n === x.n && lead.pct > 0 ? H.crown : null}${x.n} <b>${x.pct}%</b></span>`; })}</small></div>
        <div class="hp-tools">
          <div class="hm-seg hp-tab" role="tablist" aria-label="Habits or race">${[['list', 'Habits'], ['race', 'Race']].map(function (v) { return html`<button key=${v[0]} type="button" role="tab" aria-selected=${tab === v[0]} class=${tab === v[0] ? 'on' : ''} onClick=${function () { setTab(v[0]); }}>${v[1]}</button>`; })}</div>
          <button type="button" class="hb-add" onClick=${function () { setSheet({}); }}><span>+</span><span class="hb-al"> New habit</span></button>
        </div>
      </div>
      ${tab === 'race' ? (all.length ? html`<${SR.HabitBoard} me=${me} clients=${clients} tick=${rs[0]} />` : html`<section class="hbk hp-empty"><b>No habits to race on yet</b></section>`) : keys.length ? html`<section class="hbk hp-list">
        <div class="hp-wd" aria-hidden="true"><span>${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (d, i) { return html`<i key=${i} class=${A(monOf(T), i) === T ? 'on' : ''}>${d}</i>`; })}</span><em>Streak</em></div>
        ${keys.map(function (k) {
        return html`<div key=${k || 'none'} class="hp-g">
          <div class="hp-gh">${H.bfMark(k, clients, 22)}<b>${k ? H.bfName(k, clients) : 'Personal'}</b><button type="button" class="fin-plus" aria-label=${'Add a habit to ' + (k ? H.bfName(k, clients) : 'Personal')} data-tip="Add a habit here" onClick=${function () { setSheet({ bf: k }); }}><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M12 5.5v13M5.5 12h13"/></svg></button></div>
          <div class="hb-l"><${SR.HabitRows} me=${me} list=${groups[k]} re=${re} showTgt=${true} onOpen=${function (h) { setOpenId(h.id); window.scrollTo(0, 0); }} onEdit=${function (h) { setSheet(h); }} /></div>
        </div>`;
      })}</section>${wks.length ? html`<${WeekCard} me=${me} wks=${wks} from=${wkF} />` : null}` : all.length ? null : html`<section class="hbk hp-empty"><b>Build your first habit</b><p>Pick a battlefront, choose how often, and check in each time you do it. Streaks, shields and the team score do the rest.</p><button type="button" class="hb-add" onClick=${function () { setSheet({}); }}><span>+</span> New habit</button></section>`}
      ${sheet ? html`<${SR.HabitSheet} me=${me} clients=${clients} habit=${sheet} onClose=${function () { setSheet(null); }} onSaved=${function () { setSheet(null); re(); }} />` : null}
    </div>`;
  };

  /* habits linked to a target of this battlefront (shown on the battlefront page) */
  SR.BfHabits = function (p) {
    var me = p.me, rs = useState(0), re = function () { rs[1](function (x) { return x + 1; }); }, sh = useState(null), sheet = sh[0], setSheet = sh[1];
    React.useEffect(function () { if (H.migrate()) re(); }, []);
    var key = String(p.bfKey || ''), bf = key.replace(':', '::');
    var L = H.visible(me).filter(function (h) { return h.tgt && String(h.bf || '').replace('::', ':') === key; });
    return html`<div class="ms-pan hp-bfp"><div class="ms-ph"><b>Habits</b><span class="ms-sp"></span><small>${L.length} habit${L.length === 1 ? '' : 's'}</small>${SR.goScreen ? html`<button type="button" class="ms-lk" onClick=${function () { SR.goScreen('habits'); }}>All habits<svg viewBox="0 0 24 24" width="12" height="12" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6"/></svg></button>` : null}<button type="button" class="ms-addw" onClick=${function () { setSheet({ bf: bf, tgt: p.target && p.target.id || '' }); }}><span>+</span>Add habit</button></div>
      ${L.length ? html`<div class="hb-l"><${SR.HabitRows} me=${me} list=${L} re=${re} onEdit=${function (h) { setSheet(h); }} /></div>` : html`<div class="hs-note" style="padding:6px 0 4px">Habits linked to this target show here.</div>`}
      ${sheet ? html`<${SR.HabitSheet} me=${me} clients=${p.clients} habit=${sheet} onClose=${function () { setSheet(null); }} onSaved=${function () { setSheet(null); re(); }} />` : null}
    </div>`;
  };

  /* ---------- days off pop-up ---------- */
  /* ---------- 1110o: auto habits. Eclipse ticks them from its own numbers ----------
     kind 'auto' + src (key of H.AUTO) + goal. Tracker numbers are read for any day and any person; live ones
     (Call Out Box cleared, all today's tasks done) only for today, and the result is kept in the tick store so history stays. */
  var DNAME = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  H.AUTO = {
    dials: { l: 'Cold calls made', g: 'Cold calling', unit: 'dials', f: 'callsMade', src: 'the cold call tracker' },
    pickups: { l: 'Pick-ups', g: 'Cold calling', unit: 'pick-ups', f: 'pickUps', src: 'the cold call tracker' },
    owners: { l: 'Owners reached', g: 'Cold calling', unit: 'owners', f: 'owners', src: 'the cold call tracker' },
    booked: { l: 'Calls booked', g: 'Cold calling', unit: 'booked', f: 'booked', src: 'the cold call tracker' },
    cblog: { l: 'Calls logged in the Call Out Box', g: 'Call Out Box', unit: 'calls', src: 'the Call Out Box' },
    cbclear: { l: 'Call Out Box cleared (nothing due)', g: 'Call Out Box', check: 1, live: 1, past: 1, src: 'the Call Out Box (past days: you logged Call Out Box calls that day)' },
    tasks: { l: 'Task list completed', g: 'Tasks', check: 1, live: 1, src: 'your task list for today' },
    report: { l: 'Mission Report sent', g: 'Mission Report', check: 1, src: 'the Report button on Home' },
    acc85: { l: 'Mission Report above 85%', g: 'Mission Report', check: 1, src: 'your Mission Report accuracy' }
  };
  H.isAuto = function (h) { return !!h && h.kind === 'auto' && !!H.AUTO[h.src]; };
  H.isCheck = function (h) { return h.kind === 'check' || (H.isAuto(h) && !!H.AUTO[h.src].check); };
  H.autoOpts = function () { return Object.keys(H.AUTO).map(function (k) { return { v: k, l: H.AUTO[k].l, g: H.AUTO[k].g }; }); };
  var spOf = function (n) { var x = String(n || '').toLowerCase(); return x.charAt(0) === 'j' ? 'josh' : x; };
  var arrOf = function (x) { return Array.isArray(x) ? x : Object.keys(x || {}).map(function (k) { return x[k]; }); };
  H._subs = [];
  H._onData = function () { H._cache = {}; H._subs.forEach(function (f) { f(); }); };
  var salesOf = function (kind) { return SR.salesData ? SR.salesData(H._onData, [kind]) || {} : {}; };
  H._cache = {}; H._ct = 0;
  H.autoVal = function (n, h, d) {
    var a = H.AUTO[h.src], T = SR.TODAY; if (!a || !n || n.charAt(0) === '_') return null;
    if (a.live && d !== T && !a.past) return null;
    if (Date.now() - H._ct > 2000) { H._cache = {}; H._ct = Date.now(); }
    var ck = n + '|' + h.src + '|' + d; if (ck in H._cache) return H._cache[ck];
    var v = null;
    if (a.f) {
      var C = salesOf('dials').callingByCampaign, wd = wdOf(d);
      if (C && wd > 0 && wd < 6) {
        var M = monOf(d), keys = [spOf(n) + '_' + M, spOf(n) + '_' + A(M, -1)]; v = 0;
        Object.keys(C).forEach(function (c) { var camp = C[c] || {}; keys.forEach(function (k) { var w = camp[k]; if (w && w[DNAME[wd]]) v += +w[DNAME[wd]][a.f] || 0; }); });
      }
    } else if (h.src === 'cblog') {
      var D2 = salesOf('cb'); if (D2.cbDone) v = arrOf(D2.cbDone).filter(function (e) { return e && e.person === spOf(n) && e.date === d; }).length;
    } else if (h.src === 'cbclear' && d !== T) {
      var D4 = salesOf('cb'); if (D4.cbDone) v = arrOf(D4.cbDone).some(function (e) { return e && e.person === spOf(n) && e.date === d; }) ? 1 : 0;
    } else if (h.src === 'report' || h.src === 'acc85') {
      var MR = ((SR.uiprefs.mreport || {})[n] || {})[d]; v = MR == null ? 0 : h.src === 'report' ? 1 : (+MR >= 85 ? 1 : 0);
    } else if (h.src === 'cbclear') {
      var D3 = salesOf('cb');
      if (D3.crmData) {
        var due = 0, sp = spOf(n);
        Object.keys(D3.crmData).forEach(function (rid) { var rd = D3.crmData[rid] || {}; ['leads', 'pipeline', 'recycle'].forEach(function (g) { arrOf(rd[g]).forEach(function (l) {
          if (!l || String(l.person || 'Josh').toLowerCase() !== sp || l.notFit || l.calloutClosed || (l.phoneBad && l.phoneBad === (l.phone || 'none'))) return;
          var st = g === 'pipeline' ? (l.pipelineStage || l.dealStage || 'Disc Call Booked') : ''; if (st === 'Closed Won' || st === 'Closed Lost') return;
          var nx = String(l[g === 'recycle' ? 'nextContactDate' : 'nextStepDate'] || '').slice(0, 10); if (nx && nx <= T) due++;
        }); }); });
        v = due ? 0 : 1;
      }
    } else if (SR._tasks) {
      var tk = SR._tasks;
      if (h.src === 'tasks') { var mine = tk.filter(function (t) { return t.owner === n && !t.deleted && (SR.dueDay ? SR.dueDay(t) : t.due) && (SR.dueDay ? SR.dueDay(t) : t.due) <= T && (!t.done || t.doneDay === T); }); v = mine.every(function (t) { return t.done; }) ? 1 : 0; }
    }
    H._cache[ck] = v; return v;
  };
  /* write my own auto values into my tick store (history for the live ones, a cache for the rest) */
  H.syncAuto = function (me) {
    if (!me) return false; var g = SR.gt(me), T = SR.TODAY, ch = false;
    H.visible(me).forEach(function (h) {
      if (!H.isAuto(h) || H.people(h).indexOf(me) < 0 || H.paused(h, T)) return;
      var back = H.AUTO[h.src].live ? 0 : 13;
      for (var i = 0; i <= back; i++) {
        var d = A(T, -i); if (d < H.startOf(h)) break;
        var v = H.autoVal(me, h, d); if (v == null) continue;
        var m = g[h.id], cur = m && m[d] ? +m[d] || 0 : 0;
        if (v === cur) continue;
        var was = cur >= H.goalOf(h);
        g[h.id] = Object.assign({}, g[h.id] || {}); if (v) g[h.id][d] = v; else delete g[h.id][d]; ch = true;
        if (d === T && !was && v >= H.goalOf(h)) H.nudgeDone(me, h);
      }
    });
    return ch;
  };
  /* 1110u: history for auto habits. Once the Sales data is in, a tracker habit (dials, pick-ups, owners, booked, Call Out Box calls)
     starts on the first day this year with numbers, so the grid, streaks and rates show the past. When the habit was set to start
     later (5 Jan for the cold call ones), the break from the last day with numbers until then is a pause, so it is not counted as missed.
     Runs once per habit (h.histAt); only start and pauses change. */
  H.backfill = function () {
    var T = SR.TODAY, y0 = T.slice(0, 4) + '-01-01', l = H.list(), ch = false;
    /* 1110v/1110w: habits you typed yourself become auto ones when the name says what Eclipse can count (once, v2):
       "50 cold calls" -> dials, "20 pick-ups" -> pick-ups, "5 owners" -> owners, "1 booked" -> booked, "Clear the Call Out Box" -> cleared,
       "Complete/finish (your) task list" -> task list, "Send the Mission Report" -> report sent. Old ticks stay saved; switch Kind back
       in Edit to undo. Time-bound names ("before 10am") are left alone. A default (ha_*) that now has a twin you made is removed. */
    if ((+SR.uiprefs.habitCallsConv || 0) < 2) {
      var RULES = [
        [/(\d+)\s*(?:cold\s*)?(?:calls|dials)\b/i, 'dials', 'dials'], [/(\d+)\s*pick[\s-]?ups?\b/i, 'pickups', 'pick-ups'],
        [/(\d+)\s*owners?\b/i, 'owners', 'owners'], [/(\d+)\s*(?:calls?\s*)?(?:booked|bookings?)\b/i, 'booked', 'booked'],
        [/clear.*call\s*out\s*box|call\s*out\s*box.*(?:clear|empty|zero)/i, 'cbclear'], [/(?:complete|finish).*task\s*list/i, 'tasks'],
        [/(?:send|post|copy).*mission\s*report/i, 'report']
      ];
      l = l.map(function (h) {
        if (H.isAuto(h) || h.who === 'team' || /before|by\s+\d|until|\bam\b|\bpm\b/i.test(h.name || '')) return h;
        for (var q = 0; q < RULES.length; q++) {
          var m = RULES[q][0].exec(h.name || ''); if (!m) continue;
          ch = true; return Object.assign({}, h, { kind: 'auto', src: RULES[q][1], goal: m[1] ? +m[1] : 1, unit: RULES[q][2] || undefined, conv: 1 });
        }
        return h;
      });
      var mine = {}; l.forEach(function (h) { if (h.conv && h.src) mine[h.src] = 1; });
      l = l.filter(function (h) { var dup = /^ha_/.test(h.id || '') && h.kind === 'auto' && mine[h.src]; if (dup) ch = true; return !dup; });
      SR.uiprefs.habitCallsConv = 2;
    }
    var live = function (k) { return !!(SR._sd && SR._sd.t && SR._sd.t[k]); };
    var out = l.map(function (h) {
      if (!H.isAuto(h) || (H.AUTO[h.src].live && !H.AUTO[h.src].past) || h.histAt) return h;
      var ok = h.src === 'report' || h.src === 'acc85' ? true : H.AUTO[h.src].f ? live('callingByCampaign') && !!salesOf('dials').callingByCampaign : live('cbDone') && !!salesOf('cb').cbDone; if (!ok) return h;
      var ppl = H.people(h).filter(function (n) { return n && n.charAt(0) !== '_'; }), first = '', last = '';
      for (var d = y0; d <= T; d = A(d, 1)) { if (ppl.some(function (n) { return (+H.autoVal(n, h, d) || 0) > 0; })) { if (!first) first = d; last = d; } }
      var st = H.startOf(h), nh = Object.assign({}, h, { histAt: T }); ch = true;
      if (first && first < st) {
        nh.start = first;
        if (A(last, 1) <= A(st, -1)) nh.pauses = (h.pauses || []).concat([[A(last, 1), A(st, -1)]]);
      }
      return nh;
    });
    if (ch) { H._cache = {}; H.save(out); }
    return ch;
  };
  /* 3 default auto habits, added once; delete or change them like any other */
  /* default habits for everyone: v1 (1110o) added dials, Call Out Box and tasks; v2 (1110p) moves the cold call ones to
     start 5 Jan 2027, renames the tasks one, adds 1 booked a day and the task list check-in. Deleted ones never come back. */
  var JAN5 = '2027-01-05';
  H.seedAuto = function (clients) {
    var v = +SR.uiprefs.habitAutoSeeded || 0; if (v >= 2) return false;
    var o = H.bfOpts(clients), f = function (re) { var x = o.filter(function (q) { return re.test(q.l); })[0]; return x ? x.v : ''; };
    var sales = f(/^sales$/i) || f(/sales/i), adm = f(/^admin$/i) || f(/admin|agency/i), T = SR.TODAY, wk = { t: 'days', days: [1, 2, 3, 4, 5] }, ow = SR.TEAM[0] || '';
    var base = { who: 'all', owner: ow, rep: true, cad: wk, pauses: [] };
    var defs = {
      ha_dials: { name: '50 cold calls a day', kind: 'auto', src: 'dials', goal: 50, unit: 'dials', bf: sales, icon: 'phone', color: '#D9A35B', start: JAN5 },
      ha_booked: { name: '1 call booked a day', kind: 'auto', src: 'booked', goal: 1, unit: 'booked', bf: sales, icon: 'trend', color: '#5DB98B', start: JAN5 },
      ha_cb: { name: 'Clear the Call Out Box', kind: 'auto', src: 'cbclear', goal: 1, bf: sales, icon: 'chat', color: '#4FC1B0', start: JAN5 },
      ha_tasks: { name: 'Complete your task list', kind: 'auto', src: 'tasks', goal: 1, bf: adm, icon: 'target', color: '#8CBBE8', start: T },
      ha_plan: { name: 'Make your task list in Eclipse and post accountability', kind: 'check', bf: adm, icon: 'pen', color: '#B48CF2', start: T }
    };
    var fresh = v < 1 ? Object.keys(defs) : ['ha_booked', 'ha_plan'], have = {};
    var l = H.list().map(function (h) {
      have[h.id] = 1;
      if ((h.id === 'ha_dials' || h.id === 'ha_cb') && H.startOf(h) < JAN5) return Object.assign({}, h, { start: JAN5 });
      if (h.id === 'ha_tasks' && h.name === "Finish today's tasks") return Object.assign({}, h, { name: defs.ha_tasks.name });
      if (h.kind === 'auto' && h.src === 'tasksdone') return Object.assign({}, h, { src: 'tasks', goal: 1, unit: undefined });
      return h;
    });
    fresh.forEach(function (id) { if (!have[id]) l.push(Object.assign({ id: id }, base, defs[id])); });
    SR.uiprefs.habitAutoSeeded = 2;
    H.save(l);
    return true;
  };
  H.AUTO_TPL = [
    { g: 'Auto', name: '50 cold calls a day', kind: 'auto', src: 'dials', goal: 50, icon: 'phone' },
    { g: 'Auto', name: '10 owners reached', kind: 'auto', src: 'owners', goal: 10, icon: 'phone' },
    { g: 'Auto', name: '1 call booked a day', kind: 'auto', src: 'booked', goal: 1, icon: 'trend' },
    { g: 'Auto', name: 'Clear the Call Out Box', kind: 'auto', src: 'cbclear', goal: 1, icon: 'chat' },
    { g: 'Auto', name: '20 follow-up calls logged', kind: 'auto', src: 'cblog', goal: 20, icon: 'chat' },
    { g: 'Auto', name: 'Complete your task list', kind: 'auto', src: 'tasks', goal: 1, icon: 'target' },
    { g: 'Auto', name: 'Send the Mission Report', kind: 'auto', src: 'report', goal: 1, icon: 'target' },
    { g: 'Auto', name: 'Mission Report above 85%', kind: 'auto', src: 'acc85', goal: 1, icon: 'target' }
  ];

  /* ---------- 1110o: nudges. SR.uiprefs.habitNudge = {'habit|to|day': {from, ts, done}}, 1 per person, habit and day ---------- */
  var nkey = function (h, to, d) { return h.id + '|' + to + '|' + d; };
  H.nudges = function () { return SR.uiprefs.habitNudge || {}; };
  H.nudgeOf = function (h, to) { return H.nudges()[nkey(h, to, SR.TODAY)] || null; };
  H.nudgeable = function (me, h) {
    var T = SR.TODAY; if (h.who === 'me' || H.isPaused(h)) return [];
    return H.people(h).filter(function (x) { return x !== me && H.dueToday(h, x) && !H.dayDone(x, h, T); });
  };
  H.progTxt = function (h, n) { if (H.isCheck(h)) return ''; return H.val(n, h, SR.TODAY) + ' of ' + H.goalOf(h) + (h.unit || (H.isAuto(h) && H.AUTO[h.src].unit) ? ' ' + (h.unit || H.AUTO[h.src].unit) : '') + ' done'; };
  H.nudge = function (me, h, to) {
    if (SR.can && !SR.can(me, 'nudge')) return false;
    var T = SR.TODAY, k = nkey(h, to, T), all = Object.assign({}, H.nudges());
    if (all[k]) return false;
    var lim = A(T, -14); Object.keys(all).forEach(function (x) { if (x.split('|')[2] < lim) delete all[x]; });
    all[k] = { from: me, ts: Date.now() }; SR.uiprefs.habitNudge = all;
    var pt = H.progTxt(h, to);
    if (SR.notifyIn) SR.notifyIn(to, me + ' nudged you: ' + h.name + (pt ? ' · ' + pt : ''), { habit: h.id });
    return true;
  };
  H.nudgeDone = function (me, h) {
    var k = nkey(h, me, SR.TODAY), all = H.nudges(), x = all[k]; if (!x || x.done) return;
    var c = Object.assign({}, all); c[k] = Object.assign({}, x, { done: Date.now() }); SR.uiprefs.habitNudge = c;
    if (SR.notifyIn) SR.notifyIn(x.from, me + ' did it: ' + h.name, { habit: h.id });
  };
  var ago = function (ts) { var m = Math.round((Date.now() - ts) / 60000); return m < 1 ? 'just now' : m < 60 ? m + 'm ago' : Math.floor(m / 60) + 'h ago'; };
  H.ago = ago;

  /* ---------- 1110o: habit page (click a habit name): numbers, year grid, weekdays, people with nudge ---------- */
  var WDN = ['Sundays', 'Mondays', 'Tuesdays', 'Wednesdays', 'Thursdays', 'Fridays', 'Saturdays'];
  SR.HabitDetail = function (p) {
    var h = p.h, me = p.me, T = SR.TODAY, ppl = H.people(h), canMe = ppl.indexOf(me) > -1, n0 = H.sk(h, canMe ? me : ppl[0]);
    /* 1110u: on Everyone habits the grid, tiles and bars can show the shared record or one person's */
    var vs = useState(''), pick = vs[0], setPick = vs[1], multi = h.who !== 'me' && ppl.length > 1;
    var n = multi && pick && ppl.indexOf(pick) > -1 ? pick : n0;
    var st = H.stats(h, n), c = H.cad(h), col = H.colOf(h), goal = H.goalOf(h), isDay = c.t === 'days', auto = H.isAuto(h);
    var gridRef = React.useRef(null);
    React.useEffect(function () { var g = gridRef.current; if (g) g.scrollLeft = g.scrollWidth; }, [h.id]);
    var slots = st.slots, map = {}; slots.forEach(function (s) { map[s.from] = s; });
    var lim30 = A(T, -29), cons = slots.filter(function (s) { return s.to >= lim30 && (s.to < T || s.st === 'done'); });
    var rate = cons.length ? Math.round(cons.filter(function (s) { return s.st === 'done' || s.st === 'saved'; }).length / cons.length * 100) : null;
    var total = slots.filter(function (s) { return s.st === 'done'; }).length;
    var unitL = h.unit || (auto && H.AUTO[h.src].unit) || '';
    /* year grid: 53 weeks, Mon to Sun down */
    var start = monOf(A(T, -364)), weeks = [], months = [], lastM = '';
    for (var w = 0; w < 53; w++) {
      var col0 = [], wk0 = A(start, w * 7);
      if (wk0 > T) break;
      var mo = wk0.slice(0, 7); months.push(mo !== lastM ? new Date(wk0 + 'T12:00:00').toLocaleDateString('en-GB', { month: 'short' }) : ''); lastM = mo;
      for (var i = 0; i < 7; i++) {
        var d = A(wk0, i), cls = 'x', tip = short(d);
        if (d > T) cls = 'fut';
        else if (d < H.startOf(h)) { cls = 'out'; }
        else {
          var v = H.val(n, h, d), s = map[d];
          if (isDay && !s) { cls = 'rest'; tip += H.paused(h, d) ? ' · paused' : H.dayOff(d, n) ? ' · day off' : ' · not a habit day'; }
          else {
            var r = v / goal, lv = r >= 1 ? 4 : r >= .66 ? 3 : r >= .33 ? 2 : v > 0 ? 1 : 0;
            cls = 'l' + lv + (s && s.st === 'saved' ? ' sv' : '') + (s && s.st === 'miss' ? ' ms' : '') + (d === T ? ' td' : '');
            tip += H.isCheck(h) ? (v >= goal ? ' · done' : s && s.st === 'saved' ? ' · saved by a shield' : d === T ? ' · not yet' : isDay ? ' · missed' : '') : ' · ' + v + ' of ' + goal + (unitL ? ' ' + unitL : '');
          }
        }
        col0.push({ d: d, cls: cls, tip: tip });
      }
      weeks.push(col0);
    }
    /* weekdays (day habits) or the last 12 periods */
    var bars = [], weak = null;
    if (isDay) {
      [1, 2, 3, 4, 5, 6, 0].filter(function (x) { return (c.days || []).indexOf(x) > -1; }).forEach(function (wd) {
        var ss = slots.filter(function (s) { return s.from >= A(T, -90) && s.to < T && wdOf(s.from) === wd; }), ok = ss.filter(function (s) { return s.st === 'done' || s.st === 'saved'; }).length;
        var pc = ss.length ? Math.round(ok / ss.length * 100) : null; bars.push({ l: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][wd], w: WDN[wd], pc: pc, tip: WDN[wd] + ': ' + (pc == null ? 'no data yet' : pc + '% of ' + ss.length) });
        if (pc != null && ss.length >= 3 && pc < 70 && (!weak || pc < weak.pc)) weak = { l: WDN[wd], pc: pc };
      });
    } else {
      slots.slice(-12).forEach(function (s) { var pc = Math.min(100, Math.round(s.got / s.need * 100)); bars.push({ l: c.t === 'month' ? new Date(s.from + 'T12:00:00').toLocaleDateString('en-GB', { month: 'short' }) : dm(s.from).replace(/ \w+$/, ''), pc: pc, tip: dm(s.from) + ' to ' + dm(s.to) + ': ' + s.got + ' of ' + s.need }); });
    }
    /* people */
    var people = h.who === 'me' ? [] : ppl.map(function (x) {
      var ps = H.stats(h, x), pc30 = ps.slots.filter(function (s) { return s.to >= lim30 && (s.to < T || s.st === 'done'); });
      var tot = ps.slots.filter(function (s) { return s.st === 'done'; }).length, sum30 = 0;
      if (!H.isCheck(h)) for (var k = 0; k < 30; k++) sum30 += +H.val(x, h, A(T, -k)) || 0;
      return { n: x, v: H.val(x, h, T), done: H.dayDone(x, h, T), due: H.dueToday(h, x), r: pc30.length ? Math.round(pc30.filter(function (s) { return s.st === 'done' || s.st === 'saved'; }).length / pc30.length * 100) : null, nudge: H.nudgeOf(h, x), cur: ps.cur, best: ps.best, tot: tot, sum30: sum30 };
    });
    /* leader: best 30 day rate, then current streak, then total done */
    var ranked = people.slice().sort(function (a, b) { return (b.r || 0) - (a.r || 0) || b.cur - a.cur || b.tot - a.tot; });
    var leadN = ranked.length > 1 && ((ranked[0].r || 0) > 0 || ranked[0].tot > 0) && !((ranked[0].r || 0) === (ranked[1].r || 0) && ranked[0].cur === ranked[1].cur && ranked[0].tot === ranked[1].tot) ? ranked[0].n : '';
    var rs = useState(0), re = function () { rs[1](function (z) { return z + 1; }); if (p.re) p.re(); };
    var whoL = h.who === 'me' ? 'Just me' : h.who === 'team' ? 'Team total' : 'Everyone';
    var sub = (auto ? 'Auto · ' + H.AUTO[h.src].l + ' · ' : '') + whoL + ' · ' + H.cadLabel(h) + (H.isCheck(h) ? '' : ' · ' + goal + (unitL ? ' ' + unitL : '')) + (h.bf ? ' · ' + H.bfName(h.bf, p.clients) : '');
    var nb = canMe && H.nudgeOf(h, me), lead = h.who === 'all' && st.cur === 0 && st.lost && st.lost.by && st.lost.by.length ? st.lost.by.join(' and ') + ' broke the last streak' : '';
    var lvC = function (k) { return ['var(--hd-0)', 'color-mix(in srgb,' + col + ' 30%,var(--hd-0))', 'color-mix(in srgb,' + col + ' 55%,var(--hd-0))', 'color-mix(in srgb,' + col + ' 78%,var(--hd-0))', col][k]; };
    return html`<div class="hp hd" style=${'--hc:' + col}>
      <div class="hd-top"><button type="button" class="hd-back" onClick=${p.onBack}><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 18l-6-6 6-6"/></svg>All habits</button></div>
      <div class="hd-head">
        <span class="hd-ic">${ic(h.icon || 'target', 20)}</span>
        <div class="hd-t"><h1>${h.name}</h1><small>${sub}</small></div>
        <button type="button" class="hb-add hd-edit" onClick=${function () { p.onEdit(h); }}>Edit</button>
      </div>
      ${nb && !H.dayDone(me, h, T) ? html`<div class="hd-nb">${nb.from} nudged you ${ago(nb.ts)}${H.progTxt(h, me) ? ' · ' + H.progTxt(h, me) : ''}</div>` : null}
      <div class="hd-k">
        <div><small>${h.who === 'all' && n === n0 ? 'Shared streak' : n !== n0 ? n + "'s streak" : 'Streak'}</small><b>${st.cur}</b>${st.sh ? html`<em>${ic('shield', 11)} ${st.sh}</em>` : null}</div>
        <div><small>Best</small><b>${st.best}</b></div>
        <div><small>Last 30 days</small><b>${rate == null ? '—' : rate + '%'}</b></div>
        <div><small>Total done</small><b>${total}</b></div>
      </div>
      <section class="hbk hd-card">
        <div class="hd-ch"><b>Last 12 months</b>${lead && n === n0 ? html`<span class="hd-warn">${lead}</span>` : null}<span style="flex:1"></span>${multi ? html`<div class="hd-seg" role="tablist" aria-label="Whose record">${[[n0, h.who === 'team' ? 'Team' : 'Shared']].concat(ppl.map(function (x) { return [x, x]; })).map(function (o) { return html`<button key=${o[0]} type="button" role="tab" aria-selected=${n === o[0]} class=${n === o[0] ? 'on' : ''} onClick=${function () { setPick(o[0] === n0 ? '' : o[0]); }}>${o[1]}</button>`; })}</div>` : null}<span class="hd-leg">Less <i style=${'background:' + lvC(0)}></i><i style=${'background:' + lvC(1)}></i><i style=${'background:' + lvC(2)}></i><i style=${'background:' + lvC(4)}></i> More</span></div>
        <div class="hd-gw" ref=${gridRef}>
          <div class="hd-dl"><span></span><span>Mon</span><span></span><span>Wed</span><span></span><span>Fri</span><span></span></div>
          <div class="hd-gm">
            <div class="hd-mo" style=${'grid-template-columns:repeat(' + weeks.length + ',var(--hd-c))'}>${months.map(function (m, i) { return html`<span key=${i}>${m}</span>`; })}</div>
            <div class="hd-g" style=${'grid-template-columns:repeat(' + weeks.length + ',var(--hd-c))'}>${weeks.map(function (wk, wi) { return wk.map(function (x) { var lv = /l(\d)/.exec(x.cls); return html`<i key=${x.d} class=${'hd-x ' + x.cls} title=${x.tip} style=${lv ? 'background:' + lvC(+lv[1]) : ''}></i>`; }); })}</div>
          </div>
        </div>
      </section>
      <${H.Lanes} h=${h} />
      <div class=${'hd-two' + (people.length ? '' : ' one')}>
        <section class="hbk hd-card">
          <div class="hd-ch"><b>${isDay ? 'Done by weekday' : 'Last periods'}</b><span style="flex:1"></span><small>${isDay ? 'Last 90 days' : ''}</small></div>
          <div class="hd-bars">${bars.map(function (b, i) { return html`<div key=${i} class="hd-b" title=${b.tip}><span class="hd-bt"><i class=${weak && weak.l === b.w ? 'wk' : ''} style=${'height:' + (b.pc || 0) + '%'}></i></span><small>${b.l}</small></div>`; })}</div>
          ${weak ? html`<div class="hd-weak"><i></i>${weak.l} slip most: ${weak.pc}% done</div>` : null}
        </section>
        ${people.length ? html`<section class="hbk hd-card">
          <div class="hd-ch"><b>Leaderboard</b></div>
          <div class="hd-p hd-ph"><span></span><span></span><span>Today</span><span>Streak</span><span>Best</span><span>30 days</span><span></span></div>
          ${ranked.map(function (x) {
            var canN = x.n !== me && x.due && !x.done && !H.isPaused(h);
            return html`<div key=${x.n} class="hd-p">
              ${SR.Avatar ? SR.Avatar(x.n, 24) : html`<span class="hd-av">${x.n.charAt(0)}</span>`}
              <span class="hd-pn">${x.n}${x.n === leadN ? H.crown : null}${x.n === me ? html` <small>(you)</small>` : null}</span>
              <span class="hd-pv">${!x.due ? '—' : H.isCheck(h) ? (x.done ? 'Done' : 'Not yet') : x.v + ' / ' + goal}</span>
              <span class="hd-pr hd-ps">${x.cur}</span>
              <span class="hd-pr">${x.best}</span>
              <span class="hd-pr" title=${H.isCheck(h) ? '' : x.sum30 + (unitL ? ' ' + unitL : '') + ' in 30 days'}>${x.r == null ? '—' : x.r + '%'}</span>
              <span class="hd-pa">${x.done ? html`<span class="hd-ok">${check}</span>` : canN ? (x.nudge ? html`<span class="hd-nd" title=${'Nudged ' + ago(x.nudge.ts)}>Nudged</span>` : html`<button type="button" class="hd-nbtn" onClick=${function () { if (H.nudge(me, h, x.n)) { if (SR.toast) SR.toast(x.n + ' got a nudge in Eclipse'); re(); } }}>Nudge</button>`) : null}</span>
            </div>`;
          })}
        </section>` : null}
      </div>
    </div>`;
  };

  /* ---------- 1110x: habit race. Points per person per day from business habits (habits on a battlefront, not team totals) ----------
     Day habits: 1 point per due day, part points for counts (30 of 50 = 0.6). Period habits: 1 point for each done day, up to what the period needs.
     Q/D = points and due count of day habits only (7 day momentum %). Read only: nothing is saved except the lead holder (habitLead). */
  H.biz = function (h) { return !!h.bf && h.who !== 'team'; };
  H.score = function (hf) {
    var T = SR.TODAY, from = A(T, -400), out = {};
    var hs = H.list().filter(function (h) { return H.biz(h) && (!hf || h.id === hf); });
    var ppl = SR.TEAM.filter(function (n) { return hs.some(function (h) { return H.people(h).indexOf(n) > -1; }); });
    ppl.forEach(function (n) {
      var P = {}, D = {}, Q = {};
      hs.forEach(function (h) {
        if (H.people(h).indexOf(n) < 0) return;
        var c = H.cad(h), g = H.goalOf(h);
        H.slots(h, n).forEach(function (s) {
          if (s.to < from) return;
          if (c.t === 'days') { var v = Math.min(1, (+H.val(n, h, s.from) || 0) / g); P[s.from] = (P[s.from] || 0) + v; Q[s.from] = (Q[s.from] || 0) + v; D[s.from] = (D[s.from] || 0) + 1; return; }
          for (var d = s.from, k = 0; d <= s.to && d <= T && k < s.need; d = A(d, 1)) if (H.dayDone(n, h, d)) { k++; P[d] = (P[d] || 0) + 1; }
        });
      });
      out[n] = { P: P, D: D, Q: Q };
    });
    return { ppl: ppl, by: out, hs: hs };
  };
  var sumIn = function (m, a, b) { var s = 0; for (var d = a; d <= b; d = A(d, 1)) s += m[d] || 0; return s; };
  H.perFrom = function (per) { var T = SR.TODAY; return per === 'week' ? monOf(T) : per === 'year' ? T.slice(0, 4) + '-01-01' : T.slice(0, 8) + '01'; };
  /* race over a period: running totals, the leader each day, the day the current leader took it, lead changes */
  H.race = function (S, per, me) {
    var T = SR.TODAY, days = [], cum = {}, ppl = S.ppl.slice().sort(function (a, b) { return a === me ? -1 : b === me ? 1 : 0; });
    for (var d = H.perFrom(per); d <= T; d = A(d, 1)) days.push(d);
    if (per === 'year') { var f0 = 0; while (f0 < days.length - 1 && !ppl.some(function (n) { return S.by[n].P[days[f0]]; })) f0++; days = days.slice(Math.max(0, f0 - 1)); }
    ppl.forEach(function (n) { var s = 0; cum[n] = days.map(function (x) { return (s += S.by[n].P[x] || 0); }); });
    var two = ppl.length > 1, L = days.length - 1;
    var ldr = days.map(function (x, i) { if (!two) return ''; var b = ppl.slice().sort(function (p1, p2) { return cum[p2][i] - cum[p1][i]; }); return cum[b[0]][i] - cum[b[1]][i] >= 0.05 ? b[0] : ''; });
    var leadN = L >= 0 ? ldr[L] : '', srt = ppl.slice().sort(function (p1, p2) { return cum[p2][L] - cum[p1][L]; });
    var margin = two && L >= 0 ? cum[srt[0]][L] - cum[srt[1]][L] : 0, since = -1, changes = [], prev = '';
    if (leadN) { since = L; while (since > 0 && ldr[since - 1] === leadN) since--; }
    ldr.forEach(function (x, i) { if (x && prev && x !== prev) changes.push(i); if (x) prev = x; });
    return { days: days, cum: cum, ppl: ppl, leadN: leadN, margin: margin, since: since, changes: changes, ldr: ldr };
  };
  /* last 7 days (to yesterday) vs the 7 before, day habits only */
  H.mom = function (S, n) {
    var T = SR.TODAY, b = S.by[n]; if (!b) return null;
    var d1 = sumIn(b.D, A(T, -7), A(T, -1)), d0 = sumIn(b.D, A(T, -14), A(T, -8));
    var a = d1 ? Math.round(sumIn(b.Q, A(T, -7), A(T, -1)) / d1 * 100) : null, z = d0 ? Math.round(sumIn(b.Q, A(T, -14), A(T, -8)) / d0 * 100) : null;
    return { pct: a, delta: a != null && z != null ? a - z : null };
  };
  var fmtP = function (x) { x = Math.round(x * 10) / 10; return x % 1 ? x.toFixed(1) : String(x); };
  /* 1 line for the Mission Report */
  H.raceLine = function (me) {
    try {
      var S = H.score(''); if (S.ppl.length < 2 || S.ppl.indexOf(me) < 0) return '';
      var R = H.race(S, 'month', me), m = H.mom(S, me);
      var a = R.leadN ? R.leadN + ' leads by ' + fmtP(R.margin) + ' this month' : 'tied this month';
      return 'Habit race: ' + a + (m && m.pct != null ? ' · my last 7 days ' + m.pct + '%' + (m.delta ? ' (' + (m.delta > 0 ? 'up' : 'down') + ' from ' + (m.pct - m.delta) + '%)' : '') : '');
    } catch (e) { return ''; }
  };
  H.crown = html`<svg class="hd-cr" viewBox="0 0 24 24" width="13" height="13" fill="currentColor" aria-label="Leading"><path d="M3.5 8.2l4.6 3.6L12 5.5l3.9 6.3 4.6-3.6-1.7 9.3H5.2z"/></svg>`;
  var pcol = function (n) { return SR.personColor ? SR.personColor(n) : '#4C7BD9'; };
  SR.HabitBoard = function (p) {
    var me = p.me, T = SR.TODAY;
    var ps = useState(function () { var v = localStorage.getItem('sr_habper'); return v === 'week' || v === 'year' ? v : 'month'; }), per = ps[0], setPer0 = ps[1];
    var setPer = function (v) { setPer0(v); try { localStorage.setItem('sr_habper', v); } catch (e) {} };
    var fs = useState(''), hf = fs[0], setHf = fs[1], hv = useState(-1), hov = hv[0], setHov = hv[1];
    var S = React.useMemo(function () { return H.score(hf); }, [p.tick, hf, T]);
    var S0 = React.useMemo(function () { return hf ? H.score('') : S; }, [p.tick, hf, T, S]);
    /* the leader's device tells the others when the month lead changes hands */
    React.useEffect(function () {
      if (S0.ppl.length < 2) return;
      var R0 = H.race(S0, 'month', me), m = T.slice(0, 7), st = SR.uiprefs.habitLead || {};
      if (!R0.leadN || R0.leadN !== me || (st.m === m && st.n === me)) return;
      if (st.m === m && st.n && st.n !== me && SR.notifyIn) S0.ppl.forEach(function (x) { if (x !== me) SR.notifyIn(x, me + ' took the lead in the habit race (+' + fmtP(R0.margin) + ' this month)'); });
      SR.uiprefs.habitLead = { m: m, n: me };
    }, [S0, me]);
    if (!S.ppl.length) return null;
    var R = H.race(S, per, me), ppl = R.ppl, two = ppl.length > 1, L = R.days.length - 1, perL = { week: 'this week', month: 'this month', year: 'this year' }[per];
    var hopts = [{ v: '', l: 'All habits' }].concat(H.list().filter(H.biz).map(function (h) { return { v: h.id, l: h.name }; }));
    var hi = hov > -1 && hov <= L ? hov : -1, at = hi > -1 ? hi : L, ld = two ? R.ldr[at] : '', A0 = ppl[0], B0 = ppl[1];
    var diff = two ? R.days.map(function (x, i) { return R.cum[A0][i] - R.cum[B0][i]; }) : [], mx = Math.max.apply(null, [1].concat(diff.map(Math.abs)));
    var srt = ppl.map(function (n) { return R.cum[n][at] || 0; }).sort(function (a, b) { return b - a; }), marg = two ? srt[0] - srt[1] : 0;
    var pts = function (n) { return fmtP(R.cum[n][at] || 0); }, took = hi > -1 && R.changes.indexOf(hi) > -1;
    /* who led each day, on the same days as the chart above: up = first person (me) ahead */
    var lead = two ? { h: 80, draw: function (X, W, pl, pr, gap) { var bw = Math.max(1, Math.min(10, gap * 0.6 || 10)), mid = 46;
      return html`<text x=${pl} y="15" class="hr-ax">${'Lead each day. Up is ' + A0 + ', down is ' + B0}</text><line x1=${pl} x2=${W - pr} y1=${mid + 4} y2=${mid + 4} class="hr-bl" />
        ${diff.map(function (v, i) { var h = Math.abs(v) / mx * 26; return h < 0.5 ? null : html`<rect key=${i} x=${Math.min(W - pr - bw, Math.max(pl, X(i) - bw / 2))} y=${v > 0 ? mid + 3 - h : mid + 5} width=${bw} height=${h} rx=${Math.min(2, bw / 2)} fill=${pcol(v > 0 ? A0 : B0)} class="hr-bar" opacity=${hi > -1 && hi !== i ? .35 : 1} />`; })}`; } } : null;
    return html`<section class="hbk rvc hr">
      ${SR.chartHead({ l: hi > -1 ? new Date(R.days[hi] + 'T12:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'long' }) : 'Habit race, ' + perL,
        v: !two ? html`<${SR.Odo} text=${pts(A0)} /> points` : ld ? html`${ld} leads by <${SR.Odo} text=${fmtP(marg)} />` : 'Tied',
        sub: !two ? '1 point for each habit done on the day it is due' : took ? ld + ' took the lead this day' : hi > -1 ? ppl.map(function (n) { return n + ' ' + pts(n); }).join(', ') + ' points' : ld ? (R.since <= 0 ? 'In front all ' + per : 'In front since ' + dm(R.days[R.since])) : pts(A0) + ' points each',
        right: html`<div class="hr-h"><${SR.Select} cls="hr-sel" value=${hf} w=${240} label="Which habits" options=${hopts} onChange=${setHf} /><${SR.Select} cls="hr-sel" value=${per} w=${150} label="Period" options=${[{ v: 'week', l: 'This week' }, { v: 'month', l: 'This month' }, { v: 'year', l: 'This year' }]} onChange=${function (v) { setPer(v); setHov(-1); }} /></div>` })}
      <${SR.Lines} n=${R.days.length} k=${per + hf} hi=${hov} setHi=${setHov} ints=${true} label=${'Points ' + perL + ': ' + ppl.map(function (n) { return n + ' ' + fmtP(R.cum[n][L] || 0); }).join(', ') + '. Use the arrow keys to read each day.'}
        series=${ppl.map(function (n) { return { id: n, v: R.cum[n], col: pcol(n) }; })} marks=${R.changes.map(function (i) { return { i: i, k: ppl.indexOf(R.ldr[i]) }; })} below=${lead}
        xl=${function (W) { var k = Math.max(1, Math.ceil((L + 1) / (W < 560 ? 4 : 8))), o = []; for (var i = L; i >= 0; i -= k) o.push({ i: i, l: i === L ? 'Today' : dm(R.days[i]), on: i === L }); return o; }} />
      <div class="hr-p">${ppl.map(function (n, i) { var m = H.mom(S, n) || {}; return html`<div key=${n}><span class="hr-pn"><i class=${i ? 'p' : ''} style=${'border-color:' + pcol(n)}></i>${n}</span><b>${pts(n)}<small> points</small></b><b>${m.pct == null ? html`<small>Nothing due in the last 7 days</small>` : html`${m.pct}%<small> of the last 7 days</small>`}</b>
        ${m.delta == null ? null : html`<em class=${m.delta > 0 ? 'up' : m.delta < 0 ? 'dn' : ''}>${m.delta ? (m.delta > 0 ? 'Up' : 'Down') + ' from ' + (m.pct - m.delta) + '%' : 'Same as the week before'}</em>`}</div>`; })}</div>
    </section>`;
  };
  /* streak lanes on a habit page: every streak in the last 6 months as a bar */
  H.Lanes = function (p) {
    var h = p.h, T = SR.TODAY, W0 = A(T, -181), span = 182, isDay = H.cad(h).t === 'days';
    var who = h.who === 'team' ? ['__team'] : h.who === 'me' ? [h.owner] : H.people(h);
    var dd = function (a, b) { return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 864e5); };
    var lanes = who.map(function (n) {
      var st = H.stats(h, n), runs = [], cur = null;
      st.slots.forEach(function (s) { if (s.st === 'done' || s.st === 'saved') { if (!cur) cur = { from: s.from, to: s.to, k: 0 }; cur.to = s.to > T ? T : s.to; if (s.st === 'done') cur.k++; } else if (s.st === 'miss') { if (cur) runs.push(cur); cur = null; } });
      if (cur) runs.push(cur);
      return { n: n, runs: runs.filter(function (r) { return r.to >= W0; }), best: st.best };
    });
    var ms = []; for (var i = 5; i >= 0; i--) { var m0 = addM(T.slice(0, 8) + '01', -i); if (m0 >= W0) ms.push(m0); }
    var unit = isDay ? 'days' : 'in a row';
    return html`<section class="hbk hd-card hr-ln">
      <div class="hd-ch"><b>Streak lanes</b><span style="flex:1"></span><small>Longest: ${lanes.map(function (l) { return (l.n === '__team' ? 'Team' : l.n) + ' ' + l.best + ' ' + unit; }).join(' · ')}</small></div>
      ${lanes.map(function (l) { var c = l.n === '__team' || l.n === '__all' ? H.colOf(h) : pcol(l.n), lg = l.runs.reduce(function (a, r) { return !a || r.k > a.k ? r : a; }, null); return html`<div key=${l.n} class="hr-lr"><span>${l.n === '__team' ? 'Team' : l.n}</span><div class="hr-tr">${l.runs.map(function (r) { var a = Math.max(0, dd(W0, r.from)), w = Math.max(0.8, (dd(r.from < W0 ? W0 : r.from, r.to) + 1) / span * 100); return html`<b key=${r.from} style=${'left:' + (a / span * 100) + '%;width:' + w + '%;background:' + c} title=${dm(r.from) + ' to ' + dm(r.to) + ': ' + r.k + ' ' + unit}>${r === lg && w > 7 ? r.k : ''}</b>`; })}</div></div>`; })}
      <div class="hr-lr hr-lm"><span></span><div class="hr-tr">${ms.map(function (m) { return html`<small key=${m} style=${'left:' + (dd(W0, m) / span * 100) + '%'}>${new Date(m + 'T12:00:00').toLocaleDateString('en-GB', { month: 'short' })}</small>`; })}</div></div>
    </section>`;
  };

  var DaysOff = function (p) {
    var me = p.me, rs = useState(0), re = function () { rs[1](function (x) { return x + 1; }); };
    var dd = useState(''), day = dd[0], setDay = dd[1], ww = useState('team'), who = ww[0], setWho = ww[1];
    var o = H.off(), mine = o.people[me] || [], T = SR.TODAY;
    var put = function (which, list) { var n = H.off(), x = { team: n.team, people: Object.assign({}, n.people) }; if (which === 'team') x.team = list; else x.people[me] = list; SR.uiprefs.habitOff = x; re(); };
    var add = function () { if (!day) return; var arr = who === 'team' ? o.team : mine; if (arr.indexOf(day) < 0) put(who, arr.concat([day])); setDay(''); };
    var all = o.team.map(function (d) { return { d: d, w: 'team' }; }).concat(mine.map(function (d) { return { d: d, w: 'me' }; })).filter(function (x) { return x.d >= A(T, -14); }).sort(function (a, b) { return a.d < b.d ? -1 : 1; });
    return html`<${SR.Sheet} title="Days off" sub="Day based habits skip these days, so no streak breaks." cta="Done" onClose=${p.onClose} onSubmit=${p.onClose}>
      <div class="hs">
        <div class="hp-offa">
          <${SR.DateField} value=${day} ph="Pick a day" onChange=${setDay} />
          <div class="ob-seg hp-offw">${[['team', 'Team'], ['me', 'Just me']].map(function (t) { return html`<button key=${t[0]} type="button" class=${who === t[0] ? 'on' : ''} onClick=${function () { setWho(t[0]); }}>${t[1]}</button>`; })}</div>
          <button type="button" class="hp-offb" disabled=${!day} onClick=${add}>Add day</button>
        </div>
        ${all.length ? html`<div class="hp-offl">${all.map(function (x) { return html`<span key=${x.w + x.d} class=${'hp-chip ' + x.w}><i></i>${short(x.d)}<small>${x.w === 'team' ? 'Team' : 'Me'}</small><button type="button" aria-label=${'Remove ' + x.d} onClick=${function () { put(x.w, (x.w === 'team' ? o.team : mine).filter(function (y) { return y !== x.d; })); }}>✕</button></span>`; })}</div>` : null}
      </div>
    <//>`;
  };

  /* ---------- add / edit pop-up ---------- */
  var OFTEN = [{ v: '0123456', l: 'Every day', g: 'Days' }, { v: '12345', l: 'Weekdays (Mon to Fri)', g: 'Days' }, { v: '06', l: 'Weekends', g: 'Days' }, { v: 'set', l: 'Set days…', g: 'Days' },
    { v: 'week', l: 'Times a week', g: 'Times' }, { v: 'month', l: 'Times a month', g: 'Times' },
    { v: 'e1w', l: 'Every week', g: 'Every' }, { v: 'e2w', l: 'Every 2 weeks', g: 'Every' }, { v: 'e1m', l: 'Every month', g: 'Every' }, { v: 'e3m', l: 'Every quarter', g: 'Every' }, { v: 'e6m', l: 'Every 6 months', g: 'Every' }, { v: 'e12m', l: 'Every year', g: 'Every' }, { v: 'custom', l: 'Custom: every N days, weeks or months', g: 'Every' }];
  var oftenOf = function (c) {
    if (c.t === 'days') { var s = (c.days || []).slice().sort().join(''); return ['0123456', '12345', '06'].indexOf(s) > -1 ? s : 'set'; }
    if (c.t === 'week' || c.t === 'month') return c.t;
    var k = 'e' + c.n + c.u; return OFTEN.some(function (o) { return o.v === k; }) ? k : 'custom';
  };
  /* own template list (editable), defaults until the first edit */
  H.tpls = function () { var l = Array.isArray(SR.uiprefs.habitTpl) ? SR.uiprefs.habitTpl : H.TEMPLATES; l = l.filter(function (t) { return t.src !== 'tasksdone'; }); return l.some(function (t) { return t.g === 'Auto'; }) || SR.uiprefs.habitTplNoAuto ? l : l.concat(H.AUTO_TPL); };
  H.saveTpls = function (l) { SR.uiprefs.habitTpl = l; SR.uiprefs.habitTplNoAuto = !l.some(function (t) { return t.g === 'Auto'; }); };
  var stepper = function (v, set, min, max, lab) { return html`<span class="hs-step" aria-label=${lab}><button type="button" aria-label="Less" onClick=${function () { set(Math.max(min, v - 1)); }}>−</button><b>${v}</b><button type="button" aria-label="More" onClick=${function () { set(Math.min(max, v + 1)); }}>+</button></span>`; };
  var PickPop = function (p) {
    var o = useState(false), open = o[0], setOpen = o[1], bt = React.useRef(null);
    return html`<span class="hs-pk"><button type="button" ref=${bt} class=${'sp-btn hs-pkb' + (open ? ' on' : '')} aria-label=${p.label} onClick=${function () { setOpen(!open); }}>${p.face}<svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
      ${open ? html`<${SR.Pop} anchor=${bt.current} w=${p.w || 240} onClose=${function () { setOpen(false); }}><div class=${'hs-pkg ' + (p.cls || '')}>${p.items(function () { setOpen(false); })}</div><//>` : null}</span>`;
  };
  SR.HabitSheet = function (p) {
    var h0 = p.habit || {}, isNew = !h0.id, me = p.me, clients = p.clients || [];
    var d0 = useState(function () { return { name: h0.name || '', kind: h0.kind || 'check', src: h0.src || 'dials', goal: h0.goal || (h0.kind === 'auto' ? 50 : 1), unit: h0.unit || '', bf: h0.bf || '', tgt: h0.tgt || '', who: h0.who === 'team' || h0.who === 'all' ? 'all' : 'me', rep: h0.rep !== undefined ? h0.rep : !!h0.who && h0.who !== 'me', cad: JSON.parse(JSON.stringify(H.cad(h0))), icon: h0.icon || 'target', color: h0.color || COLORS[H.list().length % COLORS.length] }; }), D = d0[0], setD = d0[1];
    var oft = useState(function () { return oftenOf(H.cad(h0)); }), often = oft[0], setOften = oft[1];
    /* 1111a: pause per habit = the pause that runs now or later (h.pauses [from, to|null]); past pauses stay as history */
    var T0 = SR.TODAY, pz0 = (h0.pauses || []).map(function (q, i) { return [q, i]; }).filter(function (x) { return !x[0][1] || x[0][1] >= T0; }).pop();
    var pzs = useState(function () { return { f: pz0 ? pz0[0][0] : '', t: pz0 ? pz0[0][1] || '' : '' }; }), PZ = pzs[0], setPZ = pzs[1];
    var er = useState(''), err = er[0], setErr = er[1];
    var ed = useState(false), editT = ed[0], setEditT = ed[1], ts = useState(0);
    var up = function (o) { setD(Object.assign({}, D, o)); setErr(''); };
    var setCad = function (o) { up({ cad: Object.assign({}, D.cad, o) }); };
    var pickOften = function (v) {
      setOften(v);
      if (/^[0-6]+$/.test(v)) setCad({ t: 'days', days: v.split('').map(Number) });
      else if (v === 'set') up({ cad: { t: 'days', days: D.cad.t === 'days' ? D.cad.days : [1, 2, 3, 4, 5] } });
      else if (v === 'week' || v === 'month') up({ cad: { t: v, n: D.cad.t === v ? D.cad.n : v === 'week' ? 3 : 2 } });
      else if (v === 'custom') up({ cad: { t: 'every', n: D.cad.t === 'every' ? D.cad.n : 14, u: D.cad.t === 'every' ? D.cad.u : 'w' } });
      else { var m = v.match(/^e(\d+)([dwm])$/); up({ cad: { t: 'every', n: +m[1], u: m[2] } }); }
    };
    var tpl = H.tpls();
    var useTpl = function (t) { var c = t.cad || { t: 'days', days: [1, 2, 3, 4, 5] }; setD(Object.assign({}, D, { name: t.name, kind: t.kind || 'check', src: t.src || D.src, goal: t.goal || 1, unit: t.unit || '', icon: t.icon || D.icon, color: t.color || D.color, cad: c })); setOften(oftenOf(c)); setErr(''); };
    var saveTpl = function (g) { var nm = D.name.trim(); if (!nm) { setErr('Type a name first'); return; } H.saveTpls(tpl.concat([{ g: g, name: nm, kind: D.kind, goal: D.kind === 'count' ? +D.goal : undefined, unit: D.kind === 'count' ? D.unit : undefined, cad: D.cad, icon: D.icon, color: D.color }])); ts[1](ts[0] + 1); if (SR.toast) SR.toast('"' + nm + '" saved to your ' + g + ' list'); };
    var submit = function () {
      if (editT) { setEditT(false); return; }
      var nm = D.name.trim();
      if (!nm) { setErr('Give the habit a name first'); return; }
      if (D.cad.t === 'days' && !(D.cad.days || []).length) { setErr('Pick at least 1 day'); return; }
      var aSrc = D.kind === 'auto' ? H.AUTO[D.src] : null;
      if (D.kind === 'auto' && !aSrc) { setErr('Pick what counts'); return; }
      if ((D.kind === 'count' || (aSrc && !aSrc.check)) && !(+D.goal > 0)) { setErr('Set a goal above 0'); return; }
      var pf = PZ.f || (PZ.t ? SR.TODAY : ''), pt = PZ.t;
      if (pf && pt && pt < pf) { setErr('Paused until must be on or after the start'); return; }
      var pauses = (h0.pauses || []).filter(function (q, i) { return !pz0 || i !== pz0[1]; }).map(function (q) { return q.slice(); });
      if (pf) pauses.push([pf, pt || null]);
      pauses.sort(function (a, b) { return a[0] < b[0] ? -1 : 1; });
      var who = D.who === 'all' ? (h0.who === 'team' ? 'team' : 'all') : 'me';
      var h = Object.assign({}, h0, { name: nm, kind: D.kind, src: aSrc ? D.src : undefined, goal: D.kind === 'count' || (aSrc && !aSrc.check) ? +D.goal : undefined, unit: D.kind === 'count' ? String(D.unit || '').trim() : aSrc ? aSrc.unit : undefined, bf: D.bf, tgt: D.bf ? D.tgt : '', who: who, owner: h0.owner || me, rep: true, cad: D.cad, icon: D.icon, color: D.color, start: h0.start || SR.TODAY, pauses: pauses });
      if (isNew) h.id = 'h' + Date.now().toString(36);
      H.upsert(h);
      if (SR.toast) SR.toast(isNew ? 'Habit added. Check in to start the streak.' : 'Habit saved');
      p.onSaved();
    };
    var dayBtn = function (x, i) { var on = (D.cad.days || []).indexOf(x) > -1; return html`<button key=${i} type="button" class=${'hs-d' + (on ? ' on' : '')} aria-pressed=${on} onClick=${function () { setCad({ days: on ? D.cad.days.filter(function (y) { return y !== x; }) : (D.cad.days || []).concat([x]) }); }}>${DL[i]}</button>`; };
    var tg = H.targetsOf(D.bf);
    var tplOpts = [{ v: '', l: 'Start blank' }].concat(tpl.map(function (t, i) { return { v: String(i), l: t.name, g: t.g || 'Business' }; }));
    /* inline template list editor */
    var tEditor = function () {
      var rows = function (g) { return tpl.map(function (t, i) { return [t, i]; }).filter(function (x) { return (x[0].g || 'Business') === g; }); };
      var setName = function (i, v) { H.saveTpls(tpl.map(function (t, k) { return k === i ? Object.assign({}, t, { name: v }) : t; })); ts[1](ts[0] + 1); };
      var del = function (i) { H.saveTpls(tpl.filter(function (t, k) { return k !== i; })); ts[1](ts[0] + 1); };
      var add = function (g) { H.saveTpls(tpl.concat([g === 'Auto' ? { g: g, name: 'New auto habit', kind: 'auto', src: 'dials', goal: 50, icon: 'phone' } : { g: g, name: 'New habit' }])); ts[1](ts[0] + 1); setTimeout(function () { var l = document.querySelectorAll('.hs-te-' + g + ' input'); if (l.length) { l[l.length - 1].focus(); l[l.length - 1].select(); } }, 40); };
      return html`<div class="hs-te">${['Business', 'Personal', 'Auto'].map(function (g) { return html`<div key=${g} class=${'hs-te-g hs-te-' + g}><div class="hs-te-h">${g}<button type="button" onClick=${function () { add(g); }}>+ Add</button></div>
        ${rows(g).map(function (x) { return html`<div key=${x[1]} class="hs-te-r">${ic(x[0].icon || 'target', 14)}<input value=${x[0].name} aria-label="Template name" onInput=${function (e) { setName(x[1], e.target.value); }} /><button type="button" aria-label=${'Remove ' + x[0].name} onClick=${function () { del(x[1]); }}>✕</button></div>`; })}</div>`; })}
        <button type="button" class="hs-te-reset" onClick=${function () { H.saveTpls(H.TEMPLATES.concat(H.AUTO_TPL)); ts[1](ts[0] + 1); }}>Reset to the default list</button></div>`;
    };
    var cnt = often === 'week' || often === 'month' ? stepper(D.cad.n || 1, function (v) { setCad({ n: v }); }, 1, often === 'week' ? 7 : 31, 'How many times') : often === 'custom' ? html`<span class="hs-cus">${stepper(D.cad.n || 1, function (v) { setCad({ n: v }); }, 1, 99, 'Every how many')}<div class="ob-seg">${[['d', 'Days'], ['w', 'Weeks'], ['m', 'Months']].map(function (t) { return html`<button key=${t[0]} type="button" class=${D.cad.u === t[0] ? 'on' : ''} onClick=${function () { setCad({ u: t[0] }); }}>${t[1]}</button>`; })}</div></span>` : null;
    return html`<${SR.Sheet} title=${editT ? 'Your habit list' : isNew ? 'New habit' : 'Edit habit'} cta=${editT ? 'Done' : isNew ? 'Add habit' : 'Save'} onClose=${editT ? function () { setEditT(false); } : p.onClose} onSubmit=${submit}>
      ${editT ? tEditor() : html`<div class="hs">
        ${isNew ? html`<div class="ob-f"><label class="hs-lr">Start from<button type="button" class="hs-lk" onClick=${function () { setEditT(true); }}>Edit list</button></label><${SR.Select} label="Start from your list" value="" ph="Start blank" options=${tplOpts} onChange=${function (v) { if (v !== '') useTpl(tpl[+v]); }} /></div>` : null}
        <div class="ob-f"><label class="hs-lr">Name${D.name.trim() ? html`<${PickPop} label="Save to your list" face=${html`<span class="hs-lk">Save to list</span>`} w=${170} items=${function (close) { return ['Business', 'Personal'].map(function (g) { return html`<button key=${g} type="button" class="sp-opt" onClick=${function () { close(); saveTpl(g); }}>Save to ${g}</button>`; }); }} />` : null}</label><input value=${D.name} placeholder="20 cold calls before 10am" onInput=${function (e) { up({ name: e.target.value }); }} /></div>
        <div class="ob-g2" style="margin-top:0">
          <div class="ob-f"><label>Kind</label><div class="ob-seg">${[['check', 'Check-in'], ['count', 'Count'], ['auto', 'Auto']].map(function (t) { return html`<button key=${t[0]} type="button" class=${D.kind === t[0] ? 'on' : ''} onClick=${function () { up({ kind: t[0], goal: t[0] === 'auto' && D.kind !== 'auto' && +D.goal <= 1 ? 50 : D.goal }); }}>${t[1]}</button>`; })}</div></div>
          <div class="ob-f"><label>Who</label><div class="ob-seg">${[['me', 'Just me'], ['all', 'Everyone']].map(function (t) { return html`<button key=${t[0]} type="button" class=${D.who === t[0] ? 'on' : ''} onClick=${function () { up({ who: t[0], rep: t[0] === 'me' ? D.rep : true }); }}>${t[1]}</button>`; })}</div></div>
        </div>
        ${html`<div class=${'hs-fold' + (D.kind === 'count' ? ' open' : '')} aria-hidden=${D.kind !== 'count'}><div class="hs-fold-in"><div class="ob-g2" style="margin-top:0"><div class="ob-f"><label>Goal per day</label><${SR.NumField} label="Goal" value=${D.goal} onChange=${function (v) { up({ goal: v }); }} /></div><div class="ob-f"><label>Unit</label><input value=${D.unit} placeholder="calls, glasses, pages" onInput=${function (e) { up({ unit: e.target.value }); }} /></div></div></div></div>`}
        ${html`<div class=${'hs-fold' + (D.kind === 'auto' ? ' open' : '')} aria-hidden=${D.kind !== 'auto'}><div class="hs-fold-in"><div class=${H.AUTO[D.src] && H.AUTO[D.src].check ? '' : 'ob-g2'} style="margin-top:0"><div class="ob-f"><label>What counts</label><${SR.Select} label="What counts" value=${D.src} options=${H.autoOpts()} onChange=${function (v) { up({ src: v }); }} /></div>${H.AUTO[D.src] && !H.AUTO[D.src].check ? html`<div class="ob-f"><label>Goal per day</label><${SR.NumField} label="Goal" suf=${H.AUTO[D.src].unit} value=${D.goal} onChange=${function (v) { up({ goal: v }); }} /></div>` : null}</div></div></div>`}
        <div class=${tg.length ? 'ob-g2' : ''} style="margin-top:0">
          <div class="ob-f"><label>Battlefront</label><${SR.Select} label="Battlefront" value=${D.bf} ph="Pick a battlefront" options=${[{ v: '', l: 'No battlefront' }].concat(H.bfOpts(clients))} onChange=${function (v) { up({ bf: v, tgt: '' }); }} /></div>
          ${tg.length ? html`<div class="ob-f"><label>Link to a target</label><${SR.Select} label="Link to a target" value=${D.tgt} ph="Not linked" options=${[{ v: '', l: 'Not linked' }].concat(tg)} onChange=${function (v) { up({ tgt: v }); }} /></div>` : null}
        </div>
        <div class="ob-f"><label>How often</label><div class=${'hs-often' + (cnt ? ' w' : '')}><${SR.Select} label="How often" value=${often} options=${OFTEN} onChange=${pickOften} />${cnt}</div></div>
        ${often === 'set' ? html`<div class="hs-days">${[1, 2, 3, 4, 5, 6, 0].map(dayBtn)}</div>` : null}
        <div class="hs-row2">
          <div class="ob-f"><label>Icon</label><${PickPop} label="Icon" face=${html`<span class="hs-face" style=${'color:' + H.colOf({ bf: D.bf, color: D.color })}>${ic(D.icon, 17)}</span>`} w=${312} items=${function (close) { return PICK_ICONS.map(function (n) { return html`<button key=${n} type="button" class=${'hs-i' + (D.icon === n ? ' on' : '')} style=${'--hc:' + D.color} aria-label=${n} onClick=${function () { up({ icon: n }); close(); }}>${ic(n, 16)}</button>`; }); }} /></div>
          <div class="ob-f hs-pz"><label>Pause</label><div class="hs-pzr"><${SR.DateField} value=${PZ.f} label="Paused from" ph="From" onChange=${function (v) { setPZ({ f: v || '', t: PZ.t }); setErr(''); }} /><span class="hs-pzt">to</span><${SR.DateField} value=${PZ.t} label="Paused until" ph=${PZ.f ? 'Until I resume' : 'Until'} onChange=${function (v) { setPZ({ f: PZ.f || (v ? SR.TODAY : ''), t: v || '' }); setErr(''); }} /></div></div>
        </div>
        ${err ? html`<div class="hs-err" role="alert">${err}</div>` : null}
      </div>`}
    <//>`;
  };
})(window.SR);
