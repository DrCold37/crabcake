// Puts the note for parents and teachers below a game's start screen, and takes it away while a child plays.
// data-inside: the start screen that scrolls by itself. data-while: what is on the page only when the start screen shows.
(function () {
  var note = document.getElementById('grownUps');
  if (!note) return;
  var screen = note.dataset.inside && document.querySelector(note.dataset.inside), only = note.dataset.while;

  if (screen) {
    screen.appendChild(note);
    // The start screen can be taller than the phone, so the note goes under whatever is there.
    var place = function () {
      if (!screen.clientHeight) return;
      var at = screen.scrollTop;
      note.hidden = true;
      var height = screen.scrollHeight;
      note.hidden = false;
      note.style.top = height + 'px';
      screen.scrollTop = at;
    };
    var sizes = new ResizeObserver(place);
    var watch = function () {
      sizes.observe(screen);
      Array.prototype.forEach.call(screen.children, function (el) { if (el !== note) sizes.observe(el); });
    };
    new MutationObserver(watch).observe(screen, { childList: true });
    watch();
    return;
  }

  var show = function () {
    var on = !only || !!document.querySelector(only);
    if (note.hidden === on) note.hidden = !on;
    document.documentElement.classList.toggle('has-grown-ups', on);
  };
  show();
  if (only) new MutationObserver(show).observe(document.getElementById('app'), { childList: true });
})();
