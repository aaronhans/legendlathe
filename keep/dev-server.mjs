/**
 * The keeping function on this machine: the very function that runs on AWS (`handler.js`), with a folder
 * for a bucket and this small server for the gateway in front of it. No AWS, no packages.
 *
 *   npm run keep          # port 5176; files in keep/kept/ (ignored by git)
 *
 * POST /keep                            is handed to the function, as AWS would hand it
 * GET  /c/<id>/<name>.character.json    the kept file, as a tabletop will fetch it (on AWS: the bucket, through CloudFront)
 */
import { createServer } from 'node:http';
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHandler } from './handler.js';
import { SPELL_TEXT } from '../src/spell-text.js';

const PORT = Number(process.env.PORT) || 5176;
const folder = new URL('./kept/', import.meta.url);
const file = (/** @type {string} */ path) => fileURLToPath(new URL(path, folder));
const handler = createHandler({
  schema: JSON.parse(readFileSync(new URL('../docs/character.schema.json', import.meta.url), 'utf8')),
  texts: SPELL_TEXT,
  site: process.env.SITE || 'http://localhost:5175/',
  kept: process.env.KEPT || `http://localhost:${PORT}`,
  mayAsk: (process.env.MAY_ASK || 'http://localhost:5175,http://127.0.0.1:5175').split(','),
  has: async (path) => existsSync(file(path)),
  put: async (path, text) => { mkdirSync(dirname(file(path)), { recursive: true }); writeFileSync(file(path), text); },
});

createServer(async (request, response) => {
  const path = decodeURIComponent(new URL(request.url ?? '/', 'http://x').pathname);
  if (request.method === 'GET' && /^\/c\/[0-9a-f]{32}\/[a-z0-9-]+\.character\.json$/.test(path) && existsSync(file(path.slice(1)))) {
    response.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'access-control-allow-origin': '*', 'cache-control': 'public, max-age=31536000, immutable' });
    return response.end(readFileSync(file(path.slice(1)), 'utf8'));
  }
  let body = '';
  for await (const chunk of request) { body += chunk; if (body.length > 400_000) break; }
  // The request, as AWS hands one to a function behind an HTTP API.
  const answer = await handler({ rawPath: path, headers: request.headers, body, isBase64Encoded: false, requestContext: { http: { method: request.method } } });
  response.writeHead(answer.statusCode, answer.headers);
  response.end(answer.body);
  console.log(`${request.method} ${path} -> ${answer.statusCode}`);
}).listen(PORT, () => console.log(`keeping characters on http://localhost:${PORT}, in keep/kept/`));
