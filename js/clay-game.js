// Shared by the games: the "found a bug / have an idea" buttons on the end screen.
// Load after the game's own script, which provides _award() and _toast().

// The address is put together here so Cloudflare can't scramble it.
(function () {
  var to = 'mailto:hello' + '\u0040' + 'crabcake.kids';
  var links = {
    bug: to + '?subject=Bug%20Report&body=Hi!%20I%20found%20a%20bug%3A%0A%0A',
    idea: to + '?subject=Game%20Idea%20for%20Crabcake!&body=Hi!%20I%20have%20an%20idea%20for%20a%20new%20game%3A%0A%0A'
  };
  document.querySelectorAll('[data-feedback]').forEach(function (a) {
    var type = a.dataset.feedback;
    a.href = links[type];
    a.addEventListener('click', function () {
      setTimeout(function () {
        document.getElementById('feedback-claim-' + type).style.display = 'block';
      }, 800);
    });
  });
})();

function claimFeedbackBadge(type) {
  var id = type === 'bug' ? 'cg_bughunter' : 'cg_bigideas';
  var btn = document.querySelector('#feedback-claim-' + type + ' .feedback-claim-btn');
  var isNew = _award(id);
  if (isNew) _toast(id);
  btn.textContent = isNew ? '🏆 Badge earned!' : '✅ Already earned!';
  btn.disabled = true;
}
