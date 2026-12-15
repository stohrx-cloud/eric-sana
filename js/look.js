/* One look: the photo to the left edge, its name on his green beside the cloth,
   then every piece in it as a tile with a size, a price and Add. */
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

  function init() {
    const lk = ES.look(ES.param('id') || '');
    if (!lk) return missing();
    const lead = lk.lead && ES.product(lk.lead);
    document.title = `${lk.title} — Look ${pad(lk.number)} — Eric Sana`;

    // ---- the look to the left edge; the title on his green beside the cloth ----
    const open = document.querySelector('.look-open');
    // never past twice the file's pixels: the frame is capped at half the original's width
    open.style.setProperty('--hcap', lk.image.w / 2 + 'px');
    ES.fill(document.querySelector('[data-look-hero]'), lk.image, `Look ${lk.number}: ${lk.title}`, { eager: true });
    if (lk.cloth) {
      const of = ES.product(lk.cloth.of);
      const fig = document.querySelector('[data-cloth]');
      fig.hidden = false;
      fig.style.setProperty('--ccap', lk.cloth.w / 2 + 'px');
      fig.style.setProperty('--car', (lk.cloth.w / lk.cloth.h).toFixed(3));
      const frame = fig.querySelector('.frame');
      frame.style.aspectRatio = `${lk.cloth.w} / ${lk.cloth.h}`;
      fig.querySelector('[data-cloth-cap]').textContent = `Close-up · ${of ? of.title : 'the cloth'}`;
      ES.fill(frame, lk.cloth, `Close-up of the ${of ? of.title : 'cloth'}`, { eager: true });
    }

    // ---- title and count ----
    const city = lead && lead.madeIn ? ' · ' + lead.madeIn.split(',')[0] : '';
    const sum = lk.pieces.reduce((n, h) => n + ES.product(h).price, 0);
    document.querySelector('[data-look-no]').textContent = `Look ${pad(lk.number)} of ${ES.looks.length}${city}`;
    document.querySelector('[data-look-title]').textContent = lk.title;
    document.querySelector('[data-look-count]').textContent =
      `${WORDS[lk.pieces.length] || lk.pieces.length} pieces · ${ES.money(sum)}`;
    document.querySelector('[data-pieces-title]').textContent = `The ${(WORDS[lk.pieces.length] || String(lk.pieces.length)).toLowerCase()} pieces`;

    // ---- the pieces ----
    const chosen = new Map();   // handle -> size label, '' for a piece without sizes, null when not chosen yet
    const list = document.querySelector('[data-pieces]');
    // one row of up to four; six make two rows of three
    const cols = lk.pieces.length <= 4 ? lk.pieces.length : 3;
    list.style.setProperty('--cols', cols);
    list.style.setProperty('--tcols', cols === 4 ? 2 : cols);
    const rows = lk.pieces.map((h, i) => {
      const p = ES.product(h);
      const li = document.createElement('li');
      li.className = 'piece';
      li.dataset.piece = h;
      const href = `product.html?handle=${encodeURIComponent(h)}`;
      const thumb = document.createElement(p.inShop ? 'a' : 'div');
      thumb.className = 'piece-thumb tile';
      if (p.inShop) { thumb.href = href; thumb.tabIndex = -1; thumb.setAttribute('aria-hidden', 'true'); }
      // the look's own jacket is already large above: its tile shows it on its own where a flat shot exists
      const im = (h === lk.lead && p.images.find(x => x.kind === 'flat')) || p.images[0];
      if (im) {
        const img = ES.picture(im, `(max-width: 760px) 34vw, (max-width: 1100px) ${Math.ceil(96 / cols)}vw, ${Math.ceil(92 / cols)}vw`, '');
        img.classList.add('fill');
        if (im.kind === 'flat') img.classList.add('contain');
        thumb.append(img);
      }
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
    document.querySelector('[data-look-total]').textContent = ES.money(sum);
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
    const pager = document.querySelector('[data-look-pager]');
    const side = (x, cls, words) => {
      const a = document.createElement('a');
      a.className = 'pager-look ' + cls;
      a.href = `look.html?id=${encodeURIComponent(x.id)}`;
      const frame = document.createElement('div');
      frame.className = 'frame';
      const cap = document.createElement('p');
      cap.className = 'pager-name';
      cap.innerHTML = words.replace('%', `Look ${pad(x.number)} · ${ES.esc(x.title)}`);
      a.append(frame, cap);
      return { a, frame, x };
    };
    const sides = [side(prev, 'pager-prev', '<span aria-hidden="true">←</span> %'), side(next, 'pager-next', '% <span aria-hidden="true">→</span>')];
    const all15 = document.createElement('a');
    all15.className = 'pager-all link';
    all15.href = 'looks.html';
    all15.textContent = 'All fifteen looks';
    pager.append(sides[0].a, all15, sides[1].a);
    sides.forEach(s => ES.fill(s.frame, s.x.image, `Look ${s.x.number}: ${s.x.title}`));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
