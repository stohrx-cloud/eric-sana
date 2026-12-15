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

  // Look 01: the look grows with the scroll until the jacket fills the stage. One object, one curve,
  // transforms only. The end state is worked out from the stage, so it fills any screen.
  function scene() {
    const sec = document.querySelector('#lorenzo');
    const look = sec && sec.querySelector('[data-zoom]');
    if (!look) return;
    const stage = sec.querySelector('.scene-stage');
    const lk = ES.look('lorenzo');
    const CHEST = { x: .5, y: .36 };   // the lapel and pocket square in his photo
    let end = null;
    const measure = () => {
      look.style.transform = '';
      const s = stage.getBoundingClientRect(), r = look.getBoundingClientRect();
      const x0 = r.left - s.left, y0 = r.top - s.top;
      const S = Math.max(s.width / r.width, s.height / r.height) * 1.01;
      const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
      const tx = clamp(s.width / 2 - x0 - CHEST.x * r.width * S, s.width - x0 - r.width * S, -x0);
      const ty = clamp(s.height / 2 - y0 - CHEST.y * r.height * S, s.height - y0 - r.height * S, -y0);
      end = { S, tx, ty, w: r.width * S };
    };
    measure();
    const img = ES.picture(lk.image, Math.ceil(end.w) + 'px', 'Look 01: Giacca Lorenzo with a T-shirt, pleated trousers and suede loafers');
    look.append(img);
    if (reduce.matches) { sec.classList.add('is-rest'); return; }
    sec.classList.add('is-live');
    const words = [...sec.querySelectorAll('.scene-no, .scene-words')];
    const ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
    let queued = false;
    const draw = () => {
      queued = false;
      const top = sec.getBoundingClientRect().top;
      const run = sec.offsetHeight - stage.offsetHeight;
      const header = stage.offsetTop - sec.offsetTop >= 0 ? parseFloat(getComputedStyle(stage).top) || 0 : 0;
      const p = Math.min(1, Math.max(0, (header - top) / Math.max(1, run)));
      const e = ease(Math.min(1, Math.max(0, (p - .06) / .82)));
      look.style.transform = `translate(${end.tx * e}px, ${end.ty * e}px) scale(${1 + (end.S - 1) * e})`;
      // the words give way before the look reaches them
      const fade = 1 - Math.min(1, Math.max(0, (p - .01) / .1));   // gone before the look has grown
      words.forEach(w => { w.style.opacity = fade; w.style.visibility = fade ? '' : 'hidden'; });
    };
    const ask = () => { if (!queued) { queued = true; requestAnimationFrame(draw); } };
    addEventListener('scroll', ask, { passive: true });
    addEventListener('resize', () => { measure(); draw(); });
    draw();
  }
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');

  function prices() {
    document.querySelectorAll('[data-price]').forEach(el => {
      const p = ES.product(el.dataset.price);
      if (p) el.textContent = ES.money(p.price);
    });
  }

  function narrow() {   // phones and tablets get the tall cut of a wide photo, and only that
    if (!matchMedia('(max-width: 1100px)').matches) return;
    document.querySelectorAll('[data-pic-narrow]').forEach(f => { f.dataset.pic = f.dataset.picNarrow; });
  }

  function init() { narrow(); ES.fillAll(); scene(); season(); threeDays(); prices(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
