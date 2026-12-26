// Every email from Crabcake: one look, sent through Resend. Without MAIL_KEY nothing is sent, and a buyer's code is still shown on /thanks.
export const ADDRESS = 'hello@crabcake.kids';
const FROM = 'Crabcake <' + ADDRESS + '>';

const INK = '#40264f', BODY = "'Trebuchet MS',Verdana,sans-serif", TITLE = "'Arial Rounded MT Bold','Trebuchet MS',Verdana,sans-serif";
const safe = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const link = (to, text) => '<a href="' + safe(to) + '" style="color:' + INK + ';font-weight:bold">' + text + '</a>';

// The pieces a letter is made of. Each gives HTML with its styles inline, because mail apps drop style sheets.
const title = t => '<h1 style="margin:0 0 18px;font:bold 27px/1.2 ' + TITLE + ';color:' + INK + '">' + safe(t) + '</h1>';
const text = html => '<p style="margin:0 0 18px;font:17px/1.55 ' + BODY + ';color:' + INK + '">' + html + '</p>';
const small = html => '<p style="margin:0 0 12px;font:15px/1.5 ' + BODY + ';color:' + INK + '">' + html + '</p>';
const box = (color, inside) => '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 20px"><tr><td align="center" bgcolor="' + color + '" style="padding:20px 12px;border-radius:24px;background:' + color + '">' + inside + '</td></tr></table>';
const button = (to, label) => '<table role="presentation" align="center" cellpadding="0" cellspacing="0" border="0" style="margin:0 auto 22px"><tr><td align="center" bgcolor="#ff7f73" style="border-radius:99px;background:#ff7f73"><a href="' + safe(to) + '" style="display:inline-block;padding:16px 34px;font:bold 19px/1.2 ' + TITLE + ';color:' + INK + ';text-decoration:none">' + safe(label) + '</a></td></tr></table>';

// The shared look: clay town picture with the logo, white card, sandy foot. `origin` is where the picture is.
function letter(origin, subject, inside) {
  return '<!DOCTYPE html><html lang="en"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="color-scheme" content="only light"><meta name="supported-color-schemes" content="light"><meta name="format-detection" content="telephone=no"><title>' + safe(subject) + '</title></head>'
    + '<body style="margin:0;padding:0;background:#8fd0f2"><table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#8fd0f2" style="background:#8fd0f2"><tr><td align="center" style="padding:18px 10px 28px">'
    + '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="#fffdf8" style="max-width:600px;background:#fffdf8;border-radius:30px">'
    + '<tr><td bgcolor="#fff0bf" style="border-radius:30px 30px 0 0;background:#fff0bf"><img src="' + safe(origin) + '/assets/email/banner.jpg" width="600" alt="Crabcake" style="display:block;width:100%;height:auto;border:0;border-radius:30px 30px 0 0;font:bold 34px/2.4 ' + TITLE + ';color:' + INK + ';text-align:center"></td></tr>'
    + '<tr><td style="padding:30px 26px 14px">' + inside + '</td></tr>'
    + '<tr><td align="center" bgcolor="#f9dfae" style="padding:18px 20px 20px;border-radius:0 0 30px 30px;background:#f9dfae;font:15px/1.5 ' + BODY + ';color:' + INK + '"><a href="https://crabcake.kids" style="font:bold 21px/1.3 ' + TITLE + ';color:' + INK + ';text-decoration:none">Cr<span style="color:#c9342b">a</span><span style="color:#a55f00">b</span><span style="color:#14713f">c</span>ake</a><br>The fun way to learn, ages 4 to 10</td></tr>'
    + '</table></td></tr></table></body></html>';
}

async function send(env, id, mail) {
  if (!env.MAIL_KEY || !mail.to[0]) return false;
  try {
    const r = await fetch('https://api.resend.com/emails', {
      method: 'POST', headers: { Authorization: 'Bearer ' + env.MAIL_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': id },
      body: JSON.stringify({ from: FROM, reply_to: ADDRESS, ...mail })
    });
    if (!r.ok) console.error('Email: ' + r.status);
    return r.ok;
  } catch (e) { console.error('Email: ' + e.message); return false; }
}

// The email a buyer gets with their code.
export function codeLetter({ code, name, uses, origin, live }) {
  const open = origin + '/unlock#' + code, terms = origin + '/pack-terms', subject = (live ? '' : '[Test] ') + 'Your Crabcake avatar code';
  const thanks = 'Thank you for buying ' + name + '.', how = 'To use it, open this link on the device your child plays on';
  const keep = 'Please keep this email for your records. The code is for your family only. It has ' + uses + ' uses, so there are spares if you change devices or your browser clears its data.';
  const refund = 'Changed your mind? Reply within 14 days, and we\'ll refund you if the code hasn\'t been used.';
  const receipt = 'Your receipt, with the date and price, comes in a separate email from Link, our payment service. If anything goes wrong, reply to this email.';
  return {
    subject,
    text: [thanks, 'Your code is ' + code, how + ': ' + open, keep, refund + ' The pack terms are at ' + terms, receipt].join('\n\n'),
    html: letter(origin, subject, title('Your new outfits are ready!') + text(safe(thanks))
      + box('#ffe27a', '<div style="font:bold 16px/1.4 ' + BODY + ';color:' + INK + '">Your code</div><div style="font:bold 21px/1.5 ' + BODY + ';color:' + INK + ';white-space:nowrap">' + safe(code) + '</div>')
      + text('To use it, tap this button on the device your child plays on.') + button(open, 'Open the outfits')
      + small(safe(keep)) + small(safe(refund) + ' ' + link(terms, 'Read the pack terms') + '.') + small(safe(receipt)))
  };
}
export const mailCode = (env, to, order) => send(env, 'code-' + order.code, { to: [to], ...codeLetter(order) });

// An email the owner writes on /reply. An empty line starts a new paragraph, and web addresses become links.
export function ownLetter({ subject, message, origin }) {
  const words = message.replace(/\r\n?/g, '\n').trim();
  const linked = t => t.split(/(https?:\/\/[^\s<>"]*[^\s<>".,!?;:)])/).map((bit, i) => i % 2 ? link(bit, safe(bit)) : safe(bit)).join('').replace(/\n/g, '<br>');
  return { subject, text: words, html: letter(origin, subject, words.split(/\n\s*\n/).map(p => text(linked(p))).join('')) };
}
// A copy goes to our own address, so the owner has it in their inbox.
export const mailOwn = (env, to, id, own) => send(env, 'own-' + id, { to: [to], bcc: [ADDRESS], ...ownLetter(own) });
