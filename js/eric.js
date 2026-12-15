/* With Eric: the pictures, three videos that load nothing until pressed and play one at a time,
   the service buttons that open the form with their service chosen, and the booking request. */
(function () {
  'use strict';
  const ES = window.ES;
  const TO = 'customerservices@ericsana.com';
  // Where a finished request goes: the visitor's email program. Kept on ES so a check can catch it.
  ES.go = ES.go || (url => { location.href = url; });

  function videos() {
    const all = [...document.querySelectorAll('#on-style video')];
    document.querySelectorAll('#on-style [data-play]').forEach(btn => {
      const v = btn.querySelector('video');
      btn.addEventListener('click', () => {
        if (!v.paused) { v.pause(); return; }
        v.muted = false;
        v.controls = true;   // once it plays, the visitor gets the usual controls
        v.play().catch(() => {});
      });
      v.addEventListener('play', () => {
        btn.classList.add('playing');
        all.forEach(o => { if (o !== v && !o.paused) o.pause(); });
      });
      v.addEventListener('pause', () => btn.classList.remove('playing'));
    });
  }

  function form() {
    const f = document.querySelector('[data-book]');
    if (!f) return;
    const msg = f.querySelector('[data-form-msg]');
    const field = n => f.elements[n];
    const emailOk = v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v);

    // a service's button chooses that service in the form, then the link scrolls to it
    document.querySelectorAll('[data-book-for]').forEach(a => a.addEventListener('click', () => {
      field('for').value = a.dataset.bookFor;
    }));

    f.addEventListener('submit', e => {
      e.preventDefault();
      const name = field('name').value.trim(), email = field('email').value.trim();
      const missing = [];
      if (!name) missing.push('your name');
      if (!emailOk(email)) missing.push(email ? 'an email address we can reply to (this one looks incomplete)' : 'an email address we can reply to');
      field('name').setAttribute('aria-invalid', String(!name));
      field('email').setAttribute('aria-invalid', String(!emailOk(email)));
      if (missing.length) {
        msg.textContent = `Please add ${missing.join(' and ')}.`;
        (name ? field('email') : field('name')).focus();
        return;
      }
      const lines = [
        `Name: ${name}`,
        `Email: ${email}`,
        field('phone').value.trim() && `Phone: ${field('phone').value.trim()}`,
        `For: ${field('for').value}`,
        field('note').value.trim() && `Note: ${field('note').value.trim()}`,
      ].filter(Boolean);
      const subject = `Booking request: ${field('for').value}`;
      msg.textContent = 'Your email program will open with the request ready to send.';
      ES.go(`mailto:${TO}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(lines.join('\n'))}`);
    });
  }

  function init() {
    ES.fillAll();
    videos();
    form();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
