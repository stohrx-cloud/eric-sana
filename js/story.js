/* The two signature pages: the opening, why it exists, three facts, the details,
   and its versions in the shop. The words are in the page; this fills the pictures and the versions. */
(function () {
  'use strict';
  const ES = window.ES;

  function tile(p, sizes) {
    const a = document.createElement('a');
    a.className = 'shop-tile';
    a.href = `product.html?handle=${encodeURIComponent(p.handle)}`;
    const t = document.createElement('div');
    t.className = 'tile';
    const im = p.images[0];
    const img = ES.picture(im, sizes, p.title);
    img.classList.add('fill');
    if (im.kind === 'flat') img.classList.add('contain');
    t.append(img);
    const name = document.createElement('p');
    name.className = 'shop-name';
    name.textContent = p.title;
    const price = document.createElement('p');
    price.className = 'money shop-price';
    price.textContent = ES.money(p.price);
    a.append(t, name, price);
    return a;
  }

  function init() {
    ES.fillAll();
    const row = document.querySelector('[data-versions]');
    if (!row) return;
    // only the versions that are in the shop: the rest have no page of their own
    const list = row.dataset.versions.split(',').map(h => ES.product(h.trim())).filter(p => p && p.inShop && p.images[0]);
    row.style.setProperty('--n', list.length);
    // on a phone, three become one wide and two half: the first asks for the full width
    list.forEach((p, i) => row.append(tile(p, `(max-width: 760px) ${list.length === 3 && i === 0 ? 100 : 50}vw, ${Math.ceil(100 / list.length)}vw`)));
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
