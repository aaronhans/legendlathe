/**
 * The keeping function: one request in, one answer out, in the shape AWS hands a function behind an
 * HTTP API and takes back from it. It is the same function on AWS (`lambda.mjs`, files in a bucket) and
 * on this machine (`dev-server.mjs`, files in a folder): only where files are put is different, and
 * that is passed in. What may be kept is `core.js`'s to say; this is the door in front of it.
 *
 *   POST /keep   { "recipe": {…} }  or  { "character": {…} }   ->   200 { "url": "…" }   or   400 { "error": "…" }
 */
import { keep } from './core.js';

/** No request may be larger than this: the largest character is well under it. */
const MOST = 300_000;

/**
 * @param {{
 *   schema: any, texts: Record<string, string>,
 *   site: string,      the page's own address, for a character's way back (`https://legendlathe.ink/`)
 *   kept: string,      where kept files are served from, with no `/` at its end
 *   mayAsk: string[],  the sites whose pages may ask: this site's own, by exact origin
 *   has: (path: string) => Promise<boolean>, put: (path: string, text: string) => Promise<void>,
 * }} outside
 * @returns {(event: any) => Promise<{ statusCode: number, headers: Record<string, string>, body: string }>}
 */
export function createHandler(outside) {
  return async (event) => {
    const method = event?.requestContext?.http?.method ?? 'GET', path = event?.rawPath ?? '/';
    const origin = event?.headers?.origin ?? '';
    const cors = outside.mayAsk.includes(origin) ? { 'access-control-allow-origin': origin, 'access-control-allow-headers': 'content-type', 'access-control-allow-methods': 'POST', 'access-control-max-age': '86400', vary: 'origin' } : {};
    const answer = (/** @type {number} */ statusCode, /** @type {unknown} */ value) => ({ statusCode, headers: { 'content-type': 'application/json; charset=utf-8', ...cors }, body: value === undefined ? '' : JSON.stringify(value) });
    if (path !== '/keep') return answer(404, { error: 'nothing here' });
    if (method === 'OPTIONS') return answer(204, undefined);
    if (method !== 'POST') return answer(405, { error: 'POST' });
    const text = event.isBase64Encoded ? Buffer.from(event.body ?? '', 'base64').toString('utf8') : String(event.body ?? '');
    if (text.length > MOST) return answer(413, { error: 'too large' });
    let body;
    try { body = JSON.parse(text); } catch { return answer(400, { error: 'not JSON' }); }
    try {
      const done = await keep(body, outside);
      return done.status === 200 ? answer(200, { url: `${outside.kept}/${done.path}` }) : answer(400, { error: done.error });
    } catch (error) {
      console.error('keeping failed', error);
      return answer(500, { error: 'it could not be kept' });
    }
  };
}
