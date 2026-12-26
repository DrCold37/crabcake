// Keeps the page the right size when a phone is turned on its side.
// An iPhone can stay zoomed in after turning, which pushes the menu button off the screen.
(function () {
  // Two small hands on a game would otherwise pinch it bigger. Scrolling still works.
  if (/^\/games\//.test(location.pathname)) document.documentElement.style.touchAction = 'pan-x pan-y';

  var meta = document.querySelector('meta[name=viewport]'), view = window.visualViewport;
  if (!meta || !view) return;
  var normal = meta.content, back;

  function fit() {
    if (view.scale < 1.02) return;
    meta.content = normal + ', maximum-scale=1';
    clearTimeout(back);
    // then let grown-ups zoom in again
    back = setTimeout(function () { meta.content = normal; }, 400);
  }
  window.addEventListener('orientationchange', function () {
    setTimeout(fit, 100);
    setTimeout(fit, 700);
  });
})();
