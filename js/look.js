/* One look: the photo beside its cloth, and every piece in it with a size, a price and Add. */
(function () {
  'use strict';
  const ES = window.ES;
  const pad = n => String(n).padStart(2, '0');
  const WORDS = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight'];

  function missing() {
    const main = document.querySelector('main');
    const sec = document.createElement('section');
    sec.className = 'look-missing';
    sec.innerHTML = '<h1 class="title">We couldn’t find that look</h1><p><a class="link" href="looks.html">See all fifteen looks</a></p>';
    main.replaceChildren(sec);
    document.title = 'Look not found — Eric Sana';
  }

  function priceHTML(p) {
    return p.compareAt && p.compareAt > p.price
      ? `<span class="was">${ES.money(p.compareAt)}</span> ${ES.money(p.price)}`
      : ES.money(p.price);
  }

  function figure(cls, im, alt, caption) {
    const fig = document.createElement('figure');
    fig.className = cls;
    const frame = document.createElement('div');
    frame.className = 'frame';
    const cap = document.createElement('figcaption');
    cap.className = 'caption';
    cap.textContent = caption;
    fig.append(frame, cap);
    return { fig, frame, im, alt };
  }

  function init() {
    const lk = ES.look(ES.param('id') || '');
    if (!lk) return missing();
    const lead = lk.lead && ES.product(lk.lead);
    document.title = `${lk.title} — Look ${pad(lk.number)} — Eric Sana`;

    // ---- the look beside its cloth ----
    const stage = document.querySelector('.look-stage');
    const pair = document.querySelector('[data-look-pair]');
    const city = lead && lead.madeIn ? ' · ' + lead.madeIn.split(',')[0] : '';
    const figs = [figure('look-fig', lk.image, `Look ${lk.number}: ${lk.title}`, `Look ${pad(lk.number)} · ${lead ? lead.title : lk.title}${city}`)];
    if (lk.cloth) {
      const of = ES.product(lk.cloth.of);
      figs.push(figure('cloth-fig', lk.cloth, `Close-up of the ${of ? of.title : 'cloth'}`, `Close-up · ${of ? of.title : 'the cloth'}`));
    } else pair.classList.add('single');
    // Never show a picture past twice its size on screen: cap each frame at half the smaller original.
    const cap = Math.min(...figs.map(f => f.im.w)) / 2;
    stage.style.setProperty('--cap', cap + 'px');
    figs.forEach(f => pair.append(f.fig));
    figs.forEach(f => ES.fill(f.frame, f.im, f.alt, { eager: true }));

    // ---- title and count ----
    document.querySelector('[data-look-title]').textContent = lk.title;
    document.querySelector('[data-look-count]').textContent =
      `Look ${pad(lk.number)} of ${ES.looks.length} · ${WORDS[lk.pieces.length] || lk.pieces.length} pieces`;

    // ---- the pieces ----
    const chosen = new Map();   // handle -> size label, '' for a piece without sizes, null when not chosen yet
    const list = document.querySelector('[data-pieces]');
    const rows = lk.pieces.map((h, i) => {
      const p = ES.product(h);
      const li = document.createElement('li');
      li.className = 'piece';
      li.dataset.piece = h;
      const href = `product.html?handle=${encodeURIComponent(h)}`;
      const thumb = document.createElement(p.inShop ? 'a' : 'div');
      thumb.className = 'piece-thumb tile';
      if (p.inShop) { thumb.href = href; thumb.tabIndex = -1; thumb.setAttribute('aria-hidden', 'true'); }
      if (p.images[0]) thumb.append(ES.picture(p.images[0], '96px', '', { settle: false }));
      const name = p.inShop ? `<a href="${href}">${ES.esc(p.title)}</a>` : ES.esc(p.title);
      const body = document.createElement('div');
      body.className = 'piece-body';
      body.innerHTML = `
        <p class="piece-no" aria-hidden="true">${i + 1}</p>
        <h2 class="piece-title">${name}</h2>
        ${p.madeIn ? `<p class="small">Made in ${ES.esc(p.madeIn)}</p>` : ''}
        <p class="money">${priceHTML(p)}</p>`;
      const avail = p.sizes.filter(s => s.available);
      if (p.sizes.length) {
        const group = document.createElement('div');
        group.className = 'sizes';
        group.setAttribute('role', 'group');
        group.setAttribute('aria-label', `Size, ${p.title}`);
        p.sizes.forEach(s => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'size';
          b.dataset.size = s.label;
          b.textContent = s.label;
          if (!s.available) { b.disabled = true; b.setAttribute('aria-label', `${s.label}, sold out`); b.title = 'Sold out'; }
          else b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', () => choose(h, s.label));
          group.append(b);
        });
        body.append(group);
        if (!avail.length) body.insertAdjacentHTML('beforeend', '<p class="small">Sold out</p>');
      }
      const foot = document.createElement('div');
      foot.className = 'piece-foot';
      foot.innerHTML = `<button type="button" class="link add-one">Add</button><span class="piece-msg" role="status" aria-live="polite"></span>`;
      body.append(foot);
      li.append(thumb, body);
      list.append(li);
      // A piece with no sizes, or with only one size left, is already chosen.
      chosen.set(h, !p.sizes.length ? '' : (p.sizes.length === 1 && avail.length === 1 ? avail[0].label : null));
      foot.querySelector('.add-one').addEventListener('click', () => addOne(h));
      return { h, p, li, avail };
    });
    rows.forEach(r => paint(r.h));

    function paint(h) {
      const r = rows.find(x => x.h === h);
      r.li.querySelectorAll('[data-size]:not([disabled])').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.size === chosen.get(h))));
    }
    function choose(h, label) {
      chosen.set(h, label);
      paint(h);
      const r = rows.find(x => x.h === h);
      r.li.querySelector('.piece-msg').textContent = '';
      if (lookMsg.dataset.kind === 'missing') lookMsg.textContent = '';
    }
    const timers = new Map();
    function say(r, text, ms) {
      const m = r.li.querySelector('.piece-msg');
      m.textContent = text;
      clearTimeout(timers.get(r.h));
      if (ms) timers.set(r.h, setTimeout(() => { m.textContent = ''; }, ms));
    }
    function addOne(h) {
      const r = rows.find(x => x.h === h);
      if (r.p.sizes.length && !r.avail.length) return say(r, 'Sold out');
      if (chosen.get(h) == null) { say(r, 'Choose a size'); r.li.querySelector('[data-size]:not([disabled])')?.focus(); return; }
      ES.bag.add(h, chosen.get(h), 1);
      say(r, 'Added to your bag', 2400);
    }

    // ---- total and Add the look ----
    const total = lk.pieces.reduce((n, h) => n + ES.product(h).price, 0);
    document.querySelector('[data-look-total]').textContent = ES.money(total);
    const lookMsg = document.querySelector('[data-look-msg]');
    const named = list => {
      const t = list.map(r => 'the ' + r.p.title);
      return t.length > 1 ? t.slice(0, -1).join(', ') + ' and ' + t[t.length - 1] : t[0];
    };
    document.querySelector('[data-add-look]').addEventListener('click', () => {
      const out = rows.filter(r => r.p.sizes.length && !r.avail.length);
      const need = rows.filter(r => !out.includes(r) && chosen.get(r.h) == null);
      if (need.length) {
        lookMsg.dataset.kind = 'missing';
        lookMsg.textContent = `Choose a size for ${named(need)}.`;
        need[0].li.querySelector('[data-size]:not([disabled])')?.focus();
        return;
      }
      rows.filter(r => !out.includes(r)).forEach(r => ES.bag.add(r.h, chosen.get(r.h), 1));
      lookMsg.dataset.kind = '';
      lookMsg.textContent = out.length ? `${named(out).replace(/^t/, 'T')} ${out.length > 1 ? 'are sold out, so they were' : 'is sold out, so it was'} left out.` : '';
      ES.bag.open();
    });

    // ---- the looks either side ----
    const all = ES.looks.slice().sort((a, b) => a.number - b.number);
    const at = all.indexOf(lk);
    const prev = all[(at - 1 + all.length) % all.length], next = all[(at + 1) % all.length];
    const label = x => `Look ${pad(x.number)} · ${ES.esc(x.title)}`;
    document.querySelector('[data-look-pager]').innerHTML = `
      <a class="pager-prev" href="look.html?id=${encodeURIComponent(prev.id)}"><span aria-hidden="true">←</span> ${label(prev)}</a>
      <a class="pager-all link" href="looks.html">All fifteen looks</a>
      <a class="pager-next" href="look.html?id=${encodeURIComponent(next.id)}">${label(next)} <span aria-hidden="true">→</span></a>`;
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
