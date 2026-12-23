/* Sarac Ramsay — shared UI: theme, small helpers, task row, task drawer */
window.SR = window.SR || {};
(function (SR) {
  var html = SR.html;
  var R = React;

  SR.THEMES = {
    // 1106i: neutral greys like the rest of Eclipse (the old navy base showed as a blue flash on overscroll and on some screens)
    light: { bg: '#F4F4F1', card: '#FFFFFF', card2: '#F7F7F5', border: '#E6E6E3', line: '#EDEDEB', text: '#1C1C1E', muted: '#6E6E73', accent: '#2F5C99', accentBg: '#E9EEF5', green: '#087443', greenBg: '#E5F4EC', red: '#B42318', redBg: '#FCEBEA', gold: '#8A5A00', goldBg: '#FBF1DC', input: '#FFFFFF', primary: '#142C49', nav: '#1C1C1E', cbline: '#B8B7B3', pillBg: '#EFEFED', pillInk: '#1C1C1E', goldFill: '#C9A84C', onGold: '#1C1C1E', greenBtn: '#1F8A56', onPrimary: '#FFFFFF' },
    dark: { bg: '#141415', card: '#1C1C1E', card2: '#202022', border: '#2F2F2F', line: '#2A2A2C', text: '#E6E6E4', muted: '#9B9B97', accent: '#DBBF69', accentBg: '#2A2620', green: '#4CC38A', greenBg: '#1F302C', red: '#F87171', redBg: '#3A2321', gold: '#DBBF69', goldBg: '#3A3220', input: '#1C1C1E', primary: '#C9A84C', nav: '#111112', cbline: '#5A5A57', pillBg: '#2B2B2B', pillInk: '#E3CB86', goldFill: '#C9A84C', onGold: '#141415', greenBtn: '#2E9E68', onPrimary: '#141415' }
  };
  /* Switch between Clients and Sales. Both live in the same app, behind the same login. */
  SR.AppSwitch = function (p) {
    var onSales = p.mode === 'sales';
    return html`<div class=${'sr-appsw' + (onSales ? ' sales' : '')} role="group" aria-label="Switch between Sales and Clients"><span class="th"></span>
      <button type="button" class=${'op' + (onSales ? ' on' : '')} aria-pressed=${onSales ? 'true' : 'false'} onClick=${p.onSales}>Sales</button>
      <button type="button" class=${'op' + (!onSales ? ' on' : '')} aria-pressed=${!onSales ? 'true' : 'false'} onClick=${p.onClients}>Clients</button></div>`;
  };
  /* tick sound: a short two note chime made with Web Audio, no file needed. Remembered in sr_sound. */
  SR.soundOn = function () { try { return localStorage.getItem('sr_sound') !== 'off'; } catch (e) { return true; } };
  SR.setSound = function (on) { try { localStorage.setItem('sr_sound', on ? 'on' : 'off'); } catch (e) {} };
  SR.playTick = function () {
    if (!SR.soundOn()) return;
    try {
      var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
      SR._ac = SR._ac || new AC(); var ac = SR._ac; if (ac.state === 'suspended') ac.resume();
      var t0 = ac.currentTime;
      [[880, 0], [1318.5, 0.08], [1760, 0.16]].forEach(function (n) {
        var o = ac.createOscillator(), g = ac.createGain();
        o.type = 'sine'; o.frequency.value = n[0];
        g.gain.setValueAtTime(0.0001, t0 + n[1]); g.gain.exponentialRampToValueAtTime(n[0] > 1500 ? 0.08 : 0.2, t0 + n[1] + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + n[1] + 0.28);
        o.connect(g); g.connect(ac.destination); o.start(t0 + n[1]); o.stop(t0 + n[1] + 0.3);
      });
    } catch (e) {}
  };

  SR.getTheme = function () { try { var t = localStorage.getItem('sr_theme'); if (t === 'dark' || t === 'light') return t; } catch (e) {} return window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light'; };
  SR.applyTheme = function (name) {
    try { localStorage.setItem('sr_theme', name); } catch (e) {}
    var t = SR.THEMES[name], r = document.documentElement;
    Object.keys(t).forEach(function (k) { r.style.setProperty('--' + k, t[k]); });
    r.style.setProperty('color-scheme', name);
    /* 1110h: phone status bar and app switcher follow the theme */
    var tc = document.getElementById('sr-tc'); if (tc) tc.setAttribute('content', name === 'dark' ? '#141415' : '#F4F4F1');
    if (SR.applyAccent) SR.applyAccent();
    /* Sales sits in its own frame: switch it in the same moment, not when its storage event arrives */
    var sf = document.querySelector('iframe.sales-frame'); try { if (sf) sf.contentDocument.documentElement.setAttribute('data-theme', name); } catch (e) {}
  };
  SR.ACCENTS = ['#2F5C99', '#6D4AE0', '#0E8F7E', '#D9622B', '#C2347A', '#3E8E3E'];
  SR.accentKey = function () { return 'sr_accent_' + (SR.ME && SR.ME.username || 'local'); };
  SR.getAccent = function () { try { return localStorage.getItem(SR.accentKey()) || ''; } catch (e) { return ''; } };
  SR.applyAccent = function () { var a = SR.getAccent(), r = document.documentElement; if (!a) { r.style.removeProperty('--uacc'); r.style.removeProperty('--uaccBg'); return; } r.style.setProperty('--accent', a); r.style.setProperty('--primary', a); r.style.setProperty('--uacc', a); r.style.setProperty('--uaccBg', 'color-mix(in srgb,' + a + ' 14%,var(--card))'); r.style.setProperty('--accentBg', 'color-mix(in srgb,' + a + ' 14%,var(--card))'); };
  SR.setAccent = function (a) { try { if (a) localStorage.setItem(SR.accentKey(), a); else localStorage.removeItem(SR.accentKey()); } catch (e) {} SR.applyTheme(SR.getTheme()); };
  SR.getDensity = function () { try { return localStorage.getItem('sr_density') || 'comfortable'; } catch (e) { return 'comfortable'; } };
  SR.setDensity = function (d) { try { localStorage.setItem('sr_density', d); } catch (e) {} document.documentElement.setAttribute('data-density', d); };
  try { SR.setDensity(SR.getDensity()); var pw = localStorage.getItem('sr_panelw'); if (pw) document.documentElement.style.setProperty('--panelw', pw); } catch (e) {}
  /* rows glide to their new place when a list reorders */
  SR.useWidth = function (ref) {
    var st = R.useState(1400);
    R.useLayoutEffect(function () { var el = ref.current; if (!el) return; var f = function () { st[1](Math.round(el.getBoundingClientRect().width)); }; f(); if (!window.ResizeObserver) return; var ro = new ResizeObserver(f); ro.observe(el); return function () { ro.disconnect(); }; }, []);
    return st[0];
  };
  SR.useFlip = function (ref, sel, attr) {
    var prev = R.useRef({});
    R.useLayoutEffect(function () {
      var root = ref.current; if (!root) return; var next = {}, y = window.scrollY || 0;
      root.querySelectorAll(sel).forEach(function (el) {
        var k = el.getAttribute(attr), top = el.getBoundingClientRect().top + y; next[k] = top; var o = prev.current[k];
        if (o != null && !SR._noFlip && Math.abs(o - top) > 2 && Math.abs(o - top) < 900 && el.animate && !(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) el.animate([{ transform: 'translateY(' + (o - top) + 'px)' }, { transform: 'none' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)' });
      });
      prev.current = next;
    });
  };
  SR.calm = function () { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); };
  /* closing fade for every menu, dropdown and picker in a document (Eclipse here, Sales hands in its own): when one leaves the page,
     a copy that cannot be clicked fades out in its place. A new kind of menu only needs its class added to the list. */
  SR.fadeMenus = function (doc, sel) {
    var tops = new WeakMap();
    doc.addEventListener('scroll', function (e) { if (e.target.matches && e.target.matches(sel)) tops.set(e.target, e.target.scrollTop); }, true);
    new MutationObserver(function (list) {
      if (SR.calm()) return;
      list.forEach(function (m) {
        m.removedNodes.forEach(function (n) {
          if (n.nodeType !== 1 || n.isConnected || !m.target.isConnected || n.classList.contains('bye')) return;
          /* the menu itself, or the menu inside its click-away layer */
          var el = n.matches(sel) ? n : n.childElementCount === 1 && n.firstElementChild.matches(sel) ? n.firstElementChild : null;
          if (!el || !el.animate) return;
          /* redrawn, not closed */
          if (Array.prototype.some.call(m.target.children, function (x) { return x.className === el.className; })) return;
          var c = el.cloneNode(true);
          c.classList.add('bye'); c.setAttribute('aria-hidden', 'true'); c.inert = true; c.style.setProperty('animation', 'none', 'important');
          m.target.appendChild(c); c.scrollTop = tops.get(el) || 0;
          var a = c.animate([{ opacity: 1, scale: 1 }, { opacity: 0, scale: 0.97 }], { duration: 140, easing: 'cubic-bezier(.25,.9,.3,1)', fill: 'forwards' });
          a.onfinish = a.oncancel = function () { c.remove(); };
        });
      });
    }).observe(doc.documentElement, { childList: true, subtree: true });
  };
  SR.fadeMenus(document, '.ctx,.sr-navmenu,.sp-pop,.nsel-pop,.pmenu,.gd-menu,.bell-pop,.evp,.pp-card');
  /* delete collapse: fn removes the data right away, then a picture of each removed row folds shut so the list closes the gap */
  SR.fold = function (sel, fn) {
    var shot = function (el) { var after = [], n = el, cs = getComputedStyle(el); while ((n = n.nextElementSibling)) after.push(n); return { el: el, par: el.parentNode, after: after, h: el.offsetHeight + (parseFloat(cs.marginTop) || 0) + (parseFloat(cs.marginBottom) || 0), copy: el.cloneNode(true) }; };
    var olds = [], used = [];
    if (!SR.calm()) document.querySelectorAll(sel).forEach(function (el) {
      var r = el.getBoundingClientRect(); if (!r.height || r.bottom < 0 || r.top > window.innerHeight) return;
      var g = el.closest('.dgroup'); olds.push([shot(el), g ? shot(g) : null]);
    });
    ReactDOM.flushSync(fn);
    olds.forEach(function (o) {
      var s = o[0]; if (s.el.isConnected) return;
      /* the last row of a day takes the whole day group with it */
      if (!s.par.isConnected) { s = o[1]; if (!s || s.el.isConnected || !s.par.isConnected || used.indexOf(s.el) > -1) return; used.push(s.el); }
      var box = document.createElement('div'); box.className = 'fold-gh'; box.setAttribute('aria-hidden', 'true'); box.setAttribute('inert', '');
      [s.copy].concat(Array.prototype.slice.call(s.copy.querySelectorAll('*'))).forEach(function (n) { n.removeAttribute('id'); n.removeAttribute('data-tid'); });
      box.appendChild(s.copy);
      s.par.insertBefore(box, s.after.filter(function (n) { return n.parentNode === s.par; })[0] || null);
      var a = box.animate([{ height: s.h + 'px', opacity: 1 }, { opacity: 0, offset: .55 }, { height: '0px', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.4,0,.2,1)' });
      a.onfinish = a.oncancel = function () { box.remove(); };
    });
  };
  /* the other way round: fn adds rows or opens a section, then each new piece opens a gap for itself */
  SR.unfold = function (el) {
    var r = el.getBoundingClientRect(); if (SR.calm() || !el.animate || !r.height || r.bottom < 0 || r.top > window.innerHeight) return;
    var cs = getComputedStyle(el), a0 = { opacity: 0 }, a1 = { opacity: 1 }, was = el.style.overflow;
    ['height', 'minHeight', 'marginTop', 'marginBottom', 'paddingTop', 'paddingBottom'].forEach(function (k) { a1[k] = cs[k]; a0[k] = '0px'; });
    el.style.overflow = 'hidden';
    var a = el.animate([a0, a1], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' });
    a.onfinish = a.oncancel = function () { el.style.overflow = was; };
  };
  SR.grow = function (sel, fn) {
    var had = new Set(document.querySelectorAll(sel)), days = new Set(document.querySelectorAll('.dgroup')), seen = new Set();
    if (SR.quietList) SR.quietList();
    ReactDOM.flushSync(fn);
    document.querySelectorAll(sel).forEach(function (el) {
      if (had.has(el)) return;
      /* the first row of a day brings the whole day group with it */
      var g = el.closest('.dgroup'); if (g && !days.has(g)) el = g;
      if (!seen.has(el)) { seen.add(el); SR.unfold(el); }
    });
  };
  /* open or close a section: its content sits in 1 element with data-fb=key */
  SR.foldTo = function (key, open, fn) {
    var sel = '[data-fb="' + CSS.escape(key) + '"]';
    document.querySelectorAll('.fold-gh > ' + sel).forEach(function (n) { n.parentNode.remove(); });
    if (SR.quietList) SR.quietList();
    if (open) SR.grow(sel, fn); else SR.fold(sel, fn);
  };
  /* native <details> open and close the same way */
  document.addEventListener('click', function (e) {
    var s = e.target.closest && e.target.closest('details > summary'), d = s && s.parentNode, w = s && s.nextElementSibling;
    if (!w || SR.calm() || !w.animate || e.defaultPrevented) return;
    e.preventDefault(); if (d.classList.contains('shutting')) return;
    if (!d.open) { d.open = true; SR.unfold(w); return; }
    d.classList.add('shutting'); w.style.overflow = 'hidden';
    var a = w.animate([{ height: getComputedStyle(w).height, opacity: 1 }, { height: '0px', marginTop: '0px', paddingTop: '0px', paddingBottom: '0px', opacity: 0 }], { duration: 260, easing: 'cubic-bezier(.4,0,.2,1)', fill: 'forwards' });
    a.onfinish = function () { d.open = false; d.classList.remove('shutting'); w.style.overflow = ''; a.cancel(); };
  });
  /* ref on the content under a tab row: slides in from the side of the tab you picked. i = place of the open tab, 'Y' for a menu at the side */
  SR.slideRef = function (el, i, axis) {
    if (!el) return; var o = el._si; el._si = i;
    if (o == null || o === i) return;
    if (el.scrollTop) el.scrollTop = 0;
    /* never past the right edge, or the page could be scrolled sideways for a moment on phones */
    var far = axis === 'Y' ? 20 : Math.max(8, Math.min(20, document.documentElement.clientWidth - el.getBoundingClientRect().right));
    if (!SR.calm() && el.animate) el.animate([{ opacity: 0, transform: 'translate' + (axis || 'X') + '(' + (i > o ? far : -far) + 'px)' }, { opacity: 1, transform: 'none' }], { duration: 340, easing: 'cubic-bezier(.25,.9,.3,1)' });
  };
  /* a card opens into its page: fn changes the screen, then the pressed card (sel) grows into the header of the new page and its icon glides along */
  SR.morph = function (sel, fn) {
    var root = document.documentElement, e = window.event, card = e && e.target && e.target.closest && e.target.closest(sel);
    /* a page always opens at its top, also from a card far down the list */
    var go = function () { ReactDOM.flushSync(fn); window.scrollTo(0, 0); };
    if (!card || !document.startViewTransition || SR.calm()) { go(); return; }
    var name = function (el, n) { if (el) el.style.viewTransitionName = n; }, seen = function (el) { var r = el && el.getBoundingClientRect(); return r && r.height && r.bottom > 0 && r.top < window.innerHeight; };
    var pair = [card, card.querySelector('.sr-cmark,.nav')], head = [];
    name(pair[0], 'sr-card'); name(pair[1], 'sr-mark'); root.classList.add('sr-morph');
    var vt = SR._morph = document.startViewTransition(function () {
      go();
      pair.forEach(function (el) { name(el, ''); });
      var h = document.querySelector('.cp-head,.fr-head'); if (!seen(h)) return;
      head = [h, h.querySelector('.sr-cmark,.sr-fcolor')]; name(head[0], 'sr-card'); name(head[1], 'sr-mark');
    });
    var end = function () { if (SR._morph !== vt) return; root.classList.remove('sr-morph'); head.forEach(function (el) { name(el, ''); }); };
    vt.ready.catch(function () {}); vt.finished.then(end, end);
  };
  /* the same for a pop-up: when a card or a button (sel) is pressed and a pop-up (pop) shows up, it grows out of that spot */
  SR.popFrom = function (doc, sel, pop) {
    doc.addEventListener('click', function (e) {
      var card = e.target.closest && e.target.closest(sel); if (!card || SR.calm() || doc.querySelector(pop)) return;
      var c = card.getBoundingClientRect(), n = 0, win = doc.defaultView;
      var look = function () {
        var m = doc.querySelector(pop); if (!m) { if (n++ < 12) win.requestAnimationFrame(look); return; }
        var r = m.getBoundingClientRect(); if (!r.width || !m.animate) return;
        var k = Math.max(.45, Math.min(1, c.width / r.width)), side = Math.max(0, (r.width - c.width / k) / 2), cut = Math.max(0, r.height - c.height / k), rad = getComputedStyle(m).borderTopLeftRadius;
        /* the part of the pop-up that is as big as the card or button opens downwards and to the sides (a button never shrinks the text below 45%); the negative inset leaves room for the shadow */
        m.animate([{ transformOrigin: '0 0', transform: 'translate(' + (c.left - r.left - side * k) + 'px,' + (c.top - r.top) + 'px) scale(' + k + ')', clipPath: 'inset(0px ' + side + 'px ' + cut + 'px ' + side + 'px round ' + rad + ')', opacity: .2 }, { opacity: 1, offset: .35 },
          { transformOrigin: '0 0', transform: 'none', clipPath: 'inset(-90px -90px -90px -90px round ' + rad + ')', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.2,.9,.25,1)' });
      };
      win.requestAnimationFrame(look);
    }, true);
  };
  /* status texts: when the words inside one of these change in place, the old words blur out and the new ones come in.
     A new kind of status only needs its class in the list. More than 2 at once is a redrawn list, not a change */
  SR.swapText = function (doc, sel) {
    new MutationObserver(function (list) {
      if (SR.calm()) return;
      var hits = new Map();
      list.forEach(function (m) {
        var el = m.target.nodeType === 3 ? m.target.parentElement : m.target; el = el && el.closest(sel); if (!el || el.classList.contains('tx-gh') || hits.has(el)) return;
        var out = m.type === 'characterData' ? m.target : m.addedNodes[0], old = m.type === 'characterData' ? m.oldValue : m.removedNodes[0] && m.removedNodes[0].nodeType === 3 ? m.removedNodes[0].nodeValue : null;
        if (out && out.nodeType === 3 && old && old.trim() && old !== out.nodeValue) hits.set(el, [out, old]);
      });
      if (hits.size > 2) return;
      hits.forEach(function (h, el) {
        var r = el.getBoundingClientRect(); if (!el.isConnected || !el.animate || !r.height) return;
        var path = [], n = h[0]; while (n && n !== el) { path.unshift(Array.prototype.indexOf.call(n.parentNode.childNodes, n)); n = n.parentNode; } if (!n) return;
        var g = el.cloneNode(true), t = g; path.forEach(function (i) { t = t.childNodes[i]; }); t.nodeValue = h[1];
        g.removeAttribute('id'); g.classList.add('tx-gh'); g.setAttribute('aria-hidden', 'true');
        g.style.cssText += ';position:absolute;left:0;top:0;margin:0;background:none;box-shadow:none;white-space:nowrap;pointer-events:none';
        Array.prototype.forEach.call(el.parentNode.querySelectorAll(':scope > .tx-gh'), function (x) { x.remove(); });
        el.parentNode.appendChild(g);
        /* exactly on top of the text; a status at the right edge keeps its right side */
        var q = el.parentNode.getBoundingClientRect(), w = g.getBoundingClientRect(), end = q.right - r.right < r.left - q.left;
        g.style.left = (end ? r.right - w.right : r.left - w.left) + 'px'; g.style.top = r.top - w.top + 'px';
        var a = g.animate([{ opacity: 1, filter: 'blur(0px)', transform: 'none' }, { opacity: 0, filter: 'blur(3px)', transform: 'translateY(-5px)' }], { duration: 170, easing: 'cubic-bezier(.4,0,1,1)', fill: 'forwards' });
        a.onfinish = a.oncancel = function () { g.remove(); };
        /* a chip keeps its background, only the words come in */
        var bare = getComputedStyle(el).backgroundColor === 'rgba(0, 0, 0, 0)', col = getComputedStyle(el).color;
        el.animate(bare ? [{ opacity: 0, filter: 'blur(3px)', transform: 'translateY(5px)' }, { opacity: 1, filter: 'blur(0px)', transform: 'none' }] : [{ color: 'transparent' }, { color: col }], { duration: 260, delay: 90, easing: 'cubic-bezier(.25,.9,.3,1)', fill: 'backwards' });
      });
    }).observe(doc.documentElement, { subtree: true, childList: true, characterData: true, characterDataOldValue: true });
  };
  SR.swapText(document, '.gh-pace,.ntag,.lc-chip,.ac-chip,.stx-msg,.sr-nfoot');
  SR.popFrom(document, 'button', '.ob-modal,.fin-mod');
  /* the title of a page comes in word by word. A copy on top does the moving: the real title, often editable, is never touched */
  SR.titleIn = function (doc, sel) {
    if (SR.calm() || document.documentElement.classList.contains('sr-morph')) return;
    var el = Array.prototype.filter.call(doc.querySelectorAll(sel), function (x) { var r = x.getBoundingClientRect(); return r.height && r.top < doc.defaultView.innerHeight && x.textContent.trim(); })[0];
    if (!el || !el.animate || el === doc.activeElement) return;
    var r = el.getBoundingClientRect(), g = el.cloneNode(false), words = el.textContent.trim().split(/\s+/);
    ['id', 'contenteditable', 'role', 'aria-label'].forEach(function (a) { g.removeAttribute(a); }); g.setAttribute('aria-hidden', 'true');
    g.style.cssText += ';position:absolute;left:0;top:0;margin:0;pointer-events:none;box-sizing:border-box;overflow:visible;width:' + Math.ceil(r.width + 1) + 'px';
    words.forEach(function (w, i) { var s = doc.createElement('span'); s.textContent = w; s.style.display = 'inline-block'; if (i) g.appendChild(doc.createTextNode(' ')); g.appendChild(s); });
    el.parentNode.appendChild(g);
    var q = g.getBoundingClientRect(); g.style.left = r.left - q.left + 'px'; g.style.top = r.top - q.top + 'px';
    Array.prototype.forEach.call(g.children, function (s, i) { s.animate([{ opacity: 0, filter: 'blur(4px)', transform: 'translateY(.3em)' }, { opacity: 1, filter: 'blur(0px)', transform: 'none' }], { duration: 420, delay: 40 + Math.min(i, 6) * 70, easing: 'cubic-bezier(.25,.9,.3,1)', fill: 'both' }); });
    var a = el.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 460 + Math.min(words.length - 1, 6) * 70 });
    a.onfinish = a.oncancel = function () { g.remove(); };
    el.addEventListener('focus', function () { a.cancel(); }, { once: true });
  };
  /* the edge of a card lights up where the mouse is: this only says where, the light itself is in the CSS next to --mx (same rule in sales.css) */
  SR.edgeLight = function (doc, sel) {
    var win = doc.defaultView, raf = 0, ev;
    doc.addEventListener('pointermove', function (e) {
      if (e.pointerType !== 'mouse' || SR.calm()) return; ev = e;
      raf = raf || win.requestAnimationFrame(function () {
        raf = 0; var c = ev.target.closest && ev.target.closest(sel); if (!c) return;
        var r = c.getBoundingClientRect(); c.style.setProperty('--mx', Math.round(ev.clientX - r.left) + 'px'); c.style.setProperty('--my', Math.round(ev.clientY - r.top) + 'px');
      });
    }, { passive: true });
  };
  SR.edgeLight(document, '.gt-c,.lc-card,.ncard,.ac-card,.fn-card,.hbk');
  /* button for work that takes a moment: spinner while busy, then a tick for a second, only when it went well (no bad) */
  SR.goIcon = html`<span class="go-i" aria-hidden="true"><i></i><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>`;
  SR.GoBtn = function (p) {
    var o = R.useState(false), ok = o[0], setOk = o[1], was = R.useRef(false);
    R.useEffect(function () { var w = was.current; was.current = !!p.busy; if (p.busy) setOk(false); else if (w && !p.bad) setOk(true); }, [p.busy]);
    R.useEffect(function () { if (!ok) return; var h = setTimeout(function () { setOk(false); }, 1200); return function () { clearTimeout(h); }; }, [ok]);
    return html`<button type=${p.type || 'button'} class=${p.cls + ' go' + (p.busy ? ' busy' : ok ? ' ok' : '')} style=${p.style || ''} disabled=${!!(p.busy || ok || p.disabled)} aria-busy=${!!p.busy} onClick=${p.onClick}><span class="go-l">${p.children}</span>${SR.goIcon}</button>`;
  };
  /* soft placeholder: n grey rows in the shape of what is coming. cls = class of the real row, cells = widths of the bars in it */
  SR.skel = function (n, cls, cells) {
    return Array.from({ length: n }, function (_, i) { return html`<div key=${'sk' + i} class=${'sk ' + cls} style=${'--i:' + i} aria-hidden="true">${cells.map(function (w, j) { return html`<i key=${j} style=${'width:' + w}></i>`; })}</div>`; });
  };
  /* toasts: the newest in front, older ones piled behind it; hover or tap opens the pile and holds the timers */
  var Toast = function (p) {
    var t = p.t, o = R.useState(false), out = o[0], setOut = o[1];
    R.useEffect(function () { if (p.open || out) return; var h = setTimeout(function () { setOut(true); }, t.undo ? 8000 : 3500); return function () { clearTimeout(h); }; }, [p.open, out]);
    R.useEffect(function () { if (!out) return; var h = setTimeout(function () { p.onGone(t.id); }, SR.calm() ? 0 : 200); return function () { clearTimeout(h); }; }, [out]);
    return html`<div class=${'sr-toast' + (p.i ? ' back' : '') + (out ? ' out' : '')} style=${'--i:' + p.i}><span class="tq-ic">${SR.Icon('check', 13)}</span><span class="tq-m">${t.m}</span>${t.undo ? html`<button type="button" class="sr-undo" onClick=${function () { p.onGone(t.id); t.undo(); }}>Undo <kbd>${/Mac/.test(navigator.platform) ? '⌘Z' : 'Ctrl Z'}</kbd></button>` : null}</div>`;
  };
  SR.Toasts = function (p) {
    var o = R.useState(false), n = p.list.length, open = o[0] && n > 0;
    R.useEffect(function () { if (!n) o[1](false); }, [n]);
    return html`<div role="status" class=${'tq-pile' + (open && n > 1 ? ' open' : '')} style=${'--n:' + n} onMouseEnter=${function () { o[1](true); }} onMouseLeave=${function () { o[1](false); }}>${p.list.map(function (t, i) { return html`<${Toast} key=${t.id} t=${t} i=${n - 1 - i} open=${open} onGone=${p.onGone} />`; })}</div>`;
  };
  /* dark-mode wipe: the new theme spreads from the button that was pressed. fn switches the theme; browsers without view transitions switch at once */
  SR.themeWipe = function (fn) {
    var root = document.documentElement, e = window.event, b = e && e.target && e.target.closest ? e.target.closest('button') : null;
    if (!document.startViewTransition || SR.calm()) { fn(); return; }
    var r = (b || document.querySelector('.rl-b[aria-label$="mode"]') || root).getBoundingClientRect();
    var x = e && e.detail > 0 && e.clientX ? e.clientX : r.left + r.width / 2, y = e && e.detail > 0 && e.clientY ? e.clientY : b ? r.top + r.height / 2 : Math.min(r.top + r.height / 2, window.innerHeight);
    var far = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
    root.classList.add('sr-wipe');
    var vt = SR._wipe = document.startViewTransition(fn), end = function () { if (SR._wipe === vt) root.classList.remove('sr-wipe'); };
    vt.ready.then(function () { root.animate({ clipPath: ['circle(0px at ' + x + 'px ' + y + 'px)', 'circle(' + far + 'px at ' + x + 'px ' + y + 'px)'] }, { duration: 520, easing: 'cubic-bezier(.4,0,.2,1)', pseudoElement: '::view-transition-new(root)' }); }).catch(function () {});
    vt.finished.then(end, end);
  };
  /* drag the right edge of any table header to resize the column; double-click resets it */
  SR.colResizer = function (doc) {
    var KEY = 'sr_colw:' + ((doc.defaultView && doc.defaultView.location.pathname) || ''), W = {}, drag = null, lastEnd = 0;
    try { W = JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) {}
    var sig = function (th) { var t = th.closest('table'); if (!t || !t.rows[0]) return ''; return Array.prototype.map.call(t.rows[0].cells, function (c) { return (c.textContent || '').trim().slice(0, 24); }).join('|') + '#' + th.cellIndex; };
    var setW = function (th, w) { th.style.width = th.style.minWidth = th.style.maxWidth = w ? w + 'px' : ''; th.dataset.rz = w ? String(w) : ''; };
    var apply = function () { doc.querySelectorAll('table th').forEach(function (th) { var w = W[sig(th)]; if (w && th.dataset.rz !== String(w)) setW(th, w); }); };
    var near = function (e) { var th = e.target.closest && e.target.closest('th'); if (!th) return null; var d = th.getBoundingClientRect().right - e.clientX; return d <= 6 && d >= -2 ? th : null; };
    var save = function () { try { localStorage.setItem(KEY, JSON.stringify(W)); } catch (e) {} };
    doc.addEventListener('mousemove', function (e) { if (drag) { drag.cur = Math.max(40, Math.round(drag.w + e.clientX - drag.x)); setW(drag.th, drag.cur); return; } if (doc.body) doc.body.style.cursor = near(e) ? 'col-resize' : ''; }, true);
    doc.addEventListener('mousedown', function (e) { var th = near(e); if (!th) return; e.preventDefault(); e.stopPropagation(); drag = { th: th, x: e.clientX, w: th.getBoundingClientRect().width, key: sig(th), cur: 0 }; }, true);
    doc.addEventListener('mouseup', function () { if (!drag) return; if (drag.cur) { W[drag.key] = drag.cur; save(); } drag = null; lastEnd = Date.now(); if (doc.body) doc.body.style.cursor = ''; }, true);
    doc.addEventListener('click', function (e) { if (Date.now() - lastEnd < 250 && near(e)) { e.stopPropagation(); e.preventDefault(); } }, true);
    doc.addEventListener('dblclick', function (e) { var th = near(e); if (!th) return; delete W[sig(th)]; save(); setW(th, 0); }, true);
    var t0; new MutationObserver(function () { clearTimeout(t0); t0 = setTimeout(apply, 80); }).observe(doc.documentElement, { childList: true, subtree: true });
    apply();
  };
  /* apply the saved theme right away, before the first paint */
  try { SR.applyTheme(SR.getTheme()); } catch (e) {}

  /* date helpers */
  SR.fmtDay = function (d) {
    if (!d) return '';
    if (d === SR.TODAY) return 'today';
    if (d === SR.addDays(SR.TODAY, 1)) return 'tomorrow';
    return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
  };
  SR.fmtDeadline = function (d) {
    if (!d) return '';
    if (d === SR.TODAY) return 'Today';
    if (d === SR.addDays(SR.TODAY, 1)) return 'Tomorrow';
    return new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  };
  SR.money = function (v) { return '$' + Math.round(v).toLocaleString('en-US'); };
  SR.n0 = function (v) { return Math.round(v).toLocaleString('en-US'); };
  /* battlefronts: the built-in fronts plus every client */
  SR.FRONTS = { agency: { id: 'agency', name: 'Agency / Admin', color: '#8F99AA', kind: 'agency' }, sales: { id: 'sales', name: 'Sales', color: '#E0A33A', kind: 'sales' }, marketing: { id: 'marketing', name: 'Marketing', color: '#B07CE0', kind: 'marketing' } };
  SR.FRONTS_BASE = JSON.parse(JSON.stringify(SR.FRONTS));
  /* name and colour changes the user made to the built-in battlefronts */
  SR.applyFrontEdits = function () { var e = (SR.uiprefs && SR.uiprefs.frontEdits) || {}; Object.keys(SR.FRONTS).forEach(function (k) { var b = SR.FRONTS_BASE[k], x = e[k] || {}; SR.FRONTS[k].name = x.name || b.name; SR.FRONTS[k].color = x.color || b.color; }); };
  SR.customFronts = function () { var o = (SR.uiprefs && SR.uiprefs.fronts) || {}; return Object.keys(o).map(function (k) { return o[k]; }); };
  SR.clientById = function (clients, id) { for (var i = 0; i < clients.length; i++) if (clients[i].id === id) return clients[i]; if (id === '' || id == null) return { id: '', name: 'No battlefront yet', color: '#B0B6C2' }; var cf = SR.uiprefs && SR.uiprefs.fronts && SR.uiprefs.fronts[id]; return SR.FRONTS[id] || cf || { id: 'agency', name: 'Agency', color: '#8F99AA' }; };
  /* 1108l: recurring tasks are never overdue. A past date on a repeating task just means it is due today (screen only, saved date unchanged). */
  /* 1110v: routine pause per client project: SR.uiprefs.routPause {projectKey: since}. Key = client id for the main project, else id:project.
     Paused repeating tasks (not milestones) leave Home and the Mission Report; nothing is deleted. */
  SR.routPause = function () { return (SR.uiprefs && SR.uiprefs.routPause) || {}; };
  SR.routKey = function (t, clients) { var c = (clients || SR._clients || []).filter(function (x) { return x.id === t.clientId; })[0]; if (!c) return ''; var pt = t.proj || c.type; return pt === c.type ? c.id : c.id + ':' + pt; };
  SR.routPaused = function (t, clients) { if (!t || !t.repeat || t.repeat === 'Does not repeat' || t.milestone) return false; var P = SR.routPause(); if (!Object.keys(P).length) return false; var k = SR.routKey(t, clients); return !!(k && P[k]); };
  SR.setRoutPause = function (key, on) {
    var go = function () { var P = Object.assign({}, SR.routPause()); if (on) P[key] = SR.TODAY; else delete P[key]; SR.uiprefs.routPause = P; if (SR._bump) SR._bump(); };
    if (SR.undoable) SR.undoable(on ? 'Routine paused. Nothing deleted.' : 'Routine back on', go); else go();
  };
  SR.isRec = function (t) { return !!(t && t.repeat && t.repeat !== 'Does not repeat' && !t.milestone); };
  SR.dueDay = function (t) { return t && t.date && !t.done && SR.isRec(t) && t.date < SR.TODAY ? SR.TODAY : (t && t.date); };
  SR.isLate = function (t, today) { if (SR.isRec(t)) return false; return !t.done && ((t.deadline && t.deadline < today) || (t.date && t.date < today) || (t.rolled || 0) >= 2); };
  SR.frontGone = function (id) { return !!(SR.uiprefs && SR.uiprefs.frontsHidden && SR.uiprefs.frontsHidden[id]); };
  SR.fronts = function (clients) { return Object.keys(SR.FRONTS).filter(function (k) { return !SR.frontGone(k); }).map(function (k) { return SR.FRONTS[k]; }).concat(SR.customFronts(), clients); };
  SR.frontAlias = { admin: 'agency', ops: 'agency', operations: 'agency', agency: 'agency', internal: 'agency', hq: 'agency', sr: 'agency', sales: 'sales', outreach: 'sales', pipeline: 'sales', calls: 'sales', 'cold calling': 'sales', marketing: 'marketing', website: 'marketing', content: 'marketing', brand: 'marketing', social: 'marketing' };
  var nrm = function (x) { return String(x || '').toLowerCase().replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); };
  SR.matchFront = function (word, clients) {
    var w = nrm(word); if (!w) return null; if (SR.frontAlias[w]) return SR.frontGone(SR.frontAlias[w]) ? null : SR.frontAlias[w];
    for (var i = 0; i < clients.length; i++) { var c = clients[i], n = nrm(c.name), d = nrm(String(c.domain || '').split('.')[0]); if (n === w || d === w || (w.length >= 3 && (n.indexOf(w) === 0 || (n.length >= 3 && w.indexOf(n) === 0)))) return c.id; }
    return null;
  };
  /* clean pasted task lists: checkboxes, bullets, numbering, "Admin - " prefixes, headings, @owner */
  SR.parseTaskLines = function (text, clients, tasks) {
    var CHK = /^\s*(?:[-*+•▪◦]\s*)?(?:\[\s*([xX✓✔]?)\s*\]|([☐□▢⬜])|([☑✅✔☒✓]))\s*/;
    var BUL = /^\s*(?:[-*+•▪◦–—]|\d{1,3}[.)])\s+/;
    var rows = [], group = null;
    String(text || '').replace(/\r/g, '').split('\n').forEach(function (raw) {
      var s = raw.replace(/\t/g, ' ').trim(); if (!s) return;
      var hm = !CHK.test(s) && (/^#{1,6}\s+(.+?)\s*#*$/.exec(s) || /^\*\*([^*]{2,40})\*\*:?$/.exec(s) || /^([A-Za-z][A-Za-z0-9&' ]{1,30}):$/.exec(s));
      if (hm) { group = SR.matchFront(hm[1], clients); return; }
      var done = false, m = CHK.exec(s);
      if (m) { done = !!(m[1] || m[3]); s = s.slice(m[0].length); } else s = s.replace(BUL, '');
      m = CHK.exec(s); if (m) { done = done || !!(m[1] || m[3]); s = s.slice(m[0].length); }
      s = s.replace(/^\*\*(.+?)\*\*/, '$1').replace(/~~(.+?)~~/g, '$1').replace(/^(?:todo|task)\s*[:\-]\s*/i, '').trim();
      if (s) rows.push({ s: s, done: done, group: group });
    });
    var PFX = /^([A-Za-z0-9&'\/ ]{2,30}?)(?:\s[-–—]\s|:\s|\s\|\s)\s*(.+)$/, counts = {};
    rows.forEach(function (r) { var m = PFX.exec(r.s); r.pfx = m ? m[1].trim() : ''; r.rest = m ? m[2].trim() : r.s; if (r.pfx) counts[nrm(r.pfx)] = (counts[nrm(r.pfx)] || 0) + 1; });
    var seen = {}, existing = {};
    (tasks || []).forEach(function (t) { if (!t.done) existing[t.clientId + '|' + nrm(t.name)] = 1; });
    return rows.map(function (r, i) {
      var front = r.pfx ? SR.matchFront(r.pfx, clients) : null, name = r.s, tag = '', from = '';
      if (front) { name = r.rest; from = 'prefix'; } else if (r.pfx && counts[nrm(r.pfx)] >= 2 && r.pfx.split(' ').length <= 2) { name = r.rest; tag = r.pfx; }
      if (!front && r.group) { front = r.group; from = 'heading'; }
      var owner = '';
      name = name.replace(/(^|\s)@([A-Za-z]+)\b/g, function (all, sp, n) { var t = (SR.TEAM || []).filter(function (x) { return x.toLowerCase() === n.toLowerCase(); })[0]; if (t) { owner = t; return sp; } return all; }).replace(/\s{2,}/g, ' ').replace(/^[\s\-–—:]+/, '').trim();
      name = name.charAt(0).toUpperCase() + name.slice(1);
      var key = nrm(name), dupe = !!seen[key] || (front && !!existing[front + '|' + key]); seen[key] = 1;
      return { i: i, name: name, front: front, from: from, owner: owner, done: r.done, tag: tag, dupe: dupe, include: !!name && !r.done && !dupe };
    }).filter(function (x) { return x.name; });
  };

  SR.fx = function () {}; SR.gameDone = function () {};
  /* one-line composer: type or paste, press Enter. Battlefront and owner stick. */
  SR.QuickAdd = function (p) {
    var fr = SR.fronts(p.clients), team = SR.TEAM || [], val = p.value || '', has = !!val.trim(), fi = React.useRef(null), dr = React.useState(false), over = dr[0], setOver = dr[1];
    var readFile = function (f) { if (!f) return; var r = new FileReader(); r.onload = function () { var csv = /\.csv$/i.test(f.name), t = String(r.result || '').split(/\r?\n/).map(function (l) { if (!csv) return l; var m = /^\s*"((?:[^"]|"")*)"/.exec(l); return m ? m[1].replace(/""/g, '"') : l.split(',')[0]; }).join('\n'); p.onChange((val ? val + '\n' : '') + t); }; r.readAsText(f); };
    return html`<div class=${'qa2' + (p.need ? ' need' : '') + (over ? ' over' : '')} onDragOver=${function (e) { if (e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], 'Files') >= 0) { e.preventDefault(); setOver(true); } }} onDragLeave=${function () { setOver(false); }} onDrop=${function (e) { setOver(false); var f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0]; if (f) { e.preventDefault(); readFile(f); } }}>
      <div class="qa2-row"><span class="qa2-plus" aria-hidden="true">+</span>
        <textarea rows=${Math.min(7, Math.max(1, val.split('\n').length))} placeholder=${over ? 'Drop the file here' : 'Add a task, or paste a list'} aria-label="Add tasks" value=${val} onChange=${function (e) { p.onChange(e.target.value); }} onKeyDown=${function (e) { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); p.onChange(e.target.value); setTimeout(p.onAdd, 0); } }}></textarea>
        <input ref=${fi} type="file" accept=".txt,.csv,text/plain,text/csv" style="display:none" onChange=${function (e) { readFile(e.target.files && e.target.files[0]); e.target.value = ''; }} /></div>
    </div>`;
  };
  /* review popup: choose the battlefront and owner before anything is posted */
  SR.AddReview = function (p) {
    var st = R.useState(p.items), rows = st[0], setRows = st[1];
    var ds = R.useState('today'), dmode = ds[0], setDmode = ds[1];
    var dp = R.useState(''), dpick = dp[0], setDpick = dp[1];
    R.useEffect(function () { var k = function (e) { if (e.key === 'Escape') p.onClose(); }; document.addEventListener('keydown', k); return function () { document.removeEventListener('keydown', k); }; }, []);
    var fr = SR.fronts(p.clients), team = SR.TEAM || [];
    var upd = function (i, o) { setRows(function (rs) { return rs.map(function (r) { return r.i === i ? Object.assign({}, r, o) : r; }); }); };
    var all = function (o) { setRows(function (rs) { return rs.map(function (r) { return Object.assign({}, r, o); }); }); };
    var inc = rows.filter(function (r) { return r.include; }), missing = inc.filter(function (r) { return !r.front; }).length;
    var date = dmode === 'today' ? SR.TODAY : dmode === 'tomorrow' ? SR.addDays(SR.TODAY, 1) : dmode === 'pick' ? dpick : '';
    var opt = function (v, l) { return html`<option key=${v} value=${v}>${l}</option>`; };
    return html`<div class="mdl-bg" onMouseDown=${function (e) { if (e.target === e.currentTarget) p.onClose(); }}><div class="mdl ar-mdl" role="dialog" aria-label="Review tasks">
      <div class="mdl-top"><h2>Review ${rows.length} task${rows.length === 1 ? '' : 's'}</h2><button type="button" class="edbtn" onClick=${p.onClose} aria-label="Close">${SR.Icon('close', 14)}</button></div>
      <div class="ar-all">
        <label>Battlefront for all<select class="cal-in" value="" onChange=${function (e) { if (e.target.value) all({ front: e.target.value }); }}>${opt('', 'Keep detected')}${fr.map(function (f) { return opt(f.id, f.name); })}</select></label>
        <label>Owner for all<select class="cal-in" value="" onChange=${function (e) { if (e.target.value !== '') all({ owner: e.target.value === '__none' ? '' : e.target.value }); }}>${opt('', 'Keep as is')}${team.map(function (n) { return opt(n, n); })}${opt('__none', 'Unassigned')}</select></label>
        <label>Date<span style="display:flex;gap:6px"><select class="cal-in" value=${dmode} onChange=${function (e) { setDmode(e.target.value); }}>${opt('today', 'Today')}${opt('tomorrow', 'Tomorrow')}${opt('none', 'No date')}${opt('pick', 'Pick a date')}</select>${dmode === 'pick' ? html`<input type="date" class="cal-in" value=${dpick} onChange=${function (e) { setDpick(e.target.value); }} />` : null}</span></label>
      </div>
      <div class="ar-list">${rows.map(function (r) {
        return html`<div key=${r.i} class=${'ar-row' + (r.include ? '' : ' off') + (r.include && !r.front ? ' need' : '')}>
          <input type="checkbox" checked=${r.include} aria-label="Include" onChange=${function (e) { upd(r.i, { include: e.target.checked }); }} />
          <div class="ar-main"><input class="cal-in ar-name" type="text" value=${r.name} aria-label="Task name" onChange=${function (e) { upd(r.i, { name: e.target.value }); }} />
            <div class="ar-tags">${r.done ? html`<span class="ar-b">already ticked in your paste</span>` : null}${r.dupe ? html`<span class="ar-b warn">looks like a duplicate</span>` : null}${r.from === 'prefix' ? html`<span class="ar-b">front from prefix</span>` : null}${r.from === 'heading' ? html`<span class="ar-b">front from heading</span>` : null}${r.tag ? html`<span class="ar-b">label: ${r.tag}</span>` : null}</div></div>
          <select class="cal-in ar-sel" aria-label="Battlefront" value=${r.front || ''} onChange=${function (e) { upd(r.i, { front: e.target.value || null }); }}>${opt('', 'Choose a front…')}${fr.map(function (f) { return opt(f.id, f.name); })}</select>
          <select class="cal-in ar-sel" aria-label="Owner" value=${r.owner || ''} onChange=${function (e) { upd(r.i, { owner: e.target.value }); }}>${opt('', 'Unassigned')}${team.map(function (n) { return opt(n, n); })}</select>
        </div>`; })}</div>
      <div class="ar-foot"><span class="ar-note">${missing ? missing + ' still need a battlefront' : inc.length + ' ready to post'}</span>
        <button type="button" class="edbtn" onClick=${p.onClose}>Cancel</button>
        <button type="button" class="ar-go" disabled=${!inc.length || !!missing} onClick=${function () { p.onPost(inc, date); }}>Post ${inc.length} task${inc.length === 1 ? '' : 's'}</button></div>
    </div></div>`;
  };


  /* ---- editable text, Notion style: click a title or description to change it ---- */
  SR.uiprefs = SR.uiprefs || {};
  SR.uiprefs.texts = SR.uiprefs.texts || {}; SR.uiprefs.labels = SR.uiprefs.labels || {}; SR.uiprefs.icons = SR.uiprefs.icons || {}; SR.uiprefs.order = SR.uiprefs.order || [];
  /* the Eclipse mark: a glass disc in front of a warm light, same as the phone icon (also in images/favicon.svg, the splash in index.html and the tab icon in sales/index.html) */
  SR.Logo = function (size, tile) {
    var s = size || 22, u = 'e' + (SR._lgN = (SR._lgN || 0) + 1);
    return html`<svg width=${s} height=${s} viewBox="0 0 200 200" role="img" aria-label="Eclipse" style="flex:none;display:block" dangerouslySetInnerHTML=${{ __html: LOGO_SVG.replace(/\bec([A-Z])\b/g, u + '$1') }}></svg>`;
  };
  var LOGO_SVG = '<defs><linearGradient id="ecT" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#55555B"/><stop offset="0.5" stop-color="#2E2E32"/><stop offset="1" stop-color="#1B1B1E"/></linearGradient><linearGradient id="ecR" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#FFFFFF"/><stop offset="1" stop-color="#E3C987"/></linearGradient><linearGradient id="ecD" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#8A8A92" stop-opacity="0.72"/><stop offset="0.5" stop-color="#3B3B40" stop-opacity="0.82"/><stop offset="1" stop-color="#1E1E21" stop-opacity="0.9"/></linearGradient><linearGradient id="ecS" x1=".1" y1="0" x2=".9" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="0.35" stop-color="#fff" stop-opacity="0.06"/><stop offset="0.7" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff" stop-opacity="0.22"/></linearGradient><filter id="ecG" x="-60%" y="-60%" width="220%" height="220%"><feGaussianBlur stdDeviation="5.6"/></filter><clipPath id="ecC"><rect x="5" y="5" width="190" height="190" rx="44"/></clipPath><clipPath id="ecM"><circle cx="111.1" cy="92.2" r="51.2"/></clipPath></defs><g clip-path="url(#ecC)"><rect x="5" y="5" width="190" height="190" fill="url(#ecT)"/><circle cx="86.6" cy="112.6" r="51.2" fill="url(#ecR)"/><circle cx="114.5" cy="97.8" r="51.2" fill="#000" opacity=".35" filter="url(#ecG)"/><g clip-path="url(#ecM)"><circle cx="86.6" cy="112.6" r="51.2" fill="#F3DFAE" filter="url(#ecG)"/></g><circle cx="111.1" cy="92.2" r="51.2" fill="url(#ecD)"/><circle cx="111.1" cy="92.2" r="50.3" fill="none" stroke="url(#ecS)" stroke-width="1.9"/></g>';

  SR.Ed = function (p) {
    var tk = React.useState(0), setT = tk[1], T = SR.uiprefs.texts || (SR.uiprefs.texts = {}), has = Object.prototype.hasOwnProperty.call(T, p.id), v = has ? T[p.id] : (p.def || '');
    var tag = p.tag || 'span';
    var save = function (txt) { txt = String(txt || '').replace(/\s+/g, ' ').trim(); if (txt === (p.def || '')) delete T[p.id]; else T[p.id] = txt; setT(function (x) { return x + 1; }); };
    return html`<${tag} key=${p.id + ':' + v} class=${'ed' + (v ? '' : ' empty') + (p.cls ? ' ' + p.cls : '')} style=${p.style || ''} data-ph=${p.ph || 'Add text'} contentEditable="true" suppressContentEditableWarning=${true} spellcheck="false" role="textbox" aria-label=${p.ph || 'Edit text'}
      onBlur=${function (e) { save(e.currentTarget.textContent); }}
      onKeyDown=${function (e) { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } else if (e.key === 'Escape') { e.currentTarget.textContent = v; e.currentTarget.blur(); } }}
      onPaste=${function (e) { e.preventDefault(); var t = (e.clipboardData || window.clipboardData).getData('text') || ''; document.execCommand('insertText', false, t.replace(/\s+/g, ' ')); }}>${v}<//>`;
  };

  /* ---- Notion-style blocks and databases ---- */
  var BK = {
    p: ['Text', 'Just start writing with plain text'], h: ['Heading 1', 'Big section heading'], h2: ['Heading 2', 'Medium heading'], h3: ['Heading 3', 'Small heading'],
    ul: ['Bulleted list', 'A simple bulleted list'], ol: ['Numbered list', 'A list with numbering'], todo: ['To-do list', 'Track tasks with a checkbox'],
    toggle: ['Toggle list', 'Hide and show content'], quote: ['Quote', 'Capture a quote'], callout: ['Callout', 'Make writing stand out'], code: ['Code', 'Capture a code snippet'],
    divider: ['Divider', 'Visually divide blocks'], toc: ['Table of contents', 'Links to the headings on this page'], bookmark: ['Web bookmark', 'A link card for a web page'], date: ['Date', 'Insert today\'s date'], mention: ['Mention a person', 'Tag someone from the team'], emoji: ['Emoji', 'Insert an emoji'], table: ['Table', 'A simple table'], db: ['Database', 'A table, board or list you can sort and filter']
  };
  var BORDER = ['p', 'h', 'h2', 'h3', 'ul', 'ol', 'todo', 'toggle', 'quote', 'callout', 'code', 'divider', 'toc', 'bookmark', 'table', 'db', 'date', 'mention', 'emoji'];
  var cleanHtml = function (h) {
    var d = document.createElement('div'); d.innerHTML = String(h || '');
    var walk = function (n) { Array.prototype.slice.call(n.childNodes).forEach(function (c) { if (c.nodeType === 1) { var t = c.tagName.toLowerCase(); if (t === 'b' || t === 'strong') { var b = document.createElement('b'); while (c.firstChild) b.appendChild(c.firstChild); n.replaceChild(b, c); walk(b); } else if (t === 'i' || t === 'em') { var i = document.createElement('i'); while (c.firstChild) i.appendChild(c.firstChild); n.replaceChild(i, c); walk(i); } else if (t === 'u' || t === 's' || t === 'strike' || t === 'code' || t === 'br') { walk(c); } else if (t === 'a') { var href = c.getAttribute('href') || ''; if (!/^(https?:|mailto:)/i.test(href)) { c.removeAttribute('href'); } Array.prototype.slice.call(c.attributes).forEach(function (a) { if (a.name !== 'href') c.removeAttribute(a.name); }); c.setAttribute('target', '_blank'); c.setAttribute('rel', 'noopener'); walk(c); } else { while (c.firstChild) n.insertBefore(c.firstChild, c); n.removeChild(c); } } else if (c.nodeType !== 3) n.removeChild(c); }); };
    walk(d); return d.innerHTML;
  };
  var plain = function (h) { var d = document.createElement('div'); d.innerHTML = String(h || ''); return d.textContent || ''; };
  var KW = { h: 'h1 heading1 title', h2: 'h2 heading2', h3: 'h3 heading3', ul: 'bullet list', ol: 'number list', todo: 'checkbox task', toggle: 'collapse', db: 'table board list kanban', toc: 'contents', bookmark: 'link url' };
  var COLORS = [['Default', ''], ['Gray', '#9B9A97'], ['Brown', '#9F6B53'], ['Orange', '#D9730D'], ['Yellow', '#CB912F'], ['Green', '#448361'], ['Blue', '#337EA9'], ['Purple', '#9065B0'], ['Pink', '#C14C8A'], ['Red', '#D44C47']];
  var EMOJI = ['😀', '👍', '🎉', '✅', '🔥', '⭐', '💡', '📌', '🚀', '⚠️', '❤️', '👀'];
  var uid = function () { return 'b' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5); };
  var newDb = function () { return { type: 'db', title: 'Untitled database', view: 'table', props: [{ id: 'name', name: 'Name', type: 'title' }, { id: 'st', name: 'Status', type: 'select', opts: ['Not started', 'In progress', 'Done'] }, { id: 'dt', name: 'Date', type: 'date' }], rows: [{ id: uid(), v: {} }, { id: uid(), v: {} }], sort: '', q: '' }; };
  var mkBlock = function (k) {
    if (k === 'table') return { type: 'table', rows: [['', '', ''], ['', '', ''], ['', '', '']] };
    if (k === 'db') return newDb();
    if (k === 'divider') return { type: 'divider' };
    if (k === 'toc') return { type: 'toc' };
    if (k === 'bookmark') return { type: 'bookmark', url: '', title: '' };
    if (k === 'callout') return { type: 'callout', html: '', icon: '💡' };
    if (k === 'toggle') return { type: 'toggle', html: '', body: '', open: true };
    if (k === 'todo') return { type: 'todo', html: '', done: false };
    return { type: k, html: '' };
  };
  var TAGC = ['#E7F3F8:#0B6E99', '#DBEDDB:#1C3829', '#FBF3DB:#7A5F14', '#FFE2DD:#8B1A0F', '#E8DEEE:#492F64', '#EEE0DA:#603B2C', '#F1F1EF:#37352F'];
  var tagStyle = function (s) { var i = 0; for (var k = 0; k < String(s).length; k++) i += String(s).charCodeAt(k); var c = TAGC[i % TAGC.length].split(':'); return 'background:' + c[0] + ';color:' + c[1]; };

  SR.Database = function (p) {
    var b = p.block, bump = p.bump, R = React;
    var ms = R.useState(null), menu = ms[0], setMenu = ms[1];
    var P = b.props, titleP = P[0];
    var addRow = function (v) { b.rows.push({ id: uid(), v: v || {} }); bump(); };
    var setV = function (r, pid, val) { r.v[pid] = val; bump(); };
    var rows = b.rows.slice();
    if (b.q) { var q = b.q.toLowerCase(); rows = rows.filter(function (r) { return P.some(function (pp) { var v = r.v[pp.id]; return String(Array.isArray(v) ? v.join(' ') : v == null ? '' : v).toLowerCase().indexOf(q) > -1; }); }); }
    if (b.sort) { var sp = P.filter(function (x) { return x.id === b.sort; })[0]; if (sp) rows.sort(function (a, c) { var x = a.v[sp.id], y = c.v[sp.id]; if (sp.type === 'number') return (+x || 0) - (+y || 0); return String(x == null ? '' : x).localeCompare(String(y == null ? '' : y)); }); }
    var cell = function (r, pp) {
      var v = r.v[pp.id];
      if (pp.type === 'title' || pp.type === 'text' || pp.type === 'url') return html`<div class="dbc-t" contentEditable="true" suppressContentEditableWarning=${true} spellcheck="false" data-ph=${pp.type === 'title' ? 'Untitled' : ''} onBlur=${function (e) { var t = String(e.currentTarget.textContent || '').trim(); if (t !== (v || '')) r.v[pp.id] = t; }} onKeyDown=${function (e) { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}>${v || ''}</div>`;
      if (pp.type === 'number') return html`<input class="dbc-i" type="number" value=${v == null ? '' : v} onChange=${function (e) { setV(r, pp.id, e.target.value === '' ? null : +e.target.value); }} />`;
      if (pp.type === 'date') return html`<input class="dbc-i" type="date" value=${v || ''} onChange=${function (e) { setV(r, pp.id, e.target.value); }} />`;
      if (pp.type === 'checkbox') return html`<input type="checkbox" class="dbc-ck" checked=${!!v} onChange=${function (e) { setV(r, pp.id, e.target.checked); }} />`;
      if (pp.type === 'select') return html`<select class="dbc-s" value=${v || ''} style=${v ? tagStyle(v) : ''} onChange=${function (e) { if (e.target.value === '__new') { var nm = window.prompt('New option'); if (nm && nm.trim()) { pp.opts = (pp.opts || []).concat([nm.trim()]); setV(r, pp.id, nm.trim()); } else bump(); } else setV(r, pp.id, e.target.value); }}><option value="">Empty</option>${(pp.opts || []).map(function (o) { return html`<option key=${o} value=${o}>${o}</option>`; })}<option value="__new">+ New option</option></select>`;
      if (pp.type === 'person') return html`<select class="dbc-s" value=${v || ''} onChange=${function (e) { setV(r, pp.id, e.target.value); }}><option value="">Empty</option>${(SR.TEAM || []).map(function (o) { return html`<option key=${o} value=${o}>${o}</option>`; })}</select>`;
      return null;
    };
    var propMenu = menu && menu.pid ? P.filter(function (x) { return x.id === menu.pid; })[0] : null;
    var TYPES = [['text', 'Text'], ['number', 'Number'], ['select', 'Select'], ['date', 'Date'], ['checkbox', 'Checkbox'], ['url', 'URL'], ['person', 'Person']];
    var table = html`<div class="db-scroll"><table class="db-tbl"><thead><tr>${P.map(function (pp) { return html`<th key=${pp.id}><button type="button" class="db-th" onClick=${function (e) { var r = e.currentTarget.getBoundingClientRect(); setMenu({ pid: pp.id, x: r.left, y: r.bottom + 4 }); }}><span class="db-ti">${pp.type === 'title' ? 'Aa' : pp.type === 'number' ? '#' : pp.type === 'date' ? '▦' : pp.type === 'checkbox' ? '☑' : pp.type === 'select' ? '▾' : pp.type === 'url' ? '↗' : pp.type === 'person' ? '☺' : '≡'}</span>${pp.name}</button></th>`; })}<th class="db-addcol"><button type="button" class="db-th" aria-label="Add a property" onClick=${function () { var n = 'Property ' + P.length; P.push({ id: uid(), name: n, type: 'text' }); bump(); }}>+</button></th></tr></thead>
      <tbody>${rows.map(function (r) { return html`<tr key=${r.id}>${P.map(function (pp) { return html`<td key=${pp.id}>${cell(r, pp)}</td>`; })}<td class="db-rm"><button type="button" aria-label="Delete row" onClick=${function () { b.rows = b.rows.filter(function (x) { return x.id !== r.id; }); bump(); }}>×</button></td></tr>`; })}</tbody></table>
      <button type="button" class="db-new" onClick=${function () { addRow(); }}>+ New</button></div>`;
    var gp = P.filter(function (x) { return x.type === 'select'; })[0];
    var board = !gp ? html`<div class="db-empty">Add a Select property to group the board.</div>` : html`<div class="db-board">${(gp.opts || []).concat(['']).map(function (o) { var col = rows.filter(function (r) { return (r.v[gp.id] || '') === o; });
      return html`<div key=${o || 'none'} class="db-col" onDragOver=${function (e) { if (p.dragRow) e.preventDefault(); }} onDrop=${function (e) { e.preventDefault(); var id = p.dragRow(); if (!id) return; b.rows.forEach(function (r) { if (r.id === id) r.v[gp.id] = o; }); bump(); }}>
        <div class="db-ch">${o ? html`<span class="db-tag" style=${tagStyle(o)}>${o}</span>` : html`<span class="db-tag" style="background:var(--card2);color:var(--muted)">No ${gp.name}</span>`} <span class="db-n">${col.length}</span></div>
        ${col.map(function (r) { return html`<div key=${r.id} class="db-card" draggable="true" onDragStart=${function () { p.setDragRow(r.id); }}>${cell(r, titleP)}${P.filter(function (x) { return x.id !== titleP.id && x.id !== gp.id && r.v[x.id] != null && r.v[x.id] !== ''; }).map(function (x) { return html`<div key=${x.id} class="db-cm">${x.type === 'checkbox' ? (r.v[x.id] ? '☑ ' + x.name : '') : String(r.v[x.id])}</div>`; })}</div>`; })}
        <button type="button" class="db-new" onClick=${function () { var v = {}; v[gp.id] = o; addRow(v); }}>+ New</button></div>`; })}</div>`;
    var list = html`<div class="db-list">${rows.map(function (r) { return html`<div key=${r.id} class="db-li"><div style="flex:1;min-width:0">${cell(r, titleP)}</div>${P.slice(1, 4).map(function (pp) { return html`<div key=${pp.id} class="db-lc">${cell(r, pp)}</div>`; })}<button type="button" class="db-rmb" aria-label="Delete row" onClick=${function () { b.rows = b.rows.filter(function (x) { return x.id !== r.id; }); bump(); }}>×</button></div>`; })}<button type="button" class="db-new" onClick=${function () { addRow(); }}>+ New</button></div>`;
    return html`<div class="db">
      <div class="db-head"><div class="db-title" contentEditable="true" suppressContentEditableWarning=${true} spellcheck="false" data-ph="Untitled database" onBlur=${function (e) { b.title = String(e.currentTarget.textContent || '').trim(); bump(); }} onKeyDown=${function (e) { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}>${b.title}</div>
        <div class="db-tools"><button type="button" class="dbx" onClick=${function () { if (window.confirm('Delete this database and all its rows?')) p.onDelete(); }} title="Delete database">Delete</button></div></div>
      <div class="db-bar"><div class="ntabs db-views" role="tablist" ref=${function (el) { SR.segRef(el); }}>${[['table', 'Table'], ['board', 'Board'], ['list', 'List']].map(function (v) { return html`<button key=${v[0]} type="button" role="tab" aria-selected=${b.view === v[0]} class=${b.view === v[0] ? 'on' : ''} onClick=${function () { b.view = v[0]; bump(); }}>${v[1]}</button>`; })}</div>
        <span style="flex:1"></span><select class="nsel" aria-label="Sort" value=${b.sort || ''} onChange=${function (e) { b.sort = e.target.value; bump(); }}><option value="">Sort: none</option>${P.map(function (pp) { return html`<option key=${pp.id} value=${pp.id}>Sort: ${pp.name}</option>`; })}</select>
        <input class="nsearch" type="search" placeholder="Filter" aria-label="Filter rows" value=${b.q || ''} onInput=${function (e) { b.q = e.target.value; bump(); }} /></div>
      <div ref=${function (el) { SR.slideRef(el, ['table', 'board', 'list'].indexOf(b.view || 'table')); }}>${b.view === 'board' ? board : b.view === 'list' ? list : table}</div>
      ${propMenu ? html`<div class="qas-bg" style="background:transparent;padding:0" onMouseDown=${function () { setMenu(null); }}><div class="sr-navmenu" style=${'left:' + Math.min(menu.x, window.innerWidth - 230) + 'px;top:' + Math.min(menu.y, window.innerHeight - 330) + 'px;min-width:210px'} onMouseDown=${function (e) { e.stopPropagation(); }}>
        <input class="sr-navren" style="margin-bottom:4px" defaultValue=${propMenu.name} aria-label="Property name" onKeyDown=${function (e) { if (e.key === 'Enter') { var v = e.target.value.trim(); if (v) propMenu.name = v; setMenu(null); bump(); } }} onBlur=${function (e) { var v = e.target.value.trim(); if (v) propMenu.name = v; bump(); }} />
        ${propMenu.type === 'title' ? html`<div style="font-size:12px;color:var(--muted);padding:4px 8px">The name column cannot change type.</div>` : html`<div style="font-size:11px;color:var(--muted);padding:4px 8px">Type</div>${TYPES.map(function (t) { return html`<button type="button" key=${t[0]} style=${propMenu.type === t[0] ? 'font-weight:600' : ''} onClick=${function () { propMenu.type = t[0]; if (t[0] === 'select' && !propMenu.opts) propMenu.opts = ['Option 1', 'Option 2']; setMenu(null); bump(); }}>${t[1]}${propMenu.type === t[0] ? ' ✓' : ''}</button>`; })}${propMenu.type === 'select' ? html`<button type="button" onClick=${function () { var nm = window.prompt('New option'); if (nm && nm.trim()) { propMenu.opts = (propMenu.opts || []).concat([nm.trim()]); } setMenu(null); bump(); }}>+ Add an option</button>` : null}<button type="button" style="color:var(--red)" onClick=${function () { var id = propMenu.id; b.props = b.props.filter(function (x) { return x.id !== id; }); setMenu(null); bump(); }}>Delete property</button>`}
      </div></div>` : null}</div>`;
  };

  SR.Blocks = function (p) {
    var R = React, tk = R.useState(0), bump = function () { tk[1](function (x) { return x + 1; }); };
    var P = SR.uiprefs; P.blocks = P.blocks || {}; var L = P.blocks[p.id] = P.blocks[p.id] || [];
    L.forEach(function (x) { if (x.html === undefined && x.text !== undefined && x.type !== 'table') { x.html = String(x.text).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;'); delete x.text; } });
    var ms = R.useState(null), menu = ms[0], setMenu = ms[1];
    var fs = R.useState(null), fmt = fs[0], setFmt = fs[1];
    var dragId = R.useRef(null), dragRow = R.useRef(null), overId = R.useState(null), over = overId[0], setOver = overId[1];
    var idx = function (id) { for (var i = 0; i < L.length; i++) if (L[i].id === id) return i; return -1; };
    var add = function (after, b) { b.id = uid(); var i = after ? idx(after) + 1 : L.length; L.splice(i, 0, b); SR._fb = b.id; bump(); return b; };
    var del = function (id, focusPrev) { var i = idx(id); if (i < 0) return; L.splice(i, 1); if (focusPrev && L[i - 1]) SR._fb = L[i - 1].id; bump(); };
    var turn = function (id, k) { var i = idx(id); if (i < 0) return; var old = L[i], nb = mkBlock(k); if (nb.html !== undefined && old.html !== undefined) nb.html = old.html; nb.id = id; L[i] = nb; SR._fb = id; bump(); };
    var fref = function (id) { return function (el) { if (el && SR._fb === id) { SR._fb = null; setTimeout(function () { try { el.focus(); var r = document.createRange(); r.selectNodeContents(el); r.collapse(false); var s = window.getSelection(); s.removeAllRanges(); s.addRange(r); } catch (x) {} }, 0); } }; };
    var save = function (b, el) { b.html = cleanHtml(el.innerHTML); };
    var caretInfo = function (el) { var s = window.getSelection(); if (!s.rangeCount || !el.contains(s.anchorNode)) return null; var r = s.getRangeAt(0), pre = document.createRange(); pre.selectNodeContents(el); pre.setEnd(r.startContainer, r.startOffset); var post = document.createRange(); post.selectNodeContents(el); post.setStart(r.endContainer, r.endOffset); var a = document.createElement('div'); a.appendChild(pre.cloneContents()); var z = document.createElement('div'); z.appendChild(post.cloneContents()); return { before: a.innerHTML, after: z.innerHTML, atStart: plain(a.innerHTML) === '', atEnd: plain(z.innerHTML) === '' }; };
    var SHORT = { '#': 'h', '##': 'h2', '###': 'h3', '-': 'ul', '*': 'ul', '1.': 'ol', '[]': 'todo', '>': 'toggle', '"': 'quote' };
    var numberOf = function (b) { var n = 1, i = idx(b.id) - 1; while (i >= 0 && L[i].type === 'ol') { n++; i--; } return n; };
    var openSlash = function (b, el) { var r = el.getBoundingClientRect(); setMenu({ id: b.id, x: r.left, y: r.bottom + 4, q: '' }); };
    var recent = (P.recent || []).filter(function (k) { return BORDER.indexOf(k) > -1; }).slice(0, 3);
    var cmdQ = menu ? (menu.q || '').toLowerCase() : '';
    var colorHit = menu && cmdQ ? COLORS.filter(function (c) { return c[1] && c[0].toLowerCase().indexOf(cmdQ) === 0; }) : [];
    var cmdHit = menu && !menu.after ? ['delete', 'duplicate'].filter(function (c) { return cmdQ && c.indexOf(cmdQ) === 0; }) : [];
    var menuItems = menu ? BORDER.filter(function (k) { var q = cmdQ; return !q || BK[k][0].toLowerCase().indexOf(q) > -1 || (KW[k] || '').split(' ').some(function (w) { return w.indexOf(q) === 0; }); }) : [];
    if (menu && !cmdQ) menuItems = recent.concat(menuItems.filter(function (k) { return recent.indexOf(k) < 0; }));
    var pickMenu = function (k) { var m = menu; setMenu(null); if (!m) return; P.recent = [k].concat((P.recent || []).filter(function (x) { return x !== k; })).slice(0, 5);
      var who = ''; if (k.indexOf('mention:') === 0) { who = k.slice(8); k = 'mention'; }
      if (k === 'date' || k === 'emoji' || k === 'mention') { var tgt = m.after ? null : L[idx(m.id)]; if (!tgt || tgt.html === undefined) tgt = add(m.after || m.id, mkBlock('p')); var ins = k === 'date' ? '<b>' + new Date().toLocaleDateString(undefined, { day: 'numeric', month: 'short', year: 'numeric' }) + '</b> ' : k === 'emoji' ? EMOJI[Math.floor(Math.random() * EMOJI.length)] + ' ' : '<b>@' + (who || 'Name') + '</b> '; if (m.after) { tgt.html = ins; } else { tgt.html = ins; SR._fb = tgt.id; } bump(); return; } if (m.after) { var nb = mkBlock(k); add(m.after, nb); } else { var i = idx(m.id); if (i < 0) return; var cur = L[i]; if (cur.html !== undefined && plain(cur.html).replace(/^\//, '') !== '' && !m.keep) cur.html = ''; turn(m.id, k); } };
    var onKey = function (b) { return function (e) {
      var el = e.currentTarget, t = plain(el.innerHTML);
      if (e.key === 'Escape' && !(menu && menu.id === b.id)) { e.preventDefault(); setSel(b.id); setTimeout(function () { var w = document.getElementById('blk-' + b.id); if (w) w.focus(); }, 0); return; }
      if (menu && menu.id === b.id) {
        if (e.key === 'Escape') { setMenu(null); return; }
        if (e.key === 'Enter') { e.preventDefault(); if (cmdHit[0] || colorHit[0]) { var cq = cmdHit[0] ? cmdHit[0] : 'color:' + colorHit[0][0]; var mm = menu; setMenu(null); el.innerHTML = ''; b.html = ''; if (cq === 'delete') del(b.id); else if (cq === 'duplicate') { var cp2 = JSON.parse(JSON.stringify(b)); cp2.id = uid(); L.splice(idx(b.id) + 1, 0, cp2); bump(); } else { b.color = colorHit[0][1]; bump(); } return; } if (menuItems[0]) { el.innerHTML = ''; b.html = ''; pickMenu(menuItems[0]); } return; }
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); return; }
      }
      if ((e.metaKey || e.ctrlKey) && !e.shiftKey && !e.altKey) { var k = e.key.toLowerCase(); if (k === 'b' || k === 'i' || k === 'u') { e.preventDefault(); document.execCommand(k === 'b' ? 'bold' : k === 'i' ? 'italic' : 'underline'); save(b, el); return; } if (k === 'e') { e.preventDefault(); wrapCode(); save(b, el); return; } if (k === 'k') { e.preventDefault(); link(b, el); return; } }
      if ((e.metaKey || e.ctrlKey) && e.shiftKey && e.key.toLowerCase() === 's') { e.preventDefault(); document.execCommand('strikeThrough'); save(b, el); return; }
      if (e.key === ' ' && SHORT[t] && b.type === 'p') { e.preventDefault(); el.innerHTML = ''; b.html = ''; turn(b.id, SHORT[t]); return; }
      if (e.key === 'Enter' && !e.shiftKey) {
        if (b.type === 'code') return;
        e.preventDefault();
        if (t === '---' && b.type === 'p') { b.html = ''; var i = idx(b.id); L[i] = { id: b.id, type: 'divider' }; add(b.id, { type: 'p', html: '' }); return; }
        var ci = caretInfo(el); if (!ci) return;
        if (!t && ['ul', 'ol', 'todo', 'quote', 'callout', 'toggle', 'h', 'h2', 'h3'].indexOf(b.type) > -1 && b.type !== 'h' && b.type !== 'h2' && b.type !== 'h3') { turn(b.id, 'p'); return; }
        b.html = cleanHtml(ci.before); var keepT = (b.type === 'ul' || b.type === 'ol' || b.type === 'todo') ? b.type : 'p'; var nb = mkBlock(keepT); nb.html = cleanHtml(ci.after); add(b.id, nb); return;
      }
      if (e.key === 'Backspace' && (!t || (caretInfo(el) && caretInfo(el).atStart && b.type !== 'p'))) { if (!t) { e.preventDefault(); if (b.type !== 'p') turn(b.id, 'p'); else del(b.id, true); } else if (caretInfo(el).atStart && b.type !== 'p') { e.preventDefault(); turn(b.id, 'p'); } return; }
      if (e.key === 'ArrowUp') { var c1 = caretInfo(el); if (c1 && c1.atStart) { var i2 = idx(b.id); if (L[i2 - 1] && L[i2 - 1].html !== undefined) { e.preventDefault(); SR._fb = L[i2 - 1].id; bump(); } } }
      if (e.key === 'ArrowDown') { var c2 = caretInfo(el); if (c2 && c2.atEnd) { var i3 = idx(b.id); if (L[i3 + 1] && L[i3 + 1].html !== undefined) { e.preventDefault(); SR._fb = L[i3 + 1].id; bump(); } } }
    }; };
    var onInput = function (b) { return function (e) { var t = plain(e.currentTarget.innerHTML); if (t.charAt(0) === '/' && t.length < 20 && b.type !== 'code') { var r = e.currentTarget.getBoundingClientRect(); setMenu({ id: b.id, x: r.left, y: r.bottom + 4, q: t.slice(1) }); } else if (menu && menu.id === b.id) setMenu(null); }; };
    var wrapCode = function () { var s = window.getSelection(); if (!s.rangeCount || s.isCollapsed) return; var r = s.getRangeAt(0), c = document.createElement('code'); try { c.appendChild(r.extractContents()); r.insertNode(c); } catch (x) {} };
    var link = function (b, el) { var s = window.getSelection(); if (!s.rangeCount || s.isCollapsed) return; var u = window.prompt('Link address (https://...)'); if (u) { document.execCommand('createLink', false, /^(https?:|mailto:)/i.test(u) ? u : 'https://' + u); save(b, el); } };
    R.useEffect(function () {
      var on = function () { var s = window.getSelection(); if (!s || s.isCollapsed || !s.rangeCount) { setFmt(null); return; } var n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement); var el = n && n.closest && n.closest('.blk-t'); if (!el || !el.closest('.blocks[data-bid="' + p.id + '"]')) { setFmt(null); return; } var r = s.getRangeAt(0).getBoundingClientRect(); setFmt({ x: r.left + r.width / 2, y: r.top, id: el.getAttribute('data-bid') }); };
      document.addEventListener('selectionchange', on); return function () { document.removeEventListener('selectionchange', on); };
    }, []);
    var fmtDo = function (cmd) { document.execCommand(cmd); var s = window.getSelection(); var n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement), el = n && n.closest('.blk-t'); if (el) { var b = L[idx(el.getAttribute('data-bid'))]; if (b) save(b, el); } };
    var sl = R.useState(null), sel = sl[0], setSel = sl[1];
    var blkOps = R.useState(null), ops = blkOps[0], setOps = blkOps[1];
    var dnd = function (b) { return { onDragOver: function (e) { if (dragId.current) { e.preventDefault(); setOver(b.id); } }, onDrop: function (e) { if (!dragId.current) return; e.preventDefault(); var f = dragId.current; dragId.current = null; setOver(null); if (f === b.id) return; var fi = idx(f), blk = L.splice(fi, 1)[0], ti = idx(b.id); L.splice(ti + (fi < ti + 1 && fi <= ti ? 1 : 0), 0, blk); bump(); } }; };
    var gutter = function (b) { return html`<div class="blk-g"><button type="button" class="blk-plus" aria-label="Add a block below" title="Add a block below" onClick=${function (e) { var r = e.currentTarget.getBoundingClientRect(); setMenu({ after: b.id, x: r.left, y: r.bottom + 4, q: '' }); }}>+</button><button type="button" class="blk-hd" draggable="true" aria-label="Drag to move, click for options" title="Drag to move. Click for options" onDragStart=${function (e) { dragId.current = b.id; try { e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', 'blk'); } catch (x) {} }} onDragEnd=${function () { dragId.current = null; setOver(null); }} onClick=${function (e) { var r = e.currentTarget.getBoundingClientRect(); setOps({ id: b.id, x: r.left, y: r.bottom + 4 }); }}>⋮⋮</button></div>`; };
    var ce = function (b, cls, ph, extra) { return html`<div class=${'blk-t ' + (cls || '')} data-bid=${b.id} contentEditable="true" suppressContentEditableWarning=${true} spellcheck="false" data-ph=${ph} ref=${fref(b.id)} dangerouslySetInnerHTML=${{ __html: b.html || '' }} onBlur=${function (e) { save(b, e.currentTarget); }} onKeyDown=${onKey(b)} onInput=${onInput(b)} onPaste=${function (e) { e.preventDefault(); var tx = (e.clipboardData || window.clipboardData).getData('text') || ''; document.execCommand('insertText', false, tx); }}></div>`; };
    var render = function (b) {
      var wrap = function (cls, inner) { return html`<div key=${b.id} id=${'blk-' + b.id} style=${b.color ? 'color:' + b.color : ''} tabindex="-1" class=${'blk ' + cls + (over === b.id ? ' blk-over' : '') + (sel === b.id ? ' blk-sel' : '')} ...${dnd(b)} onKeyDown=${function (e) { if (sel === b.id && e.target === e.currentTarget) { if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); setSel(null); del(b.id); } else if (e.key === 'Enter') { e.preventDefault(); setSel(null); SR._fb = b.id; bump(); } } }}>${gutter(b)}${inner}</div>`; };
      switch (b.type) {
        case 'h': return wrap('blk-h', ce(b, '', 'Heading 1'));
        case 'h2': return wrap('blk-h2', ce(b, '', 'Heading 2'));
        case 'h3': return wrap('blk-h3', ce(b, '', 'Heading 3'));
        case 'ul': return wrap('blk-li', html`<span class="blk-mk">•</span>${ce(b, '', 'List')}`);
        case 'ol': return wrap('blk-li', html`<span class="blk-mk blk-num">${numberOf(b)}.</span>${ce(b, '', 'List')}`);
        case 'todo': return wrap('blk-li' + (b.done ? ' blk-done' : ''), html`<input type="checkbox" class="blk-ck" checked=${!!b.done} onChange=${function (e) { b.done = e.target.checked; bump(); }} />${ce(b, '', 'To-do')}`);
        case 'quote': return wrap('blk-quote', ce(b, '', 'Quote'));
        case 'callout': return wrap('blk-callout', html`<button type="button" class="blk-ico" onClick=${function () { var e2 = window.prompt('Emoji for the callout', b.icon || '💡'); if (e2) { b.icon = e2; bump(); } }}>${b.icon || '💡'}</button>${ce(b, '', 'Type something')}`);
        case 'code': return wrap('blk-code', ce(b, 'blk-mono', 'Code'));
        case 'toggle': return wrap('blk-toggle', html`<button type="button" class="blk-tg" aria-expanded=${!!b.open} onClick=${function () { SR.foldTo('blk-' + b.id, !b.open, function () { b.open = !b.open; bump(); }); }}>▾</button><div style="flex:1;min-width:0">${ce(b, '', 'Toggle')}${b.open ? html`<div class="blk-tbody" data-fb=${'blk-' + b.id} contentEditable="true" suppressContentEditableWarning=${true} data-ph="Empty toggle. Click to add content." onBlur=${function (e) { b.body = String(e.currentTarget.innerText || '').trim(); }}>${b.body || ''}</div>` : null}</div>`);
        case 'divider': return wrap('blk-div', html`<hr/>`);
        case 'toc': return wrap('blk-toc', html`<div style="flex:1">${L.filter(function (x) { return x.type === 'h' || x.type === 'h2' || x.type === 'h3'; }).map(function (x) { return html`<a key=${x.id} href=${'#blk-' + x.id} class=${'blk-tl blk-tl-' + x.type} onClick=${function (e) { e.preventDefault(); var w = document.getElementById('blk-' + x.id); if (w) w.scrollIntoView({ behavior: 'smooth', block: 'center' }); }}>${plain(x.html) || 'Untitled'}</a>`; })}${L.some(function (x) { return x.type === 'h' || x.type === 'h2' || x.type === 'h3'; }) ? null : html`<span style="color:var(--muted);font-size:13px">Add headings and they show up here.</span>`}</div>`);
        case 'bookmark': return wrap('blk-bm', b.url ? html`<a class="blk-bmc" href=${b.url} target="_blank" rel="noopener"><b>${b.title || b.url}</b><span>${b.url}</span></a>` : html`<form class="blk-bmf" onSubmit=${function (e) { e.preventDefault(); var u = String(e.currentTarget.elements.u.value || '').trim(); if (!u) return; if (!/^https?:/i.test(u)) u = 'https://' + u; b.url = u; try { b.title = new URL(u).hostname.replace(/^www\./, ''); } catch (x) {} bump(); }}><input name="u" class="cal-in" style="margin:0" placeholder="Paste a link, then press Enter" autofocus /></form>`);
        case 'db': return wrap('blk-db', html`<${SR.Database} block=${b} bump=${bump} dragRow=${function () { return dragRow.current; }} setDragRow=${function (v) { dragRow.current = v; }} onDelete=${function () { del(b.id); }} />`);
        case 'table': {
          var Rw = b.rows, nc = Rw[0].length, focusCell = function (tbl, n) { var c = tbl.querySelectorAll('td'); if (c[n]) c[n].focus(); };
          return wrap('blk-table', html`<div><div class="blk-scroll"><table>${Rw.map(function (r, ri) { return html`<tr key=${ri}>${r.map(function (c, ci) { return html`<td key=${ri + '-' + ci} contentEditable="true" suppressContentEditableWarning=${true} spellcheck="false" ref=${ri === 0 && ci === 0 ? fref(b.id) : null} onBlur=${function (e) { Rw[ri][ci] = String(e.currentTarget.textContent || ''); }} onKeyDown=${function (e) { if (e.key === 'Tab') { e.preventDefault(); var tbl = e.currentTarget.closest('table'), n = ri * nc + ci + (e.shiftKey ? -1 : 1); Rw[ri][ci] = String(e.currentTarget.textContent || ''); if (n >= Rw.length * nc) { Rw.push(new Array(nc).fill('')); bump(); setTimeout(function () { focusCell(tbl, n); }, 20); } else focusCell(tbl, Math.max(0, n)); } else if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }}>${c}</td>`; })}</tr>`; })}</table></div>
            <div class="blk-tact"><button type="button" onClick=${function () { Rw.push(new Array(nc).fill('')); bump(); }}>+ Row</button><button type="button" onClick=${function () { Rw.forEach(function (r) { r.push(''); }); bump(); }}>+ Column</button>${Rw.length > 1 ? html`<button type="button" onClick=${function () { Rw.pop(); bump(); }}>− Row</button>` : null}${nc > 1 ? html`<button type="button" onClick=${function () { Rw.forEach(function (r) { r.pop(); }); bump(); }}>− Column</button>` : null}</div></div>`);
        }
        default: return wrap('blk-p', ce(b, '', 'Type / for blocks'));
      }
    };
    var opBlock = ops ? L[idx(ops.id)] : null;
    var PS = P.pageStyle = P.pageStyle || {}; var psm = R.useState(false), psOpen = psm[0], setPsOpen = psm[1];
    return html`<div class=${'blocks' + (PS.font === 'serif' ? ' pg-serif' : PS.font === 'mono' ? ' pg-mono' : '') + (PS.small ? ' pg-small' : '') + (PS.full ? ' pg-full' : '')} data-bid=${p.id} aria-label="Notes">
      <div class="pg-ctl"><button type="button" class="pg-b" aria-label="Page style" title="Page style: font, text size, width" onClick=${function () { setPsOpen(!psOpen); }}>Aa</button>${psOpen ? html`<div class="sr-navmenu pg-menu"><div style="font-size:11px;color:var(--muted);padding:4px 9px">Font</div>${[['', 'Default'], ['serif', 'Serif'], ['mono', 'Mono']].map(function (f) { return html`<button type="button" key=${f[0]} style=${(PS.font || '') === f[0] ? 'font-weight:600' : ''} onClick=${function () { PS.font = f[0]; bump(); }}>${f[1]}${(PS.font || '') === f[0] ? ' ✓' : ''}</button>`; })}<button type="button" onClick=${function () { PS.small = !PS.small; bump(); }}>Small text${PS.small ? ' ✓' : ''}</button><button type="button" onClick=${function () { PS.full = !PS.full; bump(); }}>Full width${PS.full ? ' ✓' : ''}</button><button type="button" onClick=${function () { setPsOpen(false); }}>Close</button></div>` : null}</div>
      ${L.map(render)}
      <div class="blk-add" onClick=${function () { var last = L[L.length - 1]; if (last && last.type === 'p' && !plain(last.html)) { SR._fb = last.id; bump(); } else add(null, { type: 'p', html: '' }); }}>${L.length ? '' : 'Click to write. Type / for headings, lists, tables and databases.'}</div>
      ${menu ? html`<div class="qas-bg" style="background:transparent;padding:0" onMouseDown=${function () { setMenu(null); }}><div class="sr-navmenu blk-menu" style=${'left:' + Math.min(menu.x, window.innerWidth - 300) + 'px;top:' + Math.min(menu.y, window.innerHeight - 360) + 'px'} onMouseDown=${function (e) { e.preventDefault(); e.stopPropagation(); }}>
        ${cmdHit.concat(colorHit.map(function (c) { return 'color:' + c[0]; })).map(function (c) { return html`<button type="button" key=${c} onClick=${function () { var m = menu; setMenu(null); var el = document.querySelector('.blk-t[data-bid="' + m.id + '"]'), bb = L[idx(m.id)]; if (el) el.innerHTML = ''; if (!bb) return; bb.html = ''; if (c === 'delete') { if (bb.html === '' && L.length) del(m.id); } else if (c === 'duplicate') { var cp = JSON.parse(JSON.stringify(bb)); cp.id = uid(); L.splice(idx(m.id) + 1, 0, cp); bump(); } else { var nm = c.slice(6), col = COLORS.filter(function (x) { return x[0] === nm; })[0]; bb.color = col ? col[1] : ''; bump(); } }}><b>${c.indexOf('color:') === 0 ? 'Color: ' + c.slice(6) : '/' + c}</b><span>${c === 'delete' ? 'Remove this block' : c === 'duplicate' ? 'Make a copy of this block' : 'Change the text color'}</span></button>`; })}
        <div style="font-size:11px;color:var(--muted);padding:4px 9px">${!cmdQ && recent.length ? 'Recent and basic blocks' : 'Basic blocks'}</div>${menuItems.length || cmdHit.length || colorHit.length ? [].concat.apply([], menuItems.map(function (k) { return k === 'mention' ? (SR.TEAM || []).map(function (n) { return ['mention:' + n, 'Mention ' + n, 'Tag them on this page']; }) : [[k, BK[k][0], BK[k][1]]]; })).map(function (e) { return html`<button type="button" key=${e[0]} onClick=${function () { var m = menu; var el = document.querySelector('.blk-t[data-bid="' + m.id + '"]'); if (el && !m.after) { el.innerHTML = ''; var bb = L[idx(m.id)]; if (bb) bb.html = ''; } pickMenu(e[0]); }}><b>${e[1]}</b><span>${e[2]}</span></button>`; }) : html`<div style="padding:8px 10px;color:var(--muted)">No results</div>`}</div></div>` : null}
      ${ops && opBlock ? html`<div class="qas-bg" style="background:transparent;padding:0" onMouseDown=${function () { setOps(null); }}><div class="sr-navmenu" style=${'left:' + Math.min(ops.x, window.innerWidth - 230) + 'px;top:' + Math.min(ops.y, window.innerHeight - 300) + 'px'} onMouseDown=${function (e) { e.stopPropagation(); }}>
        ${opBlock.html !== undefined ? html`<div style="font-size:11px;color:var(--muted);padding:4px 9px">${(function () { var tx = plain(opBlock.html).trim(); var w = tx ? tx.split(/\s+/).length : 0; return w + ' word' + (w === 1 ? '' : 's') + ', ' + tx.length + ' characters'; })()}</div>` : null}
        <button type="button" onClick=${function () { var o = ops; setOps(null); del(o.id); }}>Delete</button>
        <button type="button" onClick=${function () { var o = ops; setOps(null); var u = location.href.split('#')[0] + '#blk-' + o.id; try { navigator.clipboard.writeText(u); } catch (x) {} }}>Copy link to block</button>
        ${opBlock.html !== undefined ? html`<div style="font-size:11px;color:var(--muted);padding:6px 9px 2px">Color</div><div class="blk-sw">${COLORS.map(function (c) { return html`<button type="button" key=${c[0]} title=${c[0]} aria-label=${c[0]} class=${'blk-swb' + ((opBlock.color || '') === c[1] ? ' on' : '')} style=${'color:' + (c[1] || 'var(--text)')} onClick=${function () { var o = ops; setOps(null); var bb = L[idx(o.id)]; if (bb) { bb.color = c[1]; bump(); } }}>A</button>`; })}</div>` : null}
        <button type="button" onClick=${function () { var o = ops; setOps(null); var i = idx(o.id), cp = JSON.parse(JSON.stringify(L[i])); cp.id = uid(); L.splice(i + 1, 0, cp); bump(); }}>Duplicate</button>
        <button type="button" onClick=${function () { var o = ops; setOps(null); var i = idx(o.id); if (i > 0) { var t = L[i]; L[i] = L[i - 1]; L[i - 1] = t; bump(); } }}>Move up</button>
        <button type="button" onClick=${function () { var o = ops; setOps(null); var i = idx(o.id); if (i < L.length - 1) { var t = L[i]; L[i] = L[i + 1]; L[i + 1] = t; bump(); } }}>Move down</button>
        ${opBlock.html !== undefined ? html`<div style="font-size:11px;color:var(--muted);padding:6px 9px 2px">Turn into</div>${['p', 'h', 'h2', 'h3', 'ul', 'ol', 'todo', 'toggle', 'quote', 'callout', 'code'].map(function (k) { return html`<button type="button" key=${k} onClick=${function () { var o = ops; setOps(null); turn(o.id, k); }}>${BK[k][0]}</button>`; })}` : null}</div></div>` : null}
      ${fmt ? html`<div class="blk-fmt" style=${'left:' + Math.max(8, Math.min(window.innerWidth - 230, fmt.x - 105)) + 'px;top:' + Math.max(8, fmt.y - 42) + 'px'} onMouseDown=${function (e) { e.preventDefault(); }}>
        <button type="button" title="Bold (Ctrl B)" onClick=${function () { fmtDo('bold'); }}><b>B</b></button><button type="button" title="Italic (Ctrl I)" onClick=${function () { fmtDo('italic'); }}><i>I</i></button><button type="button" title="Underline (Ctrl U)" onClick=${function () { fmtDo('underline'); }}><u>U</u></button><button type="button" title="Strikethrough" onClick=${function () { fmtDo('strikeThrough'); }}><s>S</s></button>
        <button type="button" title="Code (Ctrl E)" onClick=${function () { wrapCode(); var q = window.getSelection(), n = q.anchorNode && (q.anchorNode.nodeType === 1 ? q.anchorNode : q.anchorNode.parentElement), el = n && n.closest('.blk-t'); if (el) { var bb = L[idx(el.getAttribute('data-bid'))]; if (bb) save(bb, el); } }} style="font-family:monospace">&lt;/&gt;</button><button type="button" title="Link (Ctrl K)" onClick=${function () { var s = window.getSelection(), n = s.anchorNode && (s.anchorNode.nodeType === 1 ? s.anchorNode : s.anchorNode.parentElement), el = n && n.closest('.blk-t'); if (el) link(L[idx(el.getAttribute('data-bid'))], el); }}>🔗</button></div>` : null}
    </div>`;
  };



  /* 1107i: battlefront + project picker after adding tasks. Compact frosted list: business areas, then clients with a chip per project */
  SR.projLabel = function (t) { var T = SR.TEMPLATES[t] || ((SR.uiprefs && SR.uiprefs.customProj) || {})[t] || {}; return T.label || t; };
  SR.projColor = function (t) { var T = SR.TEMPLATES[t] || ((SR.uiprefs && SR.uiprefs.customProj) || {})[t] || {}; return T.color || '#8F99AA'; };
  /* options for a frosted select: value 'id' or 'id::proj' */
  SR.frontOpts = function (clients) {
    var live = (clients || []).filter(function (c) { return !c.ended; }), cid = {}; live.forEach(function (c) { cid[c.id] = 1; });
    var out = SR.fronts([]).filter(function (f) { return !cid[f.id]; }).map(function (f) { return { v: f.id, l: f.name, g: 'Business' }; });
    live.forEach(function (c) { var pj = c.projects || [c.type]; if (pj.length < 2) out.push({ v: c.id, l: c.name, g: 'Clients', d: pj[0] ? SR.projLabel(pj[0]) : '' }); else pj.forEach(function (t) { out.push({ v: c.id + '::' + t, l: c.name, d: SR.projLabel(t), g: 'Clients' }); }); });
    return out;
  };
  SR.frontVal = function (v) { var i = String(v).indexOf('::'); return i < 0 ? { clientId: v, proj: '' } : { clientId: v.slice(0, i), proj: v.slice(i + 2) }; };
  SR.QuickAssign = function (p) {
    var R2 = React, team = SR.TEAM || [];
    var live = (p.clients || []).filter(function (c) { return !c.ended; }), cid = {}; live.forEach(function (c) { cid[c.id] = 1; });
    var areas = SR.fronts([]).filter(function (f) { return !cid[f.id]; });
    var qs = R2.useState(''), q = qs[0], setQ = qs[1], stS = R2.useState(null), step = stS[0], setStep = stS[1];
    var ids = p.ids, rows = ids.map(function (id) { return p.tasks.filter(function (t) { return t.id === id; })[0]; }).filter(Boolean);
    var ss = R2.useState(function () { return rows.filter(function (t) { return !t.clientId; }).map(function (t) { return t.id; }); }), sel = ss[0], setSel = ss[1];
    var inp = R2.useRef(null);
    R2.useEffect(function () { if (inp.current) inp.current.focus(); }, []);
    R2.useEffect(function () { var k = function (e) { if (e.key === 'Escape') p.onClose(); }; document.addEventListener('keydown', k); return function () { document.removeEventListener('keydown', k); }; }, []);
    var ql = q.trim().toLowerCase(), hit = function (n) { return !ql || String(n).toLowerCase().indexOf(ql) > -1; };
    var aList = areas.filter(function (f) { return hit(f.name); }), cList = live.filter(function (c) { return hit(c.name); });
    var apply = function (id, proj) {
      var target = sel.length ? sel : rows.filter(function (t) { return !t.clientId; }).map(function (t) { return t.id; });
      if (!target.length) target = ids;
      p.onSet(target, { clientId: id, proj: proj || '' });
      var left = rows.filter(function (t) { return !t.clientId && target.indexOf(t.id) < 0; }).map(function (t) { return t.id; });
      setSel(left); setQ(''); setStep(null); if (!left.length) p.onClose(); else if (inp.current) inp.current.focus();
    };
    var pickC = function (c) { var pj = c.projects || [c.type]; if (pj.length > 1) { setStep(c); setQ(''); } else apply(c.id, ''); };
    var first = function () { if (aList.length) return apply(aList[0].id); if (cList.length) pickC(cList[0]); };
    var missing = rows.filter(function (t) { return !t.clientId; }).length;
    var tog = function (id) { setSel(function (a) { return a.indexOf(id) > -1 ? a.filter(function (x) { return x !== id; }) : a.concat([id]); }); };
    var allOwn = rows.length && rows.every(function (t) { return t.owner === rows[0].owner; }) ? rows[0].owner : '';
    var where = function (t) { var c = t.clientId ? SR.clientById(p.clients, t.clientId) : null; return c && c.name ? c.name + (t.proj ? ' · ' + SR.projLabel(t.proj) : '') : ''; };
    return html`<div class="qas-bg" onMouseDown=${function (e) { if (e.target === e.currentTarget) p.onClose(); }}><div class="qas qa3" role="dialog" aria-label="Choose battlefront">
      <div class="qa3-top"><b>${rows.length === 1 ? 'Where does it go?' : 'Where do these ' + rows.length + ' go?'}</b><button type="button" class="qa3-x" onClick=${p.onClose} aria-label="Close">${SR.Icon('close', 13)}</button></div>
      ${rows.length > 1 ? html`<div class="qa3-rows">${rows.map(function (t) { var on = sel.indexOf(t.id) > -1, w = where(t);
        return html`<button type="button" key=${t.id} class=${'qa3-row' + (on ? ' on' : '')} onClick=${function () { tog(t.id); }}><span class="qa3-ck">${on ? '✓' : ''}</span><span class="qa3-nm">${t.name}</span><span class=${'qa3-w' + (w ? '' : ' none')}>${w || 'Not placed'}</span></button>`; })}</div>` : html`<div class="qa3-one">${rows[0] && rows[0].name}</div>`}
      ${step ? html`<div class="qa3-step"><button type="button" class="qa3-back" aria-label="Back to battlefronts" onClick=${function () { setStep(null); }}>‹</button>${SR.ClientMark ? SR.ClientMark(step, 22) : null}<b>${step.name}</b><span>Which project?</span></div>
        <div class="qa3-list">${(step.projects || [step.type]).map(function (t) { return html`<button type="button" key=${t} class="qa3-f qa3-p" style=${'--pc:' + SR.projColor(t)} onClick=${function () { apply(step.id, t); }}><i></i><span class="qa3-n">${SR.projLabel(t)}</span><span class="qa3-go">›</span></button>`; })}</div>`
      : html`<label class="qa3-s">${SR.NavIcon ? SR.NavIcon('search', 14) : null}<input ref=${inp} type="text" placeholder="Find a battlefront" value=${q} onInput=${function (e) { setQ(e.target.value); }} onKeyDown=${function (e) { if (e.key === 'Enter') { e.preventDefault(); first(); } }} /></label>
      <div class="qa3-list">
        ${aList.length ? html`<div class="qa3-g">Business</div>${aList.map(function (f) { return html`<button type="button" key=${f.id} class="qa3-f" onClick=${function () { apply(f.id); }}>${SR.FrontMark ? SR.FrontMark(f, 22) : null}<span class="qa3-n">${f.name}</span></button>`; })}` : null}
        ${cList.length ? html`<div class="qa3-g">Clients</div>${cList.map(function (c) { var pj = c.projects || [c.type];
          return html`<button type="button" key=${c.id} class="qa3-f" onClick=${function () { pickC(c); }}>${SR.ClientMark ? SR.ClientMark(c, 22) : null}<span class="qa3-n">${c.name}</span><span class="qa3-sub">${pj.length > 1 ? pj.length + ' projects' : SR.projLabel(pj[0])}</span>${pj.length > 1 ? html`<span class="qa3-go">›</span>` : null}</button>`; })}` : null}
        ${aList.length || cList.length ? null : html`<div class="qa3-none">No match</div>`}
      </div>`}
      <div class="qa3-foot"><span class="qa3-own">${team.map(function (n) { return html`<button type="button" key=${n} class=${'sr-owner' + (allOwn === n ? ' on' : '')} onClick=${function () { p.onSet(ids, { owner: n }); }}>${SR.Avatar ? SR.Avatar(n, 16) : null}${n}</button>`; })}</span>
        <button type="button" class="qa3-done" onClick=${p.onClose}>${missing ? 'Skip' : 'Done'}</button></div>
    </div></div>`;
  };

  /* quick links for a task, picked from its wording */
  SR.taskLinks = function (t, c) {
    var n = (t.name || '').toLowerCase(), out = [], add = function (l, h) { if (!out.some(function (x) { return x[1] === h; })) out.push([l, h]); };
    var ADS = ['Google Ads', 'https://ads.google.com'];
    var isMeta = /^m(research|build|launch)$/.test(t.ph || '') || (t.maint && c && (t.proj ? t.proj === 'meta' : c.type === 'meta'));
    if (isMeta) {
      var MA = ['Meta Ads Manager', 'https://adsmanager.facebook.com'];
      if (/budget|breakeven|math|requirement/.test(n)) add('Project maths sheet', 'https://docs.google.com/spreadsheets/d/180gzZJ1Wj_R8uDWdko81QDTAvBzg9UGQ7dfo7LGVA3A/edit?usp=sharing');
      if (/ad library|top player|competitor|inspiration|angles|hooks/.test(n)) add('Meta Ad Library', 'https://www.facebook.com/ads/library');
      if (/pixel|dataset|conversions api|lead event|events|match quality|tracking/.test(n)) add('Events Manager', 'https://business.facebook.com/events_manager2');
      if (/business manager|access|partner|page|instagram|domain|billing|payment|restriction|account quality/.test(n)) { add('Business settings', 'https://business.facebook.com/settings'); add('Account Quality', 'https://business.facebook.com/business-support-home'); }
      if (/test lead|instant form|lead destination|lead alert|alerts/.test(n)) { add('Lead Ads Testing Tool', 'https://developers.facebook.com/tools/lead-ads-testing'); add('Leads Center', 'https://business.facebook.com/latest/leads_center'); }
      if (/audience|exclusion|lookalike|retarget/.test(n)) add('Audiences', 'https://adsmanager.facebook.com/adsmanager/audiences');
      if (/landing page|speed|mobile/.test(n)) add('PageSpeed Insights', 'https://pagespeed.web.dev');
      if (!out.length || /campaign|budget|creative|ad copy|preview|spend|frequency|cost per lead|placement|go live|day-3|launch/.test(n)) add(MA[0], MA[1]);
      return out.slice(0, 4);
    }
    if (/keyword planner|keyword|negative/.test(n)) add('Keyword Planner', 'https://ads.google.com/aw/keywordplanner/home');
    if (/budget|bid|cpc/.test(n)) add('Keyword Planner', 'https://ads.google.com/aw/keywordplanner/home');
    if (/billing|payment/.test(n)) add('Google Ads billing', 'https://ads.google.com/aw/billing/summary');
    if (/tag manager|tag fires|tracking|conversion|pre-launch|fires/.test(n)) { add('Tag Manager', 'https://tagmanager.google.com'); add('Tag Assistant', 'https://tagassistant.google.com'); }
    if (/ga4|analytics|key event|bounce/.test(n)) add('Google Analytics', 'https://analytics.google.com');
    if (/business profile/.test(n)) add('Google Business Profile', 'https://business.google.com');
    if (/landing page|pagespeed|speed|mobile|h1|page loads/.test(n)) add('PageSpeed Insights', 'https://pagespeed.web.dev');
    if (/top player|competitor|auction/.test(n)) { add('Google Ads Transparency Center', 'https://adstransparency.google.com'); add('Meta Ad Library', 'https://www.facebook.com/ads/library'); }
    if (/ad copy|headline|description|ads for disapproval|ad strength/.test(n) || /campaign|ad group|match|asset|bidding|network|location|language|budget|search term|recommend|quality score|disapprov|split test|audience|ads by/.test(n) || t.ph === 'build' || t.ph === 'launch' || t.maint) add(ADS[0], ADS[1]);
    if (/access|account exists|manager/.test(n)) add(ADS[0], ADS[1]);
    if (/ads|google/.test(n) && !out.length) add(ADS[0], ADS[1]);
    return out.slice(0, 4);
  };

  /* ---- icons ---- */
  var ICONS = {
    trash: '<path d="M4 7h16M10 11v6m4-6v6M6 7l1 12a2 2 0 002 2h6a2 2 0 002-2l1-12M9 7V4h6v3"/>',
    bell: '<path d="M6 17V11a6 6 0 0112 0v6l2 2H4l2-2zM10 21h4"/>',
    link: '<path d="M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
    drive: '<path d="M8 3h8l6 10-4 7H6l-4-7L8 3zM8 3l6 10h8M2 13h12l4 7"/>',
    wallet: '<path d="M3 7h16a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V7zm0 0V6a2 2 0 012-2h11"/><circle cx="17" cy="14" r="1.2"/>',
    key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9m-3 3l3 3"/>',
    pen: '<path d="M4 20l4-1 11-11-3-3L5 16l-1 4z"/>',
    page: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M8 8h8M8 12h8M8 16h5"/>',
    target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
    layers: '<path d="M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5"/>',
    clipboard: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4V3h6v1M9 13l2 2 4-4"/>',
    play: '<path d="M7 4l13 8-13 8V4z"/>',
    repeat: '<path d="M4 12a8 8 0 0113.7-5.7L20 8M20 4v4h-4M20 12a8 8 0 01-13.7 5.7L4 16M4 20v-4h4"/>',
    flag: '<path d="M5 21V4m0 0h12l-2 4 2 4H5"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 7M18 14a6 6 0 013.5 6"/>',
    funnel: '<path d="M3 5h18l-7 8v6l-4 2v-8L3 5z"/>',
    eye: '<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    list: '<path d="M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
    close: '<path d="M6 6l12 12M18 6L6 18"/>',
    chart: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
    pin: '<path d="M12 21s7-6.2 7-11a7 7 0 1 0-14 0c0 4.8 7 11 7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    radar: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="4"/><path d="M12 12 19 5"/>',
    grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/>',
    spark: '<path d="M12 3l2.2 5.8L20 11l-5.8 2.2L12 19l-2.2-5.8L4 11l5.8-2.2z"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3.5 3 14.5 0 18M12 3c-3 3.5-3 14.5 0 18"/>',
    gauge: '<path d="M4 16a8 8 0 1 1 16 0"/><path d="M12 16l4-5"/>',
    clip: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 12h6M9 16h4"/>',
    mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
    phone: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 005 5L15 13l5 2v4a2 2 0 01-2 2A16 16 0 013 6a2 2 0 012-2z"/>',
    coin: '<circle cx="12" cy="12" r="9"/><path d="M14.5 9.2c-.5-.8-1.5-1.2-2.5-1.2-1.4 0-2.5.8-2.5 2s1 1.7 2.5 2 2.5.8 2.5 2-1.1 2-2.5 2c-1 0-2-.4-2.5-1.2M12 6.5V8m0 8v1.5"/>',
    trend: '<path d="M3 17l6-6 4 4 8-8M15 7h6v6"/>',
    doc: '<path d="M7 3h8l4 4v14H7z"/><path d="M15 3v4h4M10 12h6M10 16h6"/>',
    shield: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/><path d="M9 12l2 2 4-4"/>',
    house: '<path d="M3 11l9-8 9 8"/><path d="M5 10v10h5v-6h4v6h5V10"/>',
    compass: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
    briefcase: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 012-2h2a2 2 0 012 2v2M3 13h18"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    pencil: '<path d="M4 20l4-1 11-11-3-3L5 16l-1 4z"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    /* 1105q: client marks and nav */
    crown: '<path d="M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5L3 8z"/>',
    waves: '<path d="M2 9c2-1.5 3.5-1.5 5 0s3.5 1.5 5 0 3.5-1.5 5 0 3.5 1.5 5 0M2 15c2-1.5 3.5-1.5 5 0s3.5 1.5 5 0 3.5-1.5 5 0 3.5 1.5 5 0"/>',
    umbrella: '<path d="M3 12a9 9 0 0118 0H3zM12 12v7a2 2 0 004 0M12 3v0"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    bed: '<path d="M3 18V6M3 14h18v4M21 14v-2a3 3 0 00-3-3h-7v5"/><circle cx="7" cy="11" r="1.6"/>',
    handshake: '<path d="M8 12l3 3a1.5 1.5 0 002-2l-3-3M2 11l4-4 4 1 3-2 3 1 4 4-5 5M6 15l2 2a1.5 1.5 0 002-2"/>',
    heart: '<path d="M12 20s-8-4.9-8-11a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 9c0 6.1-8 11-8 11z"/>',
    leaf: '<path d="M5 19c0-8 5-13 15-14-1 10-6 15-14 15M5 19l7-7"/>',
    bolt: '<path d="M13 2L4 14h7l-1 8 9-12h-7l1-8z"/>',
    gem: '<path d="M6 3h12l4 6-10 12L2 9l4-6zM2 9h20M9 3l3 18 3-18"/>',
    rocket: '<path d="M14 4c3-1 6-1 6-1s0 3-1 6l-6 6-5-5 6-6zM9 10l-4 1-2 3 4 1M14 15l-1 4-3 2-1-4"/><circle cx="15.5" cy="8.5" r="1.3"/>',
    star: '<path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/>',
    anchor: '<circle cx="12" cy="5" r="2"/><path d="M12 7v14M5 13a7 7 0 0014 0M8 11h8"/>',
    building: '<rect x="5" y="3" width="14" height="18" rx="1.5"/><path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2M11 21v-3h2v3"/>',
    cup: '<path d="M4 8h13v5a5 5 0 01-5 5H9a5 5 0 01-5-5V8zM17 9h1.5a2.5 2.5 0 010 5H17M7 3v2M11 3v2"/>',
    car: '<path d="M5 16V11l2-5h10l2 5v5M3 16h18v3H3zM5 11h14"/><circle cx="7.5" cy="16" r="1.5"/><circle cx="16.5" cy="16" r="1.5"/>',
    cart: '<path d="M3 4h2l2.5 11h11L21 7H6.5"/><circle cx="9" cy="19" r="1.5"/><circle cx="17" cy="19" r="1.5"/>',
    chevron: '<path d="M9 6l6 6-6 6"/>',
    cmd: '<path d="M9 6a3 3 0 10-3 3h12a3 3 0 10-3-3v12a3 3 0 103-3H6a3 3 0 103 3V6z"/>',
    gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-2.9 1.2V21a2 2 0 01-4 0v-.1a1.7 1.7 0 00-2.9-1.2l-.1.1a2 2 0 11-2.8-2.8l.1-.1A1.7 1.7 0 003 15H3a2 2 0 010-4h.1a1.7 1.7 0 001.2-2.9l-.1-.1a2 2 0 112.8-2.8l.1.1A1.7 1.7 0 009 3.6V3a2 2 0 014 0v.1a1.7 1.7 0 002.9 1.2l.1-.1a2 2 0 112.8 2.8l-.1.1A1.7 1.7 0 0021 9h.1a2 2 0 010 4H21a1.7 1.7 0 00-1.6 2z"/>',
    moon: '<path d="M20 14.5A8 8 0 019.5 4a8 8 0 1010.5 10.5z"/>',
    sound: '<path d="M4 9v6h4l5 4V5L8 9H4zM17 9a4 4 0 010 6M19.5 6.5a8 8 0 010 11"/>'
  };
  /* 1105q: each client gets its own icon instead of initials. Picked from the name, never repeated. */
  var CI_RULES = [[/hotel|villa|resort|stay|\binn\b|hostel/i, 'bed'], [/pool|swim|aqua|water|marine|boat|yacht/i, 'waves'], [/insur/i, 'umbrella'], [/helios|sun|solar/i, 'sun'], [/regency|royal|crown|king|prestige|luxe/i, 'crown'], [/\bhr\b|people|talent|recruit|staff/i, 'users'], [/ally|partner|legal|law|consult/i, 'handshake'], [/malaga|travel|tour|look|map|spain|trip/i, 'pin'], [/clinic|dental|health|med|care/i, 'heart'], [/home|house|propert|estate|realt/i, 'house'], [/cafe|coffee|food|restaurant|bar\b/i, 'cup'], [/car\b|auto|motor/i, 'car'], [/shop|store|retail|commerce/i, 'cart'], [/tech|soft|digital|\bai\b|app/i, 'bolt'], [/green|eco|garden|land/i, 'leaf'], [/build|construct|atrium/i, 'building']];
  var CI_SPARE = ['gem', 'rocket', 'star', 'anchor', 'leaf', 'bolt', 'building', 'spark', 'globe', 'target', 'compass', 'cup', 'heart', 'shield'];
  SR.clientIcons = function (clients) {
    var used = {}, out = {};
    (clients || []).forEach(function (c) { if (c.icon && ICONS[c.icon]) { out[c.id] = c.icon; used[c.icon] = 1; } });
    (clients || []).forEach(function (c) {
      if (out[c.id]) return;
      var hay = (c.name || '') + ' ' + (c.domain || '') + ' ' + (c.industry || '');
      var pick = null;
      CI_RULES.forEach(function (r) { if (!pick && r[0].test(hay) && !used[r[1]]) pick = r[1]; });
      if (!pick) { var h = 0; String(c.id || c.name).split('').forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) >>> 0; }); for (var i = 0; i < CI_SPARE.length && !pick; i++) { var k = CI_SPARE[(h + i) % CI_SPARE.length]; if (!used[k]) pick = k; } }
      pick = pick || 'briefcase'; used[pick] = 1; out[c.id] = pick;
    });
    return out;
  };
  SR.ClientMark = function (c, size, icon) {
    var z = size || 20;
    return html`<span class="sr-cmark" style=${'--cc:' + (c.color || '#8F99AA') + ';width:' + z + 'px;height:' + z + 'px;border-radius:' + Math.round(z / 3.4) + 'px'} aria-hidden="true">${SR.Icon(icon || (SR.clientIcons([c])[c.id]), Math.round(z * 0.62))}</span>`;
  };
  /* 1105w: battlefront icons for the nav, no colours. f.icon overrides. */
  var FI_RULES = [[/admin|agency|ops|operat/i, 'gear'], [/sales|pipeline|deal/i, 'trend'], [/market|brand|content|social/i, 'rocket'], [/seo|search|rank/i, 'target'],
    [/ads|ppc|google/i, 'bolt'], [/financ|money|budget|invoice/i, 'wallet'], [/client|account|success/i, 'users'], [/hir|team|people|recruit/i, 'briefcase'], [/product|build|dev|tech/i, 'gem']];
  SR.frontIcon = function (f) {
    if (f.icon && ICONS[f.icon]) return f.icon;
    var pick = null; FI_RULES.forEach(function (r) { if (!pick && r[0].test(f.name || '')) pick = r[1]; });
    if (pick) return pick;
    var h = 0; String(f.id || f.name).split('').forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) >>> 0; });
    return CI_SPARE[h % CI_SPARE.length];
  };
  SR.FrontMark = function (f, size) {
    var z = size || 20;
    return html`<span class="sr-cmark sr-fmark" style=${'width:' + z + 'px;height:' + z + 'px;border-radius:' + Math.round(z / 3.4) + 'px'} aria-hidden="true">${SR.Icon(SR.frontIcon(f), Math.round(z * 0.62))}</span>`;
  };
  /* 1106h: menu icons, original, drawn in the SF Symbols manner: 24 grid, 1.7 rounded stroke, and a second
     "hierarchical" layer (s) that tints in on hover and when the item is selected. */
  var NAV_ICONS = {
    habits: { s: '<circle cx="12" cy="12" r="8.6"/>', p: '<path d="M20.6 12A8.6 8.6 0 1112 3.4"/><path d="M16.6 3.6l3.6.4-.4 3.6"/><path d="M8.2 12.2l2.6 2.6 5-5.2"/>' },
    home: { s: '<path d="M5.8 9.4L12 4.2l6.2 5.2v9.1a1.8 1.8 0 01-1.8 1.8H7.6a1.8 1.8 0 01-1.8-1.8z"/>',
      p: '<path d="M3.8 10.8l7.1-6a1.7 1.7 0 012.2 0l7.1 6"/><path d="M5.8 9.4v9.1a1.8 1.8 0 001.8 1.8h8.8a1.8 1.8 0 001.8-1.8V9.4"/><path d="M10 20.3v-4.4a1 1 0 011-1h2a1 1 0 011 1v4.4"/>' },
    goals: { s: '<circle cx="12" cy="12" r="8.6"/>',
      p: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.7"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>' },
    sales: { s: '<path d="M8 15.2l3.2-3.6 2.7 2.5L19.3 8v11.2H8z"/>',
      p: '<path d="M4 4.2v14a1.8 1.8 0 001.8 1.8H20"/><path d="M8 15.2l3.2-3.6 2.7 2.5L19.3 8"/><path d="M15.7 8h3.6v3.6"/>' },
    clients: { s: '<circle cx="9" cy="8.2" r="3.3"/><path d="M3.6 19.1c0-3.1 2.4-5.3 5.4-5.3s5.4 2.2 5.4 5.3a.9.9 0 01-.9.9H4.5a.9.9 0 01-.9-.9z"/>',
      p: '<circle cx="9" cy="8.2" r="3.3"/><path d="M3.6 19.1c0-3.1 2.4-5.3 5.4-5.3s5.4 2.2 5.4 5.3a.9.9 0 01-.9.9H4.5a.9.9 0 01-.9-.9z"/><path d="M15.3 5.1a3.2 3.2 0 010 6.2"/><path d="M16.9 14.1c2.1.5 3.6 2.4 3.6 4.9a1 1 0 01-1 1h-2"/>' },
    finance: { s: '<rect x="3" y="5.6" width="18" height="12.8" rx="2.7"/>',
      p: '<rect x="3" y="5.6" width="18" height="12.8" rx="2.7"/><path d="M3 9.9h18"/><path d="M6.6 14.8h3.4"/><path d="M14.6 14.8h2.6"/>' },
    drive: { s: '<path d="M3.5 7.5a2 2 0 012-2h3.6c.5 0 .9.2 1.2.5l1.5 1.6h6.7a2 2 0 012 2v8.1a2 2 0 01-2 2h-13a2 2 0 01-2-2z"/>',
      p: '<path d="M3.5 7.5a2 2 0 012-2h3.6c.5 0 .9.2 1.2.5l1.5 1.6h6.7a2 2 0 012 2v8.1a2 2 0 01-2 2h-13a2 2 0 01-2-2z"/><path d="M3.5 10.4h17"/>' },
    settings: { s: '<circle cx="12" cy="12" r="7.4"/>',
      p: '<path d="M10.6 3.3h2.8l.5 2.2c.6.2 1.2.5 1.7.9l2.2-.7 1.4 2.4-1.7 1.6c.1.6.1 1.2 0 1.8l1.7 1.6-1.4 2.4-2.2-.7c-.5.4-1.1.7-1.7.9l-.5 2.2h-2.8l-.5-2.2c-.6-.2-1.2-.5-1.7-.9l-2.2.7-1.4-2.4 1.7-1.6a5.4 5.4 0 010-1.8L4.8 8.1l1.4-2.4 2.2.7c.5-.4 1.1-.7 1.7-.9z" transform="translate(0 0.9) scale(1 .925)"/><circle cx="12" cy="12" r="2.6"/>' },
    sun: { s: '<circle cx="12" cy="12" r="4"/>',
      p: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v1.7M12 19.5v1.7M5.5 5.5l1.2 1.2M17.3 17.3l1.2 1.2M2.8 12h1.7M19.5 12h1.7M5.5 18.5l1.2-1.2M17.3 6.7l1.2-1.2"/>' },
    moon: { s: '<path d="M19.4 14.7A7.8 7.8 0 019.3 4.6a7.8 7.8 0 1010.1 10.1z"/>',
      p: '<path d="M19.4 14.7A7.8 7.8 0 019.3 4.6a7.8 7.8 0 1010.1 10.1z"/><path d="M16.6 3.6v2.6M15.3 4.9h2.6" stroke-width="1.4"/>' },
    sidebar: { s: '<path d="M9.4 4.6H6.2a3 3 0 00-3 3v8.8a3 3 0 003 3h3.2z"/>',
      p: '<rect x="3.2" y="4.6" width="17.6" height="14.8" rx="3"/><path d="M9.4 4.6v14.8"/><path d="M5.6 8.2h1.5M5.6 10.9h1.5"/>' },
    search: { s: '<circle cx="10.6" cy="10.6" r="6.2"/>',
      p: '<circle cx="10.6" cy="10.6" r="6.2"/><path d="M15.2 15.2l4.9 4.9"/>' },
    chev: { s: '', p: '<path d="M9.6 6.4L15.2 12l-5.6 5.6"/>' }
  };
  SR.NavIcon = function (name, size) {
    var z = size || 18, I = NAV_ICONS[name], body = I ? '<g class="ni-s">' + I.s + '</g><g class="ni-p">' + I.p + '</g>' : (ICONS[name] || ICONS.list);
    return html`<svg key=${'ni-' + name} class=${'ni ni-' + name} viewBox="0 0 24 24" width=${z} height=${z} fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none" dangerouslySetInnerHTML=${{ __html: body }}></svg>`;
  };
  /* 1107k: battlefront and finance icons in the same SF Symbols manner as the menu (original drawings):
     1.7 rounded stroke plus a soft second layer (s). Keys match the client and battlefront icon picks. */
  var BF_ICONS = {
    bed: { s: '<path d="M3.5 13h17v4.5h-17z"/>', p: '<path d="M3.5 6.5v12M20.5 18.5v-5.2a2.8 2.8 0 00-2.8-2.8H11v3h9.5M3.5 13H11"/><circle cx="7.2" cy="10.4" r="1.7"/>' },
    bolt: { s: '<path d="M13.2 3L5.2 13.4h6.2l-.8 7.6 8.2-10.6h-6.3z"/>', p: '<path d="M13.2 3L5.2 13.4h6.2l-.8 7.6 8.2-10.6h-6.3z"/>' },
    building: { s: '<rect x="5" y="3.5" width="14" height="17" rx="2"/>', p: '<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 7.6h1.6M13.4 7.6H15M9 11.2h1.6M13.4 11.2H15M9 14.8h1.6M13.4 14.8H15M10.6 20.5v-2.6h2.8v2.6"/>' },
    car: { s: '<path d="M4.2 11.5l1.6-4.3a2 2 0 011.9-1.3h8.6a2 2 0 011.9 1.3l1.6 4.3v5H4.2z"/>', p: '<path d="M4.2 16.5v-5l1.6-4.3a2 2 0 011.9-1.3h8.6a2 2 0 011.9 1.3l1.6 4.3v5M4.2 11.5h15.6M4.2 16.5h15.6M6 16.5v1.8M18 16.5v1.8"/><path d="M7.4 14h.01M16.6 14h.01" stroke-width="2.2"/>' },
    cart: { s: '<path d="M6.4 7h14l-1.6 7.2a1.6 1.6 0 01-1.6 1.3H8.4z"/>', p: '<path d="M3 4.5h2.2l2.3 11h10a1.6 1.6 0 001.6-1.3L20.4 7H6.1"/><circle cx="9.2" cy="19.2" r="1.4"/><circle cx="16.8" cy="19.2" r="1.4"/>' },
    crown: { s: '<path d="M4 8l4 3.5L12 5l4 6.5L20 8l-1.6 9H5.6z"/>', p: '<path d="M4 8l4 3.5L12 5l4 6.5L20 8l-1.6 9H5.6z"/><path d="M5.8 20h12.4"/>' },
    cup: { s: '<path d="M4.5 8.5h12v4.7a4.8 4.8 0 01-4.8 4.8H9.3a4.8 4.8 0 01-4.8-4.8z"/>', p: '<path d="M4.5 8.5h12v4.7a4.8 4.8 0 01-4.8 4.8H9.3a4.8 4.8 0 01-4.8-4.8z"/><path d="M16.5 9.6h1.3a2.4 2.4 0 010 4.8h-1.5M8 3.6v2M12 3.6v2M4 20.5h13"/>' },
    handshake: { s: '<path d="M3 10.5l3.8-3.7 3.7 1 2.8-1.6 3.6.9 4.1 3.8-6 6.1z"/>', p: '<path d="M3 10.5l3.8-3.7 3.7 1M21 10.9l-4.1-3.8-3.6-.9-4 2.6a1.4 1.4 0 001.6 2.3l2.2-1.3 4.4 4.1"/><path d="M7 14.3l1.6 1.6a1.3 1.3 0 001.9-1.9M9.7 16.8l1 1a1.3 1.3 0 001.9-1.9M12.4 18.4l.4.4a1.3 1.3 0 001.9-1.9l-.6-.6M5.3 12.6l1.6 1.6a1.3 1.3 0 001.9-1.9"/>' },
    heart: { s: '<path d="M12 19.6s-7.6-4.5-7.6-10.2A4.3 4.3 0 0112 6.6a4.3 4.3 0 017.6 2.8c0 5.7-7.6 10.2-7.6 10.2z"/>', p: '<path d="M12 19.6s-7.6-4.5-7.6-10.2A4.3 4.3 0 0112 6.6a4.3 4.3 0 017.6 2.8c0 5.7-7.6 10.2-7.6 10.2z"/>' },
    house: { s: '<path d="M5.8 9.6L12 4.6l6.2 5V19a1.5 1.5 0 01-1.5 1.5H7.3A1.5 1.5 0 015.8 19z"/>', p: '<path d="M3.8 11.2L12 4.6l8.2 6.6"/><path d="M5.8 9.6V19a1.5 1.5 0 001.5 1.5h9.4a1.5 1.5 0 001.5-1.5V9.6"/><path d="M10 20.5v-4.6h4v4.6"/>' },
    leaf: { s: '<path d="M5.2 18.8C4.6 10.6 9.6 5.1 19.4 4.6c.4 9.8-4.9 15-13.4 14.6z"/>', p: '<path d="M5.2 18.8C4.6 10.6 9.6 5.1 19.4 4.6c.4 9.8-4.9 15-13.4 14.6z"/><path d="M4 20l9-9"/>' },
    pin: { s: '<path d="M12 21s-6.5-5.6-6.5-11.2a6.5 6.5 0 0113 0C18.5 15.4 12 21 12 21z"/>', p: '<path d="M12 21s-6.5-5.6-6.5-11.2a6.5 6.5 0 0113 0C18.5 15.4 12 21 12 21z"/><circle cx="12" cy="9.8" r="2.4"/>' },
    sun: { s: '<circle cx="12" cy="12" r="4"/>', p: '<circle cx="12" cy="12" r="4"/><path d="M12 2.8v1.7M12 19.5v1.7M5.5 5.5l1.2 1.2M17.3 17.3l1.2 1.2M2.8 12h1.7M19.5 12h1.7M5.5 18.5l1.2-1.2M17.3 6.7l1.2-1.2"/>' },
    umbrella: { s: '<path d="M3.2 12a8.8 8.8 0 0117.6 0z"/>', p: '<path d="M3.2 12a8.8 8.8 0 0117.6 0zM12 3.2v-.4M12 12v6a2 2 0 004 0"/>' },
    users: { s: '<circle cx="9" cy="8.2" r="3.3"/><path d="M3.6 19.1c0-3.1 2.4-5.3 5.4-5.3s5.4 2.2 5.4 5.3a.9.9 0 01-.9.9H4.5a.9.9 0 01-.9-.9z"/>', p: '<circle cx="9" cy="8.2" r="3.3"/><path d="M3.6 19.1c0-3.1 2.4-5.3 5.4-5.3s5.4 2.2 5.4 5.3a.9.9 0 01-.9.9H4.5a.9.9 0 01-.9-.9z"/><path d="M15.3 5.1a3.2 3.2 0 010 6.2"/><path d="M16.9 14.1c2.1.5 3.6 2.4 3.6 4.9a1 1 0 01-1 1h-2"/>' },
    waves: { s: '<path d="M3 9.2c2-1.6 3.6-1.6 5.4 0s3.6 1.6 5.4 0 3.6-1.6 5.4 0V18H3z" opacity=".7"/>', p: '<path d="M3 9.2c2-1.6 3.6-1.6 5.4 0s3.6 1.6 5.4 0 3.6-1.6 5.4 0M3 14.6c2-1.6 3.6-1.6 5.4 0s3.6 1.6 5.4 0 3.6-1.6 5.4 0"/>' },
    gem: { s: '<path d="M7 4h10l4 5.2L12 20 3 9.2z"/>', p: '<path d="M7 4h10l4 5.2L12 20 3 9.2z"/><path d="M3 9.2h18M9.6 4L8 9.2 12 20l4-10.8L14.4 4"/>' },
    rocket: { s: '<path d="M14.5 4.6c2.8-1 5.6-1.1 5.6-1.1s-.1 2.8-1.1 5.6l-5.8 5.8-4.5-4.5z"/>', p: '<path d="M14.5 4.6c2.8-1 5.6-1.1 5.6-1.1s-.1 2.8-1.1 5.6l-5.8 5.8-4.5-4.5z"/><path d="M8.7 10.4l-3.4.6-1.9 2.5 3.6 1M13.2 15l-.6 3.4-2.5 1.9-1-3.6M6.6 17.4l-2.2 2.2"/><circle cx="15.6" cy="8.4" r="1.2"/>' },
    star: { s: '<path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/>', p: '<path d="M12 3.6l2.5 5.2 5.7.8-4.1 4 1 5.6-5.1-2.7-5.1 2.7 1-5.6-4.1-4 5.7-.8z"/>' },
    anchor: { s: '<circle cx="12" cy="5.4" r="2"/>', p: '<circle cx="12" cy="5.4" r="2"/><path d="M12 7.4V20.5M5 12.6a7 7 0 0014 0M8.4 10.6h7.2M3.6 12.6H6.4M17.6 12.6h2.8"/>' },
    spark: { s: '<path d="M12 3.5l1.9 5.6 5.6 1.9-5.6 1.9L12 18.5l-1.9-5.6L4.5 11l5.6-1.9z"/>', p: '<path d="M12 3.5l1.9 5.6 5.6 1.9-5.6 1.9L12 18.5l-1.9-5.6L4.5 11l5.6-1.9z"/><path d="M18.5 16.5v3.4M16.8 18.2h3.4"/>' },
    globe: { s: '<circle cx="12" cy="12" r="8.6"/>', p: '<circle cx="12" cy="12" r="8.6"/><path d="M3.4 12h17.2M12 3.4c2.4 2.4 3.6 5.3 3.6 8.6s-1.2 6.2-3.6 8.6c-2.4-2.4-3.6-5.3-3.6-8.6S9.6 5.8 12 3.4z"/>' },
    target: { s: '<circle cx="12" cy="12" r="8.6"/>', p: '<circle cx="12" cy="12" r="8.6"/><circle cx="12" cy="12" r="4.7"/><circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none"/>' },
    compass: { s: '<path d="M15.6 8.4l-2 5.2-5.2 2 2-5.2z"/>', p: '<circle cx="12" cy="12" r="8.6"/><path d="M15.6 8.4l-2 5.2-5.2 2 2-5.2z"/>' },
    shield: { s: '<path d="M12 3.4L5 6.2v5.3c0 4.2 2.9 7.6 7 9.1 4.1-1.5 7-4.9 7-9.1V6.2z"/>', p: '<path d="M12 3.4L5 6.2v5.3c0 4.2 2.9 7.6 7 9.1 4.1-1.5 7-4.9 7-9.1V6.2z"/><path d="M9 12.1l2.1 2.1 4-4.1"/>' },
    briefcase: { s: '<rect x="3.4" y="7.4" width="17.2" height="12" rx="2.4"/>', p: '<rect x="3.4" y="7.4" width="17.2" height="12" rx="2.4"/><path d="M8.8 7.4V5.8a1.6 1.6 0 011.6-1.6h3.2a1.6 1.6 0 011.6 1.6v1.6M3.4 12.6h17.2M12 11.4v2.4"/>' },
    gear: { s: '<circle cx="12" cy="12" r="7.4"/>', p: '<path d="M10.6 3.3h2.8l.5 2.2c.6.2 1.2.5 1.7.9l2.2-.7 1.4 2.4-1.7 1.6c.1.6.1 1.2 0 1.8l1.7 1.6-1.4 2.4-2.2-.7c-.5.4-1.1.7-1.7.9l-.5 2.2h-2.8l-.5-2.2c-.6-.2-1.2-.5-1.7-.9l-2.2.7-1.4-2.4 1.7-1.6a5.4 5.4 0 010-1.8L4.8 8.1l1.4-2.4 2.2.7c.5-.4 1.1-.7 1.7-.9z" transform="translate(0 0.9) scale(1 .925)"/><circle cx="12" cy="12" r="2.6"/>' },
    trend: { s: '<path d="M8 15.2l3.2-3.6 2.7 2.5L19.3 8v11.2H8z"/>', p: '<path d="M4 4.2v14a1.8 1.8 0 001.8 1.8H20"/><path d="M8 15.2l3.2-3.6 2.7 2.5L19.3 8"/><path d="M15.7 8h3.6v3.6"/>' },
    wallet: { s: '<path d="M4 7.6h14.6A1.9 1.9 0 0120.5 9.5v8.6a1.9 1.9 0 01-1.9 1.9H5.9A1.9 1.9 0 014 18.1z"/>', p: '<path d="M4 7.6h14.6A1.9 1.9 0 0120.5 9.5v8.6a1.9 1.9 0 01-1.9 1.9H5.9A1.9 1.9 0 014 18.1V6.1a2 2 0 012-2h10.6"/><path d="M20.5 11.4h-3.4a1.9 1.9 0 000 3.8h3.4"/><path d="M17.2 13.3h.01" stroke-width="2.2"/>' },
    /* finance */
    mail: { s: '<rect x="3" y="5.6" width="18" height="12.8" rx="2.7"/>', p: '<rect x="3" y="5.6" width="18" height="12.8" rx="2.7"/><path d="M3.8 7.4l7 5.1a2 2 0 002.4 0l7-5.1"/>' },
    phone: { s: '<path d="M6.6 3.6h2.2a1 1 0 01.9.6l1.3 3.2a1 1 0 01-.3 1.1L9.2 9.8a11 11 0 005 5l1.3-1.5a1 1 0 011.1-.3l3.2 1.3a1 1 0 01.6.9v2.2a2 2 0 01-2.1 2A15.6 15.6 0 014.6 5.7a2 2 0 012-2.1z"/>', p: '<path d="M6.6 3.6h2.2a1 1 0 01.9.6l1.3 3.2a1 1 0 01-.3 1.1L9.2 9.8a11 11 0 005 5l1.3-1.5a1 1 0 011.1-.3l3.2 1.3a1 1 0 01.6.9v2.2a2 2 0 01-2.1 2A15.6 15.6 0 014.6 5.7a2 2 0 012-2.1z"/>' },
    web: { s: '<rect x="3" y="4.6" width="18" height="14.8" rx="2.7"/>', p: '<rect x="3" y="4.6" width="18" height="14.8" rx="2.7"/><path d="M3 9h18"/><path d="M6.2 6.8h.01M8.6 6.8h.01" stroke-width="2.2"/>' },
    laptop: { s: '<rect x="5" y="5" width="14" height="10.4" rx="1.8"/>', p: '<rect x="5" y="5" width="14" height="10.4" rx="1.8"/><path d="M2.8 18.6h18.4"/>' },
    coins: { s: '<circle cx="12" cy="12" r="8.6"/>', p: '<circle cx="12" cy="12" r="8.6"/><path d="M14.6 9.2c-.4-1-1.4-1.6-2.6-1.6-1.5 0-2.6.8-2.6 2s1.1 1.6 2.6 2 2.6.8 2.6 2.1-1.1 2-2.6 2c-1.3 0-2.3-.6-2.7-1.7M12 6v1.6M12 16.4V18"/>' },
    receipt: { s: '<path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z"/>', p: '<path d="M6 3.5h12v17l-2-1.3-2 1.3-2-1.3-2 1.3-2-1.3-2 1.3z"/><path d="M9 8h6M9 11.5h6M9 15h3.4"/>' },
    stack: { s: '<path d="M12 3.8l8.6 4.4-8.6 4.4-8.6-4.4z"/>', p: '<path d="M12 3.8l8.6 4.4-8.6 4.4-8.6-4.4z"/><path d="M3.4 12.2l8.6 4.4 8.6-4.4M3.4 16.1l8.6 4.4 8.6-4.4"/>' },
    piggy: { s: '<path d="M5.4 12.2a6.6 5.8 0 0111.9-3.5l2.4-.9v3.6l1 .6v2.8l-1.8.5a6.6 5.8 0 01-2.3 2.4v2.4h-2.8v-1.3a7.6 7.6 0 01-2.8 0v1.3H8.2v-2.1a5.8 5.8 0 01-2.8-5.8z"/>', p: '<path d="M5.4 12.2a6.6 5.8 0 0111.9-3.5l2.4-.9v3.6l1 .6v2.8l-1.8.5a6.6 5.8 0 01-2.3 2.4v2.4h-2.8v-1.3a7.6 7.6 0 01-2.8 0v1.3H8.2v-2.1a5.8 5.8 0 01-2.8-5.8zM5.4 12.2H3.6"/><path d="M10 7.8h3.4"/><path d="M16.2 11.2h.01" stroke-width="2.2"/>' },
    mega: { s: '<path d="M4 9.8v4.4h3l7.6 4.4V5.4L7 9.8z"/>', p: '<path d="M4 9.8v4.4h3l7.6 4.4V5.4L7 9.8z"/><path d="M7 14.2l1.2 4.8h2.2M18 9.4a3.4 3.4 0 010 5.2"/>' },
    plane: { s: '<path d="M20.6 3.4L3.4 10.6l6.8 3.2 3.2 6.8z"/>', p: '<path d="M20.6 3.4L3.4 10.6l6.8 3.2 3.2 6.8z"/><path d="M10.2 13.8l10.4-10.4"/>' },
    in: { s: '<path d="M4 13.8h4.2l1.4 2.4h4.8l1.4-2.4H20V18a2 2 0 01-2 2H6a2 2 0 01-2-2z"/>', p: '<path d="M4 13.8h4.2l1.4 2.4h4.8l1.4-2.4H20M4 13.8V18a2 2 0 002 2h12a2 2 0 002-2v-4.2M12 3.6v7.8M8.6 8l3.4 3.4L15.4 8"/>' },
    out: { s: '<rect x="3" y="5.6" width="18" height="12.8" rx="2.7"/>', p: '<rect x="3" y="5.6" width="18" height="12.8" rx="2.7"/><path d="M3 9.9h18M6.6 14.8h3.4M14.6 14.8h2.6"/>' },
    pro: { s: '<path d="M3.8 19.5v-2.2L9 12l3.4 3.4 7.8-7.8v11.9z"/>', p: '<path d="M3.8 17.3L9 12l3.4 3.4 7.8-7.8"/><path d="M15 7.6h5.2v5.2"/>' }
  };
  SR.BF_ICONS = BF_ICONS;
  SR.SfIcon = function (name, size, cls) {
    var z = size || 18, I = BF_ICONS[name] || NAV_ICONS[name] || BF_ICONS.target;
    return html`<svg class=${'ni sfi' + (cls ? ' ' + cls : '')} viewBox="0 0 24 24" width=${z} height=${z} fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none" dangerouslySetInnerHTML=${{ __html: '<g class="ni-s">' + I.s + '</g><g class="ni-p">' + I.p + '</g>' }}></svg>`;
  };
  /* one tile for any battlefront (business area or client): neutral glass square, duotone icon */
  SR.BfMark = function (f, size, isClient, key) {
    var z = size || 22, k = key || (isClient ? (SR.clientIcons([f])[f.id]) : SR.frontIcon(f));
    if (!BF_ICONS[k]) k = isClient ? 'briefcase' : 'target';
    return html`<span class="sr-bfm" style=${'--cc:' + (f.color || '#8E96A3') + ';width:' + z + 'px;height:' + z + 'px;border-radius:' + Math.round(z / 3.2) + 'px'} aria-hidden="true">${SR.SfIcon(k, Math.round(z * 0.64))}</span>`;
  };
  /* 1106h: slide the segmented-control pill, or the underline of a tab row, to the chosen button. The first placement jumps, later ones spring. */
  SR.segInd = function (root) {
    (root || document).querySelectorAll('.hm-seg,.gl-tabs,.cp-tabs,.ntabs').forEach(function (el) {
      var b = el.querySelector('button.on');
      if (!b) { el.style.setProperty('--seg-o', '0'); return; }
      var first = !el.classList.contains('seg-live');
      if (first) el.classList.add('seg-nt');
      el.style.setProperty('--seg-x', b.offsetLeft + 'px');
      el.style.setProperty('--seg-y', (b.offsetTop + b.offsetHeight - 2) + 'px');
      el.style.setProperty('--seg-w', b.offsetWidth + 'px');
      el.style.setProperty('--seg-o', '1');
      if (first) { el.classList.add('seg-live'); requestAnimationFrame(function () { requestAnimationFrame(function () { el.classList.remove('seg-nt'); }); }); }
    });
  };
  /* ref for a tab row: runs after every render, so the line follows the chosen tab */
  SR.segRef = function (el) { if (el && el.parentNode) SR.segInd(el.parentNode); };
  if (!SR._segRs) { SR._segRs = 1; window.addEventListener('resize', function () { SR.segInd(); }); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { SR.segInd(); }); }
  SR.Icon = function (name, size) {
    var z = size || 16;
    return html`<svg viewBox="0 0 24 24" width=${z} height=${z} fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" style="flex:none" dangerouslySetInnerHTML=${{ __html: ICONS[name] || ICONS.list }}></svg>`;
  };

  /* simple pill button */
  SR.Pill = function (p) {
    return html`<button type="button" onClick=${p.onClick} aria-pressed=${p.on ? 'true' : 'false'}
      style=${'min-height:34px;padding:0 13px;border-radius:17px;font-family:inherit;font-size:13px;font-weight:600;cursor:pointer;'
      + (p.on ? 'background:var(--accentBg);color:var(--accent);border:1px solid var(--accent)' : 'background:transparent;color:var(--muted);border:1px solid var(--border)')}>${p.children}</button>`;
  };

  /* person avatar */
  SR.Avatar = function (owner, size) {
    var init = owner ? owner[0] : '–', z = size || 26;
    var PAL = [['#DCE7F7', '#24487A'], ['#F5E6C8', '#7A5200'], ['#DDF1E4', '#1E6B3A'], ['#F3DDF0', '#7A2A6E'], ['#FADDDD', '#8A2B2B'], ['#DDEFF3', '#1F5F6E']];
    var ix = owner ? (owner.charCodeAt(0) + owner.length) % 6 : -1;
    var st = ix < 0 ? 'background:var(--line);color:var(--muted)' : 'background:' + PAL[ix][0] + ';color:' + PAL[ix][1];
    var pf = owner && SR.PROFILES && SR.PROFILES[owner];
    var tip = owner ? [owner, SR.statusLine ? SR.statusLine(owner) : ''].filter(Boolean).join(' · ') : '';
    if (pf && pf.avatar) return html`<img alt=${owner} title=${tip} src=${pf.avatar} style=${'width:' + z + 'px;height:' + z + 'px;border-radius:50%;flex:none;object-fit:cover'} />`;
    if (pf && pf.color) st = 'background:' + pf.color + ';color:#fff';
    return html`<span aria-label=${'Owner ' + (owner || 'unassigned')} title=${tip || null}
      style=${'width:' + z + 'px;height:' + z + 'px;border-radius:50%;flex:none;font-size:' + Math.round(z * 0.46) + 'px;font-weight:700;display:flex;align-items:center;justify-content:center;' + st}>${init}</span>`;
  };

  /* next-due text for recurring tasks */
  SR.dueText = function (t) {
    if (!t.date) return '';
    if (t.date < SR.TODAY) return SR.isRec(t) ? 'Due today' : 'Overdue ' + SR.fmtDay(t.date);
    if (t.date === SR.TODAY) return 'Due today';
    return 'Due ' + new Date(t.date + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  };

  /* a single task row: same markup as the Local SEO platform */
  SR.TaskRow = function (p) {
    var t = p.task, sel = p.selected;
    var late = t.deadline && t.deadline < SR.TODAY && !t.done;
    var meta = [];
    if (p.showClient && !p.hideChip) meta.push(html`<span key="c" class="chip"><span style=${'width:8px;height:8px;border-radius:3px;background:' + p.clientColor}></span>${p.clientName}</span>`);
    /* 1109h: no repeat chip and no overdue marks on task rows */
    if ((t.est || t.spent) && !t.done) meta.push(html`<span key="e" class="chip">${t.spent ? SR.dur(t.spent) + ' / ' : ''}${SR.dur(SR.estOf(t))}${t.slots && t.slots.length > 1 ? ' · ' + t.slots.length + ' chunks' : ''}</span>`);
    var bk = SR.blockers ? SR.blockers(t) : [];
    if (bk.length && !t.done) meta.push(html`<span key="b" class="chip" style="color:var(--red);font-weight:600" title=${'Waiting for: ' + bk[0].name}>Blocked · ${bk.length}</span>`);
    if (t.comments && t.comments.length) meta.push(html`<span key="cm" class="chip">${t.comments.length} comment${t.comments.length > 1 ? 's' : ''}</span>`);
    if (t.subs && t.subs.length) meta.push(html`<span key="s" class="chip">${t.subs.filter(function (s) { return s.done; }).length}/${t.subs.length} subitems</span>`);
    if (false) meta.push(html`<span key="r" class="chip" title=${'Carried over from ' + SR.fmtDeadline(t.was || t.date)} style="color:var(--muted)">\u21BB ${t.rolled}d</span>`);
    if (t.deadline && p.showClient && !late) meta.push(html`<span key="d" class="chip" style=${'font-weight:600;color:' + (t.deadline === SR.TODAY || t.deadline === SR.addDays(SR.TODAY, 1) ? 'var(--gold)' : 'var(--muted)')}>Deadline ${SR.fmtDeadline(t.deadline)}</span>`);
    var cls = 'task' + (t.done ? ' fin' : '') + (p.active ? ' sel' : '') + (p.just ? ' just' : '') + (sel ? ' picked' : '') + (p.rail ? ' fr' : '');
    var dnd = p.dnd && SR.dnd;
    var rowOver = function (e) { if (SR._drag != null && SR._drag !== t.id) e.preventDefault(); };
    return html`<div class=${cls} data-tid=${t.id} style=${p.rail ? '--fc:' + p.clientColor : null} onContextMenu=${function (e) { if (SR.taskMenu) SR.taskMenu(e, t); }}
      onDragEnter=${dnd ? rowOver : null} onDragOver=${dnd ? rowOver : null}
      onDrop=${dnd ? function (e) { e.preventDefault(); e.stopPropagation(); var id = SR._drag; SR._drag = null; if (id != null) SR.dnd.dropOnTask(id, t.id, p.dropDate, SR._dropAfter); } : null}>
      ${dnd ? html`<span class="grip" title="Drag to reorder or move" aria-hidden="true" onDragStart=${function (e) { SR._drag = t.id; var ms = sel && SR.selIds ? SR.selIds() : []; SR._dragMulti = ms.length > 1 && ms.indexOf(t.id) >= 0 ? ms : null; e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', String(t.id)); var row = e.currentTarget.closest('.task'); e.dataTransfer.setDragImage(row, 20, 20); setTimeout(function () { row.classList.add('dragging'); if (SR._dragMulti) document.querySelectorAll('.task.picked').forEach(function (r) { r.classList.add('dragging'); }); }, 0); } catch (x) {} }} onDragEnd=${function (e) { SR._drag = null; SR._dragMulti = null; document.querySelectorAll('.task.dragging').forEach(function (r) { r.classList.remove('dragging'); }); }}>⋮⋮</span>` : null}
      <button type="button" class=${'cb' + (t.done ? ' done' : '')} onClick=${function () { p.onToggle(t.id); }} aria-pressed=${t.done ? 'true' : 'false'} aria-label=${(t.done ? 'Mark not done: ' : 'Mark done: ') + t.name}><span>${t.done ? html`<i class="ck">✓</i>` : ''}</span></button>
      <button type="button" class="tx" onClick=${function () { p.onOpen(t.id); }} aria-expanded=${p.active ? 'true' : 'false'}>
        ${p.num ? html`<span class="id">${p.num}</span>` : null}
        <span class="t"><span><span class="tt" title=${t.name}>${t.name}</span></span>${meta.length ? html`<span class="m">${meta}</span>` : null}</span>
      </button>
      ${t.how && t.how.length ? html`<button type="button" class="pill hw" onClick=${function () { p.onOpen(t.id, true); }} aria-label=${'How to: ' + t.name}>How</button>` : null}
      ${p.rail ? html`<span class="fname" title=${p.clientName}>${p.clientName}</span>` : null}
      ${p.showClient || p.showOwner || (t.owner && t.owner !== (SR.ME ? SR.ME.username : '')) ? SR.Avatar(t.owner, 22) : null}
      <button type="button" class="pick" onClick=${function () { p.onSelect(t.id); }} aria-pressed=${sel ? 'true' : 'false'} aria-label="Select task">✓</button>
    </div>`;
  };

  /* group tasks by day; completed sink to the bottom of each day (settling ones wait for their animation) */
  SR.groupByDay = function (tasks, settling, noOver) {
    var g = {}, keys = [], tm = SR.addDays(SR.TODAY, 1), st = settling || {};
    var fin = function (t) { return t.done && !st[t.id]; };
    tasks.forEach(function (t) {
      var d = SR.dueDay(t) || '9999';
      var k = d <= SR.TODAY ? '1' : d === tm ? '2' : '3' + d;
      var label = k === '0' ? 'Overdue' : k === '1' ? 'Today · ' + new Date(SR.TODAY + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : k === '2' ? 'Tomorrow · ' + new Date(tm + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' }) : d === '9999' ? 'No date' : new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { weekday: 'long', day: 'numeric', month: 'short' });
      if (!g[k]) { g[k] = { label: label, danger: k === '0', items: [], open: 0, date: k === '0' ? null : k === '1' ? SR.TODAY : k === '2' ? tm : d === '9999' ? '' : d }; keys.push(k); }
      g[k].items.push(t); if (!t.done) g[k].open++;
    });
    keys.sort();
    return keys.map(function (k) { var x = g[k]; x.items.sort(function (a, b) { return (fin(a) ? 1 : 0) - (fin(b) ? 1 : 0); }); return x; });
  };

  /* 1110e: Mission Report (1110d, emojis and bold title 1110e). The small copy button next to "N open" on Home's Today group copies a report of the tasks
     listed for today: done = missions eliminated, open = failed (subitems listed under their task, not counted),
     accuracy, Flawless Day and Momentum (days in a row above 85%). Each copy saves that day's accuracy in
     SR.uiprefs.mreport[person][date]; the streak counts those, and a weekend day with no report does not break it. */
  SR.copyText = function (txt, htm) {
    var old = function () { var ta = document.createElement('textarea'); ta.value = txt; ta.style.cssText = 'position:fixed;top:-1000px;opacity:0'; document.body.appendChild(ta); ta.select(); try { document.execCommand('copy'); } catch (e) {} document.body.removeChild(ta); };
    var plain = function () { return navigator.clipboard.writeText(txt).catch(old); };
    try {
      /* rich copy too, so the bold title stays bold when pasted into Slack, Docs or Gmail */
      if (htm && window.ClipboardItem && navigator.clipboard && navigator.clipboard.write) return navigator.clipboard.write([new ClipboardItem({ 'text/plain': new Blob([txt], { type: 'text/plain' }), 'text/html': new Blob([htm], { type: 'text/html' }) })]).catch(plain);
      if (navigator.clipboard && navigator.clipboard.writeText) return plain();
    } catch (e) {}
    old(); return Promise.resolve();
  };
  SR.missionReport = function (tasks, person) {
    var T = SR.TODAY, d = new Date(T + 'T12:00:00'), mon = d.toLocaleDateString('en-US', { month: 'short' });
    var head = 'Mission Report ' + d.toLocaleDateString('en-US', { weekday: 'long' }) + ' ' + mon + (mon === 'May' ? '' : '.') + ' ' + d.getDate();
    var done = 0, failed = 0, lines = [];
    tasks.forEach(function (t) {
      if (t.done) done++; else failed++;
      lines.push((t.done ? '✅ ' : '❌ ') + String(t.name || 'Untitled').trim());
      (t.subs || []).forEach(function (s) { lines.push('      ' + (s.done ? '✅ ' : '❌ ') + '[Sub] ' + String(s.name || '').trim()); });
    });
    /* 1110n: habits set to show in the report (due today, or a weekly/monthly one done today or failed at its end) count like missions */
    var hab = SR.habit && person ? SR.habit.reportItems(person) : [], hDone = 0;
    if (hab.length) { lines.push(''); lines.push('Habits'); hab.forEach(function (h) { if (h.done) { done++; hDone++; } else failed++; lines.push((h.done ? '✅ ' : '❌ ') + String(h.name || '').trim()); }); }
    var total = done + failed, acc = total ? Math.round(done / total * 10000) / 100 : 0;
    var R = Object.assign({}, SR.uiprefs.mreport || {}), mine = Object.assign({}, R[person || 'me'] || {});
    mine[T] = acc; R[person || 'me'] = mine; SR.uiprefs.mreport = R;
    var streak = 0;
    for (var i = 0; i < 730; i++) {
      var day = SR.addDays(T, -i), v = mine[day];
      if (v == null) { var wd = new Date(day + 'T12:00:00').getDay(); if (wd === 0 || wd === 6) continue; break; }
      if (v > 85) streak++; else break;
    }
    var rest = lines.join('\n') + '\n\nMissions eliminated: ' + done + '\nMissions failed: ' + failed + (hab.length ? '\nHabits kept: ' + hDone + ' of ' + hab.length : '') + (SR.habit && SR.habit.raceLine && person && SR.habit.raceLine(person) ? '\n' + SR.habit.raceLine(person) : '') +
      '\n\nAccuracy (missions eliminated / total missions x 100): ' + acc.toFixed(2) + '%' +
      '\n\nFlawless Day (100 % acc.): ' + (total && done === total ? 'Yes' : 'No') +
      '\n\nMomentum Counter (>85% accuracy): ' + streak + ' DAY' + (streak === 1 ? '' : 'S');
    /* 1110r: plan for tomorrow: my tasks dated for the next day (open ones, plus repeating ones I ticked whose next date is that day).
       Friday or Saturday with nothing on the weekend plans Monday. Left out when there is nothing planned. */
    var all = SR._tasks || [], who = person || '';
    var planOf = function (day) { return all.filter(function (t) { return t.owner === who && !t.milestone && !SR.routPaused(t) && ((!t.done && SR.dueDay(t) === day) || (t.done && t.next === day)); }); };
    var pd = SR.addDays(T, 1), pl = planOf(pd);
    while (!pl.length && [0, 6].indexOf(new Date(pd + 'T12:00:00').getDay()) > -1) { pd = SR.addDays(pd, 1); pl = planOf(pd); }
    var pdd = new Date(pd + 'T12:00:00'), pmon = pdd.toLocaleDateString('en-US', { month: 'short' });
    var planHead = pl.length ? 'Plan for ' + (pd === SR.addDays(T, 1) ? 'tomorrow, ' : '') + pdd.toLocaleDateString('en-US', { weekday: 'long' }) + ' ' + pmon + (pmon === 'May' ? '' : '.') + ' ' + pdd.getDate() : '';
    var bfOf = function (t) { if (!t.clientId) return ''; var c = SR.clientById(SR._clients || [], t.clientId); return c && c.name ? c.name + ' - ' : ''; };
    var planBody = pl.map(function (t) { return '• ' + bfOf(t) + String(t.name || 'Untitled').trim() + (t.subs || []).filter(function (x) { return !x.done; }).map(function (x) { return '\n      ◦ ' + String(x.name || '').trim(); }).join(''); }).join('\n');
    /* plain text without marks; rich copy: real bold title for Slack, Docs, Gmail */
    var esc = function (x) { return x.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;'); };
    var br = function (x) { return esc(x).replace(/\n/g, '<br>').replace(/ {2}/g, '&nbsp; '); };
    var htm = '<b>' + esc(head) + '</b><br><br>' + br(rest) + (planHead ? '<br><br><b>' + esc(planHead) + '</b><br>' + br(planBody) : '');
    return { text: head + '\n\n' + rest + (planHead ? '\n\n' + planHead + '\n' + planBody : ''), html: htm, plan: pl.length, done: done, failed: failed, acc: acc, streak: streak, total: total };
  };
  var MrBtn = function (p) {
    var s = React.useState(false), ok = s[0], setOk = s[1];
    var go = function () {
      var list = p.items || [];
      if (!list.length && !(SR.habit && SR.habit.reportItems(p.person).length)) { if (SR.toast) SR.toast('No missions for you today to report'); return; }
      var r = SR.missionReport(list, p.person);
      SR.copyText(r.text, r.html).then(function () { setOk(true); setTimeout(function () { setOk(false); }, 1600);
        if (SR.toast) SR.toast('Mission report copied · ' + r.acc.toFixed(2) + '% · ' + r.streak + ' day' + (r.streak === 1 ? '' : 's') + ' streak' + (r.plan ? ' · plan of ' + r.plan : '')); });
    };
    return html`<button type="button" class=${'mr-btn' + (ok ? ' ok' : '')} title="Copy today's mission report" aria-label="Copy today's mission report" onClick=${go}><span class="ic-sw" aria-hidden="true"><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="8" y="3.5" width="8" height="3.5" rx="1.2"/><path d="M8 5.2H6.5A1.5 1.5 0 0 0 5 6.7v12.8A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V6.7a1.5 1.5 0 0 0-1.5-1.5H16"/><path d="M8.5 12h7M8.5 15.5h5"/></svg><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span><span>Report</span></button>`;
  };

  /* task list (Home) */
  SR.TaskList = function (p) {
    var rf = React.useRef(null); SR.useFlip(rf, '.task[data-tid]', 'data-tid');
    var bk = React.useState(false), bulkOn = bk[0], setBulkOn = bk[1];
    var sel = p.selected, just = p.just || {};
    var cl = React.useState({}), colp = cl[0], setColp = cl[1];
    var rail = !p.lockFront;
    var fids = SR.fronts(p.clients || []).map(function (c) { return c.id; }), frank = function (t) { var i = fids.indexOf(t.clientId); return i < 0 ? 999 : i; };
    var row = function (t, g) {
      var c = SR.clientById(p.clients, t.clientId);
      return html`<${SR.TaskRow} key=${t.id} task=${t} selected=${!!sel[t.id]} active=${p.openId === t.id} just=${!!just[t.id]} showClient=${true} hideChip=${rail} rail=${rail} clientColor=${c.color} clientName=${c.name}
        dnd=${!!p.dnd} dropDate=${g ? g.date : undefined} onToggle=${p.onToggle} onOpen=${p.onOpen} onSelect=${p.onSelect} />`;
    };
    var hl = function (on) { return function (e) { if (SR._drag == null) return; var el = e.currentTarget; if (on) el.classList.add('dover'); else if (!e.relatedTarget || !el.contains(e.relatedTarget)) el.classList.remove('dover'); }; };
    var body;
    if (p.flat) {
      var fin = function (t) { return t.done && !(p.settling || {})[t.id]; };
      var items = p.tasks.slice().sort(function (a, b) { return (fin(a) ? 1 : 0) - (fin(b) ? 1 : 0) || (rail ? frank(a) - frank(b) : 0); });
      body = html`<div style="margin-top:14px">${items.map(function (t) { return row(t, null); })}</div>`;
    } else {
      var groups = SR.groupByDay(p.tasks, p.settling, p.noOver);
      if (rail) groups.forEach(function (g) { var ix = g.items.map(function (t, i) { return [t, i]; }); ix.sort(function (a, b) { return (a[0].done ? 1 : 0) - (b[0].done ? 1 : 0) || frank(a[0]) - frank(b[0]) || a[1] - b[1]; }); g.items = ix.map(function (x) { return x[0]; }); });
      body = html`<div>
        ${groups.map(function (g, gi) {
          return html`<div key=${'d' + g.date} class="dgroup" onDragOver=${p.dnd && g.date !== null ? function (e) { if (SR._drag != null) e.preventDefault(); } : null} onDragEnter=${p.dnd ? hl(true) : null} onDragLeave=${p.dnd ? hl(false) : null}
            onDrop=${p.dnd && g.date !== null ? function (e) { e.preventDefault(); e.currentTarget.classList.remove('dover'); var id = SR._drag; SR._drag = null; if (id != null) SR.dnd.dropOnDay(id, g.date); } : null}>
            <div style="display:flex;justify-content:space-between;align-items:baseline;margin-top:18px;padding-bottom:6px;border-bottom:1px solid var(--border)">
              <h3 style=${'margin:0;font-family:Inter,system-ui,sans-serif;font-size:19px;color:' + (g.danger ? 'var(--red)' : 'var(--text)')}>${g.label}</h3>
              <span class="mr-wrap"><span class="dg-open" style="font-size:12px;color:var(--muted)">${g.open} open</span>${p.report !== undefined && g.date === SR.TODAY ? html`<${MrBtn} items=${p.reportItems || []} person=${p.report} />` : null}</span></div>
            ${g.items.map(function (t) { return row(t, g); })}
          </div>`;
        })}
      </div>`;
    }
    return html`<div ref=${rf}>
      <${SR.QuickAdd} value=${p.newTask} onChange=${p.onNewTask} onAdd=${p.onAdd} front=${p.qFront} onFront=${p.onQFront} owner=${p.qOwner} onOwner=${p.onQOwner} autoOwner=${p.autoOwner} lockFront=${p.lockFront} need=${p.qNeed} clients=${p.clients} />
      ${body}
      ${p.tasks.length ? null : html`<div style="padding:16px 0;font-size:14px;color:var(--muted)">Nothing here.</div>`}
    </div>`;
  };


  /* drag lift for anything that is not a task (clients). root: the page element. o.row / o.list: selectors, both carry data-lift.
     o.can(row) = may it move, o.free = false when the list sorts itself (the gap then opens at the end of the other list),
     o.drop(id, list key, neighbour id, after). Mouse: drag the row. Touch: drag its .cl-grip, so scrolling keeps working. */
  SR.useLift = function (root, o) {
    var cb = R.useRef(o); cb.current = o;
    R.useEffect(function () {
      var el = root.current; if (!el) return;
      var st = null, raf = 0;
      var shift = function (box) { var cs = getComputedStyle(box); return cs.display === 'flex' ? parseFloat(cs.rowGap) || 0 : 0; };
      var shut = function (g) { g.classList.add('shut'); g.style.height = '0px'; g.style.marginTop = -g._sp + 'px'; setTimeout(function () { g.remove(); }, SR.calm() ? 0 : 300); };
      var part = function (list, row, after, now) {
        var G = st.gap; if (G && G._l === list && G._r === row && (!row || G._a === after)) return;
        var g = document.createElement('div'); g.className = 'drop-gap'; g._l = list; g._r = row; g._a = after; g._sp = shift(list);
        g.style.marginTop = -g._sp + 'px';
        if (row) row.parentNode.insertBefore(g, after ? row.nextSibling : row); else list.appendChild(g);
        if (now) g.style.transition = 'none'; g.offsetHeight; g.style.height = st.h + 'px'; g.style.marginTop = '0px';
        if (now) { g.offsetHeight; g.style.transition = ''; }
        if (G) shut(G); st.gap = g;
      };
      var home = function (now) { if (!st.gap || st.gap._r !== st.row) part(st.from, st.row, false, now); };
      var begin = function () {
        var r = st.row.getBoundingClientRect(), cs = getComputedStyle(st.row), lift = document.createElement('div'), copy = st.row.cloneNode(true);
        st.on = true; st.h = r.height; st.dx = st.x - r.left; st.dy = st.y - r.top; copy.removeAttribute('data-lift');
        st.gh = document.createElement('div'); st.gh.className = 'drag-gh'; lift.className = 'dg-lift ' + (cb.current.cls || ''); lift.style.borderRadius = cs.borderRadius; lift.appendChild(copy); st.gh.appendChild(lift);
        st.gh.style.width = r.width + 'px'; lift.style.transformOrigin = st.dx + 'px ' + st.dy + 'px';
        home(true); st.row.classList.add('cl-lifted'); document.body.classList.add('sr-pdragging');
        (document.querySelector('.nsb') || document.body).appendChild(st.gh); st.gh.style.transform = 'translate(' + r.left + 'px,' + r.top + 'px)'; st.gh.offsetHeight; st.gh.classList.add('up');
        var loop = function () { if (!st || !st.on) return; if (st.vy) window.scrollBy(0, st.vy); aim(); raf = requestAnimationFrame(loop); }; raf = requestAnimationFrame(loop);
      };
      var aim = function () {
        var O = cb.current, n = document.elementFromPoint(st.x, st.y), list = n && n.closest(O.list);
        if (n && n.closest('.drop-gap')) return;
        /* just under the last row still counts as the end of the list */
        if (!list && O.free) { var lr = st.from.getBoundingClientRect(); if (st.x > lr.left && st.x < lr.right && st.y >= lr.bottom - 2 && st.y < lr.bottom + st.h) { var all = Array.prototype.filter.call(st.from.querySelectorAll(O.row + '[data-lift]'), function (x) { return x !== st.row; }); if (all.length) { st.over = st.from; part(st.from, all[all.length - 1], true); return; } } }
        if (!list || !el.contains(list)) { home(); st.over = null; }
        else if (!O.free) { st.over = list; if (list === st.from) home(); else part(list, null); }
        else {
          var row = n.closest(O.row + '[data-lift]'); if (!row) return;
          var r = row.getBoundingClientRect(), aft = st.y > r.top + r.height / 2; st.over = list;
          part(list, row, aft);
        }
        el.querySelectorAll(O.list).forEach(function (l) { l.classList.toggle('over', l === st.over && l !== st.from); });
      };
      var end = function (drop) {
        var S = st, O = cb.current; if (S && S.on && drop) aim(); st = null; if (!S || !S.on) return; cancelAnimationFrame(raf);
        var swallow = function (ev) { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', swallow, true); setTimeout(function () { document.removeEventListener('click', swallow, true); }, 60);
        var G = S.gap, moved = drop && S.over && (O.free ? G._r && G._r !== S.row : S.over !== S.from), id = S.row.getAttribute('data-lift');
        el.querySelectorAll('.drop-gap').forEach(function (g) { g.remove(); }); el.querySelectorAll('.over').forEach(function (l) { l.classList.remove('over'); });
        S.row.classList.remove('cl-lifted'); document.body.classList.remove('sr-pdragging');
        if (moved && SR.quietList) SR.quietList();
        if (moved) O.drop(id, S.over.getAttribute('data-lift'), G._r ? G._r.getAttribute('data-lift') : null, !!G._a);
        if (SR.calm()) { S.gh.remove(); return; }
        requestAnimationFrame(function () {
          var row = el.querySelector(O.row + '[data-lift="' + CSS.escape(id) + '"]'), r = row && row.getBoundingClientRect(), a;
          S.gh.classList.remove('up');
          if (r && r.bottom > 0 && r.top < window.innerHeight) { row.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 220 }); a = S.gh.animate([{ transform: S.gh.style.transform }, { transform: 'translate(' + r.left + 'px,' + r.top + 'px)' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }); }
          else a = S.gh.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
          a.onfinish = a.oncancel = function () { S.gh.remove(); };
        });
      };
      var down = function (e) {
        var O = cb.current; if (e.button !== 0 || st || !O.row) return;
        var row = e.target.closest(O.row), grip = e.target.closest('.cl-grip'); if (!row || !row.hasAttribute('data-lift')) return;
        if (!grip && (e.pointerType !== 'mouse' || e.target.closest('button,a,input'))) return;
        st = { row: row, from: row.closest(O.list), x: e.clientX, y: e.clientY, x0: e.clientX, y0: e.clientY, pid: e.pointerId, vy: 0 };
      };
      var move = function (e) {
        if (!st || e.pointerId !== st.pid) return;
        if (!st.on) { if (Math.abs(e.clientX - st.x0) + Math.abs(e.clientY - st.y0) < 6) return; if (cb.current.can && !cb.current.can()) { st = null; return; } begin(); }
        e.preventDefault(); st.x = e.clientX; st.y = e.clientY;
        st.gh.style.transform = 'translate(' + (st.x - st.dx) + 'px,' + (st.y - st.dy) + 'px)';
        var h = window.innerHeight; st.vy = st.y < 80 ? -Math.ceil((80 - st.y) / 4) : st.y > h - 80 ? Math.ceil((st.y - h + 80) / 4) : 0;
      };
      var up = function (e) { if (st && e.pointerId === st.pid) end(true); }, stop = function (e) { if (st && e.pointerId === st.pid) end(false); };
      var key = function (e) { if (st && st.on && e.key === 'Escape') { e.stopPropagation(); end(false); } }, noSel = function (e) { if (st) e.preventDefault(); };
      el.addEventListener('pointerdown', down); document.addEventListener('pointermove', move, true); document.addEventListener('pointerup', up, true); document.addEventListener('pointercancel', stop, true); document.addEventListener('keydown', key, true); document.addEventListener('selectstart', noSel, true);
      return function () { if (st && st.on) { st.gh.remove(); document.body.classList.remove('sr-pdragging'); } st = null; cancelAnimationFrame(raf); el.removeEventListener('pointerdown', down); document.removeEventListener('pointermove', move, true); document.removeEventListener('pointerup', up, true); document.removeEventListener('pointercancel', stop, true); document.removeEventListener('keydown', key, true); document.removeEventListener('selectstart', noSel, true); };
    }, []);
  };

  /* pointer-based task dragging: the row lifts off, the list parts where it will land, auto scroll, and it drives the same drop handlers as native drag */
  SR.pdrag = function () {
    if (SR._pdragOn) return; SR._pdragOn = true;
    var st = null, ghost = null, cur = null, raf = 0, vy = 0, gap = null;
    var ROW = '.task[data-tid]';
    /* open the gap before or after a row; row null = back where the task came from */
    var part = function (row, after) {
      if (!(row || st.row).parentNode || (gap && gap._row === row && (!row || gap._after === after))) return;
      var old = gap, g = gap = document.createElement('div'); g.className = 'drop-gap'; g._row = row; g._after = after;
      var at = row || st.row; at.parentNode.insertBefore(g, row && after ? at.nextSibling : at);
      if (old) { g.offsetHeight; old.classList.add('shut'); old.style.height = '0px'; setTimeout(function () { old.remove(); }, SR.calm() ? 0 : 300); }
      g.style.height = st.h + 'px'; g.classList.toggle('home', !row);
    };
    /* the 2 places next to the task itself are where it already is */
    var isHome = function (row, after) { var n = row; do { n = after ? n.nextElementSibling : n.previousElementSibling; } while (n && n.classList.contains('drop-gap')); return n === st.row; };
    /* let go: the row glides to where it landed, or fades when it left this list */
    var settle = function (g, id) {
      if (SR.calm()) { g.remove(); return; }
      requestAnimationFrame(function () {
        var row = Array.prototype.filter.call(document.querySelectorAll(ROW), function (n) { return n.getAttribute('data-tid') === String(id) && n.offsetHeight; })[0], r = row && row.getBoundingClientRect(), a;
        g.classList.remove('up');
        if (r && r.bottom > 0 && r.top < window.innerHeight) { row.animate([{ opacity: 0 }, { opacity: 0 }], { duration: 220 }); a = g.animate([{ transform: g.style.transform }, { transform: 'translate(' + r.left + 'px,' + r.top + 'px)' }], { duration: 220, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'forwards' }); }
        else a = g.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 160, fill: 'forwards' });
        a.onfinish = a.oncancel = function () { g.remove(); };
      });
    };
    var fire = function (type, el, e, rel) {
      if (!el) return;
      var ev; try { ev = new DragEvent(type, { bubbles: true, cancelable: true, clientX: e.clientX, clientY: e.clientY, relatedTarget: rel || null, dataTransfer: new DataTransfer() }); } catch (x) { return; }
      el.dispatchEvent(ev);
    };
    var cleanup = function () {
      if (ghost) { settle(ghost, st.id); ghost = null; }
      if (st && st.row) st.row.classList.remove('lifted');
      gap = null;
      document.querySelectorAll('.drop-gap').forEach(function (n) { n.remove(); });
      document.querySelectorAll('.task.dragging,.dgroup.dover,.wlc.dover,.tdrop').forEach(function (n) { n.classList.remove('dragging', 'dover', 'tdrop'); });
      document.body.classList.remove('sr-pdragging'); cancelAnimationFrame(raf); raf = 0; vy = 0;
      SR._drag = null; SR._dragMulti = null; SR._dropAfter = false; st = null; cur = null;
    };
    var loop = function () { if (!st || !st.on) return; if (vy) window.scrollBy(0, vy); raf = requestAnimationFrame(loop); };
    var begin = function (e) {
      st.on = true; var id = st.id;
      SR._drag = id; var ms = SR.selIds ? SR.selIds() : []; SR._dragMulti = ms.length > 1 && ms.indexOf(id) >= 0 ? ms : null;
      var r = st.row.getBoundingClientRect(); st.dx = e.clientX - r.left; st.dy = e.clientY - r.top;
      var copy = st.row.cloneNode(true), lift = document.createElement('div'); copy.removeAttribute('data-tid'); copy.classList.remove('sel', 'picked');
      ghost = document.createElement('div'); ghost.className = 'drag-gh'; lift.className = 'dg-lift'; lift.appendChild(copy); ghost.appendChild(lift);
      ghost.style.width = r.width + 'px'; ghost.style.transform = 'translate(' + r.left + 'px,' + r.top + 'px)'; lift.style.transformOrigin = st.dx + 'px ' + st.dy + 'px';
      if (SR._dragMulti) { var b = document.createElement('span'); b.textContent = SR._dragMulti.length + ' tasks'; b.style.cssText = 'position:absolute;right:10px;top:50%;transform:translateY(-50%);background:var(--accent);color:#fff;font-size:12px;font-weight:700;padding:2px 8px;border-radius:10px'; lift.appendChild(b); }
      (document.querySelector('.nsb') || document.body).appendChild(ghost); ghost.offsetHeight; ghost.classList.add('up');
      SR._noFlip = true; st.h = r.height + (parseFloat(getComputedStyle(st.row).marginBottom) || 0);
      part(null); st.row.classList.add('lifted'); if (SR._dragMulti) document.querySelectorAll('.task.picked').forEach(function (n) { n.classList.add('dragging'); });
      document.body.classList.add('sr-pdragging');
      raf = requestAnimationFrame(loop);
    };
    document.addEventListener('pointerdown', function (e) {
      if (e.button !== 0 || st) return;
      var row = e.target.closest && e.target.closest('.task[data-tid]'); if (!row || !row.querySelector('.grip')) return;
      var onGrip = !!e.target.closest('.grip');
      if (!onGrip && (e.pointerType !== 'mouse' || e.target.closest('.cb,input,select,textarea,a,.chip'))) return;
      st = { id: Number(row.getAttribute('data-tid')), row: row, x: e.clientX, y: e.clientY, on: false, pid: e.pointerId };
      if (isNaN(st.id)) st.id = row.getAttribute('data-tid');
      if (onGrip) e.preventDefault();
    }, true);
    document.addEventListener('pointermove', function (e) {
      if (!st || e.pointerId !== st.pid) return;
      if (!st.on) { if (Math.abs(e.clientX - st.x) + Math.abs(e.clientY - st.y) < 6) return; begin(e); }
      e.preventDefault();
      ghost.style.transform = 'translate(' + (e.clientX - st.dx) + 'px,' + (e.clientY - st.dy) + 'px)';
      var h = window.innerHeight; vy = e.clientY < 80 ? -Math.ceil((80 - e.clientY) / 4) : e.clientY > h - 80 ? Math.ceil((e.clientY - (h - 80)) / 4) : 0;
      var at = function (y) { var n = document.elementFromPoint(e.clientX, y); return n && (n.closest('.drop-gap') || n.closest(ROW)) || n; };
      var t = at(e.clientY), hit = function (n) { return n && (n.classList.contains('drop-gap') || (n.matches(ROW) && n.querySelector('.grip'))); };
      /* hairline between 2 rows, or a gap that is just closing: keep what we have */
      if ((!hit(t) && (hit(at(e.clientY - 4)) && hit(at(e.clientY + 4)))) || (t && t.classList.contains('drop-gap') && t !== gap)) t = cur;
      else if (t && t === gap) t = gap._row;
      else if (hit(t)) { var tr = t.getBoundingClientRect(), aft = e.clientY > tr.top + tr.height / 2; if (!SR._dragMulti && isHome(t, aft)) { part(null); t = null; } else part(t, aft); }
      else part(null);
      SR._dropAfter = !!gap._after;
      if (t !== cur) { if (cur) fire('dragleave', cur, e, t); if (t) fire('dragenter', t, e, cur); cur = t; }
      if (t) fire('dragover', t, e);
    }, true);
    var finish = function (e, drop) {
      if (!st) return; var was = st.on;
      if (was) {
        SR._noFlip = true; setTimeout(function () { SR._noFlip = false; }, 500);
        if (drop && cur) { fire('drop', cur, e); }
        else if (cur) fire('dragleave', cur, e, null);
        var swallow = function (ev) { ev.stopPropagation(); ev.preventDefault(); }; document.addEventListener('click', swallow, true); setTimeout(function () { document.removeEventListener('click', swallow, true); }, 60);
      }
      cleanup();
    };
    document.addEventListener('pointerup', function (e) { if (st && e.pointerId === st.pid) finish(e, true); }, true);
    document.addEventListener('pointercancel', function (e) { if (st) finish(e, false); }, true);
    document.addEventListener('keydown', function (e) { if (st && st.on && e.key === 'Escape') finish(e, false); }, true);
    document.addEventListener('selectstart', function (e) { if (st && st.on) e.preventDefault(); }, true);
  };
  /* phone task rows: swipe right = done, left = tomorrow. The row follows the finger and the action stretches in behind it.
     Done presses the row's own tick, Tomorrow is the same as dropping the task on that day, with its Undo */
  SR.swipe = function () {
    if (SR._swiped) return; SR._swiped = true;
    var st = null, EDGE = 24, GO = 84;
    var ease = 'cubic-bezier(.2,.8,.2,1)';
    var begin = function (e, dx) {
      var row = st.row, a = st.act = document.createElement('span'); st.on = true; st.right = dx > 0;
      st.fin = row.classList.contains('fin'); a.className = 'sw-act ' + (st.right ? 'r' : 'l'); a.setAttribute('aria-hidden', 'true');
      a.innerHTML = '<span><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="' + (st.right ? 'm5 12.5 4.5 4.5L19 7.5' : 'M5 12h13M12.5 6.5 18 12l-5.5 5.5') + '"/></svg>' + (st.right ? (st.fin ? 'Not done' : 'Done') : 'Tomorrow') + '</span>';
      row.appendChild(a); st.par = row.parentNode; st.par.style.overflowX = 'clip';
      try { row.setPointerCapture(e.pointerId); } catch (x) {}
    };
    var paint = function (dx) {
      /* past the trigger point the row gets heavier */
      var m = Math.abs(dx), x = m > GO ? GO + (m - GO) * .55 : m; st.x = dx < 0 ? -x : x;
      st.row.style.transform = 'translateX(' + st.x + 'px)'; st.act.style.width = x + 'px'; st.act.classList.toggle('go', st.go = m >= GO);
    };
    var clear = function (s) { s.act.remove(); s.row.style.transform = ''; if (s.par) s.par.style.overflowX = ''; };
    var back = function (s) {
      if (SR.calm() || !s.row.isConnected) { clear(s); return; }
      var o = { duration: 280, easing: ease }; s.act.animate([{ width: Math.abs(s.x) + 'px' }, { width: '0px' }], o).onfinish = function () { clear(s); };
      s.row.animate([{ transform: 'translateX(' + s.x + 'px)' }, { transform: 'none' }], o); s.row.style.transform = ''; s.act.style.width = '0px';
    };
    var later = function (s) {
      var id = Number(s.row.getAttribute('data-tid')), w = s.row.offsetWidth;
      var go = function () { SR.quietList(); SR.fold('.task[data-tid="' + id + '"]', function () { SR.dnd.dropOnDay(id, SR.addDays(SR.TODAY, 1)); }); s.x = -w; back(s); };
      if (SR.calm()) { go(); return; }
      var o = { duration: 180, easing: ease, fill: 'forwards' }; s.act.animate([{ width: Math.abs(s.x) + 'px' }, { width: w + 'px' }], o);
      s.row.animate([{ transform: 'translateX(' + s.x + 'px)' }, { transform: 'translateX(' + -w + 'px)' }], o).onfinish = function () { s.row.style.transform = 'translateX(' + -w + 'px)'; s.act.style.width = w + 'px'; this.cancel(); go(); };
    };
    var end = function (e, ok) {
      var s = st; st = null; if (!s || !s.on) return;
      var eat = function (ev) { if (ev.isTrusted) { ev.stopPropagation(); ev.preventDefault(); } }; document.addEventListener('click', eat, true); setTimeout(function () { document.removeEventListener('click', eat, true); }, 60);
      if (ok && s.go && s.row.isConnected && !s.right) { later(s); return; }
      if (ok && s.go && s.row.isConnected) s.row.querySelector('.cb').click();
      back(s);
    };
    document.addEventListener('pointerdown', function (e) {
      if (e.pointerType !== 'touch') return; if (st) { end(e, false); return; }
      if (!window.matchMedia('(max-width:860px)').matches || e.clientX < EDGE || e.clientX > window.innerWidth - EDGE) return;
      var row = e.target.closest && e.target.closest('.task[data-tid]'); if (!row || row.querySelector('.sw-act') || !row.querySelector('.cb')) return;
      st = { row: row, x0: e.clientX, y0: e.clientY, pid: e.pointerId, x: 0 };
    }, true);
    document.addEventListener('pointermove', function (e) {
      if (!st || e.pointerId !== st.pid) return; var dx = e.clientX - st.x0, dy = e.clientY - st.y0;
      if (!st.on) {
        if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { st = null; return; }
        if (Math.abs(dx) < 10 || Math.abs(dx) < Math.abs(dy) * 1.3) return;
        /* tomorrow only where a task can be moved to a day, and not when it is done */
        if (dx < 0 && (!st.row.querySelector('.grip') || st.row.classList.contains('fin'))) { st = null; return; }
        var right = dx > 0; st.x0 += right ? 10 : -10; dx = e.clientX - st.x0; begin(e, right ? 1 : -1);
      }
      paint(st.right ? Math.max(0, dx) : Math.min(0, dx));
    }, true);
    document.addEventListener('pointerup', function (e) { if (st && e.pointerId === st.pid) end(e, true); }, true);
    document.addEventListener('pointercancel', function (e) { if (st && e.pointerId === st.pid) end(e, false); }, true);
    document.addEventListener('contextmenu', function (e) { if (st && st.on) { e.preventDefault(); e.stopPropagation(); } else st = null; }, true);
  };
  /* 1107i: bulk bar for selected tasks. Frosted, the same fields as the task panel: battlefront and project, assigned, do on, deadline, repeats */
  SR.BulkBar = function (p) {
    var n = p.count; if (!n) return null;
    var REP = [{ v: '__once', l: 'Does not repeat' }, { v: 'Daily', l: 'Daily' }, { v: 'Every weekday', l: 'Every weekday' }, { v: 'Weekly', l: 'Weekly' }, { v: 'Fortnightly', l: 'Bi-weekly' }, { v: 'Monthly', l: 'Monthly' }, { v: 'Every 90 days', l: 'Every 90 days' }];
    var F = SR.Select, D = SR.DateField;
    var ic = function (d) { return html`<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`; };
    return html`<div class=${"sr-bulkwrap" + (p.dock ? " dock" : "")}><div class="sr-bulk bb" role="toolbar" aria-label="Selected tasks">
      <span class="bb-n"><b>${n}</b> selected</span>
      <button type="button" class="bb-done" onClick=${function () { p.onComplete(); }}>${ic(html`<path d="m5 12.5 4.5 4.5L19 7.5"/>`)}Complete</button>
      <span class="bb-sep"></span>
      ${F ? html`<${F} cls="bb-f" w=${260} value="" ph="Battlefront" label="Move to battlefront" options=${SR.frontOpts(p.clients)} onChange=${function (v) { p.onBulk(SR.frontVal(v)); }} />` : null}
      ${F ? html`<${F} cls="bb-f" w=${170} value="" ph="Assign" label="Assign to" options=${SR.TEAM.map(function (x) { return { v: x, l: x }; }).concat([{ v: '__none', l: 'Unassign' }])} onChange=${function (v) { p.onBulk({ owner: v === '__none' ? '' : v }); }} />` : null}
      ${D ? html`<${D} cls="bb-f" value="" ph="Do on" label="Do on" onChange=${function (v) { if (v) p.onBulk({ date: v }); }} />` : null}
      ${D ? html`<${D} cls="bb-f bb-dl" value="" ph="Deadline" label="Deadline" onChange=${function (v) { if (v) p.onBulk({ deadline: v }); }} />` : null}
      ${F ? html`<${F} cls="bb-f" w=${190} value="" ph="Repeats" label="Repeats" options=${REP} onChange=${function (v) { p.onBulk({ repeat: v === '__once' ? '' : v }); }} />` : null}
      <span class="bb-sep"></span>
      <button type="button" class="bb-ib bb-del" aria-label="Delete selected" title="Delete" onClick=${function () { p.onDelete(); }}>${ic(html`<path d="M4.5 7h15M9.5 7V5h5v2M6.5 7l1 12.5h9L17.5 7M10 11v5M14 11v5"/>`)}</button>
      <button type="button" class="bb-ib" onClick=${p.onClearSel} aria-label="Clear selection" title="Clear selection">${SR.Icon('close', 14)}</button>
    </div></div>`;
  };

  /* right-hand task panel (same layout as the Sales dashboard panel) */
  SR.TaskDrawer = function (p) {
    var t = p.task; if (!t) return null;
    var c = SR.clientById(p.clients, t.clientId);
    var subs = t.subs || [], subsDone = subs.filter(function (s) { return s.done; }).length;
    var fmtLong = function (d) { return d ? new Date(d + 'T00:00:00').toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }) : ''; };
    var status = t.done ? 'done' : (t.status || 'planned');
    var delState = R.useState(false), confirmDel = delState[0], setConfirmDel = delState[1];
    /* 1106v: click anywhere outside the panel closes it (task rows, pickers, menus and pop-ups excepted) */
    var closeRef = R.useRef(p.onClose); closeRef.current = p.onClose;
    R.useEffect(function () {
      var md = function (e) { var el = e.target; if (!el || !el.closest || !document.contains(el)) return; if (el.closest('.sr-panel,.sp-pop,.nsel-pop,.ctx,.sr-navmenu,.ob-ov,.mdl-bg,.task,.sr-bulkwrap,.toast,#toast,[role="dialog"],[role="menu"]')) return; closeRef.current(); };
      document.addEventListener('mousedown', md); return function () { document.removeEventListener('mousedown', md); };
    }, []);
    var lab = function (txt, sub) { return html`<div><div class="sr-lab">${txt}</div>${sub ? html`<div class="sr-sub" style="margin-top:4px">${sub}</div>` : null}</div>`; };
    var chip = function (txt, on, fn) { return html`<button type="button" class=${'sr-chip' + (on ? ' on' : '')} onClick=${fn}>${txt}</button>`; };
    var links = p.links || SR.taskLinks(t, c); /* 1106x: SEO tasks bring their own links and options (fixedClient, noDelete, readOnlyName, noBlocked, footExtra) */
    var freqHelp = t.repeat ? (SR.parseCad(t.repeat) ? 'Next one after you tick it: ' + SR.nextDue(t.repeat, SR.TODAY) + '.' : 'Comes back ' + t.repeat.toLowerCase() + ' once you tick it.') : 'Happens once.';
    return html`<div>
      <aside aria-label="Task details" class="sr-panel"><div class="sr-pgrip" title="Drag to resize, double-click to reset" onDoubleClick=${function () { document.documentElement.style.removeProperty("--panelw"); try { localStorage.removeItem("sr_panelw"); } catch (x) {} }} onMouseDown=${function (e) { e.preventDefault(); var x0 = e.clientX, w0 = e.currentTarget.parentNode.getBoundingClientRect().width; var mv = function (ev) { var w = Math.max(340, Math.min(window.innerWidth - 80, w0 + (x0 - ev.clientX))); document.documentElement.style.setProperty("--panelw", Math.round(w) + "px"); window.dispatchEvent(new Event("resize")); }; var up = function () { document.removeEventListener("mousemove", mv); document.removeEventListener("mouseup", up); try { localStorage.setItem("sr_panelw", document.documentElement.style.getPropertyValue("--panelw")); } catch (x) {} }; document.addEventListener("mousemove", mv); document.addEventListener("mouseup", up); }}></div>
        <div class="sr-phead tp-head">
          <span class="tp-cl">${p.fixedClient ? html`<span class="tp-fx">${p.fixedClient}</span>` : SR.Select ? html`<${SR.Select} value=${t.clientId || ''} w=${260} label="Client" ph="Choose a battlefront" options=${SR.fronts(p.clients).map(function (cl) { return { v: cl.id, l: cl.name }; })} onChange=${function (v) { p.onPatch(t.id, { clientId: v }); }} />` : c.name}${p.onOpenClient && t.clientId ? html`<button type="button" class="tp-oc" title="Open in client" aria-label="Open in client" onClick=${function () { p.onOpenClient(t.clientId); }}>↗</button>` : null}</span>
          ${p.noDelete ? html`<span style="flex:1"></span>` : html`<button type="button" class="sr-del" onClick=${function () { if (confirmDel) { p.onDelete(t.id); } else { setConfirmDel(true); setTimeout(function () { setConfirmDel(false); }, 3000); } }}>${confirmDel ? 'Sure?' : 'Delete'}</button>`}
          <button type="button" class="sr-x" onClick=${p.onClose} aria-label="Close">${SR.Icon('close', 18)}</button>
        </div>
        <div class="sr-pbody">
          <textarea rows=${Math.max(1, Math.ceil(t.name.length / 30))} value=${t.name} readOnly=${!!p.readOnlyName} onChange=${function (e) { p.onPatch(t.id, { name: e.target.value }); }} aria-label="Task name" class="sr-ptitle"></textarea>

          <div class="tp-props">
            <div class="tp-r"><span class="tp-k">Assigned</span><div class="sr-owners">${SR.TEAM.map(function (o) { return html`<button key=${o} type="button" title="Click again to unassign" class=${'sr-owner' + (t.owner === o ? ' on' : '')} onClick=${function () { p.onPatch(t.id, { owner: t.owner === o ? '' : o }); }}>${SR.Avatar ? SR.Avatar(o, 16) : null}${o}</button>`; })}</div></div>
            <div class="tp-r"><span class="tp-k">Do on</span>${SR.DateField ? html`<${SR.DateField} value=${t.date || ''} ph="Unscheduled" label="Do on" onChange=${function (v) { p.onPatch(t.id, { date: v }); }} />` : html`<input type="date" class="sr-datein" value=${t.date || ''} onChange=${function (e) { p.onPatch(t.id, { date: e.target.value }); }} />`}${t.date ? html`<a class="tp-gc" href=${SR.gcalLink(t, c.name)} target="_blank" rel="noopener" title="Add to Google Calendar">Calendar ↗</a>` : null}</div>
            <div class=${'tp-r' + (t.deadline && t.deadline < SR.TODAY && !t.done ? ' late' : '')}><span class="tp-k">Deadline</span>${SR.DateField ? html`<${SR.DateField} value=${t.deadline || ''} ph="No deadline" label="Deadline" onChange=${function (v) { p.onPatch(t.id, { deadline: v }); }} />` : html`<input type="date" class="sr-datein" value=${t.deadline || ''} onChange=${function (e) { p.onPatch(t.id, { deadline: e.target.value }); }} />`}</div>
            ${t.milestone ? null : html`<div class="tp-r top"><span class="tp-k">Repeats</span><div class="tp-v"><${SR.CadPick} value=${t.repeat || ''} onChange=${function (v) { var pt = { repeat: v }; if (SR.parseCad(v)) { var f = SR.cadFirst(v, t.date && t.date > SR.TODAY ? t.date : SR.TODAY); if (!t.date || t.date < SR.TODAY || f !== t.date) pt.date = f; } p.onPatch(t.id, pt); }} />${t.repeat ? html`<small>${freqHelp}</small>` : null}</div></div>`}
            ${p.noBlocked ? null : html`<div class="tp-r top"><span class="tp-k">Blocked by</span><div class="tp-v">
              ${(t.blockedBy || []).map(function (b) { var bt = (p.allTasks || []).filter(function (x) { return x.id === b; })[0]; if (!bt) return null; return html`<div key=${b} class="sr-blk"><span class=${bt.done ? 'ok' : ''}>${bt.done ? '✓ ' : ''}${bt.name}</span><button type="button" aria-label="Remove" onClick=${function () { p.onPatch(t.id, { blockedBy: (t.blockedBy || []).filter(function (x) { return x !== b; }) }); }}>×</button></div>`; })}
              ${(function () { var cand = (p.allTasks || []).filter(function (x) { return x.id !== t.id && !x.done && x.clientId === t.clientId && (t.blockedBy || []).indexOf(x.id) < 0 && (x.blockedBy || []).indexOf(t.id) < 0; }).slice(0, 150); if (!cand.length && (t.blockedBy || []).length) return null; return SR.Select ? html`<${SR.Select} value="" ph="Nothing. Add a task" w=${300} label="Add a blocking task" options=${cand.map(function (x) { return { v: String(x.id), l: x.name }; })} onChange=${function (v) { if (+v) p.onPatch(t.id, { blockedBy: (t.blockedBy || []).concat([+v]) }); }} />` : null; })()}</div></div>`}
          </div>

          ${p.showHow && ((t.how && t.how.length) || links.length) ? html`<div class="tp-how">
            <div class="tp-hh"><span class="tp-hi">?</span><b>How to do it</b>${t.how && t.how.length ? html`<small>${t.how.length} step${t.how.length > 1 ? 's' : ''}</small>` : null}</div>
            ${t.how && t.how.length ? html`<ol class="tp-steps">${t.how.map(function (h, i) { var m = /^([^:]{2,40}):\s+(.+)$/.exec(h); return html`<li key=${i}><span class="tp-n">${i + 1}</span><span class="tp-tx">${m ? html`<b>${m[1]}</b> ${m[2]}` : h}</span></li>`; })}</ol>` : null}
            ${links.length ? html`<div class="tp-links">${links.map(function (l) { return html`<a key=${l[1]} href=${l[1]} target="_blank" rel="noopener"><span>${l[0]}</span><span aria-hidden="true">↗</span></a>`; })}</div>` : null}</div>` : null}

          <div class="sr-section"><div class="tp-sh"><span class="sr-lab">Subitems</span><span class="sr-sub">${subs.length ? subsDone + ' of ' + subs.length + ' done' : ''}</span></div>
            <div class="tp-subs">
            ${subs.map(function (s, i) {
              return html`<div key=${i} class=${'sr-subrow' + (s.done ? ' done' : '')}><button type="button" class=${'cb sm' + (s.done ? ' done' : '')} onClick=${function () { if (!s.done) SR.playTick(); p.onToggleSub(t.id, i); }} aria-label=${s.name}><span>${s.done ? '✓' : ''}</span></button><span class="tp-sn">${s.name}</span><button type="button" class="tp-sx" title="Delete subitem" aria-label=${'Delete subitem ' + s.name} onClick=${function () { p.onPatch(t.id, { subs: subs.filter(function (z, j) { return j !== i; }) }); }}>×</button></div>`;
            })}
            <label class="tp-add"><span>+</span><input type="text" placeholder="Add a subitem" value=${p.subDraft} onChange=${function (e) { p.onSubDraft(e.target.value); }} onKeyDown=${function (e) { if (e.key === 'Enter') { e.preventDefault(); p.onAddSub(t.id); } }} /></label></div></div>
        </div>
        <div class="sr-foot tp-foot">
          ${p.footExtra || null}<button type="button" class=${'tp-done' + (t.done ? ' on' : '')} onClick=${function () { p.onToggle(t.id); }}>${t.done ? 'Undo, not done yet' : html`<span aria-hidden="true">✓</span> Mark as done`}</button>
        </div>
      </aside>
    </div>`;
  };

  /* ---------- profile: username, photo, colour ---------- */
  SR.PROFILE_COLORS = ['#4C7BD9', '#D9A441', '#3FA46A', '#B25AA6', '#D26363', '#3E9BB0', '#7C6BD6', '#E07B39'];
  /* 1111b: title and status per person, shared with the team in SR.uiprefs.pinfo {name: {title, emoji, status, until}} (until = last day it shows) */
  SR.pinfo = function (n) { var all = (SR.uiprefs && SR.uiprefs.pinfo) || {}, x = n && all[n]; if (!x) return {}; var o = { title: x.title || '', roles: x.roles || [], banner: x.banner || '', bio: x.bio || '' }; if ((x.status || x.emoji) && (!x.until || x.until >= SR.TODAY)) { o.emoji = x.emoji || ''; o.status = x.status || ''; } return o; };
  SR.setPinfo = function (n, o, old) { var all = Object.assign({}, (SR.uiprefs && SR.uiprefs.pinfo) || {}); var prev = all[n] || (old && all[old]) || {}; if (old && old !== n) delete all[old]; all[n] = Object.assign({}, prev, o); SR.uiprefs.pinfo = all; };
  /* 1111d: roles, login streak, online state, People panel */
  SR.ROLE_GRID = ['#4FC1B0', '#5BBF85', '#8CBBE8', '#B48CF2', '#E0709A', '#E5C25A', '#E0954F', '#E07A6B', '#A9B4BE', '#7F8EA3', '#2F8A7C', '#3E9E66', '#4A7FB8', '#7E5CC0', '#B04A72', '#B8952E', '#B5672A', '#B4503F', '#8A8F95', '#56647A'];
  SR.ROLE_COLORS = ['#8CBBE8', '#5BBF85', '#D9A441', '#E07A6B', '#B48CF2', '#4FC1B0', '#A1A1A6'];
  SR.roles = function () { return (SR.uiprefs && SR.uiprefs.roles) || []; };
  SR.addRole = function (name) { name = (name || '').trim(); if (!name) return; var r = SR.roles(); if (r.some(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })) return; SR.uiprefs.roles = r.concat([Object.assign({ id: 'r' + Date.now().toString(36), name: name, color: SR.ROLE_COLORS[r.length % SR.ROLE_COLORS.length] }, r.length ? {} : { all: true })]); };
  SR.editRole = function (id, o) { SR.uiprefs.roles = SR.roles().map(function (x) { return x.id === id ? Object.assign({}, x, o) : x; }); };
  SR.delRole = function (id) { SR.uiprefs.roles = SR.roles().filter(function (x) { return x.id !== id; }); var all = Object.assign({}, SR.uiprefs.pinfo || {}); Object.keys(all).forEach(function (n) { if ((all[n].roles || []).indexOf(id) > -1) all[n] = Object.assign({}, all[n], { roles: all[n].roles.filter(function (r) { return r !== id; }) }); }); SR.uiprefs.pinfo = all; };
  SR.toggleRole = function (n, id) { var cur = SR.pinfo(n).roles || []; SR.setPinfo(n, { roles: cur.indexOf(id) > -1 ? cur.filter(function (r) { return r !== id; }) : cur.concat([id]) }); };
  SR.PERMS = [['Pages', [['sales', 'See Sales'], ['finance', 'See Finance'], ['clients', 'See Clients'], ['drive', 'See Drive']]], ['Clients', [['editClients', 'Onboard and edit clients'], ['billing', 'Edit billing and payments'], ['endClients', 'End clients']]], ['Tasks', [['assign', 'Assign tasks to others'], ['delTasks', 'Delete tasks']]], ['Team', [['manageRoles', 'Manage roles and members'], ['nudge', 'Nudge people']]]];
  SR.PERM_DEF = { sales: true, clients: true, drive: true, assign: true, nudge: true, finance: false, editClients: false, billing: false, endClients: false, delTasks: false, manageRoles: false };
  SR.rolePerm = function (r, k) { if (r.all) return true; return r.perms && k in r.perms ? !!r.perms[k] : !!SR.PERM_DEF[k]; };
  /* on-screen only: people with no roles (or a team with no roles yet) can do everything */
  SR.can = function (n, k) { if (!n) return true; var R = SR.rolesOf(n); if (!SR.roles().length || !R.length) return true; return R.some(function (r) { return SR.rolePerm(r, k); }); };
  /* run a roles change; undo it when it would take Manage roles away from the person making it */
  SR.roleGuard = function (fn) { var bak = { r: SR.uiprefs.roles, p: SR.uiprefs.pinfo }, me = SR._me, could = SR.can(me, 'manageRoles'); fn(); if (could && !SR.can(me, 'manageRoles')) { SR.uiprefs.roles = bak.r; SR.uiprefs.pinfo = bak.p; return false; } return true; };
  SR.rolesOf = function (n) { var mine = SR.pinfo(n).roles || []; return SR.roles().filter(function (r) { return mine.indexOf(r.id) > -1; }); };
  var wkd = function (d) { return new Date(d + 'T12:00:00').getDay(); };
  /* streak counts days with a visit; Saturday and Sunday without one do not break it */
  SR.markLogin = function (me) {
    if (!me || !SR.uiprefs) return; var L = SR.uiprefs.login || {}, x = L[me] || {}, T = SR.TODAY, now = Date.now();
    if (x.d === T && x.seen && now - x.seen < 600000) return;
    var n = x.n || 0;
    if (x.d !== T) { var ok = !!x.d && x.d < T; if (ok) for (var d = SR.addDays(x.d, 1); d < T; d = SR.addDays(d, 1)) { var w = wkd(d); if (w !== 0 && w !== 6) { ok = false; break; } } n = ok ? n + 1 : 1; }
    var o = Object.assign({}, L); o[me] = { d: T, n: n, b: Math.max(x.b || 0, n), seen: now }; SR.uiprefs.login = o;
  };
  SR.loginStreak = function (n) { var x = ((SR.uiprefs && SR.uiprefs.login) || {})[n]; if (!x || !x.d) return 0; var ok = x.d === SR.TODAY; if (!ok && x.d < SR.TODAY) { ok = true; for (var d = SR.addDays(x.d, 1); d < SR.TODAY; d = SR.addDays(d, 1)) { var w = wkd(d); if (w !== 0 && w !== 6) { ok = false; break; } } } return ok ? x.n || 0 : 0; };
  SR.onlineOf = function (n) { return (SR._online || {})[n] || ''; };
  var ago = function (ts) { if (!ts) return ''; var m = Math.round((Date.now() - ts) / 60000); return m < 2 ? 'just now' : m < 60 ? m + ' min ago' : m < 1440 ? Math.round(m / 60) + 'h ago' : m < 2880 ? 'yesterday' : Math.round(m / 1440) + ' days ago'; };
  var localTime = function (n) { var z = ((SR.uiprefs && SR.uiprefs.tzOf) || {})[n]; if (!z) return ''; try { return new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: z }).format(new Date()) + ' · ' + z.split('/').pop().replace(/_/g, ' '); } catch (x) { return ''; } };
  var dotCls = function (n) { var o = SR.onlineOf(n); return o === 'on' ? 'on' : o === 'away' ? 'aw' : 'of'; };
  var AvD = function (n, z) { return html`<span class="pp-av" style=${'width:' + z + 'px;height:' + z + 'px'}>${SR.Avatar(n, z)}<i class=${'pp-d ' + dotCls(n)}></i></span>`; };
  var subOf = function (n) { var o = SR.onlineOf(n), st = SR.pinfo(n).status; if (o && st) return st; if (o === 'away') return 'Away'; if (o) return SR.pinfo(n).bio || 'Online'; var x = ((SR.uiprefs && SR.uiprefs.login) || {})[n]; return x && x.seen ? 'Last seen ' + ago(x.seen) : 'Offline'; };
  SR.PersonCard = function (p) {
    var n = p.name, inf = SR.pinfo(n), pf = (SR.PROFILES && SR.PROFILES[n]) || {}, rl = SR.rolesOf(n), lt = localTime(n), sk = SR.loginStreak(n);
    var H = SR.habit, hs = H && H.visible ? H.visible(p.me).filter(function (h) { return H.people(h).indexOf(n) > -1 && H.dueToday(h, n); }) : [];
    var ref = R.useRef(null);
    R.useEffect(function () {
      var md = function (e) { if (ref.current && !ref.current.contains(e.target) && !(e.target.closest && e.target.closest('.pp-row'))) p.onClose(); };
      var k = function (e) { if (e.key === 'Escape') p.onClose(); };
      document.addEventListener('mousedown', md); document.addEventListener('keydown', k); return function () { document.removeEventListener('mousedown', md); document.removeEventListener('keydown', k); };
    }, []);
    var bg = inf.banner ? { backgroundImage: 'url("' + inf.banner + '")' } : { background: 'linear-gradient(135deg,' + (pf.color || (rl[0] && rl[0].color) || '#3a3a3f') + ',#1c1c1e)' };
    return html`<div ref=${ref} class="pp-card" role="dialog" aria-label=${n} style=${{ top: Math.max(12, Math.min(p.y, window.innerHeight - 420)) + 'px' }}>
      <div class="pp-bn" style=${bg}></div>
      <div class="pp-cb">
        <div class="pp-idr"><div class="pp-cav">${AvD(n, 56)}</div><div class="pp-idt"><div class="pp-cn">${n}</div>${inf.bio ? html`<div class="pp-ct">${inf.bio}</div>` : null}</div></div>
        ${inf.status ? html`<div class="pp-st"><i class=${'pp-sd ' + dotCls(n)}></i>${inf.status}</div>` : null}
        ${rl.length ? html`<div class="pp-rl">${rl.map(function (r) { return html`<span key=${r.id}><i style=${'background:' + r.color}></i>${r.name}</span>`; })}</div>` : null}
        <div class="pp-meta">${lt ? html`<div><span>Local time</span><b>${lt}</b></div>` : null}<div><span>Login streak</span><b>${sk} ${sk === 1 ? 'day' : 'days'}</b></div></div>
        ${hs.length ? html`<div class="pp-hl"><div class="pp-hh">Habits today</div>${hs.map(function (h) { var g = H.goalOf(h), v = H.val(n, h, SR.TODAY), dn = v >= g; return html`<div key=${h.id} class=${'pp-h' + (dn ? ' dn' : '')}><i class=${'pp-ck' + (dn ? ' on' : '')}></i><span>${h.name}</span><em>${dn ? 'Done' : g > 1 ? v + '/' + g : ''}</em></div>`; })}</div>` : null}
      </div></div>`;
  };
  SR.PeoplePanel = function (p) {
    var fs = R.useState(0), force = fs[1], ss = R.useState(null), sel = ss[0], setSel = ss[1];
    R.useEffect(function () { var f = function () { force(function (x) { return x + 1; }); }; window.addEventListener('sr-online', f); var iv = setInterval(f, 60000); return function () { window.removeEventListener('sr-online', f); clearInterval(iv); }; }, []);
    var team = SR.TEAM.slice(), roles = SR.roles(), on = team.filter(function (n) { return SR.onlineOf(n); }), off = team.filter(function (n) { return !SR.onlineOf(n); });
    var groups = [], used = {};
    roles.forEach(function (r) { var m = on.filter(function (n) { return !used[n] && (SR.pinfo(n).roles || []).indexOf(r.id) > -1; }); m.forEach(function (n) { used[n] = 1; }); if (m.length) groups.push({ k: r.id, t: r.name, c: r.color, m: m }); });
    var rest = on.filter(function (n) { return !used[n]; }); if (rest.length) groups.push({ k: '_on', t: roles.length ? 'Online' : 'Online', m: rest });
    if (off.length) groups.push({ k: '_off', t: 'Offline', m: off, off: true });
    var row = function (n, o) { return html`<button type="button" key=${n} class=${'pp-row' + (sel && sel.n === n ? ' sel' : '') + (o ? ' off' : '')} onClick=${function (e) { var r = e.currentTarget.getBoundingClientRect(); setSel(sel && sel.n === n ? null : { n: n, y: r.top - 20 }); }}>${AvD(n, 30)}<span class="pp-tx"><b>${n}</b><span>${subOf(n)}</span></span></button>`; };
    return html`<aside class="pp" aria-label="People">
      <div class="pp-top"><b>People</b><span>${on.length} online</span><button type="button" class="pp-x" aria-label="Close people" onClick=${p.onClose}>${SR.Icon('close', 12)}</button></div>
      <div class="pp-list">${groups.map(function (g) { return html`<div key=${g.k}><div class="pp-g">${g.c ? html`<i style=${'background:' + g.c}></i>` : null}${g.t} · ${g.m.length}</div>${g.m.map(function (n) { return row(n, g.off); })}</div>`; })}</div>
      ${sel ? html`<${SR.PersonCard} key=${sel.n} name=${sel.n} y=${sel.y} me=${p.me} onClose=${function () { setSel(null); }} />` : null}
    </aside>`;
  };
  SR.statusLine = function (n) { var x = SR.pinfo(n); return ((x.emoji ? x.emoji + ' ' : '') + (x.status || '')).trim(); };
  var EMOJI = ['🎯', '🔥', '🚀', '💪', '🧠', '📞', '💼', '📈', '✍️', '🎧', '☕', '🏋️', '✈️', '🏖️', '🤒', '🍽️', '📚', '🧘', '🏆', '⚡', '🛠️', '📅', '🌙', '😎'];
  /* 1111c: every emoji, loaded once from emojibase (jsdelivr) when the picker opens; the short list above is the fallback */
  var EGR = [[0, '😀', 'Smileys'], [1, '👋', 'People'], [3, '🐻', 'Animals and nature'], [4, '🍔', 'Food and drink'], [5, '✈️', 'Travel and places'], [6, '⚽', 'Activities'], [7, '💡', 'Objects'], [8, '🔣', 'Symbols'], [9, '🏳️', 'Flags']];
  SR.emojiData = function () {
    if (SR._emo) return Promise.resolve(SR._emo);
    if (!SR._emoP) SR._emoP = fetch('https://cdn.jsdelivr.net/npm/emojibase-data@16/en/compact.json').then(function (r) { return r.json(); }).then(function (d) {
      SR._emo = d.filter(function (x) { return x.group != null && x.group !== 2 && x.unicode; }).sort(function (a, b) { return (a.order || 0) - (b.order || 0); }).map(function (x) { return { e: x.unicode, g: x.group, k: (x.label + ' ' + (x.tags || []).join(' ')).toLowerCase() }; });
      return SR._emo;
    }, function () { SR._emoP = null; return null; });
    return SR._emoP;
  };
  var EmojiPick = function (p) {
    var ds = R.useState(SR._emo || null), data = ds[0], setData = ds[1], qs = R.useState(''), q = qs[0], setQ = qs[1], gs = R.useState(0), grp = gs[0], setGrp = gs[1];
    var gridRef = R.useRef(null), inRef = R.useRef(null);
    R.useEffect(function () { if (!data) SR.emojiData().then(function (d) { if (d) setData(d); }); setTimeout(function () { if (inRef.current) inRef.current.focus(); }, 30); }, []);
    var list = !data ? EMOJI.map(function (e) { return { e: e, g: 0 }; }) : q.trim() ? data.filter(function (x) { return q.trim().toLowerCase().split(/\s+/).every(function (w) { return x.k.indexOf(w) > -1; }); }).slice(0, 400) : data.filter(function (x) { return x.g === grp; });
    return html`<div class="pf2-ep">
      <input ref=${inRef} class="pf2-in pf2-es" placeholder="Search emoji" value=${q} onInput=${function (e) { setQ(e.target.value); if (gridRef.current) gridRef.current.scrollTop = 0; }} />
      ${data && !q.trim() ? html`<div class="pf2-et">${EGR.map(function (g) { return html`<button key=${g[0]} type="button" title=${g[2]} aria-label=${g[2]} class=${grp === g[0] ? 'on' : ''} onClick=${function () { setGrp(g[0]); if (gridRef.current) gridRef.current.scrollTop = 0; }}>${g[1]}</button>`; })}</div>` : null}
      <div class="pf2-eg" ref=${gridRef}>${list.length ? list.map(function (x) { return html`<button key=${x.e} type="button" class=${p.value === x.e ? 'on' : ''} onClick=${function () { p.onPick(x.e); }}>${x.e}</button>`; }) : html`<div class="pf2-e0">No emoji found</div>`}</div>
      ${p.value ? html`<button type="button" class="pf2-ex" onClick=${function () { p.onPick(''); }}>No emoji</button>` : null}
    </div>`;
  };
  SR.ProfileForm = function (p) {
    var pf = p.profile || {}, inf = (SR.uiprefs && SR.uiprefs.pinfo && pf.username && SR.uiprefs.pinfo[pf.username]) || {};
    var st = R.useState({ username: pf.username || '', avatar: pf.avatar || '', color: pf.color || SR.PROFILE_COLORS[0], claimed: '', title: inf.title || '', banner: inf.banner || '', bio: inf.bio || '', roles: inf.roles || [], emoji: inf.emoji || '', status: inf.status || '', clr: inf.until ? (inf.until === SR.TODAY ? 'today' : 'week') : 'never' }), v = st[0], setV = st[1];
    var es = R.useState(''), err = es[0], setErr = es[1], bs = R.useState(false), busy = bs[0], setBusy = bs[1];
    var bnRef = R.useRef(null), fileRef = R.useRef(null), emRef = R.useRef(null), eo = R.useState(false), emOpen = eo[0], setEmOpen = eo[1];
    var set = function (k, x) { var o = Object.assign({}, v); o[k] = x; setV(o); };
    var pick = function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return; var r = new FileReader();
      r.onload = function () { var im = new Image(); im.onload = function () { var c = document.createElement('canvas'), z = 160, m = Math.min(im.width, im.height), cx = c.getContext('2d'); c.width = c.height = z; cx.drawImage(im, (im.width - m) / 2, (im.height - m) / 2, m, m, 0, 0, z, z); set('avatar', c.toDataURL('image/jpeg', 0.85)); }; im.src = String(r.result); };
      r.readAsDataURL(f); e.target.value = '';
    };
    var pickBn = function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return; var r = new FileReader();
      r.onload = function () { var im = new Image(); im.onload = function () { var c = document.createElement('canvas'), W = 720, Hh = 240, sc = Math.max(W / im.width, Hh / im.height), w = im.width * sc, h = im.height * sc; c.width = W; c.height = Hh; c.getContext('2d').drawImage(im, (W - w) / 2, (Hh - h) / 2, w, h); set('banner', c.toDataURL('image/jpeg', 0.72)); }; im.src = r.result; };
      r.readAsDataURL(f); e.target.value = '';
    };
    var save = function (e) {
      e.preventDefault(); var n = v.username.trim();
      if (!/^[A-Za-z0-9_]{2,20}$/.test(n)) { setErr('Name: 2 to 20 letters, numbers or underscores.'); return; }
      setBusy(true); setErr('');
      var until = !(v.status.trim() || v.emoji) || v.clr === 'never' ? '' : v.clr === 'today' ? SR.TODAY : SR.addDays(SR.TODAY, 6);
      try { SR.setPinfo(n, { banner: v.banner || '', bio: v.bio.trim(), emoji: v.emoji, status: v.status.trim(), until: until }, pf.username); } catch (x) {}
      p.onSave({ username: n, avatar: v.avatar, color: v.color, claimed: v.claimed || '' }).then(function () { setBusy(false); }, function (x) { setBusy(false); setErr(/duplicate|unique/i.test(x.message || '') ? 'That name is taken.' : (x.message || 'Could not save.')); });
    };
    var initial = (v.username || '?')[0].toUpperCase();
    var myRoles = SR.rolesOf(pf.username || v.username);
    var smile = html`<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M8.5 14.2c.9 1.2 2.1 1.8 3.5 1.8s2.6-.6 3.5-1.8"/><path d="M9 9.8h.01M15 9.8h.01" stroke-width="2.4"/></svg>`;
    /* 1111g: header card (cover, photo, name, roles), then About and Status groups */
    return html`<form class="pf2 pf4" onSubmit=${save}>
      <div class="pf4-card">
        <div class="pf2-bn pf4-bn" style=${v.banner ? { backgroundImage: 'url("' + v.banner + '")' } : { background: 'linear-gradient(135deg,' + v.color + ',#1c1c1e)' }}>
          <button type="button" class="pf2-bnb" onClick=${function () { bnRef.current && bnRef.current.click(); }}>${v.banner ? 'Change cover' : 'Add cover'}</button>
          ${v.banner ? html`<button type="button" class="pf2-bnb" onClick=${function () { set('banner', ''); }}>Remove</button>` : null}
          <input ref=${bnRef} type="file" accept="image/*" style="display:none" onChange=${pickBn} /></div>
        <div class="pf4-id">
          <div class="pf3-avw"><button type="button" class="pf-av pf2-av pf3-av" onClick=${function () { fileRef.current && fileRef.current.click(); }} aria-label="Choose a profile photo" style=${'background:' + v.color}>${v.avatar ? html`<img alt="" src=${v.avatar} />` : html`<span>${initial}</span>`}<i>Change</i></button>
            ${v.avatar ? html`<button type="button" class="pf3-rm" title="Remove photo" aria-label="Remove photo" onClick=${function () { set('avatar', ''); }}>×</button>` : null}
            <input ref=${fileRef} type="file" accept="image/*" style="display:none" onChange=${pick} /></div>
          <div class="pf4-nm"><b>${v.username || 'Your name'}</b>${myRoles.length ? html`<span class="pp-rl pf4-rl">${myRoles.map(function (r) { return html`<span key=${r.id}><i style=${'background:' + r.color}></i>${r.name}</span>`; })}</span>` : null}</div>
        </div>
      </div>
      <section class="st-g"><h3>About you</h3><div class="st-grp">
        <div class="st-row"><div class="st-t"><b>Name</b></div><div class="st-c"><input class="pf2-in pf4-in" placeholder="Matt" maxlength="20" value=${v.username} onInput=${function (e) { set('username', e.target.value); }} /></div></div>
        <div class="pf4-bio"><textarea rows="3" maxlength="240" placeholder="Bio: a few lines about you" value=${v.bio} onInput=${function (e) { set('bio', e.target.value); }}></textarea><em>${v.bio.length}/240</em></div>
      </div></section>
      <section class="st-g"><h3>Status</h3><div class="st-grp"><div class="pf4-st">
        <button type="button" ref=${emRef} class="pf2-em" aria-label="Pick an emoji" onClick=${function () { setEmOpen(!emOpen); }}>${v.emoji || smile}</button>
        <input class="pf4-sin" placeholder="What are you up to?" maxlength="60" value=${v.status} onInput=${function (e) { set('status', e.target.value); }} />
        ${SR.Select ? html`<${SR.Select} cls="pf2-clr" value=${v.clr} w=${170} label="Clear status after" options=${[{ v: 'today', l: 'Clear after today' }, { v: 'week', l: 'Clear after a week' }, { v: 'never', l: "Don't clear" }]} onChange=${function (x) { set('clr', x); }} />` : null}
      </div>${emOpen && SR.Pop ? html`<${SR.Pop} anchor=${emRef.current} w=${320} onClose=${function () { setEmOpen(false); }}><${EmojiPick} value=${v.emoji} onPick=${function (x) { set('emoji', x); setEmOpen(false); }} /><//>` : null}</div></section>
      ${(!p.profile && p.claimable && p.claimable.length) ? html`<section class="st-g pf4-cl"><h3>Existing tasks</h3><div class="cal-note">The starter data has tasks assigned to placeholder names. Take over one set, or start empty.</div>
        <${SR.Select} value=${v.claimed} label="Existing tasks" options=${[{ v: '', l: 'Start with no assigned tasks' }].concat(p.claimable.map(function (n) { return { v: n, l: 'Take over the tasks assigned to ' + n }; }))} onChange=${function (x) { set('claimed', x); }} /></section>` : null}
      ${err ? html`<p class="cal-note" style="color:#E5484D">${err}</p>` : null}
      <div class="pf2-ft">${p.onCancel ? html`<button type="button" class="st-btn" onClick=${p.onCancel}>Cancel</button>` : null}<${SR.GoBtn} type="submit" cls="pf2-save" busy=${busy} bad=${!!err}>${p.cta || 'Save'}<//></div></form>`;
  };
  SR.ProfileModal = function (p) {
    R.useEffect(function () { var k = function (e) { if (e.key === 'Escape') p.onClose(); }; document.addEventListener('keydown', k); return function () { document.removeEventListener('keydown', k); }; }, []);
    return html`<div class="mdl-bg" onMouseDown=${function (e) { if (e.target === e.currentTarget) p.onClose(); }}><div class="mdl sm st-mdl pf2-mdl" role="dialog" aria-label="Your profile"><div class="mdl-top"><h2>Your profile</h2><button type="button" class="st-x" onClick=${p.onClose} aria-label="Close">${SR.Icon('close', 13)}</button></div>
      <div class="mdl-body"><${SR.ProfileForm} profile=${p.profile} onSave=${p.onSave} onCancel=${p.onClose} /></div></div></div>`;
  };

  /* ---------- settings: sound, theme, time zone, Google Calendar, account ---------- */
  SR.ShortcutHelp = function (p) {
    R.useEffect(function () { var k = function (e) { if (e.key === 'Escape' || e.key === '?') { e.preventDefault(); p.onClose(); } }; document.addEventListener('keydown', k); return function () { document.removeEventListener('keydown', k); }; }, []);
    var mac = /Mac|iPhone|iPad/.test(navigator.platform || ''), M = mac ? '⌘' : 'Ctrl';
    var L = [['C', 'New task'], ['J / K', 'Move down / up the task list'], ['X', 'Tick the highlighted task'], ['E or Enter', 'Open the highlighted task'], ['/ or ' + M + ' K', 'Search and commands'], [M + ' Z', 'Undo'], ['G then H', 'Go to Home'], ['G then O', 'Go to Overview'], ['G then M', 'Go to My tasks'], ['G then S', 'Go to Sales'], ['Esc', 'Close a panel or menu'], ['?', 'This list']];
    return html`<div class="mdl-bg" onMouseDown=${function (e) { if (e.target === e.currentTarget) p.onClose(); }}><div class="mdl st-mdl" role="dialog" aria-label="Keyboard shortcuts" style="max-width:420px">
      <div class="mdl-top"><h2>Keyboard shortcuts</h2><button type="button" class="edbtn" onClick=${p.onClose} aria-label="Close">${SR.Icon('close', 14)}</button></div>
      <div class="mdl-body">${L.map(function (x) { return html`<div key=${x[0]} class="st-row"><div class="st-t"><b>${x[1]}</b></div><div class="st-c"><kbd class="kbk">${x[0]}</kbd></div></div>`; })}</div></div></div>`;
  };

  /* 1111h: Settings > Backups. Daily backup list, Back up now, Download, Restore (asks twice). */
  SR.BackupsPane = function (p) {
    var st = R.useState(null), list = st[0], setList = st[1];
    var bz = R.useState(''), busy = bz[0], setBusy = bz[1];
    var mz = R.useState(''), msg = mz[0], setMsg = mz[1];
    var az = R.useState(''), ask = az[0], setAsk = az[1];
    var ok = SR.store.backupOk && SR.store.backupOk(), bad = /failed/i.test(msg);
    var load = function () { SR.store.backups().then(setList, function (e) { setList([]); setMsg(/backups/.test(String(e && e.message)) ? 'The backups table is not set up yet. Run the 1111h SQL in Supabase.' : 'Could not load backups: ' + (e && e.message)); }); };
    R.useEffect(function () { if (ok) load(); }, []);
    if (!ok) return p.grp(null, p.row('Backups', 'Backups run when you are signed in to Eclipse online.', null));
    var kb = function (n) { return n > 1048576 ? (n / 1048576).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1024)) + ' KB'; };
    var when = function (b) { var d = new Date(b.made_at); return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }) + ', ' + d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); };
    var sub = function (b) { var c = b.counts || {}; return [c._note || 'Manual', (c.tasks || 0) + ' tasks', (c.sales_rows || 0) + ' sales rows', kb(b.size || 0)].join(' · '); };
    var now = function () { setBusy('now'); setMsg(''); SR.store.backupNow(null, 'Manual').then(function () { setBusy(''); setMsg('Backup made.'); load(); }, function (e) { setBusy(''); setMsg('Backup failed: ' + (e && e.message)); }); };
    var dl = function (b) { setBusy('dl' + b.id); SR.store.backupGet(b.id).then(function (d) { var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(d)], { type: 'application/json' })); a.download = 'eclipse-backup-' + b.id.replace(/[ :]/g, '-') + '.json'; document.body.appendChild(a); a.click(); a.remove(); setBusy(''); }, function (e) { setBusy(''); setMsg('Download failed: ' + (e && e.message)); }); };
    var rs = function (b) {
      if (ask !== b.id) { setAsk(b.id); setTimeout(function () { setAsk(function (x) { return x === b.id ? '' : x; }); }, 5000); return; }
      setAsk(''); setBusy('rs' + b.id); setMsg('Restoring. A "Before restore" backup is made first...');
      SR.store.backupRestore(b.id).then(function () { setMsg('Restored. Reloading...'); setTimeout(function () { location.reload(); }, 900); }, function (e) { setBusy(''); setMsg('Restore failed, nothing lost: ' + (e && e.message)); });
    };
    return html`<div class="stx-bk">
      ${p.grp(null, p.row('Daily backup', 'Made the first time someone opens Eclipse each day. The newest 30 are kept.', html`<${SR.GoBtn} cls="st-btn stx-bkn" busy=${busy === 'now'} bad=${bad} disabled=${!!busy} onClick=${now}>Back up now<//>`))}
      ${msg ? html`<div class="stx-msg">${msg}</div>` : null}
      ${list == null ? html`<div role="status" aria-label="Loading backups">${SR.skel(4, 'st-row stx-bkr', ['46%', '120px'])}</div>` : !list.length ? html`<div class="stx-bke">No backups yet.</div>` : p.grp('Backups', list.map(function (b) {
        return html`<div key=${b.id} class="st-row stx-bkr"><div class="st-t"><b>${when(b)}</b><span>${sub(b)}</span></div><div class="st-c">
          <${SR.GoBtn} cls="st-btn" busy=${busy === 'dl' + b.id} bad=${bad} disabled=${!!busy} onClick=${function () { dl(b); }}>Download<//>
          ${p.canRestore ? html`<${SR.GoBtn} cls=${'st-btn' + (ask === b.id ? ' st-red' : '')} busy=${busy === 'rs' + b.id} bad=${bad} disabled=${!!busy} onClick=${function () { rs(b); }}>${ask === b.id ? 'You sure?' : 'Restore'}<//>` : null}</div></div>`;
      }))}
    </div>`;
  };
  SR.SettingsModal = function (p) {
    R.useEffect(function () { var k = function (e) { if (e.key === 'Escape') p.onClose(); }; document.addEventListener('keydown', k); return function () { document.removeEventListener('keydown', k); }; }, []);
    var cloud = SR.store.mode === 'cloud', zones = []; try { zones = Intl.supportedValuesOf('timeZone'); } catch (x) {} if (zones.indexOf(SR.tz) < 0) zones = [SR.tz].concat(zones);
    var auto = !SR.tzManual;
    var seg = function (on, label, fn) { return html`<button type="button" class=${'st-seg' + (on ? ' on' : '')} aria-pressed=${on ? 'true' : 'false'} onClick=${fn}>${label}</button>`; };
    var row = function (t, d, c) { return html`<div class="st-row"><div class="st-t"><b>${t}</b>${d ? html`<span>${d}</span>` : null}</div><div class="st-c">${c}</div></div>`; };
    var fu = R.useState(0), force = fu[1], rf = function () { force(function (x) { return x + 1; }); };
    var ts = R.useState(p.tab || 'profile'), tab = ts[0], setTab = ts[1];
    var rs = R.useState(null), rsel = rs[0], setRsel = rs[1], rts = R.useState('perms'), rtab = rts[0], setRtab = rts[1];
    var ms = R.useState(''), msg = ms[0], setMsg = ms[1];
    var me = p.me, canRoles = SR.can(me, 'manageRoles');
    var guard = function (fn) { if (!canRoles) { setMsg('Your role cannot change roles.'); return; } var ok = SR.roleGuard(fn); setMsg(ok ? '' : 'That would take away your own Manage roles permission.'); rf(); if (p.onRoles) p.onRoles(); };
    var grp = function (t, rows) { return html`<section class="st-g">${t ? html`<h3>${t}</h3>` : null}<div class="st-grp">${rows}</div></section>`; };
    var NAV = [['Your account', [['profile', 'clients', 'My profile'], ['appearance', 'sun', 'Appearance'], ['tz', 'globe', 'Time zone']]], ['Workspace', [['members', 'users', 'Members'], ['roles', 'shield', 'Roles'], ['backups', 'clock', 'Backups'], ['integrations', 'bolt', 'Integrations']]]];
    var ic = function (n) { return SR.SfIcon ? SR.SfIcon(n, 15) : null; };
    var roles = SR.roles(), cur = roles.filter(function (r) { return r.id === rsel; })[0] || roles[0];
    var sw = function (on, fn, dis) { return html`<label class=${'st-sw' + (dis ? ' dis' : '')}><input type="checkbox" checked=${!!on} disabled=${!!dis} onChange=${fn} /><i></i></label>`; };
    var body;
    if (tab === 'profile') body = html`<div class="stx-pf">${p.onSaveProfile ? html`<${SR.ProfileForm} key=${me} profile=${SR.ME} onSave=${p.onSaveProfile} />` : null}</div>`;
    else if (tab === 'backups') body = html`<${SR.BackupsPane} canRestore=${canRoles} grp=${grp} row=${row} />`;
    else if (tab === 'appearance') body = grp(null, [
      row('Theme', null, html`<span class="st-segs">${seg(p.theme === 'light', 'Light', function () { p.setTheme('light'); })}${seg(p.theme === 'dark', 'Dark', function () { p.setTheme('dark'); })}</span>`),
      row('Row density', 'Height of task rows', SR.Select ? html`<${SR.Select} cls="st-dd" value=${SR.getDensity()} w=${170} label="Row density" options=${[{ v: 'compact', l: 'Compact' }, { v: 'comfortable', l: 'Comfortable' }, { v: 'spacious', l: 'Spacious' }]} onChange=${function (d) { SR.setDensity(d); rf(); }} />` : null),
      row('Accent color', 'Buttons and highlights', html`<span class="st-sws">${[''].concat(SR.ACCENTS).map(function (a) { var on = SR.getAccent() === a; return html`<button type="button" key=${a || 'def'} class=${'st-sw2' + (on ? ' on' : '')} aria-label=${a ? 'Accent ' + a : 'Default accent'} aria-pressed=${on ? 'true' : 'false'} title=${a ? a : 'Default'} style=${'background:' + (a || 'conic-gradient(#2F5C99,#DBBF69,#2F5C99)') + ';--sw:' + (a || 'var(--text)')} onClick=${function () { SR.setAccent(a); rf(); }}></button>`; })}</span>`),
      row('Sound', 'Chime when you tick a task', html`<span class="st-segs">${seg(p.soundOn, 'On', function () { p.setSound(true); SR.playTick(); })}${seg(!p.soundOn, 'Off', function () { p.setSound(false); })}</span>`)
    ]);
    else if (tab === 'tz') body = grp(null, [
      row('Set automatically', SR.detectTz().replace(/_/g, ' ') + ' (this device)', html`<label class="st-sw"><input type="checkbox" checked=${auto} onChange=${function (e) { p.setTz(e.target.checked ? '' : SR.tz); }} /><i></i></label>`),
      auto ? null : row('Time zone', 'Dates, calendar and your local time', SR.Select ? html`<${SR.Select} cls="st-dd" value=${SR.tz} w=${240} label="Time zone" options=${zones.map(function (z) { return { v: z, l: z.replace(/_/g, ' ') }; })} onChange=${function (z) { p.setTz(z); }} />` : null)
    ]);
    else if (tab === 'members') { var memRow = function (n) { var mine = SR.pinfo(n).roles || []; return html`<div key=${n} class="st-row stx-mem"><div class="st-t"><span class="st-me">${SR.Avatar(n, 30)}<span><b>${n}</b><span>${SR.pinfo(n).bio || SR.statusLine(n) || ''}</span></span></span></div><div class="st-c st-rpick">${roles.length ? roles.map(function (r) { var o = mine.indexOf(r.id) > -1; return html`<button type="button" key=${r.id} disabled=${!canRoles} class=${'st-rp' + (o ? ' on' : '')} style=${o ? '--rc:' + r.color : ''} onClick=${function () { guard(function () { SR.toggleRole(n, r.id); }); }}><i style=${'background:' + r.color}></i>${r.name}</button>`; }) : html`<span class="stx-mut">No roles yet</span>`}</div></div>`; }; var used = {}, MG = []; roles.forEach(function (r) { var m = SR.TEAM.filter(function (n) { return !used[n] && (SR.pinfo(n).roles || []).indexOf(r.id) > -1; }); m.forEach(function (n) { used[n] = 1; }); if (m.length) MG.push({ k: r.id, t: r.name, c: r.color, m: m }); }); var nr = SR.TEAM.filter(function (n) { return !used[n]; }); if (nr.length) MG.push({ k: '_', t: roles.length ? 'No role' : 'Everyone', m: nr });
      body = html`${MG.map(function (g) { return html`<div key=${g.k}>${grp(html`<span class="stx-gh">${g.c ? html`<i style=${{ background: g.c }}></i>` : null}${g.t} · ${g.m.length}</span>`, g.m.map(memRow))}</div>`; })}`; }
    else if (tab === 'roles') body = html`<div class="stx-roles">
      <div class="stx-rl">
        ${roles.map(function (r) { var cnt = SR.TEAM.filter(function (n) { return (SR.pinfo(n).roles || []).indexOf(r.id) > -1; }).length; return html`<button type="button" key=${r.id} class=${'stx-rr' + (cur && cur.id === r.id ? ' on' : '')} onClick=${function () { setRsel(r.id); }}><i style=${'background:' + r.color}></i><span>${r.name}</span><em>${cnt}</em></button>`; })}
        ${canRoles ? html`<input class="stx-radd" placeholder="+ New role" onKeyDown=${function (e) { if (e.key === 'Enter') { e.preventDefault(); var v = e.target.value; e.target.value = ''; guard(function () { SR.addRole(v); }); var nr = SR.roles(); if (nr.length) setRsel(nr[nr.length - 1].id); } }} />` : null}
      </div>
      ${cur ? html`<div class="stx-re">
        <div class="stx-rh"><i style=${'background:' + cur.color}></i><b>${cur.name}</b></div>
        <div class="hm-seg stx-rt">${[['display', 'Display'], ['perms', 'Permissions'], ['mem', 'Members']].map(function (t) { return html`<button type="button" key=${t[0]} class=${rtab === t[0] ? 'on' : ''} onClick=${function () { setRtab(t[0]); }}>${t[1]}</button>`; })}</div>
        <div ref=${function (el) { SR.slideRef(el, ['display', 'perms', 'mem'].indexOf(rtab)); }}>${rtab === 'display' ? grp(null, [
          row('Name', null, html`<input class="pf2-in stx-in" key=${cur.id} defaultValue=${cur.name} disabled=${!canRoles} onChange=${function (e) { var t = e.target.value.trim(); if (t) guard(function () { SR.editRole(cur.id, { name: t }); }); }} />`),
          html`<div class="stx-col"><b>Colour</b><span>People show in the colour of their first role.</span>
            <div class="stx-cw"><span class="stx-cur" style=${{ background: cur.color }}><svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg></span>
              <label class=${'stx-cust' + (SR.ROLE_GRID.indexOf(cur.color) < 0 ? ' on' : '')} title="Custom colour" style=${SR.ROLE_GRID.indexOf(cur.color) < 0 ? { background: cur.color } : null}><svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/></svg><input type="color" disabled=${!canRoles} value=${/^#[0-9a-f]{6}$/i.test(cur.color) ? cur.color : '#8CBBE8'} onChange=${function (e) { var c = e.target.value; guard(function () { SR.editRole(cur.id, { color: c }); }); }} /></label>
              <span class="stx-grid">${SR.ROLE_GRID.map(function (c) { return html`<button type="button" key=${c} disabled=${!canRoles} class=${cur.color === c ? 'on' : ''} style=${{ background: c }} aria-label=${'Colour ' + c} onClick=${function () { guard(function () { SR.editRole(cur.id, { color: c }); }); }}></button>`; })}</span></div></div>`,
          row('Delete role', 'People keep their other roles', html`<button type="button" class="st-btn st-red" disabled=${!canRoles} onClick=${function () { guard(function () { SR.delRole(cur.id); }); setRsel(null); }}>Delete</button>`)
        ]) : rtab === 'perms' ? html`
          ${grp(null, row('Full access', 'Can do everything, like a founder', sw(cur.all, function () { guard(function () { SR.editRole(cur.id, { all: !cur.all }); }); }, !canRoles)))}
          <div class="stx-pg">${SR.PERMS.map(function (g) { return html`<div key=${g[0]}>${grp(g[0], g[1].map(function (q) { return html`<div key=${q[0]}>${row(q[1], null, sw(SR.rolePerm(cur, q[0]), function () { var pm = Object.assign({}, cur.perms || {}); pm[q[0]] = !SR.rolePerm(cur, q[0]); guard(function () { SR.editRole(cur.id, { perms: pm }); }); }, !canRoles || cur.all))}</div>`; }))}</div>`; })}</div>` : grp(null, SR.TEAM.map(function (n) { var o = (SR.pinfo(n).roles || []).indexOf(cur.id) > -1; return html`<div key=${n}>${row(html`<span class="st-me">${SR.Avatar(n, 24)}<b>${n}</b></span>`, null, sw(o, function () { guard(function () { SR.toggleRole(n, cur.id); }); }, !canRoles))}</div>`; }))}
      </div></div>` : html`<div class="stx-empty">Make your first role, like Founder, Sales or Account manager. Then pick what each role can see and do.</div>`}
    </div>`;
    else body = grp(null, row('Google Calendar', 'Nothing is read from or written to Google', html`<span class="st-chip">Paused</span>`));
    var title = NAV.reduce(function (a, g) { return a.concat(g[1]); }, []).filter(function (x) { return x[0] === tab; })[0];
    return html`<div class="mdl-bg st-bg" onMouseDown=${function (e) { if (e.target === e.currentTarget) p.onClose(); }}><div class="mdl st-mdl stx" role="dialog" aria-label="Settings">
      <nav class="stx-side"><h2>Settings</h2>${cloud ? html`<button type="button" class="stx-ni stx-out" onClick=${function () { SR.store.signOut(); }}><span>Sign out</span></button>` : null}${NAV.map(function (g) { return html`<div key=${g[0]} class="stx-g"><div class="stx-gl">${g[0]}</div>${g[1].map(function (x) { return html`<button type="button" key=${x[0]} class=${'stx-ni' + (tab === x[0] ? ' on' : '')} onClick=${function () { setTab(x[0]); setMsg(''); }}>${ic(x[1])}<span>${x[2]}</span></button>`; })}</div>`; })}</nav>
      <div class="stx-main"><div class="stx-top"><h2>${title ? title[2] : ''}</h2><button type="button" class="st-x" onClick=${p.onClose} aria-label="Close">${SR.Icon('close', 13)}</button></div>
        ${msg ? html`<div class="stx-msg">${msg}</div>` : null}
        ${!canRoles && (tab === 'members' || tab === 'roles') ? html`<div class="stx-mut stx-ro">Only people whose role can manage roles can change this.</div>` : null}
        <div class="stx-body" ref=${function (el) { SR.slideRef(el, NAV[0][1].concat(NAV[1][1]).map(function (x) { return x[0]; }).indexOf(tab), 'Y'); }}>${body}</div></div>
    </div></div>`;
  };

  /* ---------- comment box, bell, automations and connections ---------- */
  SR.CommentBox = function (p) {
    var st = R.useState(''), v = st[0], setV = st[1];
    var send = function () { if (v.trim()) { p.onSend(v); setV(''); } };
    return html`<div class="sr-cbox"><textarea rows="2" class="sr-field" style="padding:10px 14px;font-size:14px;resize:vertical" placeholder=${'Comment as ' + p.me + '. Use @' + (SR.TEAM[0] || 'Name') + ' to mention'} value=${v} onInput=${function (e) { setV(e.target.value); }} onKeyDown=${function (e) { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); send(); } }}></textarea>
      <div style="display:flex;gap:6px;align-items:center;margin-top:6px">${SR.TEAM.map(function (n) { return html`<button key=${n} type="button" class="sr-chip" onClick=${function () { setV(v + (v && !/\s$/.test(v) ? ' ' : '') + '@' + n + ' '); }}>@${n}</button>`; })}<button type="button" class="mdl-b pri" style="margin-left:auto" onClick=${send}>Send</button></div></div>`;
  };
  SR.Bell = function (p) {
    var mine = p.notifs.filter(function (n) { return !n.to || n.to === p.me; }).slice().reverse(), unread = mine.filter(function (n) { return !n.read; }).length;
    var readAll = function () { p.setNotifs(function (a) { return a.map(function (n) { return (!n.to || n.to === p.me) ? Object.assign({}, n, { read: true }) : n; }); }); };
    return html`<div class="bell-wrap"><button type="button" class="kbtn bell" aria-label="Notifications" aria-expanded=${p.open ? 'true' : 'false'} onClick=${function () { p.setOpen(!p.open); }}>🔔${unread ? html`<i class="bell-n">${unread}</i>` : null}</button>
      ${p.open ? html`<div class="bell-pop" role="dialog" aria-label="Notifications">
        <div class="bell-h"><b>Notifications</b><span style="margin-left:auto;display:flex;gap:6px;align-items:center">${SR.store.mode === "cloud" ? null : html`<select aria-label="You are" class="tzsel" style="margin:0;max-width:90px" value=${p.me} onChange=${function (e) { p.setMe(e.target.value); }}>${SR.TEAM.map(function (n) { return html`<option key=${n} value=${n}>${n}</option>`; })}</select>`}<button type="button" class="edbtn" onClick=${readAll}>Mark all read</button></span></div>
        <div class="bell-l">${mine.length ? mine.slice(0, 40).map(function (n) { var em = ((SR.jget('sr_hooks', {}).emails) || {})[n.to]; return html`<div key=${n.id} class=${'bell-i' + (n.read ? '' : ' un')}><button type="button" class="bell-b" onClick=${function () { p.setNotifs(function (a) { return a.map(function (x) { return x.id === n.id ? Object.assign({}, x, { read: true }) : x; }); }); p.onOpenTask(n.taskId, n); }}><span>${n.text}</span><em>${SR.fmtStamp(n.ts)}</em></button>${em ? html`<a class="sr-gcal" target="_blank" rel="noopener" href=${'https://mail.google.com/mail/?view=cm&to=' + encodeURIComponent(em) + '&su=' + encodeURIComponent('Sarac Ramsay: ' + n.text.slice(0, 60)) + '&body=' + encodeURIComponent(n.text)}>Email</a>` : null}</div>`; }) : html`<div class="cal-note" style="padding:16px">Nothing yet. You get a note when a task is assigned to you, someone mentions you, a blocker clears or an automation runs.</div>`}</div>
        <div class="bell-f"><button type="button" class="edbtn" onClick=${p.onAuto}>Automations and connections</button></div></div>` : null}</div>`;
  };
  SR.AutoModal = function (p) {
    var ts = R.useState('auto'), tab = ts[0], setTab = ts[1];
    var hs = R.useState(function () { return SR.jget('sr_hooks', {}); }), hooks = hs[0], setHooks = hs[1];
    var ds = R.useState({ match: '', action: 'create', arg: '', owner: '', days: 0 }), dr = ds[0], setDr = ds[1];
    var saveHooks = function (h) { setHooks(h); SR.jset('sr_hooks', h); };
    var set = function (k, v) { var o = Object.assign({}, dr); o[k] = v; setDr(o); };
    var addRule = function () { if (dr.action === 'create' && !dr.arg.trim()) return; p.setRules(p.rules.concat([Object.assign({ id: 'r' + Date.now(), on: true }, dr)])); setDr({ match: '', action: 'create', arg: '', owner: '', days: 0 }); };
    var dl = function () { var b = new Blob([SR.exportICS(p.tasks, p.events, p.clients)], { type: 'text/calendar' }), a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = 'sarac-ramsay-tasks.ics'; document.body.appendChild(a); a.click(); a.remove(); };
    var people = [['', 'Same owner / team']].concat(SR.TEAM.map(function (n) { return [n, n]; }));
    return html`<div class="mdl-bg" onMouseDown=${function (e) { if (e.target === e.currentTarget) p.onClose(); }}><div class="mdl" role="dialog" aria-label="Automations and connections" style="padding:22px;overflow:auto">
      <div style="display:flex;align-items:center;gap:12px;margin-bottom:14px"><h2 style="margin:0;font-size:20px">Automations and connections</h2><button type="button" class="sr-x" style="margin-left:auto" onClick=${p.onClose} aria-label="Close">${SR.Icon('close', 20)}</button></div>
      <div class="viewsw" role="group" style="align-self:flex-start;margin-bottom:14px">${[['auto', 'Automations'], ['conn', 'Connections']].map(function (v) { return html`<button key=${v[0]} type="button" class=${tab === v[0] ? 'on' : ''} onClick=${function () { setTab(v[0]); }}>${v[1]}</button>`; })}</div>
      ${tab === 'auto' ? html`<div>
        <div class="cal-note" style="margin-bottom:10px">Rules run when a task is ticked complete. Leave the name empty to match every task.</div>
        ${p.rules.map(function (r) { return html`<div key=${r.id} class="au-rule"><label style="display:flex;gap:8px;align-items:center;flex:1;min-width:0"><input type="checkbox" checked=${r.on} onChange=${function () { p.setRules(p.rules.map(function (x) { return x.id === r.id ? Object.assign({}, x, { on: !x.on }) : x; })); }} />
          <span style="font-size:14px">When a task${r.match ? ' containing "' + r.match + '"' : ''} is completed, ${r.action === 'create' ? 'create "' + r.arg + '"' + (r.owner ? ' for ' + r.owner : '') + ' in ' + (+r.days || 0) + ' days' : 'notify ' + (r.owner || 'the team')}</span></label>
          <button type="button" class="edbtn" onClick=${function () { p.setRules(p.rules.filter(function (x) { return x.id !== r.id; })); }}>Remove</button></div>`; })}
        <div class="au-new"><div class="sr-lab">New rule</div>
          <input class="cal-in" placeholder="When a task containing this text is completed (optional)" value=${dr.match} onInput=${function (e) { set('match', e.target.value); }} />
          <div class="cal-row" style="grid-template-columns:1fr 1fr 90px"><select class="cal-in" value=${dr.action} onChange=${function (e) { set('action', e.target.value); }}><option value="create">Create a task</option><option value="notify">Send a notification</option></select>
            <select class="cal-in" value=${dr.owner} onChange=${function (e) { set('owner', e.target.value); }}>${people.map(function (x) { return html`<option key=${x[0]} value=${x[0]}>${x[1]}</option>`; })}</select>
            <input class="cal-in" type="number" min="0" title="Days later" value=${dr.days} onInput=${function (e) { set('days', e.target.value); }} disabled=${dr.action !== 'create'} /></div>
          ${dr.action === 'create' ? html`<input class="cal-in" placeholder="New task name" value=${dr.arg} onInput=${function (e) { set('arg', e.target.value); }} />` : null}
          <button type="button" class="mdl-b pri" onClick=${addRule}>Add rule</button></div></div>` : html`<div>
        <div class="sr-lab">Slack</div><div class="cal-note">Paste an incoming webhook URL. Every notification (assigned, mentioned, unblocked, automation) is also posted to that channel.</div>
        <input class="cal-in" style="margin-top:8px" placeholder="https://hooks.slack.com/services/..." value=${hooks.slack || ''} onInput=${function (e) { saveHooks(Object.assign({}, hooks, { slack: e.target.value.trim() })); }} />
        <button type="button" class="edbtn" onClick=${function () { SR.slackPost('Test from the Sarac Ramsay dashboard'); SR.toast && SR.toast('Test message sent'); }} disabled=${!hooks.slack}>Send a test</button>
        <div class="sr-lab" style="margin-top:18px">Gmail</div><div class="cal-note">Add each person's email. Notifications get an "Email" button that opens a ready draft in Gmail.</div>
        ${SR.TEAM.map(function (n) { return html`<div key=${n} class="cal-row" style="grid-template-columns:90px 1fr;align-items:center;margin-top:6px"><span style="font-size:14px">${n}</span><input class="cal-in" style="margin:0" placeholder="name@company.com" value=${(hooks.emails || {})[n] || ''} onInput=${function (e) { var em = Object.assign({}, hooks.emails || {}); em[n] = e.target.value.trim(); saveHooks(Object.assign({}, hooks, { emails: em })); }} /></div>`; })}
        <div class="sr-lab" style="margin-top:18px">Google Calendar</div><div class="cal-note">Every task with a date has an "Add to Google Calendar" link. Export all scheduled tasks and events as one file to import or subscribe to.</div>
        <button type="button" class="edbtn" style="margin-top:8px" onClick=${dl}>Download all as .ics</button>
        <div class="cal-note" style="margin-top:16px">Live two way sync with Slack, Gmail and Google Calendar needs a small server and sign in with each service. This panel is the part that works without one.</div></div>`}
    </div></div>`;
  };

  /* ---------- right-click menu, confirm box, edit client ---------- */
  SR.CtxMenu = function (p) {
    var ref = R.useRef(null), ps = R.useState({ x: p.menu.x, y: p.menu.y }), pos = ps[0], setPos = ps[1];
    R.useLayoutEffect(function () {
      var el = ref.current; if (!el) return; var r = el.getBoundingClientRect(), x = p.menu.x, y = p.menu.y;
      if (x + r.width > window.innerWidth - 8) x = Math.max(8, window.innerWidth - r.width - 8);
      if (y + r.height > window.innerHeight - 8) y = Math.max(8, window.innerHeight - r.height - 8);
      setPos({ x: x, y: y });
      var b = el.querySelector('button:not([disabled])'); if (b) b.focus({ preventScroll: true });
    }, [p.menu]);
    R.useEffect(function () {
      var close = p.onClose; var t0 = Date.now(); var sc = function (e) { if (Date.now() - t0 < 400) return; if (ref.current && e.target && ref.current.contains(e.target)) return; close(); };
      var md = function (e) { if (ref.current && !ref.current.contains(e.target)) close(); };
      var kd = function (e) { if (e.key === 'Escape') close(); };
      document.addEventListener('mousedown', md, true); document.addEventListener('keydown', kd);
      window.addEventListener('scroll', sc, true); window.addEventListener('resize', close); window.addEventListener('blur', close);
      return function () { document.removeEventListener('mousedown', md, true); document.removeEventListener('keydown', kd); window.removeEventListener('scroll', sc, true); window.removeEventListener('resize', close); window.removeEventListener('blur', close); };
    }, [p.menu]);
    var onKey = function (e) {
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return; e.preventDefault();
      var bs = Array.prototype.slice.call(ref.current.querySelectorAll('button:not([disabled])')), i = bs.indexOf(document.activeElement);
      bs[(i + (e.key === 'ArrowDown' ? 1 : -1) + bs.length) % bs.length].focus();
    };
    return html`<div class="ctx" role="menu" ref=${ref} style=${'left:' + pos.x + 'px;top:' + pos.y + 'px'} onKeyDown=${onKey} onContextMenu=${function (e) { e.preventDefault(); }}>
      ${p.menu.items.map(function (it, i) {
        if (it.sep) return html`<div key=${i} class="ctx-sep" role="separator"></div>`;
        if (it.head) return html`<div key=${i} class="ctx-head">${it.head}</div>`;
        if (it.sw) return html`<div key=${i} class="ctx-sw" role="group" aria-label="Colour">${it.sw.map(function (c) { return html`<button key=${c} type="button" class="ctx-dot" style=${'background:' + c} aria-label=${'Colour ' + c} aria-pressed=${String(it.cur || '').toLowerCase() === c.toLowerCase() ? 'true' : 'false'} onClick=${function () { p.onClose(); it.fn(c); }}></button>`; })}</div>`;
        return html`<button key=${i} type="button" role="menuitem" class=${'ctx-i' + (it.danger ? ' danger' : '')} disabled=${!!it.disabled} onClick=${function () { p.onClose(); it.fn(); }}><span>${it.label}</span>${it.hint ? html`<span class="ctx-k">${it.hint}</span>` : null}</button>`;
      })}
    </div>`;
  };

  SR.Confirm = function (p) {
    var cf = p.cf;
    R.useEffect(function () { var kd = function (e) { if (e.key === 'Escape') p.onClose(); }; document.addEventListener('keydown', kd); return function () { document.removeEventListener('keydown', kd); }; }, []);
    return html`<div class="mdl-bg" onMouseDown=${function (e) { if (e.target === e.currentTarget) p.onClose(); }}>
      <div class="mdl sm" role="alertdialog" aria-modal="true" aria-label=${cf.title}>
        <h2>${cf.title}</h2><p>${cf.body}</p>
        <div class="mdl-foot"><button type="button" class="mdl-b" onClick=${p.onClose}>Cancel</button><button type="button" autofocus class=${'mdl-b ' + (cf.danger ? 'danger' : 'pri')} onClick=${function () { p.onClose(); cf.fn(); }}>${cf.ok}</button></div>
      </div></div>`;
  };

  SR.EditClient = function (p) {
    var c = p.client, M = c.math || {}, tpl = SR.TEMPLATES[c.type] || {};
    var s = R.useState({ name: c.name || '', contact: c.contact || '', email: c.email || '', region: c.region || '', owner: c.owner || SR.TEAM[0] || '', color: c.color || '#5B86C5', retainer: c.retainer == null ? '' : c.retainer, setup: c.setup == null ? '' : c.setup, term: c.term || '', start: c.start || '', updates: c.updates || 'Weekly', nextUpdate: c.nextUpdate || '', domain: c.domain || '', promise: c.promise || '', logo: c.logo || '' }), d = s[0], setD = s[1];
    var pickLogo = function (e) {
      var f = e.target.files && e.target.files[0]; e.target.value = ''; if (!f) return;
      var rd = new FileReader(); rd.onload = function () { var im = new Image(); im.onload = function () { var S = 128, k = Math.min(1, S / Math.max(im.width, im.height)), cv = document.createElement('canvas'); cv.width = Math.max(1, Math.round(im.width * k)); cv.height = Math.max(1, Math.round(im.height * k)); cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height); var url = cv.toDataURL('image/png'); setD(function (o) { return Object.assign({}, o, { logo: url }); }); }; im.src = rd.result; }; rd.readAsDataURL(f);
    };
    var ms = R.useState(Object.assign({}, M)), m = ms[0], setM = ms[1];
    R.useEffect(function () { var kd = function (e) { if (e.key === 'Escape' && !document.querySelector('.sp-pop:not(.bye)')) p.onClose(); }; document.addEventListener('keydown', kd); return function () { document.removeEventListener('keydown', kd); }; }, []);
    var set = function (k) { return function (e) { var v = e.target.value; setD(function (o) { var n = Object.assign({}, o); n[k] = v; return n; }); }; };
    var setm = function (k) { return function (e) { var v = e.target.value; setM(function (o) { var n = Object.assign({}, o); n[k] = v; return n; }); }; };
    /* 1106s: compact pop-up in the Onboard / pipeline style (.ob-*), solid enough to read */
    var setV = function (k, v) { setD(function (o) { var n = Object.assign({}, o); n[k] = v; return n; }); };
    var inp = function (k, lbl, type, ph, span) { return html`<div class=${'ob-f' + (span ? ' span2' : '')} key=${k}><label>${lbl}</label><input type=${type || 'text'} step="any" value=${d[k]} placeholder=${ph || ''} onChange=${set(k)} /></div>`; };
    var minp = function (k, lbl, ph) { return html`<div class="ob-f" key=${k}><label>${lbl}</label><input type="number" step="any" value=${m[k] == null ? '' : m[k]} placeholder=${ph || ''} onChange=${setm(k)} /></div>`; };
    var seg = function (k, opts) { return html`<div class="ob-seg">${opts.map(function (o) { return html`<button type="button" key=${o} class=${d[k] === o ? 'on' : ''} onClick=${function () { setV(k, o); }}>${o}</button>`; })}</div>`; };
    var COLORS = ['#4F86C6', '#2FA79C', '#5B86C5', '#3FA56A', '#D08A2E', '#C9774F', '#9B7FD6', '#D0607A', '#6C6FD0', '#C9A84C'];
    var mathFields = tpl.kind === 'ads' ? [minp('leads', 'Leads a month'), minp('cvr', 'Conversion rate (%)'), c.type === 'meta' ? minp('cpm', 'CPM ($)') : minp('cpc', 'CPC ($)'), minp('ctr', 'CTR (%)'), minp('volume', 'Market volume'), minp('close', 'Close rate (%)'), minp('deal', 'Value of a customer ($)'), minp('margin', 'Profit margin (%)'), minp('comm', 'Your commission (%)')] : (M.vis != null ? [minp('vis', 'AI visibility goal (%)'), html`<div class="ob-f" key="by"><label>By date</label>${SR.DateField ? html`<${SR.DateField} value=${m.by || ''} label="By date" onChange=${function (v) { setM(function (o) { return Object.assign({}, o, { by: v }); }); }} />` : html`<input type="date" value=${m.by || ''} onChange=${setm('by')} />`}</div>`, minp('prompts', 'Prompts tracked'), minp('articles', 'Articles a week')] : []);
    var dm = String(d.domain || '').replace(/^https?:\/\//, '').replace(/\/.*$/, '').trim();
    var logoSrc = d.logo || (dm.indexOf('.') > 0 ? 'https://www.google.com/s2/favicons?sz=128&domain=' + encodeURIComponent(dm) : '');
    var host = document.querySelector('.nsb') || document.body;
    return ReactDOM.createPortal(html`<div class="ob-ov" onMouseDown=${function (e) { if (e.target === e.currentTarget) p.onClose(); }}>
      <form class="ob-modal ec-modal" role="dialog" aria-modal="true" aria-label="Edit client" onSubmit=${function (e) { e.preventDefault(); p.onSave(c.id, d, m); }}>
        <div class="ob-mh"><span class="ec-mark">${logoSrc ? html`<img src=${logoSrc} alt="" />` : html`<span style=${'background:' + d.color}>${String(d.name || '?').charAt(0).toUpperCase()}</span>`}</span><div class="ec-t"><b>Edit client</b><small>${c.name}</small></div><span style="flex:1"></span><button type="button" class="ob-ib" aria-label="Close" onClick=${p.onClose}>✕</button></div>
        <div class="ob-box"><div class="h">Client</div>
          <div class="ob-g3">${inp('name', 'Client name')}${inp('contact', 'Contact')}${inp('email', 'Email', 'email')}${inp('region', 'Market')}${inp('domain', 'Website', 'text', 'example.com')}<div class="ob-f"><label>Owner</label>${seg('owner', SR.TEAM)}</div></div></div>
        <div class="ob-box ec-look"><div class="h">Look</div>
          <div class="ec-lrow"><label class="ec-up">${d.logo ? 'Change image' : 'Upload logo'}<input type="file" accept="image/*" style="display:none" onChange=${pickLogo} /></label>${d.logo ? html`<button type="button" class="ec-up" onClick=${function () { setV('logo', ''); }}>Remove</button>` : null}
            <span class="ec-cols">${COLORS.map(function (k) { return html`<button key=${k} type="button" class=${'ec-sw' + (d.color === k ? ' on' : '')} style=${'background:' + k} aria-label=${'Colour ' + k} aria-pressed=${d.color === k ? 'true' : 'false'} onClick=${function () { setV('color', k); }}></button>`; })}<label class="ec-sw ec-cus" title="Custom colour"><input type="color" value=${d.color} onChange=${set('color')} aria-label="Custom colour" /></label></span></div></div>
        <div class="ob-box"><div class="h">Contract</div>
          <div class="ob-g3">${inp('retainer', 'Monthly retainer ($)', 'number')}${inp('setup', 'Set-up fee ($)', 'number')}${inp('term', 'Term', 'text', '3 months')}
            <div class="ob-f"><label>Start date</label>${SR.DateField ? html`<${SR.DateField} value=${d.start || ''} label="Start date" onChange=${function (v) { setV('start', v); }} />` : html`<input type="date" value=${d.start} onChange=${set('start')} />`}</div>
            <div class="ob-f"><label>Client updates</label>${seg('updates', ['Weekly', 'Fortnightly', 'Monthly'])}</div>${inp('nextUpdate', 'Next update', 'text', 'e.g. Friday')}</div></div>
        <div class="ob-box"><div class="h">${(tpl.label || 'Main project') + ' goal and maths'}</div>
          <div class="ob-g3">${inp('promise', 'The promise', 'text', 'e.g. 30 leads a month', true)}${mathFields}</div></div>
        <div class="ob-foot"><button type="button" class="c" onClick=${p.onClose}>Cancel</button><button type="submit" class="ob-main">Save changes</button></div>
      </form></div>`, host);
  };

  /* ---------- search and command bar (Ctrl/Cmd+K) ---------- */
  SR.Palette = function (p) {
    var qs = R.useState(''), q = qs[0], setQ = qs[1], is = R.useState(0), idx = is[0], setIdx = is[1], inp = R.useRef(null), box = R.useRef(null);
    R.useEffect(function () { if (inp.current) inp.current.focus(); }, []);
    var toks = q.toLowerCase().split(/\s+/).filter(Boolean);
    var order = ['Actions', 'Go to', 'Clients', 'Results', 'Tasks'];
    var GL = { Actions: 'Quick actions' };
    var list = [];
    order.forEach(function (g) {
      var rows = p.items.filter(function (x) { return x.g === g; });
      if (!toks.length) { if (g === 'Tasks' || g === 'Results') return; rows = rows.filter(function (x) { return g !== 'Actions' || !/^Edit /.test(x.label); }); }
      else rows = rows.filter(function (x) { var h = (x.label + ' ' + (x.sub || '')).toLowerCase(); return toks.every(function (t) { return h.indexOf(t) > -1; }); })
        .sort(function (a, b) { var s = function (x) { var l = x.label.toLowerCase(); return l.indexOf(toks[0]) === 0 ? 0 : l.indexOf(toks[0]) > -1 ? 1 : 2; }; return s(a) - s(b); });
      rows.slice(0, g === 'Tasks' ? 8 : g === 'Actions' && !toks.length ? 8 : 6).forEach(function (x) { list.push(x); });
    });
    var onKey = function (e) {
      if (e.key === 'Escape') { e.preventDefault(); p.onClose(); }
      else if (e.key === 'ArrowDown') { e.preventDefault(); setIdx(Math.min(idx + 1, list.length - 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setIdx(Math.max(idx - 1, 0)); }
      else if (e.key === 'Enter') { e.preventDefault(); var it = list[idx]; if (it) { p.onClose(); it.fn(); } }
    };
    R.useEffect(function () { var el = box.current && box.current.querySelector('.pal-i.on'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }, [idx, q]);
    var lastG = '';
    return html`<div class="pal-bg" onMouseDown=${function (e) { if (e.target === e.currentTarget) p.onClose(); }}>
      <div class="pal" role="dialog" aria-modal="true" aria-label="Quick actions" onKeyDown=${onKey}>
        <div class="pal-in">${SR.Icon('search', 18)}<input ref=${inp} type="text" placeholder="Search or jump to anything..." value=${q} onChange=${function (e) { setQ(e.target.value); setIdx(0); }} onInput=${function (e) { setQ(e.target.value); setIdx(0); }} aria-label="Search" /><kbd>Esc</kbd></div>
        <div class="pal-list" ref=${box} role="listbox">
          ${list.length ? list.map(function (it, i) {
            var head = it.g !== lastG ? (lastG = it.g, html`<div class="pal-h" key=${'h' + i}>${GL[it.g] || it.g}</div>`) : null;
            return [head, html`<button key=${i} type="button" role="option" aria-selected=${i === idx ? 'true' : 'false'} class=${'pal-i' + (i === idx ? ' on' : '')} onMouseMove=${function () { if (idx !== i) setIdx(i); }} onClick=${function () { p.onClose(); it.fn(); }}>
              ${it.mark ? it.mark : it.ic ? html`<span class="pal-ic">${SR.Icon(it.ic, 16)}</span>` : it.color ? html`<span class="dot" style=${'background:' + it.color}></span>` : null}<span style=${it.done ? 'text-decoration:line-through;opacity:.6' : ''}>${it.label}</span>${it.sub ? html`<span class="pm">${it.sub}</span>` : null}${it.kb ? html`<kbd class="pal-kb">${it.kb}</kbd>` : null}</button>`];
          }) : html`<div style="padding:22px;font-size:14px;color:var(--muted)">Nothing matches "${q}".</div>`}
        </div>
        <div class="pal-foot"><span><kbd>↑</kbd><kbd>↓</kbd> move</span><span><kbd>Enter</kbd> open</span><span style="margin-left:auto"><kbd>${/Mac|iPhone|iPad/.test(navigator.platform || '') ? '⌘' : 'Ctrl'}</kbd><kbd>K</kbd> toggle</span></div>
      </div></div>`;
  };
})(window.SR);

/* 1110m: every native <select> opens the platform's own solid list when clicked with a mouse (touch keeps the phone's own picker).
   Picking sets the value and fires a normal change event, so every existing onChange keeps working. Keyboard stays native. */
(function () {
  if (window.__srNsel) return; window.__srNsel = 1;
  var pop = null, ptr = 'mouse';
  var close = function () { if (pop) { pop.remove(); pop = null; } };
  document.addEventListener('pointerdown', function (e) { ptr = e.pointerType || 'mouse'; }, true);
  document.addEventListener('mousedown', function (e) {
    var sel = e.target && e.target.closest ? e.target.closest('select') : null;
    if (!sel) { if (pop && !pop.contains(e.target)) close(); return; }
    if (ptr !== 'mouse' || sel.multiple || sel.size > 1 || sel.disabled || sel.hasAttribute('data-native')) return;
    e.preventDefault(); try { sel.focus({ preventScroll: true }); } catch (x) {}
    if (pop && pop._sel === sel) { close(); return; }
    close();
    var r = sel.getBoundingClientRect();
    pop = document.createElement('div'); pop.className = 'nsel-pop'; pop._sel = sel; pop.setAttribute('role', 'listbox');
    var setV = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set;
    var addOpt = function (o) {
      if (o.hidden) return;
      var b = document.createElement('button'); b.type = 'button'; b.textContent = o.text; b.setAttribute('role', 'option');
      if (o.disabled) b.disabled = true; if (o.selected) b.className = 'on';
      b.addEventListener('click', function () { setV.call(sel, o.value); sel.dispatchEvent(new Event('input', { bubbles: true })); sel.dispatchEvent(new Event('change', { bubbles: true })); close(); });
      pop.appendChild(b);
    };
    Array.prototype.forEach.call(sel.children, function (c) {
      if (c.tagName === 'OPTGROUP') { var h = document.createElement('div'); h.className = 'nsel-h'; h.textContent = c.label; pop.appendChild(h); Array.prototype.forEach.call(c.children, addOpt); }
      else if (c.tagName === 'OPTION') addOpt(c);
    });
    var vh = window.innerHeight, below = vh - r.bottom > 260 || r.top < vh / 2;
    pop.style.left = Math.max(8, Math.min(r.left, window.innerWidth - Math.max(r.width, 180) - 8)) + 'px';
    pop.style.minWidth = Math.max(r.width, 180) + 'px';
    if (below) { pop.style.top = (r.bottom + 4) + 'px'; pop.style.maxHeight = (vh - r.bottom - 16) + 'px'; }
    else { pop.style.bottom = (vh - r.top + 4) + 'px'; pop.style.maxHeight = (r.top - 16) + 'px'; }
    (document.querySelector('.nsb') || document.body).appendChild(pop);
    var on = pop.querySelector('.on'); if (on) on.scrollIntoView({ block: 'nearest' });
  }, true);
  document.addEventListener('keydown', function (e) { if (pop && e.key === 'Escape') { e.stopPropagation(); close(); } }, true);
  window.addEventListener('scroll', function (e) { if (pop && !pop.contains(e.target)) close(); }, true);
  window.addEventListener('resize', close);
})();
