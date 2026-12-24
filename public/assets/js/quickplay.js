/* On a phone, "Play Now" opens a popup instead of going to the Play page: pick a way to play, fill in the little it
   needs, and go straight into the game. The popup only collects and checks the choices. It hands them to the mode's
   own page in this tab's session storage, where play.js starts the game exactly as if its form had been submitted.

   The breakpoint is the project's "mobile" one (below 768px). Without <dialog> support or JavaScript the Play Now
   link simply works as a link. */
(function (root) {
  'use strict';

  var modal = document.getElementById('play-modal');
  if (!modal || !modal.showModal) return;
  var phone = root.matchMedia('(max-width: 767px)');
  var I18n = root.QuoridorI18n, Profile = root.QuoridorProfile;
  var USERNAME_RE = /^[\p{L}\p{N}\p{M} _.\-]{2,20}$/u; // the same rule as play.js and server/rooms.py
  var back = modal.querySelector('[data-play-back]');

  function t(key) { return I18n ? I18n.t(key) : key; }
  function each(selector, fn) { Array.prototype.forEach.call(modal.querySelectorAll(selector), fn); }

  function clearError(input) {
    var error = document.getElementById(input.id + '-error');
    input.removeAttribute('aria-invalid');
    error.hidden = true;
    error.textContent = '';
  }
  function showError(input, message) {
    var error = document.getElementById(input.id + '-error');
    input.setAttribute('aria-invalid', 'true');
    error.textContent = message;
    error.hidden = false;
    input.focus();
  }

  // view: 'list' (the ways to play) or the setup step of one of them: 'online', 'computer', 'local'.
  function show(view) {
    each('[data-qp-view]', function (el) { el.hidden = el.getAttribute('data-qp-view') !== view; });
    each('[data-qp-title]', function (el) {
      el.hidden = el.getAttribute('data-qp-title') !== view;
      if (!el.hidden) modal.setAttribute('aria-labelledby', el.id);
    });
    back.hidden = view === 'list';
  }

  function openStep(view) {
    var form = modal.querySelector('form[data-qp-view="' + view + '"]');
    var first = form.querySelector('input');
    show(view);
    each('input', clearError);
    var remembered = Profile ? Profile.name() : '';
    if (first && !first.value) first.value = remembered;
    // Only an empty username asks for the keyboard; otherwise one tap starts the game.
    if (view === 'online' && !first.value) first.focus();
    else form.querySelector('button[type="submit"]').focus();
  }

  // The typed names, checked; null after saying what is wrong.
  function read(form, kind) {
    var values = {}, inputs = form.querySelectorAll('input');
    for (var i = 0; i < inputs.length; i++) {
      var value = inputs[i].value.trim().normalize('NFC');
      var optional = kind === 'local';
      if (!(optional && !value) && !USERNAME_RE.test(value)) {
        showError(inputs[i], t(optional ? 'play.nameRuleOptional' : 'err.bad-username'));
        return null;
      }
      values[inputs[i].name] = value;
    }
    return values;
  }

  each('input', function (input) { input.addEventListener('input', function () { clearError(input); }); });

  each('form', function (form) {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var kind = form.getAttribute('data-qp-view');
      var values = read(form, kind);
      if (!values) return;
      if (kind === 'computer') values.difficulty = e.submitter ? e.submitter.value : 'medium';
      if (kind === 'online' && Profile) Profile.setName(values.username);
      try {
        root.sessionStorage.setItem('quoridor.quickstart', JSON.stringify({ kind: kind, values: values, at: Date.now() }));
      } catch (err) { /* storage blocked: the mode page shows its own form */ }
      root.location.href = form.action;
    });
  });

  document.addEventListener('click', function (e) {
    if (!phone.matches || !e.target.closest('[data-play-now]')) return;
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    e.preventDefault();
    if (modal.open) return;
    show('list');
    modal.showModal();
  });

  modal.addEventListener('click', function (e) {
    // A tap on the backdrop lands on the dialog itself; taps inside land on its contents.
    if (e.target === modal || e.target.closest('[data-play-close]')) return modal.close();
    var mode = e.target.closest('[data-qp-mode]');
    if (mode) {
      e.preventDefault();
      openStep(mode.getAttribute('data-qp-mode'));
    } else if (e.target.closest('[data-play-back]')) {
      var from = modal.querySelector('form[data-qp-view]:not([hidden])').getAttribute('data-qp-view');
      show('list');
      modal.querySelector('[data-qp-mode="' + from + '"]').focus();
    }
  });

  // Coming back with the Back button must not restore the page with the popup still open.
  root.addEventListener('pagehide', function () { if (modal.open) modal.close(); });
  if (phone.addEventListener) phone.addEventListener('change', function () { if (!phone.matches && modal.open) modal.close(); });
})(window);
