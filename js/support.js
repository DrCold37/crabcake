// /support: a grown-up can help pay for the site. The buttons are plain forms that lead to Stripe's payment page.
(function () {
  'use strict';
  const said = document.getElementById('said'), mail = 'hello' + '\u0040' + 'crabcake.kids', q = location.search;
  document.querySelectorAll('[data-mail]').forEach(function (a) { a.href = 'mailto:' + mail; a.textContent = mail; });
  const say = function (t) { said.textContent = t; said.hidden = false; };
  if (q === '?thanks') { say('Thank you for helping to keep Crabcake free!'); document.getElementById('give').hidden = true; }
  else if (q === '?problem') say('We couldn\u2019t start the payment, and nothing was charged. Please try again in a few minutes.');
  else if (location.hostname.endsWith('.crabcake.pages.dev')) say('This is a preview. Use Stripe\u2019s test card, 4242 4242 4242 4242. No money moves.');
  if (q) history.replaceState(null, '', location.pathname);
})();
