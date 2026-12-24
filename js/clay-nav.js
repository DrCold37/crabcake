// Menu button for the shared Clay Town page header (.cc-nav)
(function () {
  var btn = document.getElementById('hamburger');
  var menu = document.getElementById('nav-menu');
  if (!btn || !menu) return;

  function setOpen(open) {
    btn.setAttribute('aria-expanded', open);
    menu.classList.toggle('open', open);
  }

  btn.addEventListener('click', function () {
    setOpen(btn.getAttribute('aria-expanded') !== 'true');
  });
  menu.addEventListener('click', function (e) {
    if (e.target.closest('a')) setOpen(false);
  });
  document.addEventListener('click', function (e) {
    if (!e.target.closest('.cc-nav')) setOpen(false);
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || !menu.classList.contains('open')) return;
    setOpen(false);
    btn.focus();
  });
})();
