// Emails a buyer their code through Resend. Without MAIL_KEY nothing is sent, and the code is still shown on /thanks.
const FROM = 'Crabcake <hello@crabcake.kids>';

export async function mailCode(env, to, { code, name, uses, origin, live }) {
  if (!env.MAIL_KEY || !to) return false;
  const link = origin + '/unlock#' + code, subject = (live ? '' : '[Test] ') + 'Your Crabcake avatar code';
  const lines = ['Thank you for buying ' + name + '.', 'Your code is ' + code, 'To use it, open this link on the device your child plays on: ' + link,
    'Please keep this email for your records. The code is for your family only. It has ' + uses + ' uses, so there are spares if you change devices or your browser clears its data.',
    'Changed your mind? Reply within 14 days, and we\'ll refund you if the code hasn\'t been used. The pack terms are at ' + origin + '/pack-terms',
    'Your receipt, with the date and price, comes in a separate email from Link, our payment service. If anything goes wrong, reply to this email.'];
  const p = '<p style="margin:0 0 16px;font:16px/1.5 sans-serif;color:#3f2650">';
  const html = p + lines[0] + '</p>' + p + 'Your code is</p><p style="margin:0 0 16px;font:bold 26px/1.3 sans-serif;color:#3f2650">' + code + '</p>'
    + p + 'To use it, <a href="' + link + '">open this link</a> on the device your child plays on.</p>' + lines.slice(3).map(l => p + l + '</p>').join('');
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + env.MAIL_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': 'code-' + code },
      body: JSON.stringify({ from: FROM, to: [to], reply_to: 'hello@crabcake.kids', subject, text: lines.join('\n\n'), html })
    });
    if (!r.ok) console.error('Email: ' + r.status);
    return r.ok;
  } catch (e) { console.error('Email: ' + e.message); return false; }
}
