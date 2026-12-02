/* =========================================================================
   OTO — homepage interactions
   Hand-coded: no libraries, no video. Every cursor effect has a touch
   fallback, and everything respects prefers-reduced-motion.
   ========================================================================= */
(() => {
  'use strict';

  /* ---------- Utilities ---------- */
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const easeInOut = t => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const easeOut = t => 1 - Math.pow(1 - t, 3);
  const mqRM = matchMedia('(prefers-reduced-motion: reduce)');
  const mqHover = matchMedia('(hover: hover) and (pointer: fine)');
  const RM = () => mqRM.matches;
  const canHover = () => mqHover.matches;
  const reflow = el => el.getBoundingClientRect();
  const esc = s => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode: ignore */ } }
  };
  const rafThrottle = fn => { let q = false; return (...a) => { if (q) return; q = true; requestAnimationFrame(() => { q = false; fn(...a); }); }; };

  /* ---------- Catalogue ---------- */
  const COLOURS = {
    cream:    { name: 'Cream',    p: '#EFE7D9', p2: '#2B1D17', m: '#B9B1A6', blob: '#FFD27A' },
    tomato:   { name: 'Tomato',   p: '#E23A22', p2: '#2A120C', m: '#D5CEC6', blob: '#FFC4B2' },
    cobalt:   { name: 'Cobalt',   p: '#2443D6', p2: '#0F1A52', m: '#C5CBD8', blob: '#BCCBFF' },
    espresso: { name: 'Espresso', p: '#33201A', p2: '#120705', m: '#8C7B71', blob: '#F4B9A2' },
    olive:    { name: 'Olive',    p: '#6F7A2F', p2: '#262A10', m: '#C9C5B0', blob: '#E3EA9C' },
    butter:   { name: 'Butter',   p: '#F4CE4E', p2: '#2B1D17', m: '#C8BFA8', blob: '#FFB9A3' },
    blush:    { name: 'Blush',    p: '#F3B3C2', p2: '#4A1F2E', m: '#D8C9CC', blob: '#FFD9A3' },
    plum:     { name: 'Plum',     p: '#5A1E4C', p2: '#200A1B', m: '#B9A6B4', blob: '#F2BADC' }
  };
  const PRODUCTS = {
    one:   { name: 'OTO One',   type: 'Headphones',   price: 249, sym: 'p-one',   colour: 'cream',  tags: 'over-ear noise cancelling wireless' },
    sport: { name: 'OTO Sport', type: 'Open earbuds', price: 179, sym: 'p-sport', colour: 'butter', tags: 'running gym workout ear hook' },
    buds:  { name: 'OTO Buds',  type: 'Earbuds',      price: 149, sym: 'p-buds',  colour: 'blush',  tags: 'in-ear wireless case' },
    roam:  { name: 'OTO Roam',  type: 'Speaker',      price: 119, sym: 'p-roam',  colour: 'olive',  tags: 'portable bluetooth outdoor' }
  };

  const paint = (el, key) => {
    const c = COLOURS[key];
    if (!c || !el) return;
    el.style.setProperty('--p', c.p);
    el.style.setProperty('--p2', c.p2);
    el.style.setProperty('--m', c.m);
  };
  const mini = (id, colour) => {
    const c = COLOURS[colour] || COLOURS.cream;
    return `<svg class="prod mini" viewBox="0 0 400 400" style="--p:${c.p};--p2:${c.p2};--m:${c.m}" aria-hidden="true"><use href="#${PRODUCTS[id].sym}"/></svg>`;
  };
  $$('[data-colour]').forEach(el => paint(el, el.dataset.colour));

  /* ---------- Photo slots: show the photo if it exists, else keep the art-directed placeholder ---------- */
  const initSlot = slot => {
    const img = $(':scope > img', slot);
    if (!img) return;
    const ok = () => slot.classList.add('has-photo');
    if (img.complete && img.naturalWidth) ok();
    else img.addEventListener('load', ok, { once: true });
  };
  $$('.slot').forEach(initSlot);

  /* ---------- One observer for "reveal once in view" ---------- */
  const revealIO = new IntersectionObserver(entries => {
    entries.forEach(en => {
      if (!en.isIntersecting) return;
      en.target.classList.add('is-in');
      revealIO.unobserve(en.target);
    });
  }, { threshold: .18, rootMargin: '0px 0px -5% 0px' });

  /* =======================================================================
     Announcement bar
     ======================================================================= */
  const ann = $('#ann');
  if (ann) {
    if (store.get('oto-ann') === 'closed') {
      ann.remove();
      document.documentElement.classList.add('ann-closed');
    } else {
      const msgs = $$('.ann__msgs p', ann);
      let m = 0;
      const rotate = setInterval(() => {
        if (RM() || document.hidden) return;
        const prev = msgs[m];
        m = (m + 1) % msgs.length;
        prev.classList.remove('is-on');
        prev.classList.add('is-out');
        msgs[m].classList.remove('is-out');
        msgs[m].classList.add('is-on');
        setTimeout(() => prev.classList.remove('is-out'), 650);
      }, 4200);
      $('.ann__x', ann).addEventListener('click', () => {
        clearInterval(rotate);
        document.documentElement.classList.add('ann-closed');
        store.set('oto-ann', 'closed');
        setTimeout(() => { ann.remove(); sizeLens(); }, RM() ? 0 : 480);
        $('.logo')?.focus({ preventScroll: true });
      });
    }
  }

  /* =======================================================================
     Nav, overlays (menu / search / drawer), bag & wishlist state
     ======================================================================= */
  const nav = $('#nav');
  const scrim = $('#scrim');
  const root = document.documentElement;
  let openPanel = null;
  let openTrigger = null;

  const focusables = el => $$('a[href], button:not([disabled]), input, [tabindex]:not([tabindex="-1"])', el).filter(n => !n.closest('[hidden]'));

  function openOverlay(panel, trigger) {
    if (openPanel === panel) return;
    if (openPanel) closeOverlay(false);
    openPanel = panel;
    openTrigger = trigger || document.activeElement;
    panel.hidden = false;
    if (panel.id !== 'menu') scrim.hidden = false;
    reflow(panel);
    panel.classList.add('is-on');
    scrim.classList.add('is-on');
    root.style.overflow = 'hidden';
    trigger?.setAttribute('aria-expanded', 'true');
    const first = panel.id === 'search' ? $('#q') : focusables(panel)[0];
    setTimeout(() => first?.focus({ preventScroll: true }), 60);
  }
  function closeOverlay(restore = true) {
    const panel = openPanel;
    if (!panel) return;
    openPanel = null;
    panel.classList.remove('is-on');
    scrim.classList.remove('is-on');
    root.style.overflow = '';
    openTrigger?.setAttribute('aria-expanded', 'false');
    setTimeout(() => {
      if (openPanel !== panel) panel.hidden = true;
      if (!openPanel) scrim.hidden = true;
    }, RM() ? 0 : 520);
    if (restore) openTrigger?.focus({ preventScroll: true });
  }
  scrim.addEventListener('click', () => closeOverlay());
  $$('[data-close]').forEach(b => b.addEventListener('click', () => closeOverlay()));
  document.addEventListener('keydown', e => {
    if (!openPanel) return;
    if (e.key === 'Escape') { e.preventDefault(); closeOverlay(); return; }
    if (e.key === 'Tab') {
      const f = focusables(openPanel);
      if (!f.length) return;
      const first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    }
  });

  // Mobile menu
  const menu = $('#menu');
  $$('[data-open="menu"]').forEach(b => b.addEventListener('click', () => openOverlay(menu, b)));
  $$('a', menu).forEach(a => a.addEventListener('click', () => closeOverlay(false)));

  // Search
  const search = $('#search');
  const q = $('#q');
  const results = $('#search-results');
  function renderSearch() {
    const term = q.value.trim().toLowerCase();
    const list = Object.entries(PRODUCTS).filter(([, p]) => !term || `${p.name} ${p.type} ${p.tags}`.toLowerCase().includes(term));
    results.innerHTML = list.length
      ? list.map(([id, p]) => `<li><a href="#trend" data-jump="${id}">${mini(id, p.colour)}<span><b>${p.name}</b><small>${p.type}</small></span><span class="price">£${p.price}</span></a></li>`).join('')
      : '<li class="search__empty">No match. Try “buds” or “speaker”.</li>';
  }
  $$('[data-open="search"]').forEach(b => b.addEventListener('click', () => { renderSearch(); openOverlay(search, b); }));
  q.addEventListener('input', renderSearch);
  results.addEventListener('click', e => {
    const a = e.target.closest('[data-jump]');
    if (!a) return;
    e.preventDefault();
    closeOverlay(false);
    jumpToCard(a.dataset.jump);
  });

  // Bag + wishlist state
  const bag = [];
  const wish = new Set();
  const drawer = $('#drawer');
  const drawerList = $('#drawer-list');
  const drawerTotal = $('#drawer-total');
  const drawerH = $('#drawer-h');
  let drawerMode = 'bag';

  function setCount(name, n) {
    const el = $(`[data-count="${name}"]`);
    if (!el) return;
    const btn = el.closest('button');
    el.textContent = n;
    el.classList.toggle('has', n > 0);
    el.classList.remove('pop');
    reflow(el);
    if (n > 0 && !RM()) el.classList.add('pop');
    btn?.setAttribute('aria-label', `${name === 'bag' ? 'Bag' : 'Wishlist'}, ${n} item${n === 1 ? '' : 's'}`);
  }
  const bagCount = () => bag.reduce((s, i) => s + i.qty, 0);

  function renderDrawer() {
    drawer.classList.toggle('is-wish', drawerMode === 'wish');
    drawerH.textContent = drawerMode === 'wish' ? 'Wishlist' : 'Your bag';
    if (drawerMode === 'wish') {
      drawerList.innerHTML = wish.size
        ? [...wish].map(id => { const p = PRODUCTS[id]; return `<li>${mini(id, p.colour)}<span><b>${p.name}</b><small>${p.type} · £${p.price}</small></span><span class="qty"><button type="button" data-wish-add="${id}" aria-label="Add ${p.name} to bag"><svg class="ic"><use href="#i-plus"/></svg></button></span></li>`; }).join('')
        : '<li class="drawer__empty"><b>Nothing saved yet</b>Tap a heart to keep it here.</li>';
      return;
    }
    drawerList.innerHTML = bag.length
      ? bag.map((it, i) => { const p = PRODUCTS[it.id]; return `<li>${mini(it.id, it.colour)}<span><b>${p.name}</b><small>${COLOURS[it.colour].name} · £${p.price}</small></span><span class="qty"><button type="button" data-qty="${i}" data-d="-1" aria-label="Remove one ${p.name}"><svg class="ic"><use href="#i-minus"/></svg></button><span>${it.qty}</span><button type="button" data-qty="${i}" data-d="1" aria-label="Add one ${p.name}"><svg class="ic"><use href="#i-plus"/></svg></button></span></li>`; }).join('')
      : '<li class="drawer__empty"><b>Your bag is empty</b>Hit + on anything you like.</li>';
    drawerTotal.textContent = `£${bag.reduce((s, i) => s + i.qty * PRODUCTS[i.id].price, 0)}`;
  }
  drawerList.addEventListener('click', e => {
    const qb = e.target.closest('[data-qty]');
    if (qb) {
      const i = +qb.dataset.qty;
      bag[i].qty += +qb.dataset.d;
      if (bag[i].qty <= 0) bag.splice(i, 1);
      setCount('bag', bagCount());
      renderDrawer();
      return;
    }
    const wa = e.target.closest('[data-wish-add]');
    if (wa) addToBag(wa.dataset.wishAdd, PRODUCTS[wa.dataset.wishAdd].colour, wa);
  });
  $$('[data-open="bag"], [data-open="wish"]').forEach(b => b.addEventListener('click', () => {
    drawerMode = b.dataset.open;
    renderDrawer();
    openOverlay(drawer, b);
  }));
  $('#drawer-cta').addEventListener('click', e => { e.preventDefault(); toast(bag.length ? 'Checkout would open here — this is a demo.' : 'Add something first.'); });

  // Toast
  const toastEl = $('#toast');
  let toastT = 0;
  function toast(msg, id, colour) {
    toastEl.innerHTML = (id ? mini(id, colour) : '') + `<span>${esc(msg)}</span>`;
    toastEl.classList.add('is-on');
    clearTimeout(toastT);
    toastT = setTimeout(() => toastEl.classList.remove('is-on'), 2600);
  }

  // Fly a coloured dot from the "+" to the bag icon
  function fly(from, colour) {
    const target = $('#bag-btn');
    if (RM() || !from || !target) return Promise.resolve();
    const a = from.getBoundingClientRect(), b = target.getBoundingClientRect();
    const x0 = a.left + a.width / 2, y0 = a.top + a.height / 2;
    const dx = b.left + b.width / 2 - x0, dy = b.top + b.height / 2 - y0;
    const dot = document.createElement('span');
    dot.className = 'fly';
    dot.style.cssText = `left:${x0}px;top:${y0}px;background:${COLOURS[colour].p}`;
    document.body.appendChild(dot);
    const anim = dot.animate([
      { transform: 'translate(0,0) scale(1)' },
      { transform: `translate(${dx * .35}px, ${Math.min(dy * .35, 0) - 110}px) scale(1.35)`, offset: .4 },
      { transform: `translate(${dx}px, ${dy}px) scale(.45)` }
    ], { duration: 780, easing: 'cubic-bezier(.45,0,.25,1)' });
    return anim.finished.then(() => dot.remove(), () => dot.remove());
  }

  function addToBag(id, colour, fromEl) {
    const line = bag.find(i => i.id === id && i.colour === colour);
    if (line) line.qty += 1; else bag.push({ id, colour, qty: 1 });
    fly(fromEl, colour).then(() => {
      setCount('bag', bagCount());
      if (openPanel === drawer) renderDrawer();
    });
    toast(`${PRODUCTS[id].name} in ${COLOURS[colour].name} — added`, id, colour);
  }

  function toggleWish(id, on) {
    if (on) wish.add(id); else wish.delete(id);
    setCount('wish', wish.size);
    if (openPanel === drawer && drawerMode === 'wish') renderDrawer();
  }

  /* =======================================================================
     HERO — 2 slides, 9s auto-advance, progress bars, arrows, pause
     ======================================================================= */
  const hero = $('.hero');
  const slides = $$('.slide', hero);
  const bars = $$('.bar', hero);
  const pauseBtn = $('[data-pause]', hero);
  const SLIDE_MS = 9000;
  const CW_MS = 3000;
  let cur = 0, elapsed = 0, cwElapsed = 0;
  let userPaused = RM();
  let heroVisible = true;
  let keyboardInside = false;

  function setPaused(p) {
    userPaused = p;
    hero.classList.toggle('is-paused', p);
    pauseBtn.setAttribute('aria-label', p ? 'Play slideshow' : 'Pause slideshow');
  }
  setPaused(userPaused);

  slides.forEach((s, i) => { if (i !== cur) { s.inert = true; s.setAttribute('aria-hidden', 'true'); } });

  function go(i) {
    i = (i + slides.length) % slides.length;
    elapsed = 0;
    cwElapsed = 0;
    if (i === cur) return;
    slides[cur].classList.remove('is-active');
    slides[cur].inert = true;
    slides[cur].setAttribute('aria-hidden', 'true');
    cur = i;
    slides[cur].classList.add('is-active');
    slides[cur].inert = false;
    slides[cur].removeAttribute('aria-hidden');
    bars.forEach((b, k) => b.classList.toggle('is-on', k === cur));
    if (cur === 1) sizeLens();
    drawBars();
  }
  function drawBars() {
    bars.forEach((b, k) => {
      const f = k < cur ? 1 : k === cur ? clamp(elapsed / SLIDE_MS, 0, 1) : 0;
      b.firstElementChild.style.setProperty('--fill', f.toFixed(4));
    });
  }
  bars.forEach((b, k) => b.addEventListener('click', () => go(k)));
  $('[data-prev]', hero).addEventListener('click', () => go(cur - 1));
  $('[data-next]', hero).addEventListener('click', () => go(cur + 1));
  pauseBtn.addEventListener('click', () => setPaused(!userPaused));
  hero.addEventListener('keydown', e => {
    if (e.key === 'ArrowRight') { e.preventDefault(); go(cur + 1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(cur - 1); }
  });
  hero.addEventListener('focusin', e => { keyboardInside = e.target.matches(':focus-visible'); });
  hero.addEventListener('focusout', () => { keyboardInside = false; });

  // Swipe between slides (touch / pen)
  hero.style.touchAction = 'pan-y pinch-zoom';
  let sx = 0, sy = 0, st = 0;
  hero.addEventListener('pointerdown', e => { if (e.pointerType === 'mouse') return; sx = e.clientX; sy = e.clientY; st = performance.now(); });
  hero.addEventListener('pointerup', e => {
    if (e.pointerType === 'mouse' || e.target.closest('.cta, button')) return;
    const dx = e.clientX - sx, dy = e.clientY - sy;
    if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3 && performance.now() - st < 700) go(cur + (dx < 0 ? 1 : -1));
  });

  /* ---------- Slide 1: colourway wipe + spinning, cursor-tracked headphones ---------- */
  const CW = [
    { name: 'Tomato', bg: ['#FF7B52', '#E23A22', '#A9230F'], prod: 'cream' },
    { name: 'Cobalt', bg: ['#6A86FF', '#2443D6', '#111F78'], prod: 'tomato' },
    { name: 'Olive',  bg: ['#B3BC5E', '#6F7A2F', '#373F14'], prod: 'butter' },
    { name: 'Plum',   bg: ['#B4508F', '#5A1E4C', '#2A0B23'], prod: 'blush' }
  ];
  const grad = c => `radial-gradient(120% 90% at var(--gpos), ${c.bg[0]} 0%, ${c.bg[1]} 48%, ${c.bg[2]} 100%)`;
  const cwBase = $('.cw__base', hero);
  const cwWipe = $('.cw__wipe', hero);
  const cwDots = $$('.cw-dot', hero);
  const hp = $('.hp', hero);
  const hpTrack = $('.hp__track', hero);
  const hpSpin = $('.hp__spin', hero);
  const hpHi = $('.hp__hi', hero);
  const hpShadow = $('.hp__shadow', hero);
  let cwIndex = 0, wipeAnim = null, pendingBg = null, swapT = 0;

  cwBase.style.background = grad(CW[0]);
  paint(hpSpin, CW[0].prod);

  function setCW(i) {
    i = (i + CW.length) % CW.length;
    if (i === cwIndex) return;
    cwIndex = i;
    const c = CW[i];
    cwDots.forEach((d, k) => d.setAttribute('aria-pressed', String(k === i)));
    if (RM()) { cwBase.style.background = grad(c); paint(hpSpin, c.prod); return; }

    if (wipeAnim) { wipeAnim.cancel(); if (pendingBg) cwBase.style.background = pendingBg; }
    const s = slides[0].getBoundingClientRect();
    const p = hp.getBoundingClientRect();
    const ox = p.left + p.width / 2 - s.left;
    const oy = p.top + p.height / 2 - s.top;
    const R = Math.hypot(Math.max(ox, s.width - ox), Math.max(oy, s.height - oy)) + 24;
    pendingBg = grad(c);
    cwWipe.style.background = pendingBg;
    const anim = cwWipe.animate(
      [{ clipPath: `circle(0px at ${ox}px ${oy}px)` }, { clipPath: `circle(${R}px at ${ox}px ${oy}px)` }],
      { duration: 1050, easing: 'cubic-bezier(.65,0,.25,1)', fill: 'forwards' }
    );
    wipeAnim = anim;
    anim.onfinish = () => {
      cwBase.style.background = pendingBg;
      pendingBg = null;
      anim.cancel();
      if (wipeAnim === anim) wipeAnim = null;
    };
    // Spin the product; swap its colour while it is edge-on (30% into the spin)
    hpSpin.classList.remove('is-spinning');
    reflow(hpSpin);
    hpSpin.classList.add('is-spinning');
    clearTimeout(swapT);
    swapT = setTimeout(() => paint(hpSpin, c.prod), 330);
  }
  cwDots.forEach((d, k) => d.addEventListener('click', () => { setCW(k); cwElapsed = 0; }));

  let ptx = 0, pty = 0, pcx = 0, pcy = 0, lastMouse = -1e9;
  hero.addEventListener('pointermove', e => {
    if (e.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect();
    ptx = clamp(((e.clientX - r.left) / r.width) * 2 - 1, -1, 1);
    pty = clamp(((e.clientY - r.top) / r.height) * 2 - 1, -1, 1);
    lastMouse = performance.now();
  });

  function productFrame(t) {
    if (RM()) {
      hpTrack.style.transform = '';
      return;
    }
    // Follow the mouse; when idle (or on touch), sway on its own
    const idle = !canHover() || t - lastMouse > 2500;
    let gx = ptx, gy = pty;
    if (idle) {
      const s = t / 1000;
      gx = Math.sin(s * .62) * .55 + Math.sin(s * 1.9) * .08;
      gy = Math.sin(s * .83 + 1.2) * .32;
    }
    const k = idle ? .035 : .09;
    pcx += (gx - pcx) * k;
    pcy += (gy - pcy) * k;
    const bob = Math.sin(t / 1000 * 1.7) * 6;
    hpTrack.style.transform = `translate3d(${(pcx * 28).toFixed(2)}px, ${(pcy * 18 + bob).toFixed(2)}px, 0) rotateY(${(pcx * 26).toFixed(2)}deg) rotateX(${(-pcy * 18).toFixed(2)}deg) rotateZ(${(-pcx * 3).toFixed(2)}deg)`;
    hpHi.style.setProperty('--hx', `${(50 + pcx * 32).toFixed(1)}%`);
    hpHi.style.setProperty('--hy', `${(36 + pcy * 26).toFixed(1)}%`);
    hpShadow.style.transform = `translate3d(${(-pcx * 34).toFixed(2)}px, 0, 0) scale(${(1 - Math.abs(pcx) * .14).toFixed(3)}, ${(1 + pcy * .18).toFixed(3)})`;
    hpShadow.style.opacity = (.85 - pcy * .15 - bob / 60).toFixed(3);
  }

  /* ---------- Slide 2: black & white photo, colour lens follows cursor / finger ---------- */
  const lie = $('.lie', hero);
  const lens = $('.lens', hero);
  const lensInner = $('.lens__inner', hero);
  const sceneBW = $('.scene--bw', hero);
  const sceneColour = sceneBW.cloneNode(true);
  sceneColour.classList.remove('scene--bw');
  sceneColour.setAttribute('aria-hidden', 'true');
  $$('img', sceneColour).forEach(i => { i.alt = ''; });
  lensInner.appendChild(sceneColour);
  $$('.slot', sceneColour).forEach(initSlot);

  let W = 0, H = 0, LR = 88, lx = null, ly = null, ltx = 0, lty = 0, lastLens = -1e9, touching = false;
  function sizeLens() {
    const r = lie.getBoundingClientRect();
    if (!r.width) return;
    W = r.width; H = r.height;
    lensInner.style.width = `${W}px`;
    lensInner.style.height = `${H}px`;
    LR = parseFloat(getComputedStyle(lens).getPropertyValue('--r')) || 88;
    if (lx === null) { lx = W * .62; ly = H * .42; }
  }
  const lensTarget = e => {
    const r = lie.getBoundingClientRect();
    ltx = e.clientX - r.left;
    lty = e.clientY - r.top;
    lastLens = performance.now();
  };
  lie.addEventListener('pointermove', lensTarget);
  lie.addEventListener('pointerdown', e => { touching = e.pointerType !== 'mouse'; lensTarget(e); });
  addEventListener('pointerup', () => { touching = false; });
  addEventListener('pointercancel', () => { touching = false; });

  function lensFrame(t) {
    if (lx === null) sizeLens();
    const following = touching || t - lastLens < 2200;
    let gx, gy;
    if (following) { gx = ltx; gy = lty; }
    else if (RM()) { gx = W * .62; gy = H * .42; }
    else {
      const s = t / 1000; // wander on its own (always on touch screens, and when the mouse rests)
      gx = W * (.56 + .3 * Math.sin(s * .45));
      gy = H * (.42 + .22 * Math.sin(s * .71 + .8));
    }
    const k = following ? .16 : RM() ? 1 : .03;
    lx += (gx - lx) * k;
    ly += (gy - ly) * k;
    lens.style.transform = `translate3d(${(lx - LR).toFixed(1)}px, ${(ly - LR).toFixed(1)}px, 0)`;
    lensInner.style.transform = `translate3d(${LR}px, ${LR}px, 0) scale(1.08) translate3d(${(-lx).toFixed(1)}px, ${(-ly).toFixed(1)}px, 0)`;
  }

  /* ---------- Hero loop: runs only while the hero is on screen ---------- */
  let last = 0, rafId = 0;
  function loop(t) {
    const dt = last ? Math.min(t - last, 64) : 16;
    last = t;
    const running = !userPaused && heroVisible && !document.hidden && !keyboardInside;
    if (running) {
      elapsed += dt;
      if (elapsed >= SLIDE_MS) go(cur + 1);
      if (cur === 0 && !RM()) {
        cwElapsed += dt;
        if (cwElapsed >= CW_MS) { cwElapsed = 0; setCW(cwIndex + 1); }
      }
    }
    drawBars();
    if (cur === 0) productFrame(t); else lensFrame(t);
    rafId = heroVisible ? requestAnimationFrame(loop) : 0;
  }
  new IntersectionObserver(([en]) => {
    heroVisible = en.isIntersecting;
    if (heroVisible && !rafId) { last = 0; rafId = requestAnimationFrame(loop); }
  }, { threshold: .05 }).observe(hero);
  sizeLens();

  /* =======================================================================
     Horizontal tracks (Trending now + UGC reel): arrows, drag, reveal
     ======================================================================= */
  $$('[data-carousel]').forEach(sec => {
    const track = $('[data-track]', sec);
    const items = [...track.children];
    const prev = $('[data-prev]', sec);
    const next = $('[data-next]', sec);
    const step = () => (items[1] ? items[1].getBoundingClientRect().left - items[0].getBoundingClientRect().left : track.clientWidth * .8);
    const behavior = () => (RM() ? 'auto' : 'smooth');
    prev?.addEventListener('click', () => track.scrollBy({ left: -step(), behavior: behavior() }));
    next?.addEventListener('click', () => track.scrollBy({ left: step(), behavior: behavior() }));
    track.addEventListener('keydown', e => {
      if (e.target !== track) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); track.scrollBy({ left: step(), behavior: behavior() }); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); track.scrollBy({ left: -step(), behavior: behavior() }); }
    });

    // Touch fallback for hover effects: the card nearest the centre is "active"
    const markActive = () => {
      if (canHover()) { items.forEach(it => it.classList.remove('is-active')); return; }
      const r = track.getBoundingClientRect();
      const cx = r.left + Math.min(r.width * .5, 220);
      let best = null, bd = Infinity;
      items.forEach(it => {
        const ir = it.getBoundingClientRect();
        const d = Math.abs(ir.left + ir.width / 2 - cx);
        if (d < bd) { bd = d; best = it; }
      });
      items.forEach(it => it.classList.toggle('is-active', it === best && track.classList.contains('is-in')));
    };
    const update = () => {
      const max = track.scrollWidth - track.clientWidth - 4;
      if (prev) prev.disabled = track.scrollLeft <= 4;
      if (next) next.disabled = track.scrollLeft >= max;
      markActive();
    };
    track.addEventListener('scroll', rafThrottle(update), { passive: true });
    addEventListener('resize', rafThrottle(update));
    update();

    // Slide the cards in one by one, left to right
    const io = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return;
      track.classList.add('is-in');
      setTimeout(markActive, 700);
      io.disconnect();
    }, { threshold: .15 });
    io.observe(track);

    // Mouse drag-to-scroll (touch already swipes natively)
    let down = false, moved = false, startX = 0, startL = 0;
    track.addEventListener('pointerdown', e => {
      if (e.pointerType !== 'mouse' || e.button !== 0 || e.target.closest('button, a, input')) return;
      down = true; moved = false; startX = e.clientX; startL = track.scrollLeft;
    });
    addEventListener('pointermove', e => {
      if (!down) return;
      const dx = e.clientX - startX;
      if (!moved && Math.abs(dx) > 6) { moved = true; track.classList.add('is-dragging'); }
      if (moved) track.scrollLeft = startL - dx;
    });
    addEventListener('pointerup', () => {
      if (!down) return;
      down = false;
      if (!moved) return;
      track.classList.remove('is-dragging');
      const pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
      const tr = track.getBoundingClientRect();
      let best = 0, bd = Infinity;
      items.forEach(it => {
        const d = it.getBoundingClientRect().left - tr.left - pad;
        if (Math.abs(d) < Math.abs(bd)) { bd = d; best = d; }
      });
      track.scrollBy({ left: best, behavior: behavior() });
    });
    track.addEventListener('click', e => { if (moved) { e.preventDefault(); e.stopPropagation(); moved = false; } }, true);
  });

  /* =======================================================================
     Product cards: 3D tilt, colour blob, live swatches, heart, add to bag
     ======================================================================= */
  const cards = $$('.card');
  cards.forEach(card => {
    const id = card.dataset.product;
    const P = PRODUCTS[id];
    const inner = $('.card__in', card);
    const stage = $('.card__stage', card);
    const prod = $('.card__prod', card);
    const sws = $$('.sw', card);
    const heart = $('.heart', card);
    const add = $('.add', card);
    let colour = prod.dataset.colour || P.colour;

    function select(key, focus) {
      colour = key;
      P.colour = key;
      paint(prod, key);
      stage.style.setProperty('--blob', COLOURS[key].blob);
      prod.setAttribute('aria-label', `${P.name} ${P.type.toLowerCase()} in ${COLOURS[key].name}`);
      sws.forEach(sw => {
        const on = sw.dataset.c === key;
        sw.setAttribute('aria-checked', String(on));
        sw.tabIndex = on ? 0 : -1;
        if (on && focus) sw.focus();
      });
      if (!RM()) { prod.classList.remove('is-pop'); reflow(prod); prod.classList.add('is-pop'); }
    }
    sws.forEach((sw, i) => {
      sw.style.setProperty('--sw', COLOURS[sw.dataset.c].p);
      sw.addEventListener('click', () => select(sw.dataset.c));
      sw.addEventListener('keydown', e => {
        const d = e.key === 'ArrowRight' || e.key === 'ArrowDown' ? 1 : e.key === 'ArrowLeft' || e.key === 'ArrowUp' ? -1 : 0;
        if (!d) return;
        e.preventDefault();
        select(sws[(i + d + sws.length) % sws.length].dataset.c, true);
      });
    });
    select(colour);
    prod.classList.remove('is-pop');

    // 3D tilt following the mouse (touch devices get the "active card" fallback instead)
    card.addEventListener('pointermove', e => {
      if (e.pointerType !== 'mouse' || RM()) return;
      const r = card.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width - .5;
      const y = (e.clientY - r.top) / r.height - .5;
      card.classList.add('is-tilting');
      inner.style.setProperty('--rx', `${(-y * 14).toFixed(2)}deg`);
      inner.style.setProperty('--ry', `${(x * 16).toFixed(2)}deg`);
      prod.style.setProperty('--px', `${(-x * 16).toFixed(1)}px`);
      prod.style.setProperty('--py', `${(-y * 12).toFixed(1)}px`);
      stage.style.setProperty('--gx', `${((x + .5) * 100).toFixed(1)}%`);
      stage.style.setProperty('--gy', `${((y + .5) * 100).toFixed(1)}%`);
    });
    card.addEventListener('pointerleave', () => {
      card.classList.remove('is-tilting');
      inner.style.setProperty('--rx', '0deg');
      inner.style.setProperty('--ry', '0deg');
      prod.style.setProperty('--px', '0px');
      prod.style.setProperty('--py', '0px');
    });

    heart.addEventListener('click', () => {
      const on = heart.getAttribute('aria-pressed') !== 'true';
      heart.setAttribute('aria-pressed', String(on));
      heart.classList.remove('is-bounce');
      reflow(heart);
      if (!RM()) heart.classList.add('is-bounce');
      toggleWish(id, on);
      toast(on ? `${P.name} saved to wishlist` : `${P.name} removed from wishlist`, id, colour);
    });

    add.addEventListener('click', () => {
      add.classList.remove('is-added');
      reflow(add);
      add.classList.add('is-added');
      addToBag(id, colour, add);
    });
  });

  function jumpToCard(id) {
    const card = cards.find(c => c.dataset.product === id);
    if (!card) return;
    const track = card.parentElement;
    $('#trend').scrollIntoView({ behavior: RM() ? 'auto' : 'smooth' });
    const pad = parseFloat(getComputedStyle(track).paddingLeft) || 0;
    track.scrollBy({ left: card.getBoundingClientRect().left - track.getBoundingClientRect().left - pad, behavior: RM() ? 'auto' : 'smooth' });
    card.classList.add('is-active');
    setTimeout(() => { if (canHover()) card.classList.remove('is-active'); }, 2200);
  }

  /* =======================================================================
     UGC reel: play / pause, progress bar, karaoke caption
     ======================================================================= */
  const CLIP_MS = 9000;
  const ugcs = $$('.ugc');
  let playing = null, reelLast = 0;
  ugcs.forEach(u => {
    const cap = $('.ugc__cap', u);
    cap.innerHTML = cap.textContent.trim().split(/\s+/).map(w => `<span class="wd">${esc(w)}</span>`).join(' ');
    u._words = $$('.wd', cap);
    u._prog = 0;
    const btn = $('.ugc__play', u);
    u._label = btn.getAttribute('aria-label').replace(/^Play /, '');
    btn.addEventListener('click', () => (playing === u ? stopClip(u, false) : startClip(u)));
  });
  function setProg(u, p) {
    u.style.setProperty('--prog', p.toFixed(4));
    const n = u._words.length;
    const at = p > 0 && p < 1 ? Math.min(n - 1, Math.floor(p * n)) : -1;
    u._words.forEach((w, i) => w.classList.toggle('is-on', i === at));
  }
  function startClip(u) {
    if (playing) stopClip(playing, true);
    playing = u;
    if (u._prog >= 1) u._prog = 0;
    u.classList.add('is-playing');
    const btn = $('.ugc__play', u);
    btn.setAttribute('aria-pressed', 'true');
    btn.setAttribute('aria-label', `Pause ${u._label}`);
    reelLast = 0;
    requestAnimationFrame(reelLoop);
  }
  function stopClip(u, reset) {
    u.classList.remove('is-playing');
    const btn = $('.ugc__play', u);
    btn.setAttribute('aria-pressed', 'false');
    btn.setAttribute('aria-label', `Play ${u._label}`);
    if (reset) { u._prog = 0; setProg(u, 0); }
    if (playing === u) playing = null;
  }
  function reelLoop(t) {
    const u = playing;
    if (!u) return;
    const dt = reelLast ? Math.min(t - reelLast, 64) : 16;
    reelLast = t;
    u._prog += dt / CLIP_MS;
    if (u._prog >= 1) { u._prog = 1; setProg(u, 1); stopClip(u, false); return; }
    setProg(u, u._prog);
    requestAnimationFrame(reelLoop);
  }
  const reel = $('.reel');
  if (reel) new IntersectionObserver(([en]) => { if (!en.isIntersecting && playing) stopClip(playing, false); }, { threshold: 0 }).observe(reel);

  /* =======================================================================
     Scroll-linked: nav shadow, "How it's made" spread + stacking cards,
     30-night photo straightening
     ======================================================================= */
  const spread = $('[data-spread]');
  const mcards = $$('.mcard');
  const straighten = $('[data-straighten]');
  const trialPhoto = $('.trial__photo');
  let stickTops = [];
  const measure = () => { stickTops = mcards.map(c => parseFloat(getComputedStyle(c).top) || 0); };

  function onScroll() {
    const vh = innerHeight;
    nav.classList.toggle('is-scrolled', scrollY > 8);

    if (spread) {
      const r = spread.getBoundingClientRect();
      if (r.bottom > -50 && r.top < vh + 50) {
        const p = clamp(-r.top / Math.max(1, r.height - vh), 0, 1);
        spread.style.setProperty('--sp', RM() ? '1' : easeInOut(p).toFixed(4));
      }
    }

    if (mcards.length) {
      const first = mcards[0].getBoundingClientRect();
      const last = mcards[mcards.length - 1].getBoundingClientRect();
      if (last.bottom > -100 && first.top < vh + 100) {
        const ps = mcards.map((c, i) => {
          if (i === 0) return 0;
          const top = c.getBoundingClientRect().top;
          return clamp((vh - top) / Math.max(1, vh - stickTops[i]), 0, 1);
        });
        mcards.forEach((c, i) => {
          let sum = 0;
          for (let j = i + 1; j < ps.length; j++) sum += ps[j];
          c.style.setProperty('--s', RM() ? '1' : (1 - sum * .055).toFixed(4));
          c.style.setProperty('--shade', Math.min(sum * .3, .55).toFixed(3));
        });
      }
    }

    if (straighten && trialPhoto) {
      const r = straighten.getBoundingClientRect();
      if (r.top < vh && r.bottom > 0 && !RM()) {
        const e = easeOut(clamp((vh - r.top) / (vh * .8), 0, 1));
        trialPhoto.style.setProperty('--rot', `${((1 - e) * -9).toFixed(2)}deg`);
        trialPhoto.style.setProperty('--sc', (.94 + e * .06).toFixed(4));
      }
    }
  }
  const onScrollRaf = rafThrottle(onScroll);
  addEventListener('scroll', onScrollRaf, { passive: true });
  addEventListener('resize', rafThrottle(() => { measure(); sizeLens(); onScroll(); }));
  measure();
  onScroll();
  mqRM.addEventListener?.('change', () => { setPaused(RM()); onScroll(); });

  /* =======================================================================
     Perks (touch fallback for hover), footer wordmark
     ======================================================================= */
  $$('.perk').forEach(p => revealIO.observe(p));
  const mark = $('.foot__mark');
  if (mark) revealIO.observe(mark);

  /* =======================================================================
     Newsletter with email validation
     ======================================================================= */
  const form = $('#news');
  const email = $('#email');
  const msg = $('#news-msg');
  const validEmail = v => /^[^\s@]+@[^\s@.]+(\.[^\s@.]+)*\.[a-z]{2,}$/i.test(v.trim());
  function fail(text) {
    form.classList.remove('is-error', 'is-done');
    reflow(form);
    form.classList.add('is-error');
    email.setAttribute('aria-invalid', 'true');
    msg.textContent = text;
    email.focus();
  }
  form.addEventListener('submit', e => {
    e.preventDefault();
    const v = email.value;
    if (!v.trim()) return fail('Pop your email in first.');
    if (!validEmail(v)) return fail('That email doesn’t look right. Check for typos.');
    form.classList.remove('is-error');
    form.classList.add('is-done');
    email.removeAttribute('aria-invalid');
    msg.textContent = 'You’re on the list. Welcome to OTO.';
    email.value = '';
    setTimeout(() => form.classList.remove('is-done'), 4000);
  });
  email.addEventListener('input', () => {
    if (form.classList.contains('is-error') && validEmail(email.value)) {
      form.classList.remove('is-error');
      email.removeAttribute('aria-invalid');
      msg.textContent = '';
    }
  });
})();
