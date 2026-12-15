/* Eric Sana — shared behaviour: pictures, money, lookups, the bag, the menu, the header. */
(function () {
  'use strict';
  const ES = (window.ES = window.ES || { products: [], looks: [], brand: {} });
  document.documentElement.classList.remove('no-js');
  addEventListener('DOMContentLoaded', () => delete document.documentElement.dataset.wait);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  // ---------- lookups ----------
  const byHandle = new Map(ES.products.map(p => [p.handle, p]));
  const byLook = new Map(ES.looks.map(l => [l.id, l]));
  ES.product = h => byHandle.get(h);
  ES.look = id => byLook.get(id);
  ES.money = n => '$' + Number(n).toLocaleString('en-CA', { maximumFractionDigits: n % 1 ? 2 : 0, minimumFractionDigits: n % 1 ? 2 : 0 });
  ES.esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  ES.param = k => new URLSearchParams(location.search).get(k);
  // "Look 07 · Giacca Spoleto · 4 pieces": number, lead piece (or the look's own name), count.
  ES.lookLabel = lk => {
    const lead = lk.lead && ES.product(lk.lead);
    return `Look ${String(lk.number).padStart(2, '0')} · ${lead ? lead.title : lk.title} · ${lk.pieces.length} pieces`;
  };

  // ---------- pictures ----------
  // Widths that exist on disk: 640 and 1280 capped at the original, 2000 when the original is wider than 1280.
  ES.widths = im => {
    const w = im.w, out = [Math.min(640, w), Math.min(1280, w)];
    if (w > 1280) out.push(Math.min(2000, w));
    if (w >= 3000) out.push(Math.min(3200, w));   // only the few pictures that fill a wide screen
    return [...new Set(out)].map((x, i) => ({ w: x, file: `${im.base}-${[640, 1280, 2000, 3200][i]}.webp` }));
  };
  ES.src = (im, want = 1280) => {
    const ws = ES.widths(im);
    return (ws.find(x => x.w >= want) || ws[ws.length - 1]).file;
  };
  ES.picture = (im, sizes, alt, opts = {}) => {
    const img = document.createElement('img');
    const ws = ES.widths(im);
    img.srcset = ws.map(x => `${x.file} ${x.w}w`).join(', ');
    img.sizes = sizes || '100vw';
    img.src = ws[Math.min(1, ws.length - 1)].file;
    img.width = im.w; img.height = im.h;
    img.alt = alt || '';
    img.decoding = 'async';
    img.loading = opts.eager ? 'eager' : 'lazy';
    if (opts.eager) img.fetchPriority = 'high';
    if (im.kind === 'flat') img.classList.add('on-white');
    if (opts.className) img.className += ' ' + opts.className;
    if (opts.settle !== false) settle(img);
    return img;
  };

  // Resolve "look:id", "cloth:id", "brand:key" or "product:handle:index" to a picture record.
  ES.pic = spec => {
    const [kind, a, b] = spec.split(':');
    if (kind === 'look') return ES.look(a)?.image;
    if (kind === 'cloth') return ES.look(a)?.cloth;
    if (kind === 'brand') return ES.brand?.[a];
    if (kind === 'product') { const p = ES.product(a); return p && (b == null ? p.images[0] : p.images.find(i => i.base.endsWith('/' + b))); }
    return null;
  };
  // Fill a frame (a box with its own size) with a cover-fit picture, asking only for the pixels it needs.
  ES.fill = (frame, im, alt, opts = {}) => {
    if (!im) return null;
    const r = frame.getBoundingClientRect();
    const fw = r.width || frame.parentElement.clientWidth || innerWidth;
    const fh = r.height || fw * im.h / im.w;
    const need = Math.max(fw, fh * im.w / im.h);
    const img = ES.picture(im, Math.ceil(need) + 'px', alt, opts);
    img.classList.add('fill');
    frame.append(img);
    return img;
  };
  ES.fillAll = (root = document) => {
    root.querySelectorAll('[data-pic]').forEach(f => {
      if (f.dataset.filled) return; f.dataset.filled = '1';
      ES.fill(f, ES.pic(f.dataset.pic), f.dataset.alt || '', { eager: f.hasAttribute('data-eager') });
    });
  };

  // Photos settle once on load: a slow fade with a 2% scale.
  function settle(img) {
    if (reduce.matches) return;
    img.classList.add('settle');
    const done = () => requestAnimationFrame(() => img.classList.add('in'));
    if (img.complete && img.naturalWidth) done();
    else { img.addEventListener('load', done, { once: true }); img.addEventListener('error', done, { once: true }); }
  }
  ES.settle = settle;
  function settleStatic() {
    document.querySelectorAll('img[data-settle]').forEach(settle);
  }

  // ---------- focus helpers ----------
  const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';
  function trap(el, e) {
    if (e.key !== 'Tab') return;
    const f = [...el.querySelectorAll(FOCUSABLE)].filter(x => x.offsetParent !== null);
    if (!f.length) return;
    const first = f[0], last = f[f.length - 1];
    if (e.shiftKey && document.activeElement === first) { last.focus(); e.preventDefault(); }
    else if (!e.shiftKey && document.activeElement === last) { first.focus(); e.preventDefault(); }
  }
  // One open layer at a time: the sheet, the bag, the viewer or a panel.
  let layer = null;
  ES.openLayer = (el, { scrim = false, onClose } = {}) => {
    if (layer) ES.closeLayer(true);
    const opener = document.activeElement;
    const scrimEl = document.querySelector('[data-scrim]');
    el.classList.add('open'); el.removeAttribute('inert');
    if (scrim && scrimEl) scrimEl.classList.add('open');
    document.body.classList.add('locked');
    const onKey = e => { if (e.key === 'Escape') ES.closeLayer(); else trap(el, e); };
    document.addEventListener('keydown', onKey);
    layer = { el, opener, onKey, scrim, onClose };
    setTimeout(() => (el.querySelector('[data-autofocus]') || el.querySelector(FOCUSABLE) || el).focus({ preventScroll: true }), 30);
  };
  ES.closeLayer = (silent) => {
    if (!layer) return;
    const { el, opener, onKey, onClose } = layer;
    el.classList.remove('open'); el.setAttribute('inert', '');
    document.querySelector('[data-scrim]')?.classList.remove('open');
    document.body.classList.remove('locked');
    document.removeEventListener('keydown', onKey);
    layer = null;
    if (onClose) onClose();
    if (!silent && opener && opener.focus) opener.focus({ preventScroll: true });
  };

  // ---------- the bag ----------
  const KEY = 'es_bag';
  const read = () => { try { const v = JSON.parse(localStorage.getItem(KEY) || '[]'); return Array.isArray(v) ? v.filter(i => byHandle.has(i.handle)) : []; } catch { return []; } };
  const write = items => {
    try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* private mode: the bag lives for this page only */ }
    memory = items;
    document.dispatchEvent(new CustomEvent('es:bag', { detail: { items } }));
  };
  let memory = null;
  const items = () => (memory = memory || read());
  // a bag line is one piece in one size and one colour
  const same = (i, h, s, c) => i.handle === h && String(i.size || '') === String(s || '') && String(i.colour || '') === String(c || '');
  ES.bag = {
    items: () => items().map(i => ({ ...i })),
    add(handle, size, qty = 1, colour = '') {
      if (!byHandle.has(handle)) return false;
      const list = items().slice();
      const hit = list.find(i => same(i, handle, size, colour));
      if (hit) hit.qty = Math.min(99, hit.qty + qty); else list.push({ handle, size: size || '', qty, ...(colour ? { colour } : {}) });
      write(list); return true;
    },
    remove(handle, size, colour) { write(items().filter(i => !same(i, handle, size, colour))); },
    setQty(handle, size, qty, colour) {
      if (qty <= 0) return ES.bag.remove(handle, size, colour);
      write(items().map(i => same(i, handle, size, colour) ? { ...i, qty: Math.min(99, qty) } : i));
    },
    count: () => items().reduce((n, i) => n + i.qty, 0),
    total: () => items().reduce((n, i) => n + byHandle.get(i.handle).price * i.qty, 0),
    open() { const el = document.getElementById('bag'); if (el) ES.openLayer(el, { scrim: true }); },
  };
  window.addEventListener('storage', e => { if (e.key === KEY) { memory = null; renderBag(); } });

  function renderBag() {
    const list = items();
    const n = ES.bag.count();
    document.querySelectorAll('[data-bag-count]').forEach(el => { el.textContent = n; el.dataset.n = n; });
    const bag = document.getElementById('bag');
    if (!bag) return;
    bag.dataset.empty = String(list.length === 0);
    const ul = bag.querySelector('[data-bag-items]');
    ul.replaceChildren(...list.map(i => {
      const p = byHandle.get(i.handle);
      const li = document.createElement('li');
      li.className = 'bag-item';
      const thumb = document.createElement(p.inShop ? 'a' : 'div');
      thumb.className = 'thumb';
      if (p.inShop) thumb.href = `product.html?handle=${encodeURIComponent(p.handle)}`;
      if (p.images[0]) thumb.append(ES.picture(p.images[0], '72px', '', { settle: false }));
      const mid = document.createElement('div');
      mid.innerHTML = `<p class="name">${ES.esc(p.title)}</p><p class="meta">${i.colour ? ES.esc(i.colour) + ' · ' : ''}${i.size ? 'Size ' + ES.esc(i.size) : 'One size'}</p>
        <div class="qty"><button type="button" data-q="-1" aria-label="One fewer ${ES.esc(p.title)}">−</button><output aria-live="polite">${i.qty}</output><button type="button" data-q="1" aria-label="One more ${ES.esc(p.title)}">+</button></div>`;
      const right = document.createElement('div');
      right.className = 'right';
      right.innerHTML = `<span class="money">${ES.money(p.price * i.qty)}</span><button type="button" class="remove">Remove</button>`;
      mid.querySelectorAll('[data-q]').forEach(b => b.addEventListener('click', () => ES.bag.setQty(i.handle, i.size, i.qty + Number(b.dataset.q), i.colour)));
      right.querySelector('.remove').addEventListener('click', () => { ES.bag.remove(i.handle, i.size, i.colour); bag.querySelector('.bag-close').focus(); });
      li.append(thumb, mid, right);
      return li;
    }));
    bag.querySelector('[data-bag-total]').textContent = ES.money(ES.bag.total());
  }
  document.addEventListener('es:bag', renderBag);

  // ---------- header, menu, signature ----------
  function header() {
    const page = document.body.dataset.page;
    if (page) document.querySelectorAll(`[data-nav="${page}"]`).forEach(a => a.setAttribute('aria-current', 'page'));
    const h = document.querySelector('.site-header');
    if (!h) return;
    const onScroll = () => h.classList.toggle('scrolled', scrollY > 8);
    onScroll();
    addEventListener('scroll', onScroll, { passive: true });

    const sigBtn = h.querySelector('.sig-btn'), sigMenu = h.querySelector('.sig-menu');
    const setSig = open => { sigBtn.setAttribute('aria-expanded', String(open)); sigMenu.classList.toggle('open', open); h.classList.toggle('solid', open); };
    sigBtn?.addEventListener('click', () => setSig(sigBtn.getAttribute('aria-expanded') !== 'true'));
    document.addEventListener('click', e => { if (sigBtn && !e.target.closest('.sig')) setSig(false); });
    document.addEventListener('keydown', e => { if (e.key === 'Escape' && sigBtn?.getAttribute('aria-expanded') === 'true') { setSig(false); sigBtn.focus(); } });
    sigMenu?.addEventListener('focusout', e => { if (!e.relatedTarget || !e.relatedTarget.closest('.sig')) setSig(false); });

    const sheet = document.getElementById('sheet'), menuBtn = h.querySelector('.menu-btn');
    sheet?.setAttribute('inert', '');
    menuBtn?.addEventListener('click', () => { menuBtn.setAttribute('aria-expanded', 'true'); ES.openLayer(sheet, { onClose: () => menuBtn.setAttribute('aria-expanded', 'false') }); });
    sheet?.querySelector('[data-sheet-close]').addEventListener('click', () => ES.closeLayer());
    sheet?.querySelectorAll('a').forEach(a => a.addEventListener('click', () => ES.closeLayer(true)));

    const bag = document.getElementById('bag');
    bag?.setAttribute('inert', '');
    document.querySelectorAll('[data-bag-open]').forEach(b => b.addEventListener('click', () => ES.bag.open()));
    bag?.querySelector('[data-bag-close]').addEventListener('click', () => ES.closeLayer());
    document.querySelector('[data-scrim]')?.addEventListener('click', () => ES.closeLayer());
    bag?.querySelector('[data-checkout]').addEventListener('click', () => { bag.querySelector('[data-checkout-note]').hidden = false; });
  }

  function footer() {
    const form = document.querySelector('[data-signup]');
    form?.addEventListener('submit', e => {
      e.preventDefault();
      const v = form.email.value.trim();
      const msg = form.querySelector('[data-signup-msg]');
      msg.textContent = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v) ? 'This is a sample, so nothing was sent.' : 'Please enter your email address.';
    });
  }

  // ---------- folds: height moves smoothly from the first frame ----------
  ES.folds = (root = document) => {
    root.querySelectorAll('details.fold').forEach(d => {
      if (d.dataset.ready) return; d.dataset.ready = '1';
      const sum = d.querySelector('summary'), body = d.querySelector('.fold-body');
      let anim = null;
      sum.addEventListener('click', e => {
        e.preventDefault();
        const opening = !d.open;
        // a closed fold's body can still measure its full height; it starts from nothing
        const from = d.open ? body.getBoundingClientRect().height : 0;
        if (opening) d.open = true;
        const to = opening ? body.scrollHeight : 0;
        if (anim) anim.cancel();
        if (reduce.matches) { if (!opening) d.open = false; return; }
        anim = body.animate([{ height: from + 'px' }, { height: to + 'px' }], { duration: 450, easing: 'cubic-bezier(.4,0,.2,1)' });
        anim.onfinish = () => { anim = null; if (!opening) d.open = false; };
      });
    });
  };

  function init() {
    header(); footer(); renderBag(); settleStatic(); ES.folds();
    document.dispatchEvent(new CustomEvent('es:ready'));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
