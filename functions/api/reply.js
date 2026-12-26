// POST from /reply, the owner's page for writing to a parent in Crabcake's look. Needs the same password as /codes.
import { reply, read, refuse } from './_codes.js';
import { ownLetter, mailOwn } from './_mail.js';

const line = (v, most) => typeof v === 'string' && v.trim().length > 0 && v.length <= most && !/[\r\n]/.test(v);

export async function onRequestPost({ request, env }) {
  const ask = await read(request), no = await refuse(ask, env);
  if (no) return no;
  if (ask.do === 'hello') return reply({ ok: true });

  const own = { subject: ask.subject, message: ask.message, origin: new URL(request.url).origin };
  if (!line(own.subject, 200) || typeof own.message !== 'string' || !own.message.trim() || own.message.length > 20000) return reply({ ok: false, why: 'form' }, 400);
  if (ask.do === 'look') return reply({ ok: true, html: ownLetter(own).html });
  if (ask.do !== 'send' || !/^[\w-]{8,64}$/.test(ask.id || '')) return reply({ ok: false, why: 'form' }, 400);
  if (!line(ask.to, 254) || !/^[^\s@,;<>"]+@[^\s@,;<>"]+\.[^\s@,;<>"]+$/.test(ask.to.trim())) return reply({ ok: false, why: 'address' }, 400);
  if (!env.MAIL_KEY) return reply({ ok: false, why: 'no-mail' }, 503);
  return await mailOwn(env, ask.to.trim(), ask.id, own) ? reply({ ok: true }) : reply({ ok: false, why: 'not-sent' }, 502);
}
