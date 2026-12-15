/* Shop: every piece in the shop as one tile size on Stone, filtered by plain words.
   The tiles are built once; a filter only hides and shows them, so nothing settles twice. */
(function () {
  'use strict';
  const ES = window.ES;
  const ORDER = ['Jackets', 'Outerwear', 'Leather', 'Knitwear', 'Shirts', 'Trousers', 'Shoes', 'Accessories'];
  const WORDS = { Jackets: 'jackets', Outerwear: 'pieces of outerwear', Leather: 'pieces in leather', Knitwear: 'pieces of knitwear',
    Shirts: 'shirts', Trousers: 'trousers', Shoes: 'pairs of shoes', Accessories: 'accessories' };

  function priceHTML(p) {
    return p.compareAt && p.compareAt > p.price
      ? `<span class="was">${ES.money(p.compareAt)}</span> ${ES.money(p.price)}`
      : ES.money(p.price);
  }

  function init() {
    const grid = document.querySelector('[data-shop]');
    if (!grid) return;
    const items = ES.products.filter(p => p.inShop);
    const cats = ORDER.filter(c => items.some(p => p.category === c))
      .concat([...new Set(items.map(p => p.category))].filter(c => !ORDER.includes(c)));
    const cols = () => (innerWidth > 760 ? 3 : 2);

    // ---- the tiles ----
    const tiles = items.map((p, i) => {
      const a = document.createElement('a');
      a.className = 'shop-tile';
      a.href = `product.html?handle=${encodeURIComponent(p.handle)}`;
      a.dataset.tile = '';
      a.dataset.handle = p.handle;
      a.dataset.category = p.category;
      const tile = document.createElement('div');
      tile.className = 'tile';
      const im = p.images[0];
      const sizes = '(max-width: 760px) 50vw, 34vw';
      const img = ES.picture(im, sizes, p.title, { eager: i < cols() });
      img.classList.add('fill');
      if (im.kind === 'flat') img.classList.add('contain');
      tile.append(img);
      // the second picture shows on hover, fetched the first time the pointer comes near
      const second = p.images[1];
      if (second && second.w >= 1000) {
        a.addEventListener('pointerenter', () => {
          if (tile.querySelector('.alt')) return;
          const alt = ES.picture(second, sizes, '', { settle: false });
          alt.classList.add('fill', 'alt');
          if (second.kind === 'flat') alt.classList.add('contain');
          alt.addEventListener('load', () => { alt.classList.add('ready'); tile.classList.add('has-alt'); }, { once: true });
          tile.append(alt);
        }, { once: true });
      }
      const name = document.createElement('p');
      name.className = 'shop-name';
      name.textContent = p.title;
      const price = document.createElement('p');
      price.className = 'money shop-price';
      price.innerHTML = priceHTML(p);
      a.append(tile, name, price);
      grid.append(a);
      return a;
    });

    // ---- the filters ----
    const bar = document.querySelector('[data-filters]');
    const count = document.querySelector('[data-shop-count]');
    ['All', ...cats].forEach(c => {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'filter';
      b.dataset.filter = c;
      b.textContent = c;
      b.setAttribute('aria-pressed', 'false');
      b.addEventListener('click', () => show(c, true));
      bar.append(b);
    });
    function show(c, push) {
      if (c !== 'All' && !cats.includes(c)) c = 'All';
      tiles.forEach(t => { t.hidden = c !== 'All' && t.dataset.category !== c; });
      bar.querySelectorAll('[data-filter]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.filter === c)));
      const n = tiles.filter(t => !t.hidden).length;
      count.textContent = `${n} ${c === 'All' ? 'pieces' : WORDS[c] || 'pieces'}`;
      if (push) {
        const u = new URL(location.href);
        if (c === 'All') u.searchParams.delete('c'); else u.searchParams.set('c', c);
        history.replaceState(null, '', u);
      }
    }
    show(ES.param('c') || 'All', false);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
