/* Home: the season grid, one jacket in three stylings, and the pictures. */
(function () {
  'use strict';
  const ES = window.ES;

  // Six of the fifteen looks: two large, four small.
  const SEASON = ['spoleto', 'viani', 'agugliata', 'nuvolato-coat', 'mouton', 'vintage-leather'];

  function season() {
    const grid = document.querySelector('[data-season]');
    if (!grid) return;
    SEASON.forEach((id, i) => {
      const lk = ES.look(id);
      if (!lk) return;
      const fig = document.createElement('figure');
      fig.className = 'look-card s' + (i + 1);
      const a = document.createElement('a');
      a.href = `look.html?id=${encodeURIComponent(lk.id)}`;
      const frame = document.createElement('div');
      frame.className = 'frame';
      a.append(frame);
      const cap = document.createElement('figcaption');
      cap.className = 'caption';
      cap.textContent = ES.lookLabel(lk);
      a.setAttribute('aria-label', cap.textContent);
      fig.append(a, cap);
      grid.append(fig);
      ES.fill(frame, lk.image, `Look ${lk.number}: ${lk.title}`);
    });
  }

  // One jacket, three days: the three pictures sit in one box and cross-dissolve; the jacket stays.
  function threeDays() {
    const box = document.querySelector('[data-stylings]');
    if (!box) return;
    const p = ES.product('giacca-lorenzo');
    const alts = { 0: 'Giacca Lorenzo with a T-shirt and pleated trousers', 2: 'Giacca Lorenzo with a shirt and tie', 3: 'Giacca Lorenzo with a quarter-zip and jeans' };
    const frames = {};
    for (const idx of [3, 2, 0]) {
      const im = p.images.find(x => x.base.endsWith('/' + idx));
      const f = document.createElement('div');
      f.className = 'styling';
      f.dataset.styling = idx;
      box.append(f);
      ES.fill(f, im, alts[idx]);
      frames[idx] = f;
    }
    const buttons = [...document.querySelectorAll('#three-days .day')];
    const show = idx => {
      for (const [k, f] of Object.entries(frames)) {
        const on = String(k) === String(idx);
        f.classList.toggle('current', on);
        f.setAttribute('aria-hidden', String(!on));
      }
      buttons.forEach(b => b.setAttribute('aria-pressed', String(b.dataset.day === String(idx))));
    };
    buttons.forEach(b => b.addEventListener('click', () => show(b.dataset.day)));
    show((buttons.find(b => b.getAttribute('aria-pressed') === 'true') || buttons[0]).dataset.day);
  }

  function prices() {
    document.querySelectorAll('[data-price]').forEach(el => {
      const p = ES.product(el.dataset.price);
      if (p) el.textContent = ES.money(p.price);
    });
  }

  function init() { ES.fillAll(); season(); threeDays(); prices(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
