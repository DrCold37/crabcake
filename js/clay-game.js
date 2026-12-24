// Shared by the games: the "found a bug / have an idea" email buttons on the end screen.
// They are for grown-ups. Never offer a badge for sending an email: children's privacy
// rules don't allow a prize for giving out contact details.

// The address is put together here so Cloudflare can't scramble it.
(function () {
  var to = 'mailto:hello' + '\u0040' + 'crabcake.kids';
  var links = {
    bug: to + '?subject=Bug%20Report&body=Hi!%20I%20found%20a%20bug%3A%0A%0A',
    idea: to + '?subject=Game%20Idea%20for%20Crabcake!&body=Hi!%20I%20have%20an%20idea%20for%20a%20new%20game%3A%0A%0A'
  };
  document.querySelectorAll('[data-feedback]').forEach(function (a) {
    a.href = links[a.dataset.feedback];
  });
})();
