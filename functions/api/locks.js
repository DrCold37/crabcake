// GET: may this visitor see locked pack items in the avatar maker? Quebec bans advertising aimed at children under 13,
// so there, or when Cloudflare can't tell the province, the answer is no. Nothing about the visitor is kept.
import { reply } from './_codes.js';

export function onRequestGet({ request }) {
  const { country, regionCode } = request.cf || {};
  return reply({ show: !!country && country !== 'T1' && (country !== 'CA' || (!!regionCode && regionCode !== 'QC')) });
}
