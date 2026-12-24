/* Light / dark theme switch. head.js applies the saved choice before the first paint; this only handles the clicks. */
(function () {
  var root = document.documentElement;
  var buttons = document.querySelectorAll('[data-theme-toggle]');
  if (!buttons.length) return;
  var meta = document.querySelector('meta[name="theme-color"]');

  function sync() {
    var light = root.getAttribute('data-theme') === 'light';
    Array.prototype.forEach.call(buttons, function (b) { b.setAttribute('aria-pressed', String(light)); });
    if (meta) meta.setAttribute('content', light ? '#F4F7FB' : '#0B1220');
  }
  Array.prototype.forEach.call(buttons, function (b) {
    b.addEventListener('click', function () {
      var light = root.getAttribute('data-theme') !== 'light';
      if (light) root.setAttribute('data-theme', 'light'); else root.removeAttribute('data-theme');
      try { localStorage.setItem('quoridor.theme', light ? 'light' : 'dark'); } catch (e) { /* storage blocked */ }
      sync();
    });
  });
  sync();
})();

/* On a phone, "Play Now" opens a list of the ways to play instead of going to the Play page. The breakpoint is the
   project's "mobile" one (below 768px). Without <dialog> support or JavaScript the link simply works as a link. */
(function () {
  var modal = document.getElementById('play-modal');
  if (!modal || !modal.showModal) return;
  var phone = window.matchMedia('(max-width: 767px)');

  document.addEventListener('click', function (e) {
    if (!phone.matches || !e.target.closest('[data-play-now]')) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (!modal.open) modal.showModal();
  });
  // A tap on the backdrop lands on the dialog itself; taps inside land on its contents.
  modal.addEventListener('click', function (e) {
    if (e.target === modal || e.target.closest('[data-play-close]')) modal.close();
  });
  // Coming back with the Back button must not restore the page with the list still open.
  window.addEventListener('pagehide', function () { if (modal.open) modal.close(); });
  if (phone.addEventListener) phone.addEventListener('change', function () { if (!phone.matches && modal.open) modal.close(); });
})();

/* Accessible mobile menu: aria-expanded toggle, Esc to close, focus returns to the toggle. */
(function () {
  var toggle = document.getElementById('menu-toggle');
  var nav = document.getElementById('site-nav');
  if (!toggle || !nav) return;

  function setOpen(open, returnFocus) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    if (!open && returnFocus) toggle.focus();
  }

  toggle.addEventListener('click', function () {
    var open = toggle.getAttribute('aria-expanded') !== 'true';
    setOpen(open, false);
    if (open) {
      var first = nav.querySelector('a');
      if (first) first.focus();
    }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && nav.classList.contains('is-open')) setOpen(false, true);
    // Keep Tab cycling between the menu links and the toggle while the panel is open.
    if (e.key === 'Tab' && nav.classList.contains('is-open')) {
      var links = Array.prototype.slice.call(nav.querySelectorAll('a'));
      var active = document.activeElement;
      if (e.shiftKey && active === links[0]) { e.preventDefault(); toggle.focus(); }
      else if (!e.shiftKey && active === toggle) { e.preventDefault(); links[0].focus(); }
    }
  });

  // On small screens the article table of contents starts collapsed.
  var toc = document.querySelector('.toc');
  if (toc && !window.matchMedia('(min-width: 1024px)').matches) toc.removeAttribute('open');

  // Close when the viewport grows to the desktop layout (the same width as the header breakpoint in styles.css).
  var mq = window.matchMedia('(min-width: 1200px)');
  var onChange = function () { if (mq.matches) setOpen(false, false); };
  if (mq.addEventListener) mq.addEventListener('change', onChange);
})();
