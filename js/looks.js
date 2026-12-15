/* Looks: all fifteen in rows of three. Each row has one large look, on alternate sides,
   so the reading order stays 1 to 15 and every large slot gets a full-size photo. */
(function () {
  'use strict';
  const ES = window.ES;

  function init() {
    const grid = document.querySelector('[data-looks]');
    if (!grid) return;
    const looks = ES.looks.slice().sort((a, b) => a.number - b.number);
    looks.forEach((lk, i) => {
      const row = Math.floor(i / 3), j = i % 3, even = row % 2 === 0;
      // Even rows: large, small, small. Odd rows: small, small, large.
      const slot = even ? ['L', 'S1', 'S2'][j] : ['S1', 'S2', 'L'][j];
      const fig = document.createElement('figure');
      fig.className = `lk ${slot} ${even ? 'ev' : 'od'}${row === 0 ? ' first' : ''}`;
      fig.style.gridRow = String(row + 1);
      const a = document.createElement('a');
      a.href = `look.html?id=${encodeURIComponent(lk.id)}`;
      const frame = document.createElement('div');
      frame.className = 'frame';
      const cap = document.createElement('figcaption');
      cap.className = 'caption';
      cap.textContent = ES.lookLabel(lk);
      a.setAttribute('aria-label', `${ES.lookLabel(lk)}`);
      a.append(frame);
      fig.append(a, cap);
      grid.append(fig);
      ES.fill(frame, lk.image, `Look ${lk.number}: ${lk.title}`, { eager: row === 0 });
    });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
