/* One piece: large pictures that open full size, the buying column, four folds,
   and what Eric wears it with. Words come only from the piece's own description. */
(function () {
  'use strict';
  const ES = window.ES;
  const SHIPPING = 'Free shipping on orders over $150 before tax. Full refund within 14 days of purchase.';
  const BETWEEN = 'If you are between sizes, ask Eric.';
  const CLOTH = /\b(wool|cotton|cashmere|silk|linen|leather|suede|nappa|velvet|chenille|viscose|polyester|elastane|spandex|nylon|modal|lyocell|alpaca|mohair|fabric|cloth|material|lining|lined|knit|dry clean|wash|iron|care)\b/i;
  const FIT = /\b(fit|fits|slim|regular|relaxed|tailored|cut|silhouette|shape|length|drape|stretch)\b/i;
  const sentences = t => (t || '').split(/(?<=[.!?])\s+/).map(s => s.trim()).filter(Boolean);
  const italian = p => ['Jackets', 'Outerwear', 'Leather'].includes(p.category) && p.sizes.length && p.sizes.every(s => /^\d{2}$/.test(s.label) && +s.label >= 42 && +s.label <= 64);

  function missing() {
    const main = document.querySelector('main');
    const sec = document.createElement('section');
    sec.className = 'look-missing';
    sec.innerHTML = '<h1 class="title">We couldn’t find that piece</h1><p><a class="link" href="shop.html">See the shop</a></p>';
    main.replaceChildren(sec);
    document.title = 'Piece not found — Eric Sana';
  }

  function fold(title, html) {
    const d = document.createElement('details');
    d.className = 'fold';
    d.innerHTML = `<summary>${title}</summary><div class="fold-body"><div class="fold-inner">${html}</div></div>`;
    return d;
  }

  function init() {
    const p = ES.product(ES.param('handle') || '');
    if (!p) return missing();
    document.title = `${p.title} — Eric Sana`;
    const desc = document.querySelector('meta[name="description"]');
    if (desc && p.description) desc.content = sentences(p.description)[0];

    // ---------- pictures ----------
    const gallery = document.querySelector('[data-gallery]');
    const many = p.images.length > 1;
    gallery.classList.toggle('one', !many);
    const buttons = p.images.map((im, i) => {
      const b = document.createElement('button');
      b.type = 'button';
      // first one large, the rest in pairs; a last one with no partner goes large too, so no hole
      const wide = i === 0 || (i === p.images.length - 1 && (p.images.length - 1) % 2 === 1);
      b.className = 'shot' + (wide ? ' lead' : '');
      b.setAttribute('aria-label', many ? `Picture ${i + 1} of ${p.images.length}, open full size` : 'Open the picture full size');
      // The frame takes the picture's own shape, so nothing is cropped.
      b.style.aspectRatio = `${im.w} / ${im.h}`;
      // never wider than about 1.3 screen pixels per picture pixel on a sharp screen
      b.style.setProperty('--max', Math.round(im.w / 1.3) + 'px');
      gallery.append(b);
      ES.fill(b, im, i === 0 ? p.title : `${p.title}, picture ${i + 1}`, { eager: i < 2 });
      b.addEventListener('click', () => openViewer(im, b, b.querySelector('img').alt));
      return b;
    });
    // Phone: the pictures are swiped; a quiet count says where you are.
    const count = document.querySelector('[data-gallery-count]');
    if (many) {
      const setCount = () => {
        const i = Math.round(gallery.scrollLeft / Math.max(1, gallery.clientWidth));
        count.textContent = `${Math.min(i + 1, buttons.length)} / ${buttons.length}`;
      };
      setCount();
      gallery.addEventListener('scroll', setCount, { passive: true });
    } else count.remove();

    // ---------- viewer: the picture at full size ----------
    const viewer = document.querySelector('[data-viewer]');
    const vpic = viewer.querySelector('[data-viewer-pic]');
    function openViewer(im, opener, alt) {
      const img = ES.picture(im, `min(${im.w}px, 100vw)`, alt, { eager: true, settle: false });
      img.style.width = `min(${Math.round(im.w / 2)}px, 100%)`;
      vpic.replaceChildren(img);
      opener.focus();
      ES.openLayer(viewer, { onClose: () => vpic.replaceChildren() });
      viewer.scrollTop = 0;
    }
    viewer.querySelector('[data-viewer-close]').addEventListener('click', () => ES.closeLayer());
    viewer.addEventListener('click', e => { if (e.target === viewer || e.target === vpic) ES.closeLayer(); });

    // ---------- name, made in, price ----------
    document.querySelector('[data-p-title]').textContent = p.title;
    if (p.madeIn) {
      const m = document.createElement('p');
      m.className = 'made-line';
      m.dataset.madeIn = '';
      m.textContent = `Made in ${p.madeIn}`;
      document.querySelector('[data-buy-meta]').append(m);
    } else document.querySelector('[data-buy-meta]').remove();
    const price = document.querySelector('[data-p-price]');
    price.innerHTML = (p.compareAt && p.compareAt > p.price ? `<span class="was">${ES.money(p.compareAt)}</span> ` : '') +
      `<span class="money" data-price>${ES.money(p.price)}</span>`;

    // ---------- colour and size, as plain words ----------
    // One colour is said in words; several are chosen like a size.
    const colour = document.querySelector('[data-colour]');
    let colourChosen = p.colours.length > 1 ? null : (p.colours[0] || '');
    if (p.colours.length === 1) colour.innerHTML = `<span>Colour</span> ${ES.esc(p.colours[0])}`;
    else if (p.colours.length > 1) {
      colour.innerHTML = '<span>Colour</span>';
      const group = document.createElement('div');
      group.className = 'sizes colours';
      group.dataset.colours = '';
      group.setAttribute('role', 'group');
      group.setAttribute('aria-label', 'Colour');
      p.colours.forEach(c => {
        const b = document.createElement('button');
        b.type = 'button'; b.className = 'size'; b.dataset.colourChoice = c; b.textContent = c;
        b.setAttribute('aria-pressed', 'false');
        b.addEventListener('click', () => {
          colourChosen = c;
          group.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
          msg.textContent = '';
        });
        group.append(b);
      });
      colour.after(group);
    } else colour.remove();
    const sizes = document.querySelector('[data-sizes]');
    let chosen = p.sizes.length ? null : '';
    const avail = p.sizes.filter(s => s.available);
    if (p.sizes.length) {
      sizes.setAttribute('aria-label', 'Size');
      sizes.removeAttribute('aria-labelledby');
      p.sizes.forEach(s => {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'size';
        b.dataset.size = s.label;
        b.textContent = s.label;
        if (!s.available) { b.disabled = true; b.setAttribute('aria-label', `${s.label}, sold out`); b.title = 'Sold out'; }
        else {
          b.setAttribute('aria-pressed', 'false');
          b.addEventListener('click', () => {
            chosen = s.label;
            sizes.querySelectorAll('[aria-pressed]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
            msg.textContent = '';
          });
        }
        sizes.append(b);
      });
      if (avail.length === 1 && p.sizes.length === 1) { chosen = avail[0].label; sizes.querySelector('[aria-pressed]').setAttribute('aria-pressed', 'true'); }
    } else {
      document.querySelector('[data-size-head]').remove();
      sizes.remove();
    }

    // ---------- size guide ----------
    const guideBtn = document.querySelector('[data-size-guide]');
    const panel = document.querySelector('[data-panel]');
    if (guideBtn && italian(p)) {
      guideBtn.hidden = false;
      const rows = p.sizes.map(s => `<tr><td>${s.label}</td><td>${+s.label - 10}</td></tr>`).join('');
      panel.querySelector('[data-panel-body]').innerHTML = `
        <p>A guide to Italian jacket sizes and their North American equivalents.</p>
        <table class="guide"><thead><tr><th scope="col">Italian</th><th scope="col">North American</th></tr></thead><tbody>${rows}</tbody></table>
        <p>${BETWEEN}</p>
        <p><a class="link" href="eric.html#book">Book a fitting</a></p>`;
      guideBtn.addEventListener('click', () => ES.openLayer(panel, { scrim: true }));
      panel.querySelector('[data-panel-close]').addEventListener('click', () => ES.closeLayer());
    }

    // ---------- add to bag ----------
    const msg = document.querySelector('[data-add-msg]');
    const add = document.querySelector('[data-add]');
    if (p.sizes.length && !avail.length) { add.disabled = true; add.textContent = 'Sold out'; }
    add.addEventListener('click', () => {
      if (colourChosen == null || chosen == null) {
        msg.textContent = colourChosen == null && chosen == null ? 'Choose a colour and a size' : colourChosen == null ? 'Choose a colour' : 'Choose a size';
        return;
      }
      ES.bag.add(p.handle, chosen, 1, colourChosen);
      msg.textContent = '';
      ES.bag.open();
    });

    // ---------- folds: only what his description says ----------
    const all = sentences(p.description);
    const cloth = all.filter(s => CLOTH.test(s));
    const fit = all.filter(s => FIT.test(s) && !cloth.includes(s));
    const folds = document.querySelector('[data-folds]');
    const para = list => list.map(s => `<p>${ES.esc(s)}</p>`).join('');
    const bullets = p.details.length ? `<ul>${p.details.map(d => `<li>${ES.esc(d)}</li>`).join('')}</ul>` : '';
    // A bag or a tie has no fit to speak of: its Fit fold is left out.
    const fits = !(p.category === 'Accessories' && !p.sizes.length);
    folds.append(...[
      fold('Details', (para(all) + bullets) || `<p>${ES.esc(p.title)}.</p>`),
      fold('Cloth and care', cloth.length ? para(cloth) : '<p>Ask Eric about the cloth and how to care for it.</p>'),
      fits && fold('Fit', para(fit) + `<p>${italian(p) ? 'Italian sizes. The size guide gives the North American equivalents. ' : ''}${BETWEEN}</p>`),
      fold('Shipping and returns', `<p>${SHIPPING}</p>`),
    ].filter(Boolean));
    ES.folds(folds);

    // ---------- Eric wears it with: the rest of its look ----------
    const lk = p.lookIds.map(ES.look).find(Boolean);
    if (lk) {
      const wears = document.querySelector('[data-wears]');
      const row = wears.querySelector('[data-wears-row]');
      wears.querySelector('[data-wears-look]').href = `look.html?id=${encodeURIComponent(lk.id)}`;
      const others = lk.pieces.filter(h => h !== p.handle);
      // the look itself leads the row, then the pieces: one row on a desktop, three across on a tablet
      const n = others.length + 1, nt = n <= 4 ? n : 3;
      row.style.setProperty('--n', n);
      row.style.setProperty('--nt', nt);
      const look = document.createElement('a');
      look.className = 'wear wear-look';
      look.href = `look.html?id=${encodeURIComponent(lk.id)}`;
      const lf = document.createElement('div');
      lf.className = 'tile';
      const lname = document.createElement('p');
      lname.className = 'wear-name';
      lname.textContent = `The whole look`;
      const lno = document.createElement('p');
      lno.className = 'money';
      lno.textContent = `Look ${String(lk.number).padStart(2, '0')} · ${lk.title}`;
      look.append(lf, lname, lno);
      row.append(look);
      const limg = ES.picture(lk.image, `(max-width: 760px) 42vw, (max-width: 1100px) ${Math.ceil(100 / nt)}vw, ${Math.ceil(96 / n)}vw`, `Look ${lk.number}: ${lk.title}`);
      limg.classList.add('fill');
      lf.append(limg);
      others.forEach(h => {
        const q = ES.product(h);
        const el = document.createElement(q.inShop ? 'a' : 'div');
        el.className = 'wear';
        if (q.inShop) el.href = `product.html?handle=${encodeURIComponent(h)}`; else el.dataset.handle = h;
        const tile = document.createElement('div');
        tile.className = 'tile';
        const im = q.images[0];
        if (im) {
          const img = ES.picture(im, `(max-width: 760px) 42vw, (max-width: 1100px) ${Math.ceil(100 / nt)}vw, ${Math.ceil(96 / n)}vw`, q.title);
          img.classList.add('fill');
          if (im.kind === 'flat') img.classList.add('contain');
          tile.append(img);
        }
        const name = document.createElement('p');
        name.className = 'wear-name';
        name.textContent = q.title;
        const pr = document.createElement('p');
        pr.className = 'money';
        pr.textContent = ES.money(q.price);
        el.append(tile, name, pr);
        row.append(el);
      });
      wears.hidden = false;
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
